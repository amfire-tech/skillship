"""
File:    backend/apps/leads/views.py
Purpose: DemoRequestViewSet — public POST + Main Admin triage surface.
Owner:   Navanish

Endpoints (mounted under /api/v1/demo-requests/):
    POST    /                  — public, AllowAny. Captures a lead.
    GET     /                  — MAIN_ADMIN only. List leads (paginated).
    GET     /{id}/             — MAIN_ADMIN only. Retrieve one lead.
    PATCH   /{id}/             — MAIN_ADMIN only. Update status / triage_notes.
    DELETE  /{id}/             — MAIN_ADMIN only. Removes a test or spam entry.

Real leads should be marked LOST, not deleted. DELETE exists only so the
Main Admin can clear test and spam entries; the panel asks before deleting.

Throttling: the DRF anon throttle (30/min) already protects the public POST.
We do not stack a custom throttle on top — one rate limit is enough, and the
proposal already promises "rate limiting" as a platform-level guarantee.

On successful create() we also fire a best-effort email notification to the
owner inbox so they get a live ping the moment a school books a walkthrough.
The notification is wrapped in try/except — a broken SMTP config must never
cause a 500 on the public form.
"""

from __future__ import annotations

import logging
import re
import threading
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.db import connection, transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.common.permissions import IsMainAdmin

from .models import DemoRequest, WhatsAppTap
from .serializers import (
    DemoRequestCreateSerializer,
    DemoRequestReadSerializer,
    WhatsAppChatToLeadSerializer,
    WhatsAppTapCreateSerializer,
    WhatsAppTapReadSerializer,
    WhatsAppTapToLeadSerializer,
)
from .sheet import mark_tap_matched, push_tap_to_sheet, push_to_sheet
from .siyper import push_to_siyper

logger = logging.getLogger(__name__)


def _notify_owner(lead: DemoRequest) -> None:
    """Best-effort owner notification — never raises into the request path."""
    recipient = getattr(settings, "LEADS_NOTIFY_EMAIL", "") or getattr(
        settings, "DEFAULT_FROM_EMAIL", ""
    )
    if not recipient:
        logger.info("LEADS_NOTIFY_EMAIL not set; skipping owner email for lead %s", lead.id)
        return

    slot_display = lead.get_preferred_time_slot_display() if lead.preferred_time_slot else "—"
    date_display = lead.preferred_date.isoformat() if lead.preferred_date else "—"

    if lead.gclid or lead.gbraid or lead.wbraid:
        source_display = f"Google Ads ({lead.utm_term or 'keyword not passed'})"
    elif lead.utm_source:
        source_display = f"{lead.utm_source} / {lead.utm_medium or '—'}"
    else:
        source_display = "Website"
    page_tag = " [Google Ads]" if source_display.startswith("Google Ads") else ""

    subject = f"[Skillship]{page_tag} New demo request — {lead.school_name} — call within 1 hour"
    body = (
        f"A new school just booked a Skillship walkthrough.\n\n"
        f"School:      {lead.school_name}\n"
        f"Principal:   {lead.principal_name}\n"
        f"City:        {lead.city}\n"
        f"Students:    {lead.get_student_range_display()}\n"
        f"Board:       {lead.school_board or '—'}\n"
        f"Role:        {lead.get_role_display() or '—'}{(' (' + lead.role_other + ')') if lead.role_other else ''}\n"
        f"Ready?:      {lead.intent or '—'}\n"
        f"Phone:       {lead.phone_number}\n"
        f"WhatsApp OK: {'yes' if lead.whatsapp_opt_in else 'no'}\n"
        f"Email:       {lead.email_address or '—'}\n\n"
        f"Source:      {source_display}\n\n"
        f"Preferred:   {date_display} at {slot_display}\n\n"
        f"Triage in Django admin:  /admin/leads/demorequest/{lead.id}/change/\n"
        f"Lead id: {lead.id}\n"
    )
    try:
        send_mail(
            subject=subject,
            message=body,
            from_email=getattr(settings, "DEFAULT_FROM_EMAIL", recipient),
            recipient_list=[recipient],
            fail_silently=False,
        )
    except Exception as exc:  # noqa: BLE001 — best-effort notification
        # Swallow but log — the lead is already persisted; we don't want a
        # broken SMTP config to surface as a 500 on the public form.
        logger.warning("Owner email notification failed for lead %s: %s", lead.id, exc)


# A tap and its form belong to the same visit.
SAME_VISIT = timedelta(hours=24)


def _save_whatsapp_form(serializer) -> tuple[DemoRequest, WhatsAppTap | None, bool]:
    """Save the page's "before WhatsApp" details as a lead: (lead, tap, is_new).

    The page sends this while WhatsApp is opening, and sends it again later if
    it never heard back, so the same person in the same visit is one lead.
    """
    v = serializer.validated_data
    ref = v.get("ref", "")
    since = timezone.now() - SAME_VISIT
    last10 = re.sub(r"\D", "", v["phone_number"])[-10:]
    with transaction.atomic():
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", [f"wa-form:{last10}"])
        recent = DemoRequest.objects.filter(
            channel=DemoRequest.Channel.WHATSAPP, created_at__gte=since
        )
        for lead in recent:
            if re.sub(r"\D", "", lead.phone_number)[-10:] == last10:
                return lead, None, False

        # triage_notes is ours to write here; the public form can't send it.
        lead = serializer.save(
            triage_notes="Filled in the form before WhatsApp opened." + (f" Ref {ref}" if ref else "")
        )
        tap = None
        if ref:
            tap = (
                WhatsAppTap.objects.filter(
                    ref=ref,
                    status=WhatsAppTap.Status.TAPPED,
                    demo_request=None,
                    created_at__gte=since,
                )
                .order_by("-created_at")
                .first()
            )
        if tap:
            tap.demo_request = lead
            tap.status = WhatsAppTap.Status.LEAD
            tap.chat_phone = lead.phone_number
            tap.save(update_fields=["demo_request", "status", "chat_phone", "updated_at"])
    return lead, tap, True


class DemoRequestViewSet(ModelViewSet):
    """Public-create + admin-read viewset for demo / sales leads."""

    queryset = DemoRequest.objects.all().order_by("-created_at")
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    lookup_field = "id"

    def get_serializer_class(self):
        if self.action == "create":
            return DemoRequestCreateSerializer
        return DemoRequestReadSerializer

    def get_permissions(self):
        # Anonymous users can POST a lead; everything else is MAIN_ADMIN only.
        if self.action == "create":
            return [AllowAny()]
        return [IsMainAdmin()]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if serializer.validated_data["channel"] == DemoRequest.Channel.WHATSAPP:
            lead, tap, is_new = _save_whatsapp_form(serializer)
            if is_new:
                threading.Thread(target=_notify_owner, args=(lead,), daemon=True).start()
                threading.Thread(target=push_to_sheet, args=(lead,), daemon=True).start()
                threading.Thread(target=push_to_siyper, args=(lead,), daemon=True).start()
                if tap:
                    threading.Thread(target=mark_tap_matched, args=(tap,), daemon=True).start()
            # Only the id: a repeat must not show the first lead's details.
            return Response({"id": str(lead.id)}, status=status.HTTP_201_CREATED)
        lead = serializer.save()
        # Send the alert in the background so a slow mail server never keeps
        # the visitor waiting on "Sending…" (the lead is already saved).
        threading.Thread(target=_notify_owner, args=(lead,), daemon=True).start()
        # Copy it into the "Skillship Leads" Google Sheet (permanent record).
        threading.Thread(target=push_to_sheet, args=(lead,), daemon=True).start()
        threading.Thread(target=push_to_siyper, args=(lead,), daemon=True).start()
        # Echo back the read shape (with id + created_at) so the frontend can
        # confirm receipt without an extra round-trip.
        return Response(
            DemoRequestReadSerializer(lead).data,
            status=status.HTTP_201_CREATED,
        )


class WhatsAppTapViewSet(ModelViewSet):
    """Taps on "Chat on WhatsApp" (public POST) and their triage (Main Admin).

    Endpoints (mounted under /api/v1/whatsapp-taps/):
        POST    /                 public. Logs one tap; answers {"id": ...}.
        GET     /                 MAIN_ADMIN. Newest first.
        PATCH   /{id}/            MAIN_ADMIN. status, chat_phone, notes.
        DELETE  /{id}/            MAIN_ADMIN. Test entries only.
        POST    /{id}/to-lead/    MAIN_ADMIN. The matched chat becomes a
                                  DemoRequest (channel "whatsapp") with this
                                  tap's click ID and keyword.
        POST    /add-chat/        MAIN_ADMIN. A chat that never touched the
                                  page (the WhatsApp button inside a Google
                                  ad, "Ref G-AD") becomes a DemoRequest.
    """

    queryset = WhatsAppTap.objects.all().order_by("-created_at")
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    lookup_field = "id"

    def get_serializer_class(self):
        if self.action == "create":
            return WhatsAppTapCreateSerializer
        if self.action == "to_lead":
            return WhatsAppTapToLeadSerializer
        if self.action == "add_chat":
            return WhatsAppChatToLeadSerializer
        return WhatsAppTapReadSerializer

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return [IsMainAdmin()]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tap = serializer.save()
        threading.Thread(target=push_tap_to_sheet, args=(tap,), daemon=True).start()
        return Response({"id": str(tap.id)}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="to-lead")
    def to_lead(self, request, id=None):  # noqa: A002 — DRF passes the lookup as `id`
        tap = self.get_object()
        if tap.demo_request_id:
            return Response(
                {"detail": "This tap already has a lead."}, status=status.HTTP_409_CONFLICT
            )
        data = self.get_serializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        with transaction.atomic():
            lead = DemoRequest.objects.create(
                channel=DemoRequest.Channel.WHATSAPP,
                principal_name=v["principalName"],
                phone_number=v["phoneNumber"],
                school_name=v["schoolName"],
                city=v["city"] or tap.city,
                role=v["role"],
                student_range=DemoRequest.StudentRange.NOT_ASKED,
                triage_notes=v["notes"],
                gclid=tap.gclid,
                gbraid=tap.gbraid,
                wbraid=tap.wbraid,
                utm_source=tap.utm_source,
                utm_medium=tap.utm_medium,
                utm_campaign=tap.utm_campaign,
                utm_term=tap.utm_term,
                utm_content=tap.utm_content,
                landing_page=tap.landing_page,
                landing_variant=tap.landing_variant,
            )
            tap.demo_request = lead
            tap.status = WhatsAppTap.Status.LEAD
            tap.chat_phone = v["phoneNumber"]
            tap.save(update_fields=["demo_request", "status", "chat_phone", "updated_at"])
        threading.Thread(target=push_to_sheet, args=(lead,), daemon=True).start()
        threading.Thread(target=push_to_siyper, args=(lead,), daemon=True).start()
        return Response(DemoRequestReadSerializer(lead).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["post"], url_path="add-chat")
    def add_chat(self, request):
        data = self.get_serializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        utm_source, utm_medium = WhatsAppChatToLeadSerializer.SOURCES[v["source"]]
        lead = DemoRequest.objects.create(
            channel=DemoRequest.Channel.WHATSAPP,
            principal_name=v["principalName"],
            phone_number=v["phoneNumber"],
            school_name=v["schoolName"],
            city=v["city"],
            role=v["role"],
            student_range=DemoRequest.StudentRange.NOT_ASKED,
            triage_notes=v["notes"],
            utm_source=utm_source,
            utm_medium=utm_medium,
            utm_content="whatsapp-ad-button" if v["source"] == "google-ad-button" else "",
        )
        threading.Thread(target=push_to_sheet, args=(lead,), daemon=True).start()
        threading.Thread(target=push_to_siyper, args=(lead,), daemon=True).start()
        return Response(DemoRequestReadSerializer(lead).data, status=status.HTTP_201_CREATED)
