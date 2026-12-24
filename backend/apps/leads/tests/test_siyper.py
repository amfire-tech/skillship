"""
File:    backend/apps/leads/tests/test_siyper.py
Purpose: Tests for copying leads to Siyper (apps/leads/siyper.py).
Owner:   Navanish

No database and no network: leads are unsaved and every request is mocked.
"""

from __future__ import annotations

import logging
import uuid
from datetime import date, datetime, UTC
from unittest import mock

import httpx
import pytest

from apps.leads import siyper
from apps.leads.models import DemoRequest

ID = "11111111-2222-3333-4444-555555555555"


def _lead(**extra) -> DemoRequest:
    values = {
        "id": uuid.UUID(ID),
        "school_name": "Test School",
        "principal_name": "Test Lead",
        "city": "Pune",
        "student_range": "not-asked",
        "phone_number": "+919000000001",
        "role": "principal",
        "created_at": datetime(2026, 12, 17, 12, 0, tzinfo=UTC),
    }
    return DemoRequest(**{**values, **extra})


def _answer(status: int, headers: dict | None = None) -> httpx.Response:
    return httpx.Response(status, headers=headers or {}, json={})


@pytest.fixture
def sleep():
    with mock.patch("apps.leads.siyper.time.sleep") as sleep:
        yield sleep


@pytest.fixture
def post(settings, sleep):
    settings.SIYPER_LEAD_SECRET = "slk_test"
    with mock.patch("apps.leads.siyper.httpx.post", return_value=_answer(200)) as post:
        yield post


def test_payload():
    body = siyper.payload(
        _lead(
            gclid="g-1",
            utm_campaign="Labs",
            utm_term="robotics lab for school",
            student_range="501-1000",
            channel="whatsapp",
            preferred_date=date(2026, 12, 29),
            preferred_time_slot="10:30",
        )
    )
    assert body["ref"] == ID
    assert body["at"] == "2026-12-17T12:00:00+00:00"
    assert body["details"] == {
        "Designation": "Principal",
        "School": "Test School",
        "Place": "Pune",
        "Strength": "501 to 1000 students",
    }
    assert (body["gclid"], body["utm_campaign"]) == ("g-1", "Labs")
    assert body["message"] == (
        "Came by: WhatsApp\nSearched: robotics lab for school\nAsked for: 29 Dec 10:30 AM"
    )


def test_payload_with_little():
    body = siyper.payload(_lead(role="other", role_other="Lab head"))
    assert body["message"] == ""
    assert body["details"]["Designation"] == "Lab head"
    assert body["details"]["Strength"] == ""


def test_not_configured_sends_nothing(post, settings):
    settings.SIYPER_LEAD_SECRET = ""
    siyper.push_to_siyper(_lead())
    post.assert_not_called()


def test_sends_once_with_the_secret(post):
    siyper.push_to_siyper(_lead())
    assert post.call_count == 1
    assert post.call_args.args == (siyper.URL,)
    assert post.call_args.kwargs["headers"]["Authorization"] == "Bearer slk_test"


@pytest.mark.parametrize("status", [400, 401, 402, 404])
def test_a_refusal_is_not_repeated(post, status):
    post.return_value = _answer(status)
    assert siyper.send(_lead()) is False
    assert post.call_count == 1


def test_tries_again_when_siyper_is_down(post, sleep):
    post.side_effect = [httpx.ConnectError("down"), _answer(500), _answer(200)]
    assert siyper.send(_lead()) is True
    assert [c.args[0] for c in sleep.call_args_list] == [5, 30]


def test_waits_as_long_as_asked_but_not_for_hours(post, sleep):
    post.side_effect = [_answer(429, {"retry-after": "60"}), _answer(200)]
    assert siyper.send(_lead()) is True
    sleep.assert_called_once_with(60)
    post.side_effect = [_answer(429, {"retry-after": "3600"})]
    assert siyper.send(_lead()) is False


def test_never_raises_and_logs_no_details(post, caplog):
    post.side_effect = ValueError("+919000000001")
    with caplog.at_level(logging.INFO):
        siyper.push_to_siyper(_lead())
        post.side_effect = None
        post.return_value = _answer(401)
        siyper.push_to_siyper(_lead())
    assert caplog.text.count(ID) == 2
    for private in ("9000000001", "Test Lead", "slk_test"):
        assert private not in caplog.text
