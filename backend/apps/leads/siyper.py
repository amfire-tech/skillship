"""
File:    backend/apps/leads/siyper.py
Purpose: Copy each new demo request into Skillship's lead list on Siyper.
Owner:   Navanish

How it works:
  One HTTPS request per lead, from this server only. The secret is made in
  Siyper (Leads, Website leads) and kept in SIYPER_LEAD_SECRET. Empty (dev,
  CI, tests) means nothing is sent.

  Best-effort, like the sheet: `push_to_siyper` runs in a background thread
  and never raises into the request path. It tries 3 times. The lead's id goes
  along as `ref`, so sending a lead twice is harmless, and
  `manage.py sync_siyper_leads` can resend everything recent after an outage.

  Logs hold the lead id and the answer's status, never the lead.

Settings (environment):
  SIYPER_LEAD_SECRET   "slk_..." from Siyper
"""

from __future__ import annotations

import logging
import time

import httpx
from django.conf import settings

from .models import DemoRequest

logger = logging.getLogger(__name__)

URL = "https://siyper.com/api/lead-list/in"
TIMEOUT_SECONDS = 10
WAITS = (5, 30)
# A longer wait than this is left to sync_siyper_leads.
LONGEST_WAIT = 120

_CLICK_FIELDS = (
    "gclid",
    "gbraid",
    "wbraid",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
)


def is_configured() -> bool:
    return bool((getattr(settings, "SIYPER_LEAD_SECRET", "") or "").strip())


def _message(lead: DemoRequest) -> str:
    """What the caller should know, one short line each."""
    booked = ""
    if lead.preferred_date:
        booked = f"{lead.preferred_date:%d %b} {lead.get_preferred_time_slot_display()}".strip()
    lines = [
        ("Came by", "WhatsApp" if lead.channel == DemoRequest.Channel.WHATSAPP else ""),
        ("Searched", lead.utm_term),
        ("Ready?", lead.intent),
        ("Asked for", booked),
        ("Board", lead.school_board),
        ("Notes", lead.triage_notes),
    ]
    return "\n".join(f"{label}: {value}" for label, value in lines if value)[:4000]


def payload(lead: DemoRequest) -> dict:
    """One lead as Siyper takes it. The keys of `details` are its field names."""
    role = lead.role_other or (lead.get_role_display() if lead.role else "")
    not_asked = lead.student_range == DemoRequest.StudentRange.NOT_ASKED
    body = {
        "ref": str(lead.id),
        "name": lead.principal_name,
        "phone": lead.phone_number,
        "email": lead.email_address,
        "message": _message(lead),
        "details": {
            "Designation": role,
            "School": lead.school_name,
            "Place": lead.city,
            "Strength": "" if not_asked else lead.get_student_range_display(),
        },
        **{name: getattr(lead, name) for name in _CLICK_FIELDS},
    }
    if lead.created_at:
        body["at"] = lead.created_at.isoformat()
    return body


def send(lead: DemoRequest, waits: tuple[int, ...] = WAITS) -> bool:
    """True once Siyper has the lead."""
    headers = {"Authorization": f"Bearer {settings.SIYPER_LEAD_SECRET.strip()}"}
    body = payload(lead)
    status: int | str = "no answer"
    for attempt in range(len(waits) + 1):
        wait = waits[attempt] if attempt < len(waits) else 0
        try:
            response = httpx.post(URL, json=body, headers=headers, timeout=TIMEOUT_SECONDS)
            status = response.status_code
            if status == httpx.codes.OK:
                return True
            if status != httpx.codes.TOO_MANY_REQUESTS and status < 500:
                break
            asked = response.headers.get("retry-after", "")
            wait = max(wait, int(asked) if asked.isdigit() else 0)
            if wait > LONGEST_WAIT:
                break
        except httpx.HTTPError:
            status = "no answer"
        if attempt < len(waits):
            time.sleep(wait)
    logger.error("Lead not sent to Siyper: id=%s status=%s", lead.id, status)
    return False


def push_to_siyper(lead: DemoRequest) -> None:
    """Send one new lead. Never raises; silent when not configured."""
    if not is_configured():
        return
    try:
        send(lead)
    except Exception as exc:  # noqa: BLE001 — best-effort copy; sync_siyper_leads repairs gaps
        logger.error("Lead not sent to Siyper: id=%s error=%s", lead.id, type(exc).__name__)
