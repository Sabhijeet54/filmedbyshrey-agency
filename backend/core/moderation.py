"""Detect contact details / social handles in free text (bios, notes shown to clients)."""
import re

PATTERNS = [
    (re.compile(r"[\w.+-]+@[\w-]+\.[a-z]{2,}", re.I), "email address"),
    (re.compile(r"(?:\+?\d[\s().-]?){8,}"), "phone number"),
    (re.compile(r"(?:https?://|www\.)\S+", re.I), "link"),
    (re.compile(r"\b[\w-]+\.(?:com|in|net|org|io|me|co|link|bio)\b", re.I), "link"),
    (re.compile(r"(?<![\w])@[A-Za-z0-9_.]{2,}"), "social handle"),
    (re.compile(r"\b(?:insta(?:gram)?|ig|whats\s?app|wa\.me|telegram|snapchat|facebook|fb|dm me|call me)\b", re.I), "contact reference"),
]


def find_contact_details(text):
    if not text:
        return []
    found = []
    for rx, label in PATTERNS:
        if rx.search(text) and label not in found:
            found.append(label)
    return found


def validate_no_contact(text, field_label="This field"):
    from rest_framework import serializers

    found = find_contact_details(text)
    if found:
        raise serializers.ValidationError(
            f"{field_label} can't include {', '.join(found)}. All contact goes through the agency."
        )
    return text
