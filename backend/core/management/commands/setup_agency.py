"""Idempotent setup: master data, launch package catalog, default settings and staff groups."""
from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.models import Language, Location, WorkCategory
from core.models import SiteSettings
from portfolio.models import PortfolioPackage

from .india_locations import AREAS, STATES, TOP_CITIES, UNION_TERRITORIES

LANGUAGES = [
    ("Hindi", "hi"), ("English", "en"), ("Bengali", "bn"), ("Marathi", "mr"), ("Telugu", "te"), ("Tamil", "ta"),
    ("Gujarati", "gu"), ("Urdu", "ur"), ("Kannada", "kn"), ("Odia", "or"), ("Malayalam", "ml"), ("Punjabi", "pa"),
    ("Assamese", "as"), ("Chhattisgarhi", "hne"), ("Konkani", "kok"), ("Bhojpuri", "bho"), ("Rajasthani", "raj"),
    ("Haryanvi", "bgc"), ("Sindhi", "sd"), ("Nepali", "ne"), ("Kashmiri", "ks"), ("French", "fr"), ("Spanish", "es"),
    ("Arabic", "ar"), ("German", "de"),
]
CATEGORIES = [
    "Fashion", "Commercial / Advertisement", "Print Catalog", "E-commerce", "Bridal / Traditional", "Runway", "Acting",
    "UGC", "Influencer / Brand Campaigns", "Lifestyle", "Dance", "Events",
]
# Exact launch catalog from the owner's package screenshot (SRS 6.2). Nothing added beyond it.
PACKAGES = [
    dict(number="01", name="Basic Portrait", slug="basic-portrait", price_paise=300000, edited_photos=10, reels=0, makeup="not_included", dress_jewellery=False, sort_order=1,
         summary="Photoshoot only", inclusions=["10 edited photos"], exclusions=["Professional reel (photoshoot only)", "Makeup", "Dress & jewellery"]),
    dict(number="02", name="Photo + Reel", slug="photo-reel", price_paise=400000, edited_photos=10, reels=1, makeup="not_included", dress_jewellery=False, sort_order=2,
         summary="Photos plus a professional reel", inclusions=["10 edited photos", "1 professional reel"], exclusions=["Makeup", "Dress & jewellery"]),
    dict(number="03", name="Makeup + Reel", slug="makeup-reel", price_paise=500000, edited_photos=15, reels=1, makeup="included", dress_jewellery=False, sort_order=3, is_highlighted=True,
         summary="More photos, a reel and makeup", inclusions=["15 edited photos", "1 professional reel", "Makeup + makeup space"], exclusions=["Dress & jewellery"]),
    dict(number="04", name="Premium All-in-One", slug="premium-all-in-one", price_paise=600000, edited_photos=20, reels=1, makeup="included", dress_jewellery=True, sort_order=4,
         summary="Everything included", inclusions=["20 edited photos", "1 professional reel", "Makeup + makeup space", "Rental dress & jewellery"], exclusions=[]),
]
GROUPS = {
    "Casting manager": ["models_review", "models_private_read", "enquiries_assign", "quotes_manage", "contracts_manage",
                        "talent.view_modelprofile", "talent.change_modelprofile", "talent.view_profilemedia", "talent.view_modelbadge",
                        "casting.view_campaignenquiry", "casting.change_campaignenquiry", "casting.view_enquirymodel", "casting.add_enquirymodel", "casting.change_enquirymodel", "casting.delete_enquirymodel",
                        "portfolio.view_portfolioenquiry", "portfolio.change_portfolioenquiry", "portfolio.view_portfoliopackage",
                        "casting.view_shortlist", "accounts.view_organization", "core.view_report", "core.change_report", "core.view_contactmessage", "core.change_contactmessage",
                        "core.add_staffnote", "core.view_staffnote", "core.change_staffnote", "core.add_communicationlog", "core.view_communicationlog", "core.change_communicationlog", "core.view_privatefile",
                        "talent.add_modelworklocation", "talent.change_modelworklocation", "talent.delete_modelworklocation", "talent.view_modelworklocation",
                        "talent.add_modellanguage", "talent.change_modellanguage", "talent.delete_modellanguage", "talent.view_modellanguage",
                        "talent.add_modelcategory", "talent.change_modelcategory", "talent.delete_modelcategory", "talent.view_modelcategory",
                        "talent.add_profilemedia", "talent.change_profilemedia", "talent.delete_profilemedia", "talent.view_profilereview",
                        "catalog.view_location", "catalog.view_language", "catalog.view_workcategory"],
    "Customer support": ["enquiries_assign", "casting.view_campaignenquiry", "casting.change_campaignenquiry", "casting.view_enquirymodel", "casting.change_enquirymodel",
                         "portfolio.view_portfolioenquiry", "portfolio.change_portfolioenquiry", "portfolio.view_portfoliopackage", "talent.view_modelprofile",
                         "accounts.view_organization", "core.view_contactmessage", "core.change_contactmessage", "core.add_staffnote", "core.view_staffnote",
                         "core.add_communicationlog", "core.view_communicationlog", "core.view_privatefile", "catalog.view_location"],
    "Finance": ["payments_record", "finance_reports", "quotes_manage", "contracts_manage", "casting.view_campaignenquiry", "portfolio.view_portfolioenquiry"],
    "Admin": ["models_review", "models_private_read", "badges_manage", "enquiries_assign", "quotes_manage", "payments_record", "contracts_manage", "finance_reports"],
}


class Command(BaseCommand):
    help = "Seed master data, package catalog, settings and staff groups (safe to re-run)."

    @transaction.atomic
    def handle(self, *args, **opts):
        SiteSettings.get()
        for i, (name, code) in enumerate(LANGUAGES):
            Language.objects.update_or_create(code=code, defaults={"name": name, "sort_order": i})
        from django.utils.text import slugify

        for i, name in enumerate(CATEGORIES):
            WorkCategory.objects.update_or_create(slug=slugify(name), defaults={"name": name, "sort_order": i})
        for group, is_ut in ((STATES, False), (UNION_TERRITORIES, True)):
            for state_name, cities in group.items():
                st = Location.objects.filter(kind="state", name=state_name).first() or Location.objects.create(kind="state", name=state_name, is_union_territory=is_ut)
                for c in cities:
                    city = Location.objects.filter(kind="city", name=c, parent=st).first() or Location.objects.create(kind="city", name=c, parent=st, sort_order=0 if c in TOP_CITIES else 10)
                    for a in AREAS.get((state_name, c), []):
                        if not Location.objects.filter(kind="area", name=a, parent=city).exists():
                            Location.objects.create(kind="area", name=a, parent=city)
        for p in PACKAGES:
            if not PortfolioPackage.objects.filter(slug=p["slug"]).exists():
                PortfolioPackage.objects.create(**p)
        all_admin_model_perms = Permission.objects.filter(content_type__app_label__in=["talent", "casting", "portfolio", "accounts", "catalog", "core"])
        for gname, perms in GROUPS.items():
            g, _ = Group.objects.get_or_create(name=gname)
            objs = []
            for code in perms:
                app, _, codename = code.rpartition(".")
                qs = Permission.objects.filter(codename=codename)
                qs = qs.filter(content_type__app_label=app) if app else qs.filter(content_type__app_label="core")
                objs.extend(qs)
            if gname == "Admin":
                objs.extend(all_admin_model_perms.exclude(codename__in=["staff_manage", "delete_auditlog", "change_auditlog"]))
            g.permissions.set(set(objs))
        self.stdout.write(self.style.SUCCESS(f"Seeded: {Location.objects.count()} locations, {Language.objects.count()} languages, {WorkCategory.objects.count()} categories, {PortfolioPackage.objects.count()} packages, {Group.objects.count()} staff groups."))
