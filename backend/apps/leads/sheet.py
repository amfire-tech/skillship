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

from .models import DemoRequest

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


def _source(lead: DemoRequest) -> str:
    if lead.gclid or lead.gbraid or lead.wbraid:
        return "Google Ads"
    if lead.utm_source:
        return f"{lead.utm_source} / {lead.utm_medium or '-'}"
    return "Website"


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
        "",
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
