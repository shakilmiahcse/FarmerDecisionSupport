"""Cobweb Theorem & Herd-Planting Oversupply Risk Engine.

Detects when farmers are rushing into a crop because of high current spot prices,
predicts harvest-time price collapse using our trained ML model, and suggests safer alternatives.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

import numpy as np

from app.config import CROP_CATALOG, REGIONS
from app.ml.inference import ml_engine
from app.schemas.models import (
    BilingualText,
    MarketCropSignal,
    MarketRadarResponse,
    RiskLevel,
    SeasonType,
)

# Subtle regional supply-intensity adjustments (e.g., Bogura/Rangpur potato belt)
REGIONAL_AREA_BIAS: Dict[str, Dict[str, float]] = {
    "bogura": {"potato": 6.0, "chili": 4.0, "mustard": -3.0},
    "rangpur": {"potato": 8.0, "maize": -4.0},
    "rajshahi": {"onion": 7.0, "tomato": 5.0, "lentil": -4.0},
    "jashore": {"tomato": 6.0, "chili": 5.0, "mustard": -4.0},
    "dinajpur": {"boro_rice": 3.0, "wheat": -4.0, "maize": -3.0},
}


def evaluate_crop_market_risk(
    crop_id: str,
    region_id: str = "bogura",
) -> Tuple[float, float, float, RiskLevel, float, float]:
    """Return (forecast_harvest_price, price_change_pct_vs_spot, oversupply_risk_score, risk_level, area_change_pct, crash_price)."""
    crop = CROP_CATALOG[crop_id]
    regional_bias = REGIONAL_AREA_BIAS.get(region_id, {}).get(crop_id, 0.0)
    area_change_pct = round(crop.regional_area_change_pct + regional_bias, 1)

    spot_ratio = crop.current_spot_price_bdt_kg / crop.baseline_price_bdt_kg
    harvest_ratio = ml_engine.predict_harvest_price_ratio(
        crop_id=crop_id,
        spot_to_base_ratio=spot_ratio,
        regional_area_change_pct=area_change_pct,
        cold_storage_fill_pct=crop.cold_storage_fill_pct,
        weather_supply_shock=0.0,
    )

    forecast_price = round(crop.baseline_price_bdt_kg * harvest_ratio, 1)
    price_change_vs_spot_pct = round(
        ((forecast_price - crop.current_spot_price_bdt_kg) / crop.current_spot_price_bdt_kg) * 100.0,
        1,
    )

    # Cobweb oversupply risk score (0-100)
    area_component = max(0.0, area_change_pct) * 1.45
    spot_bubble = max(0.0, (spot_ratio - 1.15) * 45.0)
    storage_pressure = max(0.0, (crop.cold_storage_fill_pct - 55.0) * 0.55)
    perish_factor = crop.perishability_index * 16.0 if area_change_pct > 10 else 0.0

    risk_score = float(np.clip(area_component + spot_bubble + storage_pressure + perish_factor, 6.0, 97.0))

    if risk_score >= 72.0:
        risk_level: RiskLevel = "CRITICAL"
    elif risk_score >= 52.0:
        risk_level = "HIGH"
    elif risk_score >= 28.0:
        risk_level = "MODERATE"
    else:
        risk_level = "LOW"

    # Downside stress-test price (severe harvest glut scenario)
    crash_discount = 0.28 if risk_level in ("CRITICAL", "HIGH") else 0.16
    crash_price = round(forecast_price * (1.0 - crash_discount), 1)

    return (
        forecast_price,
        price_change_vs_spot_pct,
        round(risk_score, 1),
        risk_level,
        area_change_pct,
        crash_price,
    )


def build_market_radar(region_id: str, season: SeasonType) -> MarketRadarResponse:
    """Build full regional Anti-Herd Cobweb Market Radar for a season."""
    region = REGIONS.get(region_id, REGIONS["bogura"])
    season_crops = [c for c in CROP_CATALOG.values() if season in c.seasons]
    if not season_crops:
        season_crops = list(CROP_CATALOG.values())

    evaluated = []
    for crop in season_crops:
        f_price, pct_chg, risk_score, risk_level, area_chg, _ = evaluate_crop_market_risk(
            crop.id, region.id
        )
        evaluated.append((crop, f_price, pct_chg, risk_score, risk_level, area_chg))

    # Pick lowest-risk high-opportunity crop as safer alternative for trapped crops
    safest_sorted = sorted(evaluated, key=lambda x: x[3])
    best_safe_crop = safest_sorted[0][0] if safest_sorted else None

    signals: List[MarketCropSignal] = []
    high_risk_count = 0
    opportunity_count = 0

    for crop, f_price, pct_chg, risk_score, risk_level, area_chg in sorted(
        evaluated, key=lambda x: x[3], reverse=True
    ):
        safer_id: Optional[str] = None
        safer_name: Optional[BilingualText] = None

        if risk_level == "CRITICAL":
            high_risk_count += 1
            badge = "HERD_CRASH_TRAP"
            if best_safe_crop and best_safe_crop.id != crop.id:
                safer_id = best_safe_crop.id
                safer_name = BilingualText(en=best_safe_crop.name_en, bn=best_safe_crop.name_bn)
            advisory = BilingualText(
                en=(
                    f"Scenario warning: the catalog reference price is ৳{crop.current_spot_price_bdt_kg:.0f}/kg and modeled "
                    f"regional area pressure is +{area_chg:.0f}% for {region.name_en.split(' ')[0]}. The model estimates "
                    f"a harvest price near ৳{f_price:.0f}/kg ({pct_chg:.0f}%); this is not a live quote or acreage survey. "
                    f"Consider diversifying into {best_safe_crop.name_en if best_safe_crop else 'lower-risk crops'}."
                ),
                bn=(
                    f"দৃশ্যপট সতর্কতা: ক্যাটালগের রেফারেন্স দাম ৳{crop.current_spot_price_bdt_kg:.0f}/কেজি এবং "
                    f"{region.name_bn.split(' ')[0]} অঞ্চলে মডেল করা আবাদ-চাপ +{area_chg:.0f}%। হার্ভেস্ট দাম "
                    f"~৳{f_price:.0f}/কেজি ({pct_chg:.0f}%) হতে পারে—এটি লাইভ দাম বা আবাদ জরিপ নয়। "
                    f"ঝুঁকি কমাতে {best_safe_crop.name_bn if best_safe_crop else 'বিকল্প ফসল'} বিবেচনা করুন।"
                ),
            )
        elif risk_level == "HIGH":
            high_risk_count += 1
            badge = "OVERCROWDED_CAUTION"
            if best_safe_crop and best_safe_crop.id != crop.id:
                safer_id = best_safe_crop.id
                safer_name = BilingualText(en=best_safe_crop.name_en, bn=best_safe_crop.name_bn)
            advisory = BilingualText(
                en=(
                    f"Modeled area-pressure scenario: +{area_chg:.0f}%. Estimated harvest price is ৳{f_price:.0f}/kg; "
                    f"this is a catalog-based estimate, not live market data. Verify prices and acreage locally."
                ),
                bn=(
                    f"মডেল করা আবাদ-চাপ +{area_chg:.0f}%। হার্ভেস্ট মূল্য ৳{f_price:.0f}/কেজি অনুমান; "
                    f"এটি ক্যাটালগভিত্তিক, লাইভ বাজারতথ্য নয়। স্থানীয় দাম ও আবাদ যাচাই করুন।"
                ),
            )
        elif area_chg <= -2.0:
            opportunity_count += 1
            badge = "UNDER_PLANTED_OPPORTUNITY"
            advisory = BilingualText(
                en=(
                    f"Catalog scenario assumes an area shift of {area_chg:.0f}% and estimates harvest price near "
                    f"৳{f_price:.0f}/kg. Verify local supply and prices; this is not a measured acreage survey."
                ),
                bn=(
                    f"ক্যাটালগ দৃশ্যপটে আবাদ পরিবর্তন {area_chg:.0f}% ধরে হার্ভেস্ট দাম ~৳{f_price:.0f}/কেজি অনুমান। "
                    f"এটি মাঠের আবাদ জরিপ নয়—স্থানীয় জোগান ও দাম যাচাই করুন।"
                ),
            )
        else:
            opportunity_count += 1
            badge = "BALANCED_STABLE"
            advisory = BilingualText(
                en=f"Catalog scenario uses {area_chg:+.0f}% regional area pressure and estimates harvest price near ৳{f_price:.0f}/kg; verify locally.",
                bn=f"ক্যাটালগ দৃশ্যপটে আঞ্চলিক আবাদ-চাপ {area_chg:+.0f}% এবং হার্ভেস্ট মূল্য ~৳{f_price:.0f}/কেজি অনুমান; স্থানীয়ভাবে যাচাই করুন।",
            )

        signals.append(
            MarketCropSignal(
                crop_id=crop.id,
                name=BilingualText(en=crop.name_en, bn=crop.name_bn),
                category=crop.category,
                current_spot_price_bdt_kg=crop.current_spot_price_bdt_kg,
                historical_avg_price_bdt_kg=crop.baseline_price_bdt_kg,
                forecast_harvest_price_bdt_kg=f_price,
                expected_price_change_pct=pct_chg,
                regional_area_change_pct=area_chg,
                cold_storage_fill_pct=crop.cold_storage_fill_pct,
                cobweb_pressure_index=risk_score,
                oversupply_risk=risk_level,
                action_badge=badge,
                advisory=advisory,
                safer_alternative_id=safer_id,
                safer_alternative_name=safer_name,
            )
        )

    return MarketRadarResponse(
        region_id=region.id,
        season=season,
        updated_at=datetime.now(timezone.utc).isoformat(),
        summary_headline=BilingualText(
            en=f"{high_risk_count} crops face herd-planting price crash risk this season; {opportunity_count} crops show safe margin stability.",
            bn=f"এই মৌসুমে {high_risk_count}টি ফসলে হুজুগে চাষের কারণে দাম পড়ে যাওয়ার ঝুঁকি আছে; {opportunity_count}টি ফসল নিরাপদ ও লাভজনক।",
        ),
        high_risk_count=high_risk_count,
        opportunity_count=opportunity_count,
        signals=signals,
    )
