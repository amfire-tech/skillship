"""
File:    backend/apps/leads/management/commands/sync_siyper_leads.py
Purpose: Resend recent leads to Siyper after an outage. Safe to run any time:
         Siyper ignores a lead it already has.
Owner:   Navanish

Usage:
    python manage.py sync_siyper_leads             # the last 2 days
    python manage.py sync_siyper_leads --days 29   # 29 is the most Siyper takes
"""

import time
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.leads import siyper
from apps.leads.models import DemoRequest

# Siyper takes 60 a minute.
PAUSE_SECONDS = 1.1


class Command(BaseCommand):
    help = "Send recent demo requests to Siyper again."

    def add_arguments(self, parser):
        parser.add_argument("--days", type=int, default=2, choices=range(1, 30), metavar="1-29")

    def handle(self, *args, **options):
        if not siyper.is_configured():
            raise CommandError("SIYPER_LEAD_SECRET must be set.")
        since = timezone.now() - timedelta(days=options["days"])
        sent = failed = 0
        for lead in DemoRequest.objects.filter(created_at__gte=since).order_by("created_at"):
            if siyper.send(lead):
                sent += 1
            else:
                failed += 1
            time.sleep(PAUSE_SECONDS)
        self.stdout.write(f"Siyper has {sent}; {failed} not sent.")
