"""
File:    backend/apps/leads/tests/test_whatsapp_taps.py
Purpose: Tests for /api/v1/whatsapp-taps/: the public tap log on the ads
         landing page, Main Admin triage, and turning a matched chat into a lead.
Owner:   Navanish
"""

from __future__ import annotations

import pytest
from rest_framework.test import APIClient

from apps.leads.models import DemoRequest, WhatsAppTap
from apps.leads.sheet import _source

URL = "/api/v1/whatsapp-taps/"


def _tap_payload(**overrides) -> dict:
    payload = {
        "button": "hero",
        "ref": "G-4K7Q",
        "gclid": "test-gclid",
        "utmSource": "google",
        "utmMedium": "cpc",
        "utmCampaign": "123",
        "utmTerm": "composite skill lab",
        "utmContent": "456",
        "adGroupId": "789",
        "matchType": "p",
        "locationId": "1007753",
        "city": "Ahmedabad",
        "device": "m",
        "landingPage": "/lp/school-lab?v=skill-lab&gclid=test-gclid",
        "landingVariant": "skill-lab",
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
class TestPublicTap:
    def test_anonymous_can_log_a_tap(self, api_client: APIClient):
        response = api_client.post(URL, _tap_payload(), format="json")
        assert response.status_code == 201, response.content
        assert set(response.data) == {"id"}
        tap = WhatsAppTap.objects.get()
        assert tap.utm_term == "composite skill lab"
        assert tap.city == "Ahmedabad"
        assert tap.status == WhatsAppTap.Status.TAPPED
        assert tap.from_google

    def test_empty_tap_is_still_logged(self, api_client: APIClient):
        response = api_client.post(URL, {}, format="json")
        assert response.status_code == 201
        assert WhatsAppTap.objects.count() == 1

    def test_long_values_are_trimmed_not_rejected(self, api_client: APIClient):
        response = api_client.post(URL, _tap_payload(utmTerm="x" * 400, ref="R" * 50), format="json")
        assert response.status_code == 201
        tap = WhatsAppTap.objects.get()
        assert len(tap.utm_term) == 255
        assert len(tap.ref) == 20

    def test_public_cannot_set_status_or_lead(self, api_client: APIClient):
        api_client.post(URL, _tap_payload(status="LEAD", chatPhone="+919000000001"), format="json")
        tap = WhatsAppTap.objects.get()
        assert tap.status == WhatsAppTap.Status.TAPPED
        assert tap.chat_phone == ""

    def test_anonymous_cannot_list(self, api_client: APIClient):
        api_client.post(URL, _tap_payload(), format="json")
        assert api_client.get(URL).status_code == 401


@pytest.mark.django_db
class TestAdminTriage:
    def test_principal_cannot_list(self, api_client, principal_a, password, login):
        login(api_client, principal_a, password)
        assert api_client.get(URL).status_code == 403

    def test_main_admin_lists_and_marks_no_chat(self, api_client, main_admin, password, login):
        tap = WhatsAppTap.objects.create(utm_term="robotics lab for school", gclid="g1")
        login(api_client, main_admin, password)
        listed = api_client.get(URL)
        assert listed.status_code == 200
        response = api_client.patch(f"{URL}{tap.id}/", {"status": "NO_CHAT", "utm_term": "x"}, format="json")
        assert response.status_code == 200
        tap.refresh_from_db()
        assert tap.status == "NO_CHAT"
        assert tap.utm_term == "robotics lab for school"  # attribution is read-only

    def test_matched_chat_becomes_a_whatsapp_lead_with_the_click_id(
        self, api_client, main_admin, password, login
    ):
        tap = WhatsAppTap.objects.create(
            gclid="g-123", utm_term="cbse composite skill lab", city="Surat", landing_variant="skill-lab"
        )
        login(api_client, main_admin, password)
        response = api_client.post(
            f"{URL}{tap.id}/to-lead/",
            {"principalName": "Test Lead", "phoneNumber": "+919000000001", "schoolName": "Test School", "role": "principal"},
            format="json",
        )
        assert response.status_code == 201, response.content
        lead = DemoRequest.objects.get()
        assert lead.channel == "whatsapp"
        assert lead.gclid == "g-123"
        assert lead.utm_term == "cbse composite skill lab"
        assert lead.city == "Surat"
        tap.refresh_from_db()
        assert tap.status == "LEAD"
        assert tap.demo_request_id == lead.id
        assert tap.chat_phone == "+919000000001"

        again = api_client.post(
            f"{URL}{tap.id}/to-lead/", {"principalName": "Test Lead", "phoneNumber": "+919000000001"}, format="json"
        )
        assert again.status_code == 409
        assert DemoRequest.objects.count() == 1

    def test_anonymous_cannot_make_a_lead(self, api_client: APIClient):
        tap = WhatsAppTap.objects.create()
        response = api_client.post(
            f"{URL}{tap.id}/to-lead/", {"principalName": "x", "phoneNumber": "1"}, format="json"
        )
        assert response.status_code == 401
        assert DemoRequest.objects.count() == 0


@pytest.mark.django_db
class TestAddChat:
    CHAT = {"source": "google-ad-button", "principalName": "Test Lead", "phoneNumber": "+919000000001"}

    def test_main_admin_adds_a_chat_from_the_ad_button(self, api_client, main_admin, password, login):
        login(api_client, main_admin, password)
        response = api_client.post(f"{URL}add-chat/", {**self.CHAT, "city": "Pune"}, format="json")
        assert response.status_code == 201, response.content
        lead = DemoRequest.objects.get()
        assert lead.channel == "whatsapp"
        assert lead.city == "Pune"
        assert _source(lead) == "Google Ads · WhatsApp"
        assert WhatsAppTap.objects.count() == 0

    def test_source_is_required(self, api_client, main_admin, password, login):
        login(api_client, main_admin, password)
        body = {k: v for k, v in self.CHAT.items() if k != "source"}
        assert api_client.post(f"{URL}add-chat/", body, format="json").status_code == 400

    def test_anonymous_and_principal_cannot_add(self, api_client, principal_a, password, login):
        assert api_client.post(f"{URL}add-chat/", self.CHAT, format="json").status_code == 401
        login(api_client, principal_a, password)
        assert api_client.post(f"{URL}add-chat/", self.CHAT, format="json").status_code == 403
        assert DemoRequest.objects.count() == 0
