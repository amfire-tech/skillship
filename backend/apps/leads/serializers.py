"""
File:    backend/apps/leads/serializers.py
Purpose: DemoRequest serializers — public create (camelCase IO) + admin read.
Owner:   Navanish

The public form sends camelCase keys (schoolName, principalName, etc.) — see
frontend/src/components/request-demo/FormCard.tsx. We map to snake_case Python
fields via `source=` rather than rewriting the frontend. Same fields are
exposed back in read responses so the Main Admin UI can render the lead as-is.
"""

from __future__ import annotations

from rest_framework import serializers

from .models import DemoRequest


class DemoRequestCreateSerializer(serializers.ModelSerializer):
    """Public POST surface. Anyone can submit; we read nothing privileged off the request."""

    schoolName = serializers.CharField(source="school_name", max_length=200)
    principalName = serializers.CharField(source="principal_name", max_length=200)
    city = serializers.CharField(max_length=100)
    studentRange = serializers.ChoiceField(
        source="student_range", choices=DemoRequest.StudentRange.choices
    )
    phoneNumber = serializers.CharField(source="phone_number", max_length=30)
    # Optional: the ads landing page treats email as optional.
    emailAddress = serializers.EmailField(
        source="email_address", required=False, allow_blank=True
    )
    # school_board is genuinely optional in the form. allow_blank lets the
    # frontend submit an empty string when the user skips the field.
    schoolBoard = serializers.CharField(
        source="school_board", max_length=40, required=False, allow_blank=True
    )
    # Booking calendar — both optional so the existing form still works
    # if the user skips the date/slot picker.
    preferredDate = serializers.DateField(
        source="preferred_date", required=False, allow_null=True
    )
    preferredTimeSlot = serializers.ChoiceField(
        source="preferred_time_slot",
        choices=DemoRequest.TimeSlot.choices,
        required=False,
        allow_blank=True,
    )

    # Ads landing page extras — all optional so /request-demo keeps working as is.
    role = serializers.ChoiceField(
        choices=DemoRequest.Role.choices, required=False, allow_blank=True
    )
    roleOther = serializers.CharField(
        source="role_other", max_length=100, required=False, allow_blank=True
    )
    intent = serializers.CharField(max_length=40, required=False, allow_blank=True)
    whatsappOptIn = serializers.BooleanField(source="whatsapp_opt_in", required=False)
    gclid = serializers.CharField(max_length=255, required=False, allow_blank=True)
    gbraid = serializers.CharField(max_length=255, required=False, allow_blank=True)
    wbraid = serializers.CharField(max_length=255, required=False, allow_blank=True)
    utmSource = serializers.CharField(
        source="utm_source", max_length=255, required=False, allow_blank=True
    )
    utmMedium = serializers.CharField(
        source="utm_medium", max_length=255, required=False, allow_blank=True
    )
    utmCampaign = serializers.CharField(
        source="utm_campaign", max_length=255, required=False, allow_blank=True
    )
    utmTerm = serializers.CharField(
        source="utm_term", max_length=255, required=False, allow_blank=True
    )
    utmContent = serializers.CharField(
        source="utm_content", max_length=255, required=False, allow_blank=True
    )
    landingPage = serializers.CharField(
        source="landing_page", max_length=500, required=False, allow_blank=True
    )
    landingVariant = serializers.CharField(
        source="landing_variant", max_length=40, required=False, allow_blank=True
    )

    class Meta:
        model = DemoRequest
        fields = [
            "schoolName",
            "principalName",
            "city",
            "studentRange",
            "phoneNumber",
            "emailAddress",
            "schoolBoard",
            "preferredDate",
            "preferredTimeSlot",
            "role",
            "roleOther",
            "intent",
            "whatsappOptIn",
            "gclid",
            "gbraid",
            "wbraid",
            "utmSource",
            "utmMedium",
            "utmCampaign",
            "utmTerm",
            "utmContent",
            "landingPage",
            "landingVariant",
        ]


class DemoRequestReadSerializer(serializers.ModelSerializer):
    """Admin-only read surface — includes status + triage metadata."""

    class Meta:
        model = DemoRequest
        fields = [
            "id",
            "school_name",
            "principal_name",
            "city",
            "student_range",
            "phone_number",
            "email_address",
            "school_board",
            "preferred_date",
            "preferred_time_slot",
            "role",
            "role_other",
            "intent",
            "whatsapp_opt_in",
            "gclid",
            "gbraid",
            "wbraid",
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "utm_term",
            "utm_content",
            "landing_page",
            "landing_variant",
            "status",
            "triage_notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "school_name",
            "principal_name",
            "city",
            "student_range",
            "phone_number",
            "email_address",
            "school_board",
            "preferred_date",
            "preferred_time_slot",
            "role",
            "role_other",
            "intent",
            "whatsapp_opt_in",
            "gclid",
            "gbraid",
            "wbraid",
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "utm_term",
            "utm_content",
            "landing_page",
            "landing_variant",
            "created_at",
            "updated_at",
        ]
