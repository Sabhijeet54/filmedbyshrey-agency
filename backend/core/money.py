def paise_to_rupees_str(paise):
    if paise is None:
        return ""
    rupees = paise // 100
    rem = paise % 100
    s = str(rupees)
    # Indian digit grouping: 12,34,567
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        s = ",".join(parts + [tail])
    return f"₹{s}" + (f".{rem:02d}" if rem else "")


def rupees_to_paise(value):
    from decimal import Decimal, ROUND_HALF_UP

    if value in (None, ""):
        return None
    return int((Decimal(str(value)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
