"""
File:    backend/apps/leads/tests/test_sheet.py
Purpose: Tests for copying leads into the Google Sheet (apps/leads/sheet.py).
Owner:   Navanish

No database and no network: leads are unsaved model instances and every
Google call is mocked. The token test signs with a throwaway RSA key and
checks the JWT the way Google would.
"""

from __future__ import annotations

import base64
import json
import uuid
from datetime import datetime, UTC
from unittest import mock

import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

from apps.leads import sheet
from apps.leads.models import DemoRequest


def _lead(**extra) -> DemoRequest:
    return DemoRequest(
        id=uuid.UUID("11111111-2222-3333-4444-555555555555"),
        school_name="Test School",
        principal_name="Test Lead",
        city="Pune",
        student_range="not-asked",
        phone_number="+919000000001",
        role="principal",
        created_at=datetime(2026, 12, 17, 12, 0, tzinfo=UTC),
        **extra,
    )


@pytest.fixture(autouse=True)
def _fresh_token():
    sheet._token.update(value="", expires=0.0)
    yield
    sheet._token.update(value="", expires=0.0)


@pytest.fixture
def rsa_key():
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


@pytest.fixture
def configured(settings, rsa_key):
    pem = rsa_key.private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
    ).decode()
    key_file = {
        "type": "service_account",
        "client_email": "leads-sheet@test-project.iam.gserviceaccount.com",
        "private_key_id": "kid-1",
        "private_key": pem,
        "token_uri": "https://oauth2.googleapis.com/token",
    }
    settings.LEADS_SHEET_ID = "sheet-123"
    settings.LEADS_SHEET_SA_JSON = base64.b64encode(json.dumps(key_file).encode()).decode()
    return key_file


def _response(body: dict) -> mock.Mock:
    response = mock.Mock()
    response.json.return_value = body
    response.content = json.dumps(body).encode()
    response.raise_for_status.return_value = None
    return response


class TestSheetRow:
    def test_columns_match_headers(self):
        row = sheet.sheet_row(_lead())
        assert len(row) == len(sheet.HEADERS)
        assert row[sheet.HEADERS.index("Lead ID")] == "11111111-2222-3333-4444-555555555555"
        assert row[sheet.HEADERS.index("Call status")] == "New"

    def test_time_is_ist(self):
        assert sheet.sheet_row(_lead())[0] == "17 Dec 2026, 17:30"

    def test_google_ads_lead(self):
        row = sheet.sheet_row(_lead(gclid="abc", utm_term="robotics lab for school"))
        assert row[sheet.HEADERS.index("Source")] == "Google Ads"
        assert row[sheet.HEADERS.index("Keyword")] == "robotics lab for school"
        assert row[sheet.HEADERS.index("Students")] == ""

    def test_website_lead(self):
        assert sheet.sheet_row(_lead())[sheet.HEADERS.index("Source")] == "Website"


class TestPush:
    def test_not_configured_sends_nothing(self, settings):
        settings.LEADS_SHEET_ID = ""
        settings.LEADS_SHEET_SA_JSON = ""
        with mock.patch("apps.leads.sheet.httpx") as http:
            sheet.push_to_sheet(_lead())
        http.post.assert_not_called()
        http.request.assert_not_called()

    def test_google_down_never_raises(self, configured):
        with mock.patch("apps.leads.sheet.httpx.post", side_effect=Exception("down")):
            sheet.push_to_sheet(_lead())

    def test_signs_in_and_appends_raw(self, configured, rsa_key):
        with (
            mock.patch(
                "apps.leads.sheet.httpx.post",
                return_value=_response({"access_token": "tok", "expires_in": 3600}),
            ) as post,
            mock.patch("apps.leads.sheet.httpx.request", return_value=_response({})) as request,
        ):
            sheet.push_to_sheet(_lead())

        # The JWT is what Google expects from a service account.
        assertion = post.call_args.kwargs["data"]["assertion"]
        claims = jwt.decode(
            assertion,
            rsa_key.public_key(),
            algorithms=["RS256"],
            audience="https://oauth2.googleapis.com/token",
        )
        assert claims["iss"] == configured["client_email"]
        assert claims["scope"] == sheet.SCOPE
        assert jwt.get_unverified_header(assertion)["kid"] == "kid-1"

        method, url = request.call_args.args
        assert method == "POST"
        assert url.endswith("/sheet-123/values/A1:Q1:append")
        assert request.call_args.kwargs["params"]["valueInputOption"] == "RAW"
        assert request.call_args.kwargs["headers"]["Authorization"] == "Bearer tok"
        assert request.call_args.kwargs["json"]["values"][0][1] == "Test Lead"

    def test_token_is_reused(self, configured):
        with (
            mock.patch(
                "apps.leads.sheet.httpx.post",
                return_value=_response({"access_token": "tok", "expires_in": 3600}),
            ) as post,
            mock.patch("apps.leads.sheet.httpx.request", return_value=_response({})),
        ):
            sheet.push_to_sheet(_lead())
            sheet.push_to_sheet(_lead())
        assert post.call_count == 1


class TestHeaders:
    def test_writes_headers_when_row_one_empty(self, configured):
        with (
            mock.patch(
                "apps.leads.sheet.httpx.post", return_value=_response({"access_token": "tok"})
            ),
            mock.patch(
                "apps.leads.sheet.httpx.request", side_effect=[_response({}), _response({})]
            ) as request,
        ):
            assert sheet.ensure_headers() is True
        assert request.call_args.args[0] == "PUT"
        assert request.call_args.kwargs["json"]["values"] == [sheet.HEADERS]

    def test_keeps_existing_headers(self, configured):
        with (
            mock.patch(
                "apps.leads.sheet.httpx.post", return_value=_response({"access_token": "tok"})
            ),
            mock.patch(
                "apps.leads.sheet.httpx.request",
                return_value=_response({"values": [sheet.HEADERS]}),
            ) as request,
        ):
            assert sheet.ensure_headers() is False
        assert request.call_count == 1


# ── Channels and the WhatsApp taps tab ───────────────────────────────────────


def test_source_names_the_channel():
    assert sheet._source(_lead(gclid="g", channel="whatsapp")) == "Google Ads · WhatsApp"
    assert sheet._source(_lead(gclid="g", channel="callback")) == "Google Ads · call-back form"
    assert sheet._source(_lead(gclid="g")) == "Google Ads"


def test_tap_row_matches_headers():
    from apps.leads.models import WhatsAppTap

    tap = WhatsAppTap(
        id=uuid.UUID("99999999-2222-3333-4444-555555555555"),
        gclid="g-1",
        utm_term="robotics lab for school",
        city="Pune",
        device="m",
        button="hero",
        ref="G-AB12",
        landing_variant="lab",
        created_at=datetime(2026, 12, 21, 6, 0, tzinfo=UTC),
    )
    row = sheet.tap_row(tap)
    assert len(row) == len(sheet.TAP_HEADERS)
    assert row[0] == "21 Dec 2026, 11:30:00"
    assert row[1] == "Google Ads"
    assert row[2] == "robotics lab for school"
    assert row[11] == "g-1"
    assert row[12] == str(tap.id)
    assert row[sheet.TAP_HEADERS.index("Matched?")] == "Tapped only, no form"


def test_push_tap_is_silent_when_not_configured(settings):
    from apps.leads.models import WhatsAppTap

    settings.LEADS_SHEET_ID = ""
    with mock.patch.object(sheet, "_call") as call:
        sheet.push_tap_to_sheet(WhatsAppTap())
    call.assert_not_called()
