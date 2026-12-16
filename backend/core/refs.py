import secrets

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def make_ref(prefix, length=7):
    return f"{prefix}-" + "".join(secrets.choice(ALPHABET) for _ in range(length))
