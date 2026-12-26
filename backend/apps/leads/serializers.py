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

from .models import DemoRequest, WhatsAppTap


class DemoRequestCreateSerializer(serializers.ModelSerializer):
    """Public POST surface. Anyone can submit; we read nothing privileged off the request."""

    # School and city may be blank: the landing page's "Prefer a call back?"
    # form asks only role, name and mobile; the caller fills the rest in.
    # The /request-demo page still requires both on its side.
    schoolName = serializers.CharField(
        source="school_name", max_length=200, required=False, allow_blank=True, default=""
    )
    principalName = serializers.CharField(source="principal_name", max_length=200)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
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
    # "form", "callback", or "whatsapp": the three quick details (name, mobile,
    # school) the landing page asks for before it opens WhatsApp.
    channel = serializers.ChoiceField(
        choices=DemoRequest.Channel.choices,
        required=False,
        default=DemoRequest.Channel.FORM,
    )
    # Links a "whatsapp" lead to its tap on the button. Not stored on the lead.
    ref = serializers.RegexField(
        r"^[A-Z]-[A-Z0-9]{1,6}$", required=False, allow_blank=True, default="", write_only=True
    )

    class Meta:
        model = DemoRequest
        fields = [
            "channel",
            "ref",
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

    def create(self, validated_data):
        validated_data.pop("ref", None)
        return super().create(validated_data)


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
            "channel",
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
            "channel",
            "created_at",
            "updated_at",
        ]


# ── WhatsApp taps ────────────────────────────────────────────────────────────

_TAP_FIELDS = {
    # camelCase from the page → model field
    "button": "button",
    "ref": "ref",
    "gclid": "gclid",
    "gbraid": "gbraid",
    "wbraid": "wbraid",
    "utmSource": "utm_source",
    "utmMedium": "utm_medium",
    "utmCampaign": "utm_campaign",
    "utmTerm": "utm_term",
    "utmContent": "utm_content",
    "adGroupId": "ad_group_id",
    "matchType": "match_type",
    "locationId": "location_id",
    "city": "city",
    "device": "device",
    "landingPage": "landing_page",
    "landingVariant": "landing_variant",
}


class WhatsAppTapCreateSerializer(serializers.ModelSerializer):
    """Public POST from the landing page. Every field optional and trimmed to
    its column, so a long or odd URL can never make the tap fail."""

    class Meta:
        model = WhatsAppTap
        fields: list[str] = []

    def to_internal_value(self, data):
        if not isinstance(data, dict):
            raise serializers.ValidationError("Expected an object.")
        out = {}
        for key, field in _TAP_FIELDS.items():
            value = data.get(key, "")
            if not isinstance(value, str):
                value = "" if value is None else str(value)
            out[field] = value.strip()[: WhatsAppTap._meta.get_field(field).max_length]
        return out

    def create(self, validated_data):
        return WhatsAppTap.objects.create(**validated_data)


class WhatsAppTapReadSerializer(serializers.ModelSerializer):
    """Main Admin list and triage. Only status, chat_phone and notes change."""

    from_google = serializers.BooleanField(read_only=True)
    demo_request = serializers.PrimaryKeyRelatedField(read_only=True, pk_field=serializers.UUIDField())

    class Meta:
        model = WhatsAppTap
        fields = [
            "id",
            "created_at",
            "button",
            "ref",
            "from_google",
            "gclid",
            "gbraid",
            "wbraid",
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "utm_term",
            "utm_content",
            "ad_group_id",
            "match_type",
            "location_id",
            "city",
            "device",
            "landing_page",
            "landing_variant",
            "status",
            "chat_phone",
            "demo_request",
            "notes",
        ]
        read_only_fields = [f for f in fields if f not in ("status", "chat_phone", "notes")]


class WhatsAppTapToLeadSerializer(serializers.Serializer):
    """What the team types in after matching a chat to a tap."""

    principalName = serializers.CharField(max_length=200)
    phoneNumber = serializers.CharField(max_length=30)
    schoolName = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    role = serializers.ChoiceField(
        choices=DemoRequest.Role.choices, required=False, allow_blank=True, default=""
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class WhatsAppChatToLeadSerializer(WhatsAppTapToLeadSerializer):
    """A chat with no page tap, e.g. from the WhatsApp button inside a Google ad."""

    # What the lead's UTM source and medium become.
    SOURCES = {
        "google-ad-button": ("google", "cpc"),
        "meta-ad": ("meta", "paid"),
        "other": ("", ""),
    }

    source = serializers.ChoiceField(choices=list(SOURCES))
