"""
File:    backend/apps/leads/models.py
Purpose: DemoRequest — pre-school sales lead captured from the public site
         (the /request-demo page and the Google Ads landing page /lp/school-lab).
Owner:   Navanish

A DemoRequest is NOT a TenantModel. The school does not exist in the system
yet — these rows are the funnel that *precedes* school onboarding. Once a
lead is converted, a Main Admin creates the actual School + Principal user
manually; the lead row stays as historical context (status moves to
CONVERTED).
"""

from __future__ import annotations

import uuid

from django.db import models

from apps.common.models import TimeStampedModel


class DemoRequest(TimeStampedModel):
    class StudentRange(models.TextChoices):
        UP_TO_250 = "up-to-250", "Up to 250 students"
        R_251_500 = "251-500", "251 to 500 students"
        R_501_1000 = "501-1000", "501 to 1000 students"
        OVER_1000 = "1000-plus", "1000+ students"
        GROUP = "group-3-plus", "Group of 3+ schools"
        # The ads landing page doesn't ask school size; the caller fills it in.
        NOT_ASKED = "not-asked", "Not asked yet"

    class Role(models.TextChoices):
        # Who filled the form. Asked on the ads landing page so sales can see
        # lead quality on day one. The page speaks only to school decision
        # makers; "other" covers coordinators and anyone else at the school.
        PRINCIPAL = "principal", "Principal"
        OWNER_TRUSTEE = "owner-trustee", "Owner / Trustee"
        DIRECTOR = "director", "Director"
        TEACHER = "teacher", "Teacher / Coordinator"
        OTHER = "other", "Other"

    class TimeSlot(models.TextChoices):
        # Fixed offering — Asia/Kolkata business hours. Matches the slots
        # shown in the public booking calendar (RequestDemoHero).
        SLOT_1030 = "10:30", "10:30 AM"
        SLOT_1130 = "11:30", "11:30 AM"
        SLOT_1230 = "12:30", "12:30 PM"
        SLOT_1500 = "15:00", "3:00 PM"
        SLOT_1600 = "16:00", "4:00 PM"

    class Status(models.TextChoices):
        NEW = "NEW", "New"
        CONTACTED = "CONTACTED", "Contacted"
        CONVERTED = "CONVERTED", "Converted"
        LOST = "LOST", "Lost"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    school_name = models.CharField(max_length=200)
    principal_name = models.CharField(max_length=200)
    city = models.CharField(max_length=100)
    student_range = models.CharField(max_length=20, choices=StudentRange.choices)
    phone_number = models.CharField(max_length=30)
    # Optional since the ads landing page: we never lose a lead over a missing email.
    email_address = models.EmailField(blank=True)
    # Free-text on purpose — the public form offers values outside the CBSE/ICSE/STATE
    # whitelist (IB, Cambridge). At lead-capture time we accept whatever the user typed
    # and let sales triage. A real School row enforces the strict whitelist later.
    school_board = models.CharField(max_length=40, blank=True)

    # Booking calendar — what the prospect picked in the public hero before
    # filling the form. Both are nullable because (a) existing rows pre-date
    # the calendar feature and (b) the form is still submittable without a
    # specific slot (sales will reach out and pick a time manually).
    preferred_date = models.DateField(null=True, blank=True)
    preferred_time_slot = models.CharField(
        max_length=10, choices=TimeSlot.choices, blank=True, default=""
    )

    role = models.CharField(max_length=20, choices=Role.choices, blank=True)
    # What they typed when they picked "Other" as their role.
    role_other = models.CharField(max_length=100, blank=True)
    # Their answer to the landing page's opening question (e.g. "ready",
    # "plan", "exploring"), so the caller knows how warm the lead is.
    intent = models.CharField(max_length=40, blank=True)
    whatsapp_opt_in = models.BooleanField(default=False)

    # Ad attribution — captured on the landing page and stored with the lead so
    # it can be uploaded back to Google Ads as an offline conversion later
    # (qualified / meeting held). gclid for normal clicks; gbraid / wbraid for
    # iOS app-to-web clicks. All optional: organic leads have none of them.
    gclid = models.CharField(max_length=255, blank=True)
    gbraid = models.CharField(max_length=255, blank=True)
    wbraid = models.CharField(max_length=255, blank=True)
    utm_source = models.CharField(max_length=255, blank=True)
    utm_medium = models.CharField(max_length=255, blank=True)
    utm_campaign = models.CharField(max_length=255, blank=True)
    utm_term = models.CharField(max_length=255, blank=True)
    utm_content = models.CharField(max_length=255, blank=True)
    landing_page = models.CharField(max_length=500, blank=True)
    landing_variant = models.CharField(max_length=40, blank=True)

    status = models.CharField(max_length=10, choices=Status.choices, default=Status.NEW)
    # Set by an authenticated Main Admin during triage; never set by the public POST.
    triage_notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "-created_at"], name="leads_demo_status_cat_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.school_name} ({self.email_address}) — {self.status}"
