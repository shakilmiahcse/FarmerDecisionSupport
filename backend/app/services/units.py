"""Unified area and regional bigha conversion policy for AgriPulse DSS.

Canonical internal area units:
- `sqm` (square meters) for precision/hydroponic zones and exact conversions
- `hectare` (10,000 m²) for agronomic ML & open-field economics

Regional bigha policy:
- `bigha` varies significantly by region; therefore we never rely on an unexplained
  global constant. Every farm profile/plot records a `bigha_standard` (and optional
  `custom_bigha_sqm`).
- New records default to `bd_standard_33_decimal` (1335.46 m², Bangladesh 33-decimal bigha).
- Existing legacy records migrated from v0 keep `bd_33_06_decimal` (1337.80 m², corresponding
  to the original 7.4749 bigha/ha constant) so historical numbers are not silently altered.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, Literal, Optional

AreaUnit = Literal["sqm", "decimal", "bigha", "acre", "hectare"]
BighaStandard = Literal[
    "bd_standard_33_decimal",
    "bd_33_06_decimal",
    "west_bengal_20_katha",
    "assam",
    "bihar_up_pucca",
    "nepal_terai",
    "custom",
]

SQM_PER_HECTARE = 10_000.0
SQM_PER_ACRE = 4_046.8564224
SQM_PER_DECIMAL = SQM_PER_ACRE / 100.0  # 40.468564224 m² (1/100 acre)

DEFAULT_NEW_BIGHA_STANDARD: BighaStandard = "bd_standard_33_decimal"
LEGACY_BIGHA_STANDARD: BighaStandard = "bd_33_06_decimal"


@dataclass(frozen=True)
class BighaPreset:
    id: BighaStandard
    name_en: str
    name_bn: str
    sqm_per_bigha: float
    decimals_approx: float
    region_note_en: str
    region_note_bn: str


BIGHA_PRESETS: Dict[str, BighaPreset] = {
    "bd_standard_33_decimal": BighaPreset(
        id="bd_standard_33_decimal",
        name_en="Bangladesh Standard (33 decimal · 1,335.46 m²)",
        name_bn="বাংলাদেশ প্রচলিত (৩৩ শতাংশ · ১,৩৩৫.৪৬ বর্গমিটার)",
        sqm_per_bigha=1335.46,
        decimals_approx=33.0,
        region_note_en="Standard 33-decimal bigha commonly used across Bangladesh (default for new farms).",
        region_note_bn="বাংলাদেশে বহুল প্রচলিত ৩৩ শতাংশ = ১ বিঘা (নতুন খামারের ডিফল্ট)।",
    ),
    "bd_33_06_decimal": BighaPreset(
        id="bd_33_06_decimal",
        name_en="Bangladesh Legacy / Survey (33.06 decimal · 1,337.80 m²)",
        name_bn="বাংলাদেশ লিগ্যাসি / জরিপ (৩৩.০৬ শতাংশ · ১,৩৩৭.৮০ বর্গমিটার)",
        sqm_per_bigha=1337.80,
        decimals_approx=33.06,
        region_note_en="14,400 sq ft bigha (7.4749 bigha/ha); preserved for pre-migration records.",
        region_note_bn="১৪,৪০০ বর্গফুট বিঘা (হেক্টরে ৭.৪৭৪৯ বিঘা); পুরোনো রেকর্ডের জন্য সংরক্ষিত।",
    ),
    "west_bengal_20_katha": BighaPreset(
        id="west_bengal_20_katha",
        name_en="West Bengal (20 katha · 1,337.80 m²)",
        name_bn="পশ্চিমবঙ্গ (২০ কাঠা · ১,৩৩৭.৮০ বর্গমিটার)",
        sqm_per_bigha=1337.80,
        decimals_approx=33.06,
        region_note_en="Standard 20-katha bigha in West Bengal (14,400 sq ft).",
        region_note_bn="পশ্চিমবঙ্গের প্রচলিত ২০ কাঠা বিঘা (১৪,৪০০ বর্গফুট)।",
    ),
    "assam": BighaPreset(
        id="assam",
        name_en="Assam (14,400 sq ft · 1,337.80 m²)",
        name_bn="আসাম (১৪,৪০০ বর্গফুট · ১,৩৩৭.৮০ বর্গমিটার)",
        sqm_per_bigha=1337.80,
        decimals_approx=33.06,
        region_note_en="Standard Assam bigha (5 katha / 14,400 sq ft).",
        region_note_bn="আসামের প্রচলিত বিঘা (১৪,৪০০ বর্গফুট)।",
    ),
    "bihar_up_pucca": BighaPreset(
        id="bihar_up_pucca",
        name_en="Bihar / UP Pucca Bigha (2,529.29 m²)",
        name_bn="বিহার / উত্তর প্রদেশ পাক্কা বিঘা (২,৫২৯.২৯ বর্গমিটার)",
        sqm_per_bigha=2529.29,
        decimals_approx=62.5,
        region_note_en="Pucca bigha used in parts of Bihar and Uttar Pradesh (~0.625 acre).",
        region_note_bn="বিহার ও উত্তর প্রদেশের প্রচলিত পাক্কা বিঘা (~০.৬২৫ একর)।",
    ),
    "nepal_terai": BighaPreset(
        id="nepal_terai",
        name_en="Nepal Terai Bigha (6,772.63 m²)",
        name_bn="নেপাল তরাই বিঘা (৬,৭৭২.৬৩ বর্গমিটার)",
        sqm_per_bigha=6772.63,
        decimals_approx=167.35,
        region_note_en="Standard Nepal Terai bigha (20 kattha ≈ 0.6773 ha).",
        region_note_bn="নেপালের তরাই অঞ্চলের প্রচলিত বিঘা (~০.৬৭৭৩ হেক্টর)।",
    ),
    "custom": BighaPreset(
        id="custom",
        name_en="Custom Regional Bigha (specify m²)",
        name_bn="কাস্টম আঞ্চলিক বিঘা (বর্গমিটার নির্ধারণ করুন)",
        sqm_per_bigha=1335.46,
        decimals_approx=33.0,
        region_note_en="Specify exact square meters per bigha for your locality.",
        region_note_bn="আপনার এলাকার প্রকৃত ১ বিঘা = কত বর্গমিটার তা উল্লেখ করুন।",
    ),
}

AREA_UNITS_META = [
    {"id": "bigha", "name_en": "Bigha", "name_bn": "বিঘা"},
    {"id": "decimal", "name_en": "Decimal (Shotangsho)", "name_bn": "শতাংশ"},
    {"id": "acre", "name_en": "Acre", "name_bn": "একর"},
    {"id": "hectare", "name_en": "Hectare", "name_bn": "হেক্টর"},
    {"id": "sqm", "name_en": "Square Meter (m²)", "name_bn": "বর্গমিটার (m²)"},
]


def resolve_bigha_sqm(
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    """Resolve square meters per bigha from preset + optional custom override."""
    std = bigha_standard or DEFAULT_NEW_BIGHA_STANDARD
    if std == "custom":
        if custom_bigha_sqm is None or custom_bigha_sqm <= 0:
            raise ValueError("custom_bigha_sqm must be a positive number when bigha_standard is 'custom'.")
        return float(custom_bigha_sqm)
    preset = BIGHA_PRESETS.get(std)
    if preset is None:
        raise ValueError(f"Unsupported bigha_standard: {std}")
    return preset.sqm_per_bigha


def area_to_sqm(
    area: float,
    unit: str,
    *,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    if unit == "sqm":
        return float(area)
    if unit == "decimal":
        return float(area) * SQM_PER_DECIMAL
    if unit == "bigha":
        return float(area) * resolve_bigha_sqm(bigha_standard, custom_bigha_sqm)
    if unit == "acre":
        return float(area) * SQM_PER_ACRE
    if unit == "hectare":
        return float(area) * SQM_PER_HECTARE
    raise ValueError(f"Unsupported area unit: {unit}")


def sqm_to_area(
    sqm: float,
    unit: str,
    *,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    if unit == "sqm":
        return float(sqm)
    if unit == "decimal":
        return float(sqm) / SQM_PER_DECIMAL
    if unit == "bigha":
        return float(sqm) / resolve_bigha_sqm(bigha_standard, custom_bigha_sqm)
    if unit == "acre":
        return float(sqm) / SQM_PER_ACRE
    if unit == "hectare":
        return float(sqm) / SQM_PER_HECTARE
    raise ValueError(f"Unsupported area unit: {unit}")


def area_to_hectares(
    area: float,
    unit: str,
    *,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    return area_to_sqm(
        area,
        unit,
        bigha_standard=bigha_standard,
        custom_bigha_sqm=custom_bigha_sqm,
    ) / SQM_PER_HECTARE


def hectares_to_area(
    hectares: float,
    unit: str,
    *,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    return sqm_to_area(
        float(hectares) * SQM_PER_HECTARE,
        unit,
        bigha_standard=bigha_standard,
        custom_bigha_sqm=custom_bigha_sqm,
    )


def convert_area(
    area: float,
    from_unit: str,
    to_unit: str,
    *,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    if from_unit == to_unit:
        return float(area)
    sqm = area_to_sqm(
        area,
        from_unit,
        bigha_standard=bigha_standard,
        custom_bigha_sqm=custom_bigha_sqm,
    )
    return sqm_to_area(
        sqm,
        to_unit,
        bigha_standard=bigha_standard,
        custom_bigha_sqm=custom_bigha_sqm,
    )
