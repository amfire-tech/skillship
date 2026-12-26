"""
File:    backend/apps/leads/tests/test_whatsapp_form.py
Purpose: Tests for the landing page's "before WhatsApp" form: name, mobile and
         school become a lead, linked to the tap on the button.
Owner:   Navanish
"""

from __future__ import annotations

import pytest
from rest_framework.test import APIClient

from apps.leads.models import DemoRequest, WhatsAppTap
from apps.leads.sheet import _source, sheet_row

URL = "/api/v1/demo-requests/"


def _payload(**overrides) -> dict:
    payload = {
        "channel": "whatsapp",
        "ref": "G-4K7Q",
        "principalName": "Test Lead",
        "phoneNumber": "+919000000001",
        "schoolName": "Test School",
        "city": "Agra",
        "studentRange": "not-asked",
        "gclid": "test-gclid",
        "utmTerm": "robotics lab for school",
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
class TestWhatsAppForm:
    def test_saves_a_lead_with_its_source(self, api_client: APIClient):
        response = api_client.post(URL, _payload(), format="json")
        assert response.status_code == 201, response.content
        assert set(response.data) == {"id"}
        lead = DemoRequest.objects.get()
        assert lead.channel == "whatsapp"
        assert (lead.principal_name, lead.school_name) == ("Test Lead", "Test School")
        assert lead.gclid == "test-gclid"
        assert "Ref G-4K7Q" in lead.triage_notes
        assert _source(lead) == "Google Ads · WhatsApp"
        assert "Ref G-4K7Q" in sheet_row(lead)[-1]

    def test_links_the_newest_tap_with_that_ref(self, api_client: APIClient):
        WhatsAppTap.objects.create(ref="G-4K7Q", button="top_bar")
        newest = WhatsAppTap.objects.create(ref="G-4K7Q", button="hero")
        other = WhatsAppTap.objects.create(ref="G-ZZZZ", button="hero")
        api_client.post(URL, _payload(), format="json")
        newest.refresh_from_db()
        other.refresh_from_db()
        assert newest.demo_request == DemoRequest.objects.get()
        assert newest.status == WhatsAppTap.Status.LEAD
        assert newest.chat_phone == "+919000000001"
        assert other.status == WhatsAppTap.Status.TAPPED

    def test_sending_twice_makes_one_lead(self, api_client: APIClient):
        first = api_client.post(URL, _payload(), format="json")
        again = api_client.post(URL, _payload(phoneNumber="90000 00001"), format="json")
        assert again.status_code == 201
        assert again.data == first.data
        assert DemoRequest.objects.count() == 1

    def test_another_person_is_another_lead(self, api_client: APIClient):
        api_client.post(URL, _payload(), format="json")
        api_client.post(URL, _payload(phoneNumber="+919000000002"), format="json")
        assert DemoRequest.objects.count() == 2

    def test_an_earlier_call_back_request_does_not_hide_it(self, api_client: APIClient):
        api_client.post(URL, _payload(channel="callback"), format="json")
        api_client.post(URL, _payload(), format="json")
        assert DemoRequest.objects.filter(channel="whatsapp").count() == 1

    def test_works_without_a_ref(self, api_client: APIClient):
        response = api_client.post(URL, _payload(ref=""), format="json")
        assert response.status_code == 201
        assert DemoRequest.objects.count() == 1

    def test_public_cannot_write_notes_or_status(self, api_client: APIClient):
        api_client.post(URL, _payload(triage_notes="x", status="CONVERTED"), format="json")
        lead = DemoRequest.objects.get()
        assert lead.status == "NEW"
        assert lead.triage_notes.startswith("Filled in the form")
