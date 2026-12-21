"""
File:    backend/apps/leads/admin.py
Purpose: Django admin entry for DemoRequest so triage works without the API.
Owner:   Navanish
"""

from __future__ import annotations

from django.contrib import admin

from .models import DemoRequest, WhatsAppTap


@admin.register(DemoRequest)
class DemoRequestAdmin(admin.ModelAdmin):
    list_display = (
        "school_name",
        "principal_name",
        "role",
        "city",
        "phone_number",
        "landing_variant",
        "channel",
        "status",
        "created_at",
    )
    list_filter = ("status", "channel", "role", "student_range", "school_board", "landing_variant")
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


@admin.register(WhatsAppTap)
class WhatsAppTapAdmin(admin.ModelAdmin):
    list_display = ("created_at", "utm_term", "city", "device", "button", "ref", "status", "chat_phone")
    list_filter = ("status", "button", "city", "device", "landing_variant")
    search_fields = ("utm_term", "ref", "chat_phone", "gclid")
    readonly_fields = tuple(
        f.name
        for f in WhatsAppTap._meta.get_fields()
        if f.concrete and f.name not in ("status", "chat_phone", "notes")
    )
    ordering = ("-created_at",)
