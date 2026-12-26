"""
File:    backend/apps/leads/tests/test_chat_webhook.py
Purpose: Tests for incoming WhatsApp chats becoming leads by themselves.
Owner:   Navanish
"""

from __future__ import annotations

import hashlib
import hmac
import json
from datetime import UTC, datetime, timedelta
from unittest import mock

import pytest
from django.utils import timezone

from apps.leads import sheet
from apps.leads.chat_webhook import signature_ok
from apps.leads.models import DemoRequest, WhatsAppTap

URL = "/api/v1/whatsapp-chats/google/"
SECRET = "test-secret"


def _payload(phone="919000000001", text="Hi Skillship", name="Test Lead", at=None, **top) -> dict:
    at = at or datetime.now(UTC)
    return {
        "version": "1.0",
        "type": "message_received",
        "data": {
            "customer": {"id": "cust-1", "channel_phone_number": phone, "traits": {"name": name}},
            "message": {
                "id": "msg-1",
                "chat_message_type": "CustomerMessage",
                "received_at_utc": at.replace(tzinfo=None).isoformat(),
                "message_content_type": "Text",
                "message": text,
            },
        },
        **top,
    }


def _sign(body: bytes, secret=SECRET) -> str:
    return "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


@pytest.fixture
def send(api_client, settings):
    settings.WHATSAPP_CHATS_SECRET = SECRET

    def _send(payload, url=URL, signature=None):
        body = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
        return api_client.post(
            url,
            data=body,
            content_type="application/json",
            HTTP_INTERAKT_SIGNATURE=_sign(body) if signature is None else signature,
        )

    return _send


def _tap(minutes_ago=2, **extra) -> WhatsAppTap:
    tap = WhatsAppTap.objects.create(
        **{"ref": "G-4K7Q", "gclid": "g-1", "utm_source": "google", "utm_medium": "cpc",
           "utm_term": "robotics lab for school", "city": "Pune", **extra}
    )
    WhatsAppTap.objects.filter(id=tap.id).update(created_at=timezone.now() - timedelta(minutes=minutes_ago))
    return tap


@pytest.mark.django_db
class TestAccess:
    def test_off_without_a_secret(self, send, settings):
        settings.WHATSAPP_CHATS_SECRET = ""
        assert send(_payload()).status_code == 404

    def test_wrong_or_missing_signature_saves_nothing(self, send):
        assert send(_payload(), signature="sha256=bad").status_code == 403
        assert send(_payload(), signature="").status_code == 403
        assert send(_payload(), signature="sha256=é").status_code == 403
        assert DemoRequest.objects.count() == 0

    def test_unknown_source(self, send):
        assert send(_payload(), url="/api/v1/whatsapp-chats/unknown/").status_code == 404

    def test_signature_over_compact_json_is_accepted(self):
        body = json.dumps({"a": 1, "b": "ü"}, indent=2).encode()
        compact = json.dumps({"a": 1, "b": "ü"}, separators=(",", ":"), ensure_ascii=False).encode()
        assert signature_ok(body, _sign(compact), SECRET)
        assert not signature_ok(body, _sign(compact, "other"), SECRET)


@pytest.mark.django_db
class TestChatBecomesLead:
    def test_chat_without_ref_or_tap_is_still_a_google_lead(self, send):
        response = send(_payload(text="price?"))
        assert response.status_code == 200
        assert response.data == {"saved": True}
        lead = DemoRequest.objects.get()
        assert lead.channel == "whatsapp"
        assert lead.phone_number == "+919000000001"
        assert lead.principal_name == "Test Lead"
        assert "price?" in lead.triage_notes
        assert sheet._source(lead) == "Google Ads · WhatsApp"

    def test_deleted_ref_is_matched_by_time(self, send):
        tap = _tap()
        send(_payload(text="Hello"))
        lead = DemoRequest.objects.get()
        assert (lead.gclid, lead.utm_term, lead.city) == ("g-1", "robotics lab for school", "Pune")
        tap.refresh_from_db()
        assert (tap.status, tap.chat_phone, tap.demo_request_id) == ("LEAD", "+919000000001", lead.id)

    def test_ref_picks_the_right_tap_among_several(self, send):
        _tap(ref="G-AAAA", gclid="other")
        _tap(ref="G-BBBB", gclid="mine", minutes_ago=60)
        send(_payload(text="Hi\n\nRef G-BBBB"))
        assert DemoRequest.objects.get().gclid == "mine"

    def test_never_guesses_between_two_visitors(self, send):
        _tap(ref="G-AAAA")
        _tap(ref="G-BBBB")
        send(_payload(text="Hello"))
        lead = DemoRequest.objects.get()
        assert lead.gclid == ""
        assert sheet._source(lead) == "Google Ads · WhatsApp"
        assert WhatsAppTap.objects.filter(status="TAPPED").count() == 2

    def test_same_visitor_tapping_twice_is_matched(self, send):
        _tap(minutes_ago=3)
        _tap(minutes_ago=1)
        send(_payload(text="Hello"))
        assert DemoRequest.objects.get().gclid == "g-1"

    def test_old_tap_is_not_matched_by_time(self, send):
        _tap(minutes_ago=40)
        send(_payload(text="Hello"))
        assert DemoRequest.objects.get().gclid == ""

    def test_one_lead_per_person(self, send):
        assert send(_payload()).data == {"saved": True}
        assert send(_payload(text="second message")).data == {"saved": False}
        assert DemoRequest.objects.count() == 1

    def test_number_already_typed_in_by_the_team(self, send):
        DemoRequest.objects.create(
            channel="whatsapp", principal_name="Test Lead", phone_number="90000 00001", student_range="not-asked"
        )
        assert send(_payload()).data == {"saved": False}

    def test_hidden_number_is_counted_once(self, send):
        send(_payload(phone=None))
        send(_payload(phone=None))
        assert DemoRequest.objects.get().phone_number == "Hidden by WhatsApp"

    def test_media_message_and_missing_name(self, send):
        payload = _payload(text=None, name=None)
        assert send(payload).data == {"saved": True}
        lead = DemoRequest.objects.get()
        assert lead.principal_name == "WhatsApp chat"
        assert "(no text)" in lead.triage_notes

    @pytest.mark.parametrize(
        "payload", [{"type": "message_api_sent", "data": {}}, {"type": "message_received"}, [1], b"not json"]
    )
    def test_other_events_answer_200_and_save_nothing(self, send, payload):
        response = send(payload)
        assert response.status_code == 200
        assert DemoRequest.objects.count() == 0


class TestSheetMatch:
    def test_fills_phone_and_matched_on_the_tap_row(self, settings):
        settings.LEADS_SHEET_ID = "s"
        settings.LEADS_SHEET_SA_JSON = "{}"
        tap = WhatsAppTap(chat_phone="+919000000001")
        with mock.patch.object(sheet, "_call", return_value={"values": [["x"], [], [str(tap.id)]]}) as call:
            sheet.mark_tap_matched(tap)
        method, path = call.call_args.args
        assert method == "PUT"
        assert path.endswith("!N4:O4")
        assert call.call_args.kwargs["json"] == {"values": [["+919000000001", "Yes, automatic"]]}

    def test_waits_for_a_tap_row_that_is_not_there_yet(self, settings):
        settings.LEADS_SHEET_ID = "s"
        settings.LEADS_SHEET_SA_JSON = "{}"
        tap = WhatsAppTap(chat_phone="+919000000001")
        answers = [{"values": [["x"]]}, {"values": [["x"], [str(tap.id)]]}, {}]
        with (
            mock.patch.object(sheet.time, "sleep") as sleep,
            mock.patch.object(sheet, "_call", side_effect=answers) as call,
        ):
            sheet.mark_tap_matched(tap)
        assert [c.args[0] for c in sleep.call_args_list] == [0, 3]
        assert call.call_args.args[0] == "PUT"
        assert call.call_args.args[1].endswith("!N3:O3")

    def test_gives_up_when_the_tap_row_never_comes(self, settings):
        settings.LEADS_SHEET_ID = "s"
        settings.LEADS_SHEET_SA_JSON = "{}"
        with (
            mock.patch.object(sheet.time, "sleep"),
            mock.patch.object(sheet, "_call", return_value={"values": [["x"]]}) as call,
        ):
            sheet.mark_tap_matched(WhatsAppTap())
        assert all(c.args[0] == "GET" for c in call.call_args_list)
        assert call.call_count == len(sheet.MATCH_WAITS)

    def test_first_message_goes_in_the_notes_column(self):
        lead = DemoRequest(channel="whatsapp", triage_notes="First message: Hi", student_range="not-asked")
        assert sheet.sheet_row(lead)[sheet.HEADERS.index("Notes")] == "First message: Hi"
