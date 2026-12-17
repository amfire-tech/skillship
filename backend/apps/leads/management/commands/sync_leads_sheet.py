"""
File:    backend/apps/leads/management/commands/sync_leads_sheet.py
Purpose: Write the header row of the "Skillship Leads" Google Sheet and copy
         every lead it is missing (oldest first). Safe to run any time: a lead
         whose id is already in the sheet is skipped.
Owner:   Navanish

Usage:
    python manage.py sync_leads_sheet            # copy missing leads
    python manage.py sync_leads_sheet --dry-run  # only count them
"""

from django.core.management.base import BaseCommand, CommandError

from apps.leads import sheet
from apps.leads.models import DemoRequest


class Command(BaseCommand):
    help = "Copy demo requests that are missing from the Skillship Leads Google Sheet."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run", action="store_true", help="Count missing leads, write nothing."
        )

    def handle(self, *args, **options):
        if not sheet.is_configured():
            raise CommandError("LEADS_SHEET_ID and LEADS_SHEET_SA_JSON must be set.")

        if not options["dry_run"] and sheet.ensure_headers():
            self.stdout.write("Header row written.")

        present = sheet.existing_ids()
        missing = [
            lead
            for lead in DemoRequest.objects.order_by("created_at")
            if str(lead.id) not in present
        ]
        self.stdout.write(f"Sheet has {len(present)} leads; {len(missing)} missing.")
        if options["dry_run"] or not missing:
            return

        sheet.append_rows([sheet.sheet_row(lead) for lead in missing])
        self.stdout.write(self.style.SUCCESS(f"Copied {len(missing)} leads to the sheet."))
