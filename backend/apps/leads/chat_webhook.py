"""
File:    backend/apps/leads/chat_webhook.py
Purpose: Save every new WhatsApp chat as a lead, with no typing by the team.
Owner:   Navanish

POST /api/v1/whatsapp-chats/<source>/   (source: "google", "meta" or "other")

How it works:
  The WhatsApp number is connected to Interakt, which calls this URL for every
  incoming message (event "message_received"). The first message from a person
  becomes a DemoRequest (channel "whatsapp") with their number, name and text,
  and goes to the "Skillship Leads" Sheet. Later messages from the same person
  change nothing.

  <source> says where the number is advertised. A number used only in Google
  ads makes every chat on it a Google chat, even if the visitor deletes the
  "Ref ..." from the typed message.

  The chat is also matched to its tap on the landing page, which holds the
  click ID, keyword and city: by the ref when it is still in the message, else
  by time, and only when a single visitor tapped in the last few minutes. We
  never guess between two visitors.

Security: Interakt signs the body with a shared secret (header
"Interakt-Signature: sha256=<hex HMAC>"). With WHATSAPP_CHATS_SECRET empty the
URL answers 404.

Interakt turns a webhook off after 5 failures in 10 minutes and does not
retry, so anything signed but unusable is logged and answered with 200.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import re
import threading
from datetime import UTC, datetime, timedelta

from django.conf import settings
from django.db import connection, transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import DemoRequest, WhatsAppTap
from .sheet import mark_tap_matched, push_to_sheet
from .siyper import push_to_siyper

logger = logging.getLogger(__name__)

# URL part → the lead's UTM source and medium when no tap was matched.
SOURCES = {"google": ("google", "cpc"), "meta": ("meta", "paid"), "other": ("", "")}
MATCH_WINDOW = timedelta(minutes=15)
CLOCK_SLACK = timedelta(minutes=1)
REF = re.compile(r"\bRef\s+([A-Z]-[A-Z0-9]{2,6})\b", re.IGNORECASE)
HIDDEN_NUMBER = "Hidden by WhatsApp"


def signature_ok(body: bytes, header: str, secret: str) -> bool:
    """Interakt's docs disagree on whether the raw or re-written JSON is signed,
    so both count. Each one still needs the secret."""
    bodies = [body]
    try:
        data = json.loads(body)
    except ValueError:
        pass
    else:
        bodies += [
            json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode(),
            json.dumps(data).encode(),
        ]
    given = header.strip().removeprefix("sha256=").lower().encode()
    return any(
        hmac.compare_digest(hmac.new(secret.encode(), b, hashlib.sha256).hexdigest().encode(), given)
        for b in bodies
    )


def _dict(value) -> dict:
    return value if isinstance(value, dict) else {}


def _received_at(raw) -> datetime:
    """Interakt sends UTC without an offset. Falls back to now."""
    try:
        parsed = parse_datetime(str(raw or ""))
    except ValueError:
        parsed = None
    if parsed is None:
        return timezone.now()
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def parse_interakt(payload) -> dict | None:
    """The parts we keep of one customer message, or None for anything else."""
    payload = _dict(payload)
    if payload.get("type") != "message_received":
        return None
    data = _dict(payload.get("data"))
    customer, message = _dict(data.get("customer")), _dict(data.get("message"))
    if message.get("chat_message_type", "CustomerMessage") != "CustomerMessage":
        return None
    digits = re.sub(r"\D", "", str(customer.get("channel_phone_number") or ""))
    customer_id = str(customer.get("id") or "")
    if not digits and not customer_id:
        return None
    text = message.get("message")
    return {
        "phone": f"+{digits}" if digits else "",
        "customer_id": customer_id,
        "name": str(_dict(customer.get("traits")).get("name") or "").strip(),
        "text": text.strip() if isinstance(text, str) else "",
        "received_at": _received_at(message.get("received_at_utc")),
    }


def _already_saved(chat: dict) -> bool:
    chats = DemoRequest.objects.filter(channel=DemoRequest.Channel.WHATSAPP)
    if not chat["phone"]:
        return chats.filter(triage_notes__contains=f"WhatsApp ID: {chat['customer_id']}").exists()
    # Numbers typed by the team may have spaces or no country code.
    last10 = chat["phone"][-10:]
    return any(
        re.sub(r"\D", "", phone)[-10:] == last10
        for phone in chats.values_list("phone_number", flat=True)
    )


def find_tap(chat: dict) -> tuple[WhatsAppTap | None, str]:
    """The landing page tap this chat came from, and how we know."""
    waiting = WhatsAppTap.objects.filter(
        status=WhatsAppTap.Status.TAPPED,
        demo_request=None,
        created_at__lte=chat["received_at"] + CLOCK_SLACK,
    ).order_by("-created_at")

    found = REF.search(chat["text"])
    if found:
        tap = waiting.filter(ref__iexact=found.group(1)).first()
        if tap:
            return tap, "matched to the tap by ref"

    recent = list(waiting.filter(created_at__gte=chat["received_at"] - MATCH_WINDOW))
    # One visitor may tap twice; their taps share a ref.
    if recent and len({tap.ref or str(tap.id) for tap in recent}) == 1:
        return recent[0], "matched to the tap by time"
    if recent:
        return None, "several people tapped at that time, so not matched to a tap"
    return None, "no tap found on our page"


def save_chat(chat: dict, source: str) -> DemoRequest | None:
    """Make the lead. None if this person's chat is already saved."""
    with transaction.atomic():
        # Two quick messages from one person must not make two leads.
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT pg_advisory_xact_lock(hashtext(%s))", [f"wa-chat:{chat['phone'] or chat['customer_id']}"]
            )
        if _already_saved(chat):
            return None
        tap, how = find_tap(chat)
        utm_source, utm_medium = SOURCES[source]
        notes = [f"First message: {chat['text'] or '(no text)'}", f"Saved automatically, {how}."]
        if not chat["phone"]:
            notes.append(f"WhatsApp ID: {chat['customer_id']}")
        lead = DemoRequest.objects.create(
            channel=DemoRequest.Channel.WHATSAPP,
            principal_name=(chat["name"] or "WhatsApp chat")[:200],
            phone_number=(chat["phone"] or HIDDEN_NUMBER)[:30],
            school_name="",
            city=tap.city if tap else "",
            student_range=DemoRequest.StudentRange.NOT_ASKED,
            triage_notes="\n".join(notes),
            gclid=tap.gclid if tap else "",
            gbraid=tap.gbraid if tap else "",
            wbraid=tap.wbraid if tap else "",
            utm_source=(tap.utm_source if tap else "") or utm_source,
            utm_medium=(tap.utm_medium if tap else "") or utm_medium,
            utm_campaign=tap.utm_campaign if tap else "",
            utm_term=tap.utm_term if tap else "",
            utm_content=tap.utm_content if tap else "",
            landing_page=tap.landing_page if tap else "",
            landing_variant=tap.landing_variant if tap else "",
        )
        if tap:
            tap.demo_request = lead
            tap.status = WhatsAppTap.Status.LEAD
            tap.chat_phone = lead.phone_number
            tap.save(update_fields=["demo_request", "status", "chat_phone", "updated_at"])

    def copy_out() -> None:
        push_to_sheet(lead)
        if tap:
            mark_tap_matched(tap)
        push_to_siyper(lead)

    transaction.on_commit(lambda: threading.Thread(target=copy_out, daemon=True).start())
    return lead


class WhatsAppChatWebhookView(APIView):
    """Called by Interakt, never by a browser. The signature is the login."""

    authentication_classes: list = []
    permission_classes = [AllowAny]
    throttle_classes: list = []  # a dropped call is a lost lead; the signature guards it

    def post(self, request, source: str):
        secret = settings.WHATSAPP_CHATS_SECRET
        if not secret or source not in SOURCES:
            return Response(status=status.HTTP_404_NOT_FOUND)
        body = request._request.body
        if not signature_ok(body, request.headers.get("Interakt-Signature", ""), secret):
            return Response({"detail": "Bad signature."}, status=status.HTTP_403_FORBIDDEN)
        try:
            chat = parse_interakt(json.loads(body))
        except ValueError:
            chat = None
        if chat is None:
            logger.info("WhatsApp webhook: event ignored")
            return Response({"saved": False})
        return Response({"saved": save_chat(chat, source) is not None})
