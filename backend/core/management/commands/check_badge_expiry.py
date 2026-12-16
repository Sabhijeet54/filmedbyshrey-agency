from django.core.management.base import BaseCommand

from talent.tasks import badge_expiry_reminders, expire_badges


class Command(BaseCommand):
    help = "Expire badges past their end date and send reminders (also scheduled via Celery beat)."

    def handle(self, *a, **k):
        n = expire_badges()
        badge_expiry_reminders()
        self.stdout.write(f"Expired {n} badge(s).")
