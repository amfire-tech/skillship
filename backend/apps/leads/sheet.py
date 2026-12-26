"""
File:    backend/apps/leads/sheet.py
Purpose: Copy each new demo request into the "Skillship Leads" Google Sheet.
Owner:   Navanish

How it works:
  The sheet belongs to Skillship's Google account. A Google Cloud service
  account (a robot identity, no password) is shared on it as an editor. The
  backend signs a short JWT with the service account's private key, swaps it
  for an access token, and appends one row per lead through the Sheets API.
  No third party sees the leads, and no browser script needs approving.

  Rows are only ever appended: deleting a lead in the CRM leaves its row, so
  the sheet is a permanent record. Values go in as RAW, so a name that starts
  with "=" stays text and never runs as a formula.

  Best-effort, like the owner email: `push_to_sheet` runs in a background
  thread and never raises into the request path. With LEADS_SHEET_ID or
  LEADS_SHEET_SA_JSON empty (dev, CI, tests) nothing is sent.
  `manage.py sync_leads_sheet` writes the header row and copies any lead the
  sheet is missing (first run, or after a Google outage).

Settings (environment):
  LEADS_SHEET_ID        the spreadsheet id from its URL
  LEADS_SHEET_SA_JSON   the service account key file, as base64 (one line, so
                        it fits in .env.prod) or as the raw JSON
"""

from __future__ import annotations

import base64
import json
import logging
import threading
import time
from datetime import timedelta, timezone

import httpx
import jwt
from django.conf import settings

from .models import DemoRequest, WhatsAppTap

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 20
SCOPE = "https://www.googleapis.com/auth/spreadsheets"
API = "https://sheets.googleapis.com/v4/spreadsheets"
IST = timezone(timedelta(hours=5, minutes=30))

# Column order of the sheet. "Lead ID" (column O) is how the sync command
# knows which leads are already there; keep it in place.
HEADERS = [
    "Received (IST)",
    "Name",
    "Role",
    "School",
    "City",
    "Phone",
    "Ready?",
    "Source",
    "Keyword",
    "Campaign",
    "Landing page",
    "Students",
    "Board",
    "Email",
    "Lead ID",
    "Call status",
    "Notes",
]
ID_COLUMN = "O"
LAST_COLUMN = "Q"

_token_lock = threading.Lock()
_token: dict = {"value": "", "expires": 0.0}


class SheetNotConfiguredError(RuntimeError):
    """LEADS_SHEET_ID or LEADS_SHEET_SA_JSON is not set."""


# ── Credentials ──────────────────────────────────────────────────────────────


def _sheet_id() -> str:
    return getattr(settings, "LEADS_SHEET_ID", "") or ""


def _service_account() -> dict:
    raw = (getattr(settings, "LEADS_SHEET_SA_JSON", "") or "").strip()
    if not raw.startswith("{"):
        raw = base64.b64decode(raw).decode("utf-8")
    return json.loads(raw)


def is_configured() -> bool:
    return bool(_sheet_id() and (getattr(settings, "LEADS_SHEET_SA_JSON", "") or "").strip())


def _access_token() -> str:
    """A Google access token for the service account, cached until near expiry."""
    with _token_lock:
        now = time.time()
        if _token["value"] and _token["expires"] - 60 > now:
            return _token["value"]
        sa = _service_account()
        token_uri = sa.get("token_uri", "https://oauth2.googleapis.com/token")
        assertion = jwt.encode(
            {
                "iss": sa["client_email"],
                "scope": SCOPE,
                "aud": token_uri,
                "iat": int(now),
                "exp": int(now) + 3600,
            },
            sa["private_key"],
            algorithm="RS256",
            headers={"kid": sa.get("private_key_id", "")},
        )
        response = httpx.post(
            token_uri,
            data={
                "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                "assertion": assertion,
            },
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        body = response.json()
        _token["value"] = body["access_token"]
        _token["expires"] = now + int(body.get("expires_in", 3600))
        return _token["value"]


def _call(method: str, path: str, **kwargs) -> dict:
    if not is_configured():
        raise SheetNotConfiguredError("LEADS_SHEET_ID / LEADS_SHEET_SA_JSON not set")
    response = httpx.request(
        method,
        f"{API}/{_sheet_id()}{path}",
        headers={"Authorization": f"Bearer {_access_token()}"},
        timeout=TIMEOUT_SECONDS,
        **kwargs,
    )
    response.raise_for_status()
    return response.json() if response.content else {}


# ── Rows ─────────────────────────────────────────────────────────────────────


_CHANNEL_LABEL = {
    DemoRequest.Channel.CALLBACK: "call-back form",
    DemoRequest.Channel.WHATSAPP: "WhatsApp",
}


def _source(lead: DemoRequest) -> str:
    # A chat from the WhatsApp button inside a Google ad has no click ID.
    if lead.gclid or lead.gbraid or lead.wbraid or (lead.utm_source, lead.utm_medium) == ("google", "cpc"):
        base = "Google Ads"
    elif lead.utm_source:
        base = f"{lead.utm_source} / {lead.utm_medium or '-'}"
    else:
        base = "Website"
    how = _CHANNEL_LABEL.get(lead.channel)
    return f"{base} · {how}" if how else base


def sheet_row(lead: DemoRequest) -> list[str]:
    """One lead as a sheet row, in HEADERS order."""
    role = lead.get_role_display() if lead.role else ""
    if lead.role_other:
        role = f"{role} ({lead.role_other})" if role else lead.role_other
    students = "" if lead.student_range == "not-asked" else lead.get_student_range_display()
    received = (
        lead.created_at.astimezone(IST).strftime("%d %b %Y, %H:%M") if lead.created_at else ""
    )
    return [
        received,
        lead.principal_name,
        role,
        lead.school_name,
        lead.city,
        lead.phone_number,
        lead.intent,
        _source(lead),
        lead.utm_term,
        lead.utm_campaign,
        lead.landing_page,
        students,
        lead.school_board,
        lead.email_address,
        str(lead.id),
        "New",
        lead.triage_notes if lead.channel == DemoRequest.Channel.WHATSAPP else "",
    ]


def append_rows(rows: list[list[str]]) -> None:
    if not rows:
        return
    _call(
        "POST",
        f"/values/A1:{LAST_COLUMN}1:append",
        params={"valueInputOption": "RAW", "insertDataOption": "INSERT_ROWS"},
        json={"values": rows},
    )


def ensure_headers() -> bool:
    """Write the header row if row 1 is empty. True if it wrote them."""
    first = _call("GET", f"/values/A1:{LAST_COLUMN}1").get("values", [])
    if first and any(str(cell).strip() for cell in first[0]):
        return False
    _call(
        "PUT",
        f"/values/A1:{LAST_COLUMN}1",
        params={"valueInputOption": "RAW"},
        json={"values": [HEADERS]},
    )
    return True


def existing_ids() -> set[str]:
    values = _call("GET", f"/values/{ID_COLUMN}2:{ID_COLUMN}").get("values", [])
    return {str(row[0]).strip() for row in values if row and str(row[0]).strip()}


def push_to_sheet(lead: DemoRequest) -> None:
    """Append one new lead. Never raises; silent when not configured."""
    if not is_configured():
        return
    try:
        append_rows([sheet_row(lead)])
    except Exception as exc:  # noqa: BLE001 — best-effort copy; sync_leads_sheet repairs gaps
        logger.warning("Sheet push failed for lead %s: %s", lead.id, exc)


# ── WhatsApp taps tab ────────────────────────────────────────────────────────
# A second tab in the same spreadsheet. One row per tap on "Chat on WhatsApp".
# When a chat arrives on WhatsApp, the team finds the tap a minute or two
# before it, fills "Chat from (phone)" and "Matched?", and makes the lead in
# the CRM (WhatsApp taps → "Make lead"), which adds it to the first tab.

TAP_TAB = "WhatsApp taps"
TAP_HEADERS = [
    "Tapped (IST)",
    "Source",
    "Keyword",
    "Match type",
    "Ad group ID",
    "Ad ID",
    "City",
    "Device",
    "Button",
    "Ref",
    "Page",
    "Click ID",
    "Tap ID",
    "Chat from (phone)",
    "Matched?",
    "Notes",
]
TAP_LAST_COLUMN = "P"
# "Matched?" for a new tap. mark_tap_matched replaces it once we have a number.
TAPPED_ONLY = "Tapped only, no form"
_tab_ready = {"value": False}


def tap_row(tap: WhatsAppTap) -> list[str]:
    tapped = tap.created_at.astimezone(IST).strftime("%d %b %Y, %H:%M:%S") if tap.created_at else ""
    if tap.from_google:
        source = "Google Ads"
    elif tap.utm_source:
        source = f"{tap.utm_source} / {tap.utm_medium or '-'}"
    else:
        source = "Website"
    return [
        tapped,
        source,
        tap.utm_term,
        tap.match_type,
        tap.ad_group_id,
        tap.utm_content,
        tap.city or (f"loc {tap.location_id}" if tap.location_id else ""),
        tap.device,
        tap.button,
        tap.ref,
        tap.landing_variant,
        tap.gclid or tap.gbraid or tap.wbraid,
        str(tap.id),
        "",
        TAPPED_ONLY,
        "",
    ]


def _quoted(tab: str) -> str:
    return "'" + tab.replace("'", "''") + "'"


def ensure_tap_tab() -> None:
    """Create the "WhatsApp taps" tab with its header row, once."""
    if _tab_ready["value"]:
        return
    meta = _call("GET", "", params={"fields": "sheets.properties.title"})
    titles = {s["properties"]["title"] for s in meta.get("sheets", [])}
    if TAP_TAB not in titles:
        _call(
            "POST",
            ":batchUpdate",
            json={"requests": [{"addSheet": {"properties": {"title": TAP_TAB}}}]},
        )
    rng = f"{_quoted(TAP_TAB)}!A1:{TAP_LAST_COLUMN}1"
    first = _call("GET", f"/values/{rng}").get("values", [])
    if not (first and any(str(c).strip() for c in first[0])):
        _call("PUT", f"/values/{rng}", params={"valueInputOption": "RAW"}, json={"values": [TAP_HEADERS]})
    _tab_ready["value"] = True


def push_tap_to_sheet(tap: WhatsAppTap) -> None:
    """Append one tap to the "WhatsApp taps" tab. Never raises."""
    if not is_configured():
        return
    try:
        ensure_tap_tab()
        _call(
            "POST",
            f"/values/{_quoted(TAP_TAB)}!A1:{TAP_LAST_COLUMN}1:append",
            params={"valueInputOption": "RAW", "insertDataOption": "INSERT_ROWS"},
            json={"values": [tap_row(tap)]},
        )
    except Exception as exc:  # noqa: BLE001 — best-effort copy, the CRM row is the record
        _tab_ready["value"] = False
        logger.warning("Sheet push failed for WhatsApp tap %s: %s", tap.id, exc)


# The tap's own row is added in the background, so a form filled in quickly can
# get here first. Look again after these waits (seconds) before giving up.
MATCH_WAITS = (0, 3, 7, 15)


def mark_tap_matched(tap: WhatsAppTap) -> None:
    """Fill "Chat from (phone)" and "Matched?" on the tap's row. Never raises.

    Call it from a background thread: it can wait up to 25 seconds.
    """
    if not is_configured():
        return
    try:
        row = None
        for wait in MATCH_WAITS:
            time.sleep(wait)
            ids = _call("GET", f"/values/{_quoted(TAP_TAB)}!M2:M").get("values", [])
            row = next((n for n, cell in enumerate(ids, start=2) if cell and cell[0] == str(tap.id)), None)
            if row is not None:
                break
        if row is None:
            logger.warning("No sheet row found for WhatsApp tap %s", tap.id)
            return
        _call(
            "PUT",
            f"/values/{_quoted(TAP_TAB)}!N{row}:O{row}",
            params={"valueInputOption": "RAW"},
            json={"values": [[tap.chat_phone, "Yes, automatic"]]},
        )
    except Exception as exc:  # noqa: BLE001 — best-effort copy, the CRM row is the record
        logger.warning("Sheet match failed for WhatsApp tap %s: %s", tap.id, exc)
