"""
File:    backend/apps/leads/admin.py
Purpose: Django admin entry for DemoRequest so triage works without the API.
Owner:   Navanish
"""

from __future__ import annotations

from django.contrib import admin

from .models import DemoRequest


@admin.register(DemoRequest)
class DemoRequestAdmin(admin.ModelAdmin):
    list_display = (
        "school_name",
        "principal_name",
        "role",
        "city",
        "phone_number",
        "landing_variant",
        "status",
        "created_at",
    )
    list_filter = ("status", "role", "student_range", "school_board", "landing_variant")
    search_fields = ("school_name", "principal_name", "email_address", "city", "phone_number")
    # Attribution fields are evidence for offline conversion upload: never hand-edited.
    readonly_fields = (
        "id",
        "created_at",
        "updated_at",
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
    )
    ordering = ("-created_at",)
