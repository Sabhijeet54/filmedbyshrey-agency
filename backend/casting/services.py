from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from casting.models import Booking, BookingModel, CampaignEnquiry, ContractVersion, Payment, Quote, QuoteLine
from core.audit import audit
from core.notify import notify, notify_agency
from core.transitions import check_transition, transition
from talent.models import ModelProfile


def _try_parent_transition(parent, new_status, actor, request=None, reason=""):
    try:
        check_transition(parent, new_status)
    except ValidationError:
        return False
    transition(parent, new_status, actor, reason=reason, request=request)
    return True


def _parent_recipients(parent):
    """Users who should hear about a quote/booking on this parent (client org members or the model)."""
    if isinstance(parent, CampaignEnquiry):
        return [m.user for m in parent.organization.members.select_related("user") if m.user.is_active]
    return [parent.model.user]


def _parent_link(parent):
    if isinstance(parent, CampaignEnquiry):
        return f"/brand/enquiries/{parent.reference}"
    return "/model/requests"


# ---------- quotes -----------------------------------------------------------

@transaction.atomic
def create_quote(parent, actor, lines, tax_paise=0, valid_until=None, message="", terms="", request=None):
    if not lines:
        raise ValidationError("Add at least one line item.")
    kw = {"campaign_enquiry": parent} if isinstance(parent, CampaignEnquiry) else {"portfolio_enquiry": parent}
    q = Quote.objects.create(created_by=actor, tax_paise=tax_paise or 0, valid_until=valid_until, message_to_client=message, terms=terms, **kw)
    for i, ln in enumerate(lines):
        QuoteLine.objects.create(quote=q, sort_order=i, **ln)
    q.recalculate()
    if q.total_paise < 0:
        raise ValidationError("Quote total can't be negative.")
    audit(actor, "quote:create", q, changes={"total_paise": q.total_paise}, request=request)
    return q


@transaction.atomic
def send_quote(quote, actor, request=None):
    quote = Quote.objects.select_for_update().get(pk=quote.pk)
    if quote.status != "draft":
        raise ValidationError("Only draft quotes can be sent.")
    if not quote.lines.exists():
        raise ValidationError("Add line items before sending.")
    quote.recalculate()
    parent = quote.parent
    # Supersede any earlier open quote for the same enquiry (revision history kept).
    for old in Quote.objects.filter(campaign_enquiry=quote.campaign_enquiry, portfolio_enquiry=quote.portfolio_enquiry, status__in=("draft", "sent")).exclude(pk=quote.pk):
        transition(old, "superseded", actor, reason=f"Superseded by {quote.reference}", request=request)
    quote.locked_snapshot = quote.build_snapshot()
    quote.sent_at = timezone.now()
    transition(quote, "sent", actor, request=request)
    _try_parent_transition(parent, "quoted", actor, request)
    for u in _parent_recipients(parent):
        notify(u, "quote_sent", f"Quotation {quote.reference} is ready", "Review and accept or decline it in your account.", _parent_link(parent))
    return quote


@transaction.atomic
def respond_to_quote(quote, user, accept, reason="", request=None):
    quote = Quote.objects.select_for_update().get(pk=quote.pk)
    target = "accepted" if accept else "declined"
    if quote.status == target and quote.responded_by_id == user.pk:
        return quote  # idempotent double-submit
    if quote.status != "sent":
        raise ValidationError("This quotation is no longer open. Please contact the agency.")
    if quote.valid_until and quote.valid_until < timezone.localdate():
        transition(quote, "expired", None, reason="Validity passed", request=request)
        raise ValidationError("This quotation has expired. The agency can send a revised one.")
    quote.responded_at = timezone.now()
    quote.responded_by = user
    quote.decline_reason = (reason or "")[:300]
    transition(quote, target, user, reason=reason, request=request)
    if accept:
        _try_parent_transition(quote.parent, "awaiting_payment", user, request)
    notify_agency(f"Quote {quote.reference} {target}", f"{quote.reference} was {target} by the client." + (f" Reason: {reason}" if reason else ""))
    return quote


# ---------- bookings ---------------------------------------------------------

def find_conflicts(model_ids, starts_at, ends_at, exclude_booking=None):
    qs = BookingModel.objects.filter(
        model_id__in=model_ids, booking__status__in=Booking.ACTIVE, booking__starts_at__lt=ends_at, booking__ends_at__gt=starts_at
    ).select_related("booking", "model")
    if exclude_booking is not None:
        qs = qs.exclude(booking=exclude_booking)
    return list(qs)


@transaction.atomic
def create_booking(parent, actor, starts_at, ends_at, location_summary, models, accepted_quote=None, venue="", request=None):
    if ends_at <= starts_at:
        raise ValidationError("End time must be after start time.")
    kw = {"campaign_enquiry": parent} if isinstance(parent, CampaignEnquiry) else {"portfolio_enquiry": parent}
    if accepted_quote is not None and (accepted_quote.status != "accepted" or accepted_quote.parent.pk != parent.pk):
        raise ValidationError("Link an accepted quote for this enquiry.")
    b = Booking.objects.create(starts_at=starts_at, ends_at=ends_at, location_summary=location_summary, venue_private=venue, accepted_quote=accepted_quote, created_by=actor, **kw)
    for m in models:
        BookingModel.objects.create(booking=b, model=m["model"], agreed_payout_paise=m.get("payout_paise"), model_consent=m.get("consent", False))
    audit(actor, "booking:create", b, request=request)
    return b


@transaction.atomic
def confirm_booking(booking, actor, override_reason="", request=None):
    booking = Booking.objects.select_for_update().get(pk=booking.pk)
    if booking.campaign_enquiry_id and not booking.accepted_quote_id:
        raise ValidationError("A booking needs an accepted quotation before it can be confirmed.")
    links = list(booking.models.select_related("model"))
    if booking.campaign_enquiry_id and not links:
        raise ValidationError("Add the booked model(s) first.")
    missing = [bm.model.public_id for bm in links if not bm.model_consent]
    if missing:
        raise ValidationError(f"Record model consent first: {', '.join(missing)}.")
    model_ids = [bm.model_id for bm in links]
    # Lock the models' rows so two staff can't confirm overlapping bookings concurrently.
    list(ModelProfile.objects.select_for_update().filter(pk__in=model_ids))
    conflicts = find_conflicts(model_ids, booking.starts_at, booking.ends_at, exclude_booking=booking)
    if conflicts:
        detail = ", ".join(f"{c.model.public_id} ({c.booking.reference})" for c in conflicts)
        if not override_reason:
            raise ValidationError(f"Schedule conflict with active booking(s): {detail}. Provide an override reason to confirm anyway.")
        booking.conflict_override_reason = override_reason[:300]
        booking.save(update_fields=["conflict_override_reason"])
        audit(actor, "booking:conflict_override", booking, changes={"conflicts": detail}, reason=override_reason, request=request)
    transition(booking, "confirmed", actor, request=request)
    parent = booking.parent
    _try_parent_transition(parent, "confirmed", actor, request)
    for u in _parent_recipients(parent):
        notify(u, "booking_confirmed", f"Booking {booking.reference} confirmed", f"Scheduled {timezone.localtime(booking.starts_at):%d %b %Y, %I:%M %p}. The agency will coordinate next steps.", _parent_link(parent))
    if booking.campaign_enquiry_id:
        for bm in links:
            notify(bm.model.user, "booking_confirmed", "You have a confirmed booking", f"{timezone.localtime(booking.starts_at):%d %b %Y} — {booking.location_summary}. The agency will share details.", "/model/bookings")
    return booking


@transaction.atomic
def cancel_booking(booking, actor, reason, request=None):
    if not reason:
        raise ValidationError("A cancellation reason is required.")
    transition(booking, "cancelled", actor, reason=reason, request=request)
    for u in _parent_recipients(booking.parent):
        notify(u, "booking_cancelled", f"Booking {booking.reference} cancelled", reason, _parent_link(booking.parent))
    return booking


# ---------- payments ---------------------------------------------------------

@transaction.atomic
def record_payment(actor, amount_paise, kind, booking=None, portfolio_enquiry=None, method="", reference="", paid_at=None,
                   status="pending", idempotency_key=None, notes="", payment_link="", request=None):
    if amount_paise is None or amount_paise <= 0:
        raise ValidationError("Amount must be greater than zero.")
    if idempotency_key:
        existing = Payment.objects.filter(idempotency_key=idempotency_key).first()
        if existing:
            return existing, False
    if status in ("paid", "partially_paid") and not (reference and paid_at and method):
        raise ValidationError("A paid record needs the method, payment reference and payment date (verified by staff).")
    direction = "out" if kind == "refund" else "in"
    try:
        with transaction.atomic():
            p = Payment.objects.create(
                booking=booking, portfolio_enquiry=portfolio_enquiry, amount_paise=amount_paise, kind=kind, method=method,
                payment_reference=reference, paid_at=paid_at, status=status, idempotency_key=idempotency_key or None,
                recorded_by=actor, notes=notes, payment_link=payment_link, direction=direction,
            )
    except IntegrityError:
        raise ValidationError("A payment with this method and reference is already recorded.")
    if status in ("paid", "partially_paid"):
        p.verified_by, p.verified_at = actor, timezone.now()
        p.save(update_fields=["verified_by", "verified_at"])
    audit(actor, "payment:record", p, changes={"amount_paise": amount_paise, "kind": kind, "status": status}, request=request)
    return p, True


@transaction.atomic
def mark_payment(payment, actor, new_status, reference="", paid_at=None, method="", request=None):
    payment = Payment.objects.select_for_update().get(pk=payment.pk)
    if payment.status == new_status:
        return payment
    if new_status in ("paid", "partially_paid"):
        payment.payment_reference = reference or payment.payment_reference
        payment.paid_at = paid_at or payment.paid_at
        payment.method = method or payment.method
        if not (payment.payment_reference and payment.paid_at and payment.method):
            raise ValidationError("Record the method, reference and payment date before marking paid.")
        payment.verified_by, payment.verified_at = actor, timezone.now()
    transition(payment, new_status, actor, request=request)
    return payment


@transaction.atomic
def approve_payout(payout, actor, request=None):
    transition(payout, "approved", actor, request=request, save=False)
    payout.approved_by = actor
    payout.save()
    return payout


# ---------- contracts --------------------------------------------------------

@transaction.atomic
def add_contract_version(contract, actor, file, is_signed_copy=False, notes="", request=None):
    v = ContractVersion(contract=contract, uploaded_by=actor, is_signed_copy=is_signed_copy, notes=notes)
    v.file.save(file.name, file, save=False)
    v.save()
    audit(actor, "contract:version", contract, changes={"version": v.version, "signed": is_signed_copy}, request=request)
    if is_signed_copy and contract.status == "sent":
        transition(contract, "signed", actor, request=request)
    return v


def user_can_access_contract(user, contract):
    from core.permissions import staff_allowed

    if staff_allowed(user, "contracts_manage"):
        return True
    if not user.is_authenticated or not contract.shared_with_party:
        return False
    if contract.party_type == "client":
        org = user.organization
        ce = contract.booking.campaign_enquiry
        return bool(org and ce and ce.organization_id == org.pk)
    if contract.party_type == "model":
        return contract.model is not None and contract.model.user_id == user.pk
    return False

