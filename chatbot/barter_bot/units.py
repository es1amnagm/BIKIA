"""Explicit aliases for marketplace units; unlisted labels are not treated as equivalents."""

import re

UNIT_ALIASES = {
    "طن": "طن", "اطنان": "طن", "أطنان": "طن",
    "ton": "طن", "tons": "طن", "tonne": "طن", "tonnes": "طن",
    "كجم": "كجم", "كيلو": "كجم", "كيلوجرام": "كجم", "كيلوغرام": "كجم",
    "كغ": "كجم", "kg": "كجم", "kgs": "كجم",
    "kilogram": "كجم", "kilograms": "كجم",
    "جرام": "جرام", "غرام": "جرام", "g": "جرام", "gram": "جرام", "grams": "جرام",
    "متر مكعب": "متر مكعب", "م3": "متر مكعب", "م٣": "متر مكعب",
    "m3": "متر مكعب", "m³": "متر مكعب", "cubic meter": "متر مكعب",
    "cubic meters": "متر مكعب", "cbm": "متر مكعب",
    "متر مربع": "متر مربع", "م2": "متر مربع", "م٢": "متر مربع",
    "m2": "متر مربع", "m²": "متر مربع", "square meter": "متر مربع",
    "square meters": "متر مربع",
    "متر": "متر", "meter": "متر", "meters": "متر", "metre": "متر", "metres": "متر",
    "متر طولي": "متر طولي", "م.ط": "متر طولي", "linear m": "متر طولي",
    "linear meter": "متر طولي", "linear meters": "متر طولي",
    "ألف طوبة": "ألف طوبة", "الف طوبه": "ألف طوبة",
    "البالتة": "البالتة", "بالتة": "البالتة", "pallete": "البالتة", "pallet": "البالتة",
    "العبوة": "العبوة", "عبوة": "العبوة", "container": "العبوة",
    "لوح": "لوح", "ألواح": "لوح", "سبيكة": "سبيكة", "سبائك": "سبيكة",
    "لفة": "لفة", "لفات": "لفة", "قطعة": "قطعة", "قطع": "قطعة",
    "piece": "قطعة", "pieces": "قطعة",
    "شيكارة": "شيكارة", "شكارة": "شيكارة", "sack": "شيكارة", "sacks": "شيكارة",
    "طوبه": "طوبه", "طوب": "طوبه",
}


def normalize_unit(value):
    """Return a known canonical unit, or None when the label has no explicit alias."""
    if not isinstance(value, str):
        return None
    label = re.sub(r"\s+", " ", value.strip()).lower()
    return UNIT_ALIASES.get(label)


def canon_unit(value):
    """Canonicalize known aliases while preserving an unknown marketplace label verbatim."""
    if not isinstance(value, str):
        return ""
    label = re.sub(r"\s+", " ", value.strip())
    return normalize_unit(label) or label
