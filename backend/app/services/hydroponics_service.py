"""Hydroponics domain intelligence: threshold alert evaluation & unit-economics profitability."""

from __future__ import annotations

from typing import Any, Dict, List, Optional


def evaluate_water_quality_alerts(
    reading: Dict[str, Any],
    reservoir: Optional[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Evaluate a water quality reading against reservoir target bounds and return alert specs."""
    if reservoir is None:
        return []

    alerts: List[Dict[str, Any]] = []
    res_name = reservoir.get("name", "Reservoir")

    ph = reading.get("ph")
    if ph is not None:
        ph_min = float(reservoir["target_ph_min"])
        ph_max = float(reservoir["target_ph_max"])
        if ph < ph_min or ph > ph_max:
            drift = max(ph_min - ph, ph - ph_max)
            severity = "critical" if drift >= 0.8 else "high" if drift >= 0.4 else "warning"
            direction = "low" if ph < ph_min else "high"
            alerts.append(
                {
                    "category": "ph_drift",
                    "severity": severity,
                    "title": f"pH {direction} in {res_name}: {ph:.2f} (target {ph_min:.1f}–{ph_max:.1f})",
                    "details": (
                        f"Measured pH {ph:.2f} is outside reservoir target range ({ph_min:.1f}–{ph_max:.1f}). "
                        "Nutrient lockout risk increases outside optimal hydroponic pH."
                    ),
                }
            )

    ec = reading.get("ec_ms_cm")
    if ec is not None:
        ec_min = float(reservoir["target_ec_min_ms_cm"])
        ec_max = float(reservoir["target_ec_max_ms_cm"])
        if ec < ec_min or ec > ec_max:
            drift = max(ec_min - ec, ec - ec_max)
            severity = "critical" if drift >= 1.0 else "high" if drift >= 0.5 else "warning"
            direction = "low (dilute)" if ec < ec_min else "high (salt stress)"
            alerts.append(
                {
                    "category": "ec_drift",
                    "severity": severity,
                    "title": f"EC {direction} in {res_name}: {ec:.2f} mS/cm (target {ec_min:.1f}–{ec_max:.1f})",
                    "details": (
                        f"Measured EC {ec:.2f} mS/cm is outside target ({ec_min:.1f}–{ec_max:.1f} mS/cm). "
                        "Check nutrient dosing or top up with fresh water."
                    ),
                }
            )

    do_val = reading.get("dissolved_oxygen_mg_l")
    if do_val is not None:
        do_min = float(reservoir["target_do_min_mg_l"])
        if do_val < do_min:
            severity = "critical" if do_val < max(3.5, do_min - 2.0) else "high"
            alerts.append(
                {
                    "category": "low_do",
                    "severity": severity,
                    "title": f"Low dissolved oxygen in {res_name}: {do_val:.1f} mg/L (min {do_min:.1f})",
                    "details": (
                        f"Dissolved oxygen dropped to {do_val:.1f} mg/L. Inspect air pump, air stones, "
                        "and water temperature immediately to prevent root hypoxia/Pythium."
                    ),
                }
            )

    wtemp = reading.get("water_temp_c")
    if wtemp is not None:
        t_min = float(reservoir["target_water_temp_min_c"])
        t_max = float(reservoir["target_water_temp_max_c"])
        if wtemp > t_max or wtemp < t_min:
            severity = "critical" if wtemp >= t_max + 4.0 else "high" if wtemp > t_max else "warning"
            alerts.append(
                {
                    "category": "high_water_temp",
                    "severity": severity,
                    "title": f"Water temperature out of range in {res_name}: {wtemp:.1f}°C (target {t_min:.0f}–{t_max:.0f}°C)",
                    "details": (
                        f"Measured water temperature is {wtemp:.1f}°C. Warm solution lowers dissolved oxygen "
                        "and elevates root-rot risk."
                    ),
                }
            )

    return alerts


def compute_cycle_profitability(
    cycle: Dict[str, Any],
    harvests: List[Dict[str, Any]],
    costs: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Compute profitability per plant, per channel/bed, per m², and per crop cycle."""
    plant_count = max(1, int(cycle["plant_count"]))
    channel_or_bed_count = max(1, int(cycle["channel_or_bed_count"]))
    area_sqm = max(0.01, float(cycle["allocated_area_sqm"]))

    total_yield = sum(float(h["total_yield_kg"]) for h in harvests)
    marketable_yield = sum(float(h["marketable_yield_kg"]) for h in harvests)
    rejected = sum(float(h["rejected_kg"]) for h in harvests)
    total_revenue = sum(
        float(h["marketable_yield_kg"]) * float(h["sale_price_per_kg_bdt"]) for h in harvests
    )

    cost_by_cat: Dict[str, float] = {}
    for entry in costs:
        cat = str(entry["category"])
        cost_by_cat[cat] = round(cost_by_cat.get(cat, 0.0) + float(entry["amount_bdt"]), 2)
    total_cost = round(sum(cost_by_cat.values()), 2)

    net_profit = round(total_revenue - total_cost, 2)
    roi_pct = round((net_profit / total_cost) * 100.0, 1) if total_cost > 0 else 0.0
    reject_rate = round((rejected / total_yield) * 100.0, 1) if total_yield > 0 else 0.0
    break_even = round(total_cost / marketable_yield, 2) if marketable_yield > 0 else None

    return {
        "cycle_id": int(cycle["id"]),
        "crop_id": str(cycle["crop_id"]),
        "crop_name_en": str(cycle["crop_name_en"]),
        "crop_name_bn": str(cycle["crop_name_bn"]),
        "system_name": str(cycle["system_name"]),
        "plant_count": plant_count,
        "channel_or_bed_count": channel_or_bed_count,
        "allocated_area_sqm": round(area_sqm, 2),
        "total_yield_kg": round(total_yield, 2),
        "marketable_yield_kg": round(marketable_yield, 2),
        "rejected_kg": round(rejected, 2),
        "reject_rate_pct": reject_rate,
        "total_revenue_bdt": round(total_revenue, 2),
        "cost_by_category_bdt": cost_by_cat,
        "total_cost_bdt": total_cost,
        "net_profit_bdt": net_profit,
        "roi_pct": roi_pct,
        "break_even_price_per_kg_bdt": break_even,
        "cost_per_plant_bdt": round(total_cost / plant_count, 2),
        "profit_per_plant_bdt": round(net_profit / plant_count, 2),
        "cost_per_channel_or_bed_bdt": round(total_cost / channel_or_bed_count, 2),
        "profit_per_channel_or_bed_bdt": round(net_profit / channel_or_bed_count, 2),
        "cost_per_sqm_bdt": round(total_cost / area_sqm, 2),
        "profit_per_sqm_bdt": round(net_profit / area_sqm, 2),
        "profit_per_cycle_bdt": net_profit,
        "yield_per_sqm_kg": round(marketable_yield / area_sqm, 3),
        "yield_per_plant_kg": round(marketable_yield / plant_count, 3),
    }
