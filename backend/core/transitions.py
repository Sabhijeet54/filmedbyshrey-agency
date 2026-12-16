"""Explicit allowed status transitions per entity (SRS 8.2), with audit."""
from django.core.exceptions import ValidationError
from django.utils import timezone

from core.audit import audit


class TransitionError(ValidationError):
    pass


def check_transition(obj, new_status, field="status"):
    current = getattr(obj, field)
    if current == new_status:
        return
    allowed = obj.TRANSITIONS.get(current, set())
    if new_status not in allowed:
        raise TransitionError(f"Cannot change {obj._meta.verbose_name} status from '{current}' to '{new_status}'.")


def transition(obj, new_status, actor, reason="", request=None, field="status", save=True, extra_changes=None):
    check_transition(obj, new_status, field)
    old = getattr(obj, field)
    if old == new_status:
        return obj
    setattr(obj, field, new_status)
    if hasattr(obj, "status_changed_at"):
        obj.status_changed_at = timezone.now()
    if save:
        obj.save()
    changes = {field: [old, new_status]}
    if extra_changes:
        changes.update(extra_changes)
    audit(actor, f"status:{new_status}", obj, changes=changes, reason=reason, request=request)
    return obj
