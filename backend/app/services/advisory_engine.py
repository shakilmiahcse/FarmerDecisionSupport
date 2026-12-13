"""Unified Crop Decision & Profit-Risk Ranking Service.

Combines:
1. Local ML Crop Suitability Classifier
2. Local ML Yield Regressor with Confidence Intervals
3. Local ML Cobweb Harvest-Price & Oversupply Crash Model
4. Labor Wage + Organic/Chemical/Hybrid Economics Calculator
"""

from __future__ import annotations

from typing import List

import numpy as np

from app.config import CROP_CATALOG, REGIONS
from app.ml.inference import ml_engine
from app.schemas.models import (
    BilingualText,
    CropAdvisorRequest,
    CropAdvisorResponse,
    CropRecommendationItem,
)
from app.services.economics_engine import compute_strategy_economics
from app.services.irrigation_engine import area_to_hectares
from app.services.market_cobweb import evaluate_crop_market_risk


def generate_crop_recommendations(req: CropAdvisorRequest) -> CropAdvisorResponse:
    region = REGIONS.get(req.region_id, REGIONS["bogura"])
    area_ha = area_to_hectares(
        req.land_area,
        req.area_unit,
        req.bigha_standard,
        req.custom_bigha_sqm,
    )

    temp_c = req.temperature_c if req.temperature_c is not None else region.avg_temp_c
    rain_mm = req.seasonal_rain_mm if req.seasonal_rain_mm is not None else region.seasonal_rain_mm
    humidity = req.humidity_pct if req.humidity_pct is not None else region.avg_humidity

    suit_scores = ml_engine.predict_suitability_scores(
        soil_n=req.soil_n,
        soil_p=req.soil_p,
        soil_k=req.soil_k,
        soil_ph=req.soil_ph,
        temp_c=temp_c,
        seasonal_rain_mm=rain_mm,
        humidity_pct=humidity,
        soil_type=req.soil_type,
        season=req.season,
    )

    items: List[CropRecommendationItem] = []

    for crop in CROP_CATALOG.values():
        suit_score = suit_scores.get(crop.id, 50.0)
        y_mean_ha, y_low_ha, y_high_ha = ml_engine.predict_yield_with_interval(
            crop_id=crop.id,
            soil_n=req.soil_n,
            soil_p=req.soil_p,
            soil_k=req.soil_k,
            soil_ph=req.soil_ph,
            temp_c=temp_c,
            seasonal_rain_mm=rain_mm,
            humidity_pct=humidity,
            soil_type=req.soil_type,
            season=req.season,
            fert_strategy=req.fertilizer_strategy,
        )

        f_price, pct_chg, risk_score, risk_level, area_chg, crash_price = evaluate_crop_market_risk(
            crop.id, region.id
        )

        econ = compute_strategy_economics(
            crop_id=crop.id,
            region_id=region.id,
            area_ha=area_ha,
            labor_wage_bdt=req.labor_wage_bdt,
            predicted_yield_kg_ha=y_mean_ha,
            harvest_price_bdt_kg=f_price,
            crash_price_bdt_kg=crash_price,
            strategy=req.fertilizer_strategy,
            irrigations_saved=1,
        )

        # Risk-adjusted composite decision score (0-100):
        # Rewards high soil-weather suitability, strong ROI, positive crash-scenario survival,
        # and heavily penalizes herd-planting oversupply traps!
        roi_norm = float(np.clip((econ.roi_pct + 20.0) / 140.0 * 100.0, 0.0, 100.0))
        market_safety = 100.0 - risk_score
        crash_survival_bonus = 12.0 if econ.crash_net_profit_bdt > 0 else -14.0

        decision_score = round(
            float(
                np.clip(
                    0.34 * suit_score
                    + 0.30 * roi_norm
                    + 0.36 * market_safety
                    + crash_survival_bonus,
                    12.0,
                    98.0,
                )
            ),
            1,
        )

        herd_warning = None
        if risk_level in ("CRITICAL", "HIGH"):
            herd_warning = BilingualText(
                en=(
                    f"Catalog scenario warning: +{area_chg:.0f}% modeled regional area pressure and a "
                    f"৳{crop.current_spot_price_bdt_kg:.0f}/kg reference price imply a harvest estimate near "
                    f"৳{f_price:.0f}/kg. Verify local prices and planting data."
                ),
                bn=(
                    f"ক্যাটালগ দৃশ্যপট সতর্কতা: ৳{crop.current_spot_price_bdt_kg:.0f}/কেজি রেফারেন্স দাম ও "
                    f"+{area_chg:.0f}% মডেল করা আবাদ-চাপ ধরে হার্ভেস্ট মূল্য ~৳{f_price:.0f}/কেজি অনুমান। "
                    f"স্থানীয় দাম ও আবাদ যাচাই করুন।"
                ),
            )

        if econ.net_profit_bdt <= 0 or (risk_level == "CRITICAL" and econ.crash_net_profit_bdt < 0):
            verdict = "AVOID_LOSS_RISK"
            verdict_reason = BilingualText(
                en="The modeled harvest-price stress scenario results in a net loss. Verify local costs and prices before choosing an alternative.",
                bn="মডেল করা হার্ভেস্ট-দাম চাপের দৃশ্যপটে লোকসান দেখাচ্ছে। বিকল্প বাছার আগে স্থানীয় খরচ ও দাম যাচাই করুন।",
            )
        elif risk_level in ("CRITICAL", "HIGH"):
            verdict = "CAUTION_MARKET_RISK"
            verdict_reason = BilingualText(
                en="Good agronomic fit, but overcrowded sowing creates sharp harvest price-drop risk.",
                bn="মাটি ও আবহাওয়া উপযুক্ত হলেও অতিরিক্ত চাষের কারণে বাজারদর পড়ে যাওয়ার ঝুঁকি আছে।",
            )
        elif decision_score >= 72.0 and econ.roi_pct >= 35.0:
            verdict = "STRONG_BUY_PLANT"
            verdict_reason = BilingualText(
                en="Optimal balance of high ML yield fit, low market crash risk, and resilient net profit.",
                bn="মাটি-আবহাওয়ায় উচ্চ ফলন, কম বাজার ঝুঁকি এবং নিশ্চিত লাভের সেরা সমন্বয়।",
            )
        else:
            verdict = "GOOD_OPTION"
            verdict_reason = BilingualText(
                en="Solid agronomic fit with steady expected harvest pricing and manageable risk.",
                bn="ভালো ফলন ও স্থিতিশীল বাজারদর — নিরাপদ বিকল্প হিসেবে চাষ করা যায়।",
            )

        drivers = ml_engine.explain_crop_drivers(
            crop_id=crop.id,
            soil_n=req.soil_n,
            soil_p=req.soil_p,
            soil_k=req.soil_k,
            soil_ph=req.soil_ph,
            temp_c=temp_c,
            seasonal_rain_mm=rain_mm,
            humidity_pct=humidity,
            soil_type=req.soil_type,
            season=req.season,
        )

        items.append(
            CropRecommendationItem(
                crop_id=crop.id,
                name=BilingualText(en=crop.name_en, bn=crop.name_bn),
                category=crop.category,
                duration_days=crop.duration_days,
                season_match=req.season in crop.seasons,
                suitability_score=suit_score,
                predicted_yield_kg_ha=y_mean_ha,
                predicted_yield_for_plot_kg=round(y_mean_ha * area_ha, 1),
                yield_confidence_low_kg=round(y_low_ha * area_ha, 1),
                yield_confidence_high_kg=round(y_high_ha * area_ha, 1),
                current_spot_price_bdt_kg=crop.current_spot_price_bdt_kg,
                forecast_harvest_price_bdt_kg=f_price,
                price_change_pct=pct_chg,
                oversupply_risk=risk_level,
                oversupply_risk_score=risk_score,
                regional_area_change_pct=area_chg,
                herd_trap_warning=herd_warning,
                total_cost_bdt=econ.cost_breakdown.total_cost_bdt,
                expected_revenue_bdt=econ.gross_revenue_bdt,
                expected_net_profit_bdt=econ.net_profit_bdt,
                crash_scenario_profit_bdt=econ.crash_net_profit_bdt,
                roi_pct=econ.roi_pct,
                break_even_price_bdt_kg=econ.break_even_price_bdt_kg,
                decision_score=decision_score,
                verdict=verdict,
                verdict_reason=verdict_reason,
                top_drivers=drivers,
            )
        )

    items.sort(key=lambda x: x.decision_score, reverse=True)
    herd_traps = [i for i in items if i.oversupply_risk in ("CRITICAL", "HIGH")]

    ml_engine.ensure_loaded()
    return CropAdvisorResponse(
        region_id=region.id,
        season=req.season,
        land_area=req.land_area,
        area_unit=req.area_unit,
        area_hectares=round(area_ha, 4),
        weather_context={
            "temp_c": round(temp_c, 1),
            "seasonal_rain_mm": round(rain_mm, 1),
            "humidity_pct": round(humidity, 1),
        },
        model_version=ml_engine.model_card.get("version", "1.0.0"),
        top_recommendation=items[0],
        herd_trap_alerts=herd_traps,
        recommendations=items,
    )
