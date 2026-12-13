"""Farm Economics, Labor Wage, and Organic vs Chemical vs Hybrid ROI Engine."""

from __future__ import annotations

from typing import Dict, List

from app.config import CROP_CATALOG, REGIONS
from app.ml.inference import ml_engine
from app.schemas.models import (
    BilingualText,
    CostBreakdown,
    EconomicsRequest,
    EconomicsResponse,
    FertilizerStrategy,
    StrategyComparison,
)
from app.services.irrigation_engine import area_to_hectares
from app.services.market_cobweb import evaluate_crop_market_risk

STRATEGY_META: Dict[FertilizerStrategy, Dict] = {
    "chemical": {
        "label": BilingualText(en="Chemical Fertilizer (Urea/TSP/MoP)", bn="রাসায়নিক সার (ইউরিয়া/টিএসপি/এমওপি)"),
        "description": BilingualText(
            en="High short-term vegetative boost, higher cash fertilizer spend, and lower long-term soil organic matter.",
            bn="দ্রুত ফলন পাওয়া যায়, তবে নগদ সার খরচ বেশি এবং দীর্ঘমেয়াদে মাটির উর্বরতা কমে।",
        ),
        "soil_health_index": 56,
        "price_mult": 1.0,
        "pest_mult": 1.05,
        "labor_mult": 1.0,
    },
    "organic": {
        "label": BilingualText(en="Natural / Organic (Compost & Vermicompost)", bn="প্রাকৃতিক / জৈব সার (গোবর ও কেঁচো সার)"),
        "description": BilingualText(
            en="Lower chemical cash outlay, builds rich living soil, and earns an organic market premium (+12–20%).",
            bn="রাসায়নিক খরচ কম, মাটির স্বাস্থ্য দারুণ ভালো থাকে এবং নিরাপদ ফসলের জন্য বাড়তি বাজারদর (+১২-২০%) পাওয়া যায়।",
        ),
        "soil_health_index": 94,
        "price_mult": None,  # Uses crop.organic_premium_pct
        "pest_mult": 0.78,
        "labor_mult": 1.06,
    },
    "hybrid": {
        "label": BilingualText(en="Integrated / Hybrid (60% Chem + 40% Organic)", bn="সমন্বিত সার (৬০% রাসায়নিক + ৪০% জৈব)"),
        "description": BilingualText(
            en="Agronomist-recommended INM balance: highest nutrient uptake efficiency, peak yield, and resilient profit margin.",
            bn="কৃষি বিজ্ঞানীদের সেরা পদ্ধতি: সারের অপচয় কমে, সর্বোচ্চ ফলন ও ঝুঁকিমুক্ত লাভ নিশ্চিত হয়।",
        ),
        "soil_health_index": 82,
        "price_mult": 1.05,
        "pest_mult": 0.88,
        "labor_mult": 1.02,
    },
}


def compute_strategy_economics(
    crop_id: str,
    region_id: str,
    area_ha: float,
    labor_wage_bdt: float,
    predicted_yield_kg_ha: float,
    harvest_price_bdt_kg: float,
    crash_price_bdt_kg: float,
    strategy: FertilizerStrategy,
    irrigations_saved: int = 1,
) -> StrategyComparison:
    crop = CROP_CATALOG[crop_id]
    meta = STRATEGY_META[strategy]

    yield_plot_kg = round(predicted_yield_kg_ha * area_ha, 1)

    if strategy == "organic":
        effective_price = round(harvest_price_bdt_kg * (1.0 + crop.organic_premium_pct / 100.0), 1)
        effective_crash = round(crash_price_bdt_kg * (1.0 + crop.organic_premium_pct / 100.0), 1)
        fert_cost = crop.organic_fert_bdt_ha * area_ha
    elif strategy == "hybrid":
        effective_price = round(harvest_price_bdt_kg * meta["price_mult"], 1)
        effective_crash = round(crash_price_bdt_kg * meta["price_mult"], 1)
        fert_cost = crop.hybrid_fert_bdt_ha * area_ha
    else:
        effective_price = round(harvest_price_bdt_kg, 1)
        effective_crash = round(crash_price_bdt_kg, 1)
        fert_cost = crop.chemical_fert_bdt_ha * area_ha

    seed_cost = crop.seed_cost_bdt_ha * area_ha
    labor_days = crop.labor_days_ha * area_ha * meta["labor_mult"]
    labor_cost = labor_days * labor_wage_bdt

    effective_irrigations = max(1, crop.irrigation_events - min(irrigations_saved, max(0, crop.irrigation_events - 1)))
    saved_events = crop.irrigation_events - effective_irrigations
    irrigation_savings = round(saved_events * crop.irrigation_cost_per_event_bdt_ha * area_ha, 0)
    irrigation_cost = effective_irrigations * crop.irrigation_cost_per_event_bdt_ha * area_ha

    pest_cost = crop.pest_protection_bdt_ha * area_ha * meta["pest_mult"]
    # Harvest bagging + local market transport (~৳1.35/kg for bulky crops, capped cleanly)
    transport_rate = 1.15 if crop.category in ("tuber", "vegetable") else 1.55
    transport_cost = yield_plot_kg * transport_rate

    total_cost = seed_cost + labor_cost + fert_cost + irrigation_cost + pest_cost + transport_cost
    gross_revenue = yield_plot_kg * effective_price
    net_profit = gross_revenue - total_cost
    crash_net_profit = (yield_plot_kg * effective_crash) - total_cost
    roi_pct = (net_profit / max(total_cost, 1.0)) * 100.0
    break_even = total_cost / max(yield_plot_kg, 1.0)

    return StrategyComparison(
        strategy=strategy,
        label=meta["label"],
        description=meta["description"],
        expected_yield_kg=round(yield_plot_kg, 1),
        farmgate_price_bdt_kg=effective_price,
        cost_breakdown=CostBreakdown(
            seed_bdt=round(seed_cost, 0),
            labor_bdt=round(labor_cost, 0),
            fertilizer_bdt=round(fert_cost, 0),
            irrigation_bdt=round(irrigation_cost, 0),
            pest_control_bdt=round(pest_cost, 0),
            harvest_transport_bdt=round(transport_cost, 0),
            total_cost_bdt=round(total_cost, 0),
        ),
        gross_revenue_bdt=round(gross_revenue, 0),
        net_profit_bdt=round(net_profit, 0),
        crash_net_profit_bdt=round(crash_net_profit, 0),
        roi_pct=round(roi_pct, 1),
        break_even_price_bdt_kg=round(break_even, 2),
        soil_health_index=meta["soil_health_index"],
        weather_irrigation_savings_bdt=irrigation_savings,
        recommended=False,
    )


def simulate_crop_economics(req: EconomicsRequest) -> EconomicsResponse:
    crop = CROP_CATALOG.get(req.crop_id, CROP_CATALOG["potato"])
    region = REGIONS.get(req.region_id, REGIONS["bogura"])
    area_ha = area_to_hectares(
        req.land_area,
        req.area_unit,
        req.bigha_standard,
        req.custom_bigha_sqm,
    )
    season = crop.seasons[0]

    forecast_price, _, _, _, _, crash_price = evaluate_crop_market_risk(crop.id, region.id)
    base_price = req.custom_expected_price_bdt_kg or forecast_price
    if req.custom_expected_price_bdt_kg:
        crash_price = round(base_price * 0.75, 1)

    strategies: List[StrategyComparison] = []
    for strat in ("hybrid", "organic", "chemical"):
        pred_yield_ha, _, _ = ml_engine.predict_yield_with_interval(
            crop_id=crop.id,
            soil_n=req.soil_n,
            soil_p=req.soil_p,
            soil_k=req.soil_k,
            soil_ph=req.soil_ph,
            temp_c=region.avg_temp_c,
            seasonal_rain_mm=region.seasonal_rain_mm,
            humidity_pct=region.avg_humidity,
            soil_type=req.soil_type,
            season=season,
            fert_strategy=strat,
        )
        strategies.append(
            compute_strategy_economics(
                crop_id=crop.id,
                region_id=region.id,
                area_ha=area_ha,
                labor_wage_bdt=req.labor_wage_bdt,
                predicted_yield_kg_ha=pred_yield_ha,
                harvest_price_bdt_kg=base_price,
                crash_price_bdt_kg=crash_price,
                strategy=strat,
                irrigations_saved=req.irrigations_saved_by_weather,
            )
        )

    # Pick best strategy by risk-adjusted net profit + soil sustainability
    best = max(strategies, key=lambda s: s.net_profit_bdt + s.soil_health_index * 120.0)
    best.recommended = True
    chem = next(s for s in strategies if s.strategy == "chemical")
    profit_delta = best.net_profit_bdt - chem.net_profit_bdt

    summary_advice = BilingualText(
        en=(
            f"At ৳{req.labor_wage_bdt:.0f}/day labor wage, {best.label.en} delivers the strongest margin "
            f"(৳{best.net_profit_bdt:,.0f} net profit, {best.roi_pct:.0f}% ROI, break-even ৳{best.break_even_price_bdt_kg:.1f}/kg)"
            + (f" — beating pure chemical by ৳{profit_delta:,.0f}." if profit_delta > 0 else ".")
        ),
        bn=(
            f"দৈনিক ৳{req.labor_wage_bdt:.0f} লেবার মজুরিতে {best.label.bn} সবচেয়ে লাভজনক "
            f"(নিট লাভ ৳{best.net_profit_bdt:,.0f}, ROI {best.roi_pct:.0f}%, উৎপাদন খরচ ৳{best.break_even_price_bdt_kg:.1f}/কেজি)"
            + (f" — শুধু রাসায়নিকের চেয়ে ৳{profit_delta:,.0f} বেশি লাভ।" if profit_delta > 0 else "।")
        ),
    )

    return EconomicsResponse(
        crop_id=crop.id,
        crop_name=BilingualText(en=crop.name_en, bn=crop.name_bn),
        land_area=req.land_area,
        area_unit=req.area_unit,
        labor_wage_bdt=req.labor_wage_bdt,
        total_labor_days=round(crop.labor_days_ha * area_ha, 1),
        baseline_harvest_price_bdt_kg=base_price,
        crash_price_bdt_kg=crash_price,
        best_strategy=best.strategy,
        summary_advice=summary_advice,
        strategies=strategies,
    )
