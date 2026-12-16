import logging

from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail

from core.models import Notification

log = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=5, default_retry_delay=60, acks_late=True)
def send_email_task(self, to, subject, body):
    if not to:
        return
    try:
        # One recipient per message: never expose one user's address to another.
        for addr in to:
            send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [addr], fail_silently=False)
    except Exception as exc:  # pragma: no cover - network
        log.warning("email send failed: %s", exc)
        raise self.retry(exc=exc)


def email(to, subject, body):
    to = [t for t in ([to] if isinstance(to, str) else to) if t]
    if not to:
        return
    from core.models import SiteSettings

    name = SiteSettings.get().agency_name
    try:
        send_email_task.delay(to, f"[{name}] {subject}", body + f"\n\n— {name}\n{settings.SITE_URL}")
    except Exception as exc:  # broker down must not break the request
        log.warning("could not queue email: %s", exc)


def notify(user, kind, title, body="", link="", send_email=True):
    Notification.objects.create(recipient=user, kind=kind, title=title, body=body, link=link)
    if send_email and user.email:
        email(user.email, title, body + (f"\n\n{settings.SITE_URL}{link}" if link else ""))


def notify_agency(subject, body, link=""):
    from accounts.models import User

    recipients = list(settings.AGENCY_NOTIFY_EMAILS)
    staff = User.objects.filter(is_staff=True, is_active=True)
    for u in staff:
        Notification.objects.create(recipient=u, kind="agency", title=subject, body=body, link=link)
    if recipients:
        email(recipients, subject, body + (f"\n\n{settings.SITE_URL}{link}" if link else ""))
