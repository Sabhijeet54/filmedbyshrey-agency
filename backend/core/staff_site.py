"""Staff portal (Django admin) with mandatory TOTP two-factor login and an operations dashboard."""
import base64
import io
from datetime import timedelta

import qrcode
import qrcode.image.svg
from django import forms
from django.conf import settings
from django.contrib import admin
from django.contrib.auth import authenticate, login as auth_login
from django.db.models import Q
from django.http import HttpResponseRedirect
from django.shortcuts import render
from django.urls import path, reverse
from django.utils import timezone
from django.utils.http import url_has_allowed_host_and_scheme
from django.utils.safestring import mark_safe
from django_otp import login as otp_login
from django_otp.plugins.otp_totp.models import TOTPDevice

from core.audit import audit


class LoginForm(forms.Form):
    email = forms.EmailField()
    password = forms.CharField(widget=forms.PasswordInput)


class CodeForm(forms.Form):
    code = forms.CharField(max_length=8, label="6-digit code", widget=forms.TextInput(attrs={"autocomplete": "one-time-code", "inputmode": "numeric", "autofocus": True}))


def _qr_svg(data):
    img = qrcode.make(data, image_factory=qrcode.image.svg.SvgPathImage, box_size=8)
    buf = io.BytesIO()
    img.save(buf)
    return mark_safe(buf.getvalue().decode())


def dashboard_counts(user):
    from casting.models import Booking, CampaignEnquiry, Payment, Quote
    from core.models import ContactMessage, Report
    from portfolio.models import PortfolioEnquiry
    from talent.models import ModelProfile, ProfileMedia

    today = timezone.localdate()
    now = timezone.now()
    closed_ce = ("closed", "lost", "rejected", "cancelled", "completed")
    closed_pe = ("closed", "cancelled", "delivered")
    a = "/staff/"
    rows = [
        ("New brand enquiries", CampaignEnquiry.objects.filter(status="new").count(), f"{a}casting/campaignenquiry/?status__exact=new"),
        ("New portfolio enquiries", PortfolioEnquiry.objects.filter(status="new").count(), f"{a}portfolio/portfolioenquiry/?status__exact=new"),
        ("Profiles pending review", ModelProfile.objects.filter(status__in=("submitted", "under_review")).count(), f"{a}talent/modelprofile/?status__in=submitted,under_review"),
        ("Live profiles with edits to review", ModelProfile.objects.exclude(pending_changes={}).count(), f"{a}talent/modelprofile/?pending=yes"),
        ("Photos awaiting moderation", ProfileMedia.objects.filter(moderation_state="pending").count(), f"{a}talent/profilemedia/?moderation_state__exact=pending"),
        ("Follower updates to review", ModelProfile.objects.filter(status__in=("approved", "hidden"), followers_reported__isnull=False).exclude(followers_reported=models_F("instagram_followers")).count(), f"{a}talent/modelprofile/?followers=pending"),
        ("In negotiation", CampaignEnquiry.objects.filter(status__in=("checking_availability", "negotiating")).count(), f"{a}casting/campaignenquiry/?status__in=checking_availability,negotiating"),
        ("Quotes awaiting client", Quote.objects.filter(status="sent").count(), f"{a}casting/quote/?status__exact=sent"),
        ("Payments pending", Payment.objects.filter(status="pending").count(), f"{a}casting/payment/?status__exact=pending"),
        ("Upcoming shoots (14 days)", Booking.objects.filter(status="confirmed", starts_at__gte=now, starts_at__lte=now + timedelta(days=14)).count(), f"{a}casting/booking/?status__exact=confirmed"),
        ("Overdue follow-ups", CampaignEnquiry.objects.filter(follow_up_date__lt=today).exclude(status__in=closed_ce).count() + PortfolioEnquiry.objects.filter(follow_up_date__lt=today).exclude(status__in=closed_pe).count(), f"{a}casting/campaignenquiry/?overdue=yes"),
        ("Assigned to me (open)", CampaignEnquiry.objects.filter(assigned_to=user).exclude(status__in=closed_ce).count() + PortfolioEnquiry.objects.filter(assigned_to=user).exclude(status__in=closed_pe).count(), f"{a}casting/campaignenquiry/?assigned_to__id__exact={user.pk}"),
        ("Reports / takedowns", Report.objects.filter(status__in=("new", "reviewing")).count(), f"{a}core/report/?status__exact=new"),
        ("Unhandled contact messages", ContactMessage.objects.filter(handled=False).count(), f"{a}core/contactmessage/?handled__exact=0"),
    ]
    return [{"label": label, "count": count, "url": url} for label, count, url in rows]


def models_F(name):
    from django.db.models import F

    return F(name)


class StaffAdminSite(admin.AdminSite):
    site_title = "Staff portal"
    index_title = "Operations"
    login_template = "staff/login.html"
    index_template = "staff/index.html"
    enable_nav_sidebar = True

    @property
    def site_header(self):
        from core.models import SiteSettings

        try:
            return f"{SiteSettings.get().agency_name} · Staff"
        except Exception:
            return "Staff portal"

    def has_permission(self, request):
        u = request.user
        if not (u.is_active and u.is_staff):
            return False
        if settings.STAFF_MFA_REQUIRED and not u.is_verified():
            return False
        return True

    def get_urls(self):
        from core.staff_views import staff_file

        return [path("files/<str:kind>/<str:pk>/", self.admin_view(staff_file), name="staff_file")] + super().get_urls()

    def index(self, request, extra_context=None):
        extra_context = dict(extra_context or {})
        extra_context["dashboard"] = dashboard_counts(request.user)
        return super().index(request, extra_context)

    def login(self, request, extra_context=None):
        from accounts.models import User

        nxt = request.GET.get("next") or request.POST.get("next") or reverse("admin:index")
        if not url_has_allowed_host_and_scheme(nxt, allowed_hosts={request.get_host()}):
            nxt = reverse("admin:index")
        ctx = {**self.each_context(request), "title": "Staff sign in", "next": nxt}
        step = request.session.get("_mfa_step")
        uid = request.session.get("_mfa_uid")

        if request.method == "POST" and request.POST.get("step") == "password":
            form = LoginForm(request.POST)
            if form.is_valid():
                user = authenticate(request, email=form.cleaned_data["email"].lower(), password=form.cleaned_data["password"])
                if user and user.is_active and user.is_staff:
                    if not settings.STAFF_MFA_REQUIRED:
                        auth_login(request, user)
                        audit(user, "staff:login", user, request=request)
                        return HttpResponseRedirect(nxt)
                    request.session["_mfa_uid"] = str(user.pk)
                    if TOTPDevice.objects.filter(user=user, confirmed=True).exists():
                        request.session["_mfa_step"] = "verify"
                    else:
                        TOTPDevice.objects.filter(user=user, confirmed=False).delete()
                        dev = TOTPDevice.objects.create(user=user, name="Authenticator app", confirmed=False)
                        request.session["_mfa_step"] = "enroll"
                        request.session["_mfa_dev"] = dev.pk
                    return HttpResponseRedirect(request.path + f"?next={nxt}")
                audit(None, "staff:login_failed", None, changes={"email": "[redacted]"}, request=request)
            ctx.update(form=form, step="password", error="Incorrect email or password, or not a staff account.")
            return render(request, self.login_template, ctx)

        if uid and step in ("verify", "enroll"):
            user = User.objects.filter(pk=uid, is_active=True, is_staff=True).first()
            if not user:
                request.session.flush()
                return HttpResponseRedirect(request.path)
            if step == "enroll":
                dev = TOTPDevice.objects.filter(pk=request.session.get("_mfa_dev"), user=user, confirmed=False).first()
            else:
                dev = None
            form = CodeForm(request.POST or None)
            if request.method == "POST" and request.POST.get("step") == "code" and form.is_valid():
                code = form.cleaned_data["code"].replace(" ", "")
                ok_dev = None
                if step == "enroll" and dev and dev.verify_token(code):
                    dev.confirmed = True
                    dev.save()
                    ok_dev = dev
                elif step == "verify":
                    for d in TOTPDevice.objects.filter(user=user, confirmed=True):
                        if d.verify_token(code):
                            ok_dev = d
                            break
                if ok_dev:
                    for k in ("_mfa_uid", "_mfa_step", "_mfa_dev"):
                        request.session.pop(k, None)
                    auth_login(request, user, backend="django.contrib.auth.backends.ModelBackend")
                    otp_login(request, ok_dev)
                    audit(user, "staff:login", user, changes={"mfa": True, "enrolled": step == "enroll"}, request=request)
                    return HttpResponseRedirect(nxt)
                ctx["error"] = "That code didn't match. Check your phone's time is set automatically and try again."
            if step == "enroll" and dev:
                ctx.update(qr=_qr_svg(dev.config_url), secret_hint=base64.b32encode(bytes.fromhex(dev.key)).decode())
            ctx.update(form=form, step=step, staff_email=user.email)
            return render(request, self.login_template, ctx)

        if request.GET.get("restart"):
            for k in ("_mfa_uid", "_mfa_step", "_mfa_dev"):
                request.session.pop(k, None)
        ctx.update(form=LoginForm(), step="password")
        return render(request, self.login_template, ctx)


staff_site = StaffAdminSite(name="admin")


def overdue_q(today=None):
    today = today or timezone.localdate()
    return Q(follow_up_date__lt=today)
