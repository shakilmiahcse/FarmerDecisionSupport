"""Reproducible agronomic & agricultural-economics dataset generator.

Generates calibrated training datasets using:
1. Liebig's Law of the Minimum + Gaussian tolerance curves for crop suitability & yield.
2. Cobweb Theorem supply-demand elasticity dynamics for harvest-time market price crashes.
"""

from __future__ import annotations

from typing import Dict, List, Tuple
import numpy as np
import pandas as pd

from app.config import CROP_CATALOG, SEASONS, SOIL_TYPES

CROP_IDS: List[str] = list(CROP_CATALOG.keys())
CROP_TO_IDX: Dict[str, int] = {cid: i for i, cid in enumerate(CROP_IDS)}
SOIL_TO_IDX: Dict[str, int] = {s: i for i, s in enumerate(SOIL_TYPES)}
SEASON_TO_IDX: Dict[str, int] = {s: i for i, s in enumerate(SEASONS)}
FERT_STRATEGIES = ["chemical", "organic", "hybrid"]
FERT_TO_IDX: Dict[str, int] = {f: i for i, f in enumerate(FERT_STRATEGIES)}


def _bell_score(value: float, low: float, opt: float, high: float) -> float:
    """Smooth agronomic response score in [0.05, 1.0] around optimal range."""
    if value == opt:
        return 1.0
    if value < opt:
        span = max(opt - low, 1e-5)
        dist = (opt - value) / span
    else:
        span = max(high - opt, 1e-5)
        dist = (value - opt) / span
    return float(np.clip(np.exp(-0.55 * (dist ** 2)), 0.05, 1.0))


def compute_agronomic_fit(
    crop_id: str,
    n: float,
    p: float,
    k: float,
    ph: float,
    temp_c: float,
    rain_mm: float,
    humidity_pct: float,
    soil_type: str,
    season: str,
) -> Dict[str, float]:
    """Compute factor-level agronomic scores used both for synthetic labeling and explainability."""
    c = CROP_CATALOG[crop_id]
    s_n = _bell_score(n, *c.n_opt)
    s_p = _bell_score(p, *c.p_opt)
    s_k = _bell_score(k, *c.k_opt)
    s_ph = _bell_score(ph, *c.ph_opt)
    s_temp = _bell_score(temp_c, *c.temp_opt)
    s_rain = _bell_score(rain_mm, *c.rain_opt)
    s_hum = _bell_score(humidity_pct, *c.humidity_opt)
    s_soil = 1.0 if soil_type in c.preferred_soils else 0.62
    s_season = 1.0 if season in c.seasons else 0.35

    # Weighted harmonic-geometric blend respecting Liebig's limiting factor principle
    nutrient_score = 0.45 * min(s_n, s_p, s_k) + 0.55 * ((s_n + s_p + s_k) / 3.0)
    climate_score = 0.45 * s_temp + 0.35 * s_rain + 0.20 * s_hum
    overall = (
        (nutrient_score ** 0.30)
        * (s_ph ** 0.18)
        * (climate_score ** 0.32)
        * (s_soil ** 0.12)
        * (s_season ** 0.08)
    )
    if season not in c.seasons:
        overall *= 0.45

    return {
        "nitrogen": s_n,
        "phosphorus": s_p,
        "potassium": s_k,
        "soil_ph": s_ph,
        "temperature": s_temp,
        "rainfall": s_rain,
        "humidity": s_hum,
        "soil_type": s_soil,
        "season": s_season,
        "overall": float(np.clip(overall, 0.05, 1.0)),
    }


def generate_suitability_dataset(samples_per_crop: int = 800, seed: int = 42) -> pd.DataFrame:
    """Generate labeled crop suitability dataset across soil & climate envelopes."""
    rng = np.random.default_rng(seed)
    rows = []

    for crop_id in CROP_IDS:
        c = CROP_CATALOG[crop_id]
        for _ in range(samples_per_crop):
            n = float(np.clip(rng.normal(c.n_opt[1], (c.n_opt[2] - c.n_opt[0]) * 0.30), 10, 220))
            p = float(np.clip(rng.normal(c.p_opt[1], (c.p_opt[2] - c.p_opt[0]) * 0.30), 8, 160))
            k = float(np.clip(rng.normal(c.k_opt[1], (c.k_opt[2] - c.k_opt[0]) * 0.30), 10, 200))
            ph = float(np.clip(rng.normal(c.ph_opt[1], (c.ph_opt[2] - c.ph_opt[0]) * 0.26), 4.4, 8.6))
            temp = float(np.clip(rng.normal(c.temp_opt[1], (c.temp_opt[2] - c.temp_opt[0]) * 0.28), 10, 39))
            rain = float(np.clip(rng.normal(c.rain_opt[1], (c.rain_opt[2] - c.rain_opt[0]) * 0.32), 25, 1700))
            hum = float(np.clip(rng.normal(c.humidity_opt[1], (c.humidity_opt[2] - c.humidity_opt[0]) * 0.30), 38, 96))

            # 85% preferred soils, 15% non-preferred for realistic field variance
            if rng.random() < 0.85:
                soil = str(rng.choice(c.preferred_soils))
            else:
                soil = str(rng.choice(SOIL_TYPES))

            season = str(rng.choice(c.seasons))

            rows.append(
                {
                    "soil_n": round(n, 2),
                    "soil_p": round(p, 2),
                    "soil_k": round(k, 2),
                    "soil_ph": round(ph, 2),
                    "temp_c": round(temp, 2),
                    "seasonal_rain_mm": round(rain, 1),
                    "humidity_pct": round(hum, 1),
                    "soil_type_idx": SOIL_TO_IDX[soil],
                    "season_idx": SEASON_TO_IDX[season],
                    "crop_id": crop_id,
                }
            )

    return pd.DataFrame(rows)


def generate_yield_dataset(samples_per_crop: int = 1000, seed: int = 108) -> pd.DataFrame:
    """Generate crop yield regression dataset incorporating soil, weather, and fertilizer regimes."""
    rng = np.random.default_rng(seed)
    rows = []

    fert_multipliers = {
        "chemical": 1.03,   # Slightly higher immediate yield
        "organic": 0.93,    # Slightly lower short-term yield, higher price & soil health
        "hybrid": 1.06,     # Best balanced yield & nutrient uptake efficiency (INM)
    }

    for crop_id in CROP_IDS:
        c = CROP_CATALOG[crop_id]
        crop_idx = CROP_TO_IDX[crop_id]
        for _ in range(samples_per_crop):
            # Wider sampling so model generalizes accurately to suboptimal soils/weather too
            n = float(np.clip(rng.normal(c.n_opt[1], (c.n_opt[2] - c.n_opt[0]) * 0.55), 10, 230))
            p = float(np.clip(rng.normal(c.p_opt[1], (c.p_opt[2] - c.p_opt[0]) * 0.55), 8, 170))
            k = float(np.clip(rng.normal(c.k_opt[1], (c.k_opt[2] - c.k_opt[0]) * 0.55), 10, 210))
            ph = float(np.clip(rng.normal(c.ph_opt[1], 0.95), 4.3, 8.7))
            temp = float(np.clip(rng.normal(c.temp_opt[1], 5.2), 9, 40))
            rain = float(np.clip(rng.normal(c.rain_opt[1], max(95.0, (c.rain_opt[2] - c.rain_opt[0]) * 0.55)), 20, 1800))
            hum = float(np.clip(rng.normal(c.humidity_opt[1], 11.0), 35, 97))
            soil = str(rng.choice(SOIL_TYPES))
            season = str(rng.choice(c.seasons if rng.random() < 0.85 else SEASONS))
            fert = str(rng.choice(FERT_STRATEGIES))

            fit = compute_agronomic_fit(crop_id, n, p, k, ph, temp, rain, hum, soil, season)
            # Yield responds smoothly to agronomic fit + fertilizer regime + realistic field noise
            noise = rng.normal(1.0, 0.055)
            yield_ratio = (0.38 + 0.72 * fit["overall"]) * fert_multipliers[fert] * noise
            yield_kg_ha = float(np.clip(c.base_yield_kg_ha * yield_ratio, c.base_yield_kg_ha * 0.25, c.base_yield_kg_ha * 1.32))

            rows.append(
                {
                    "crop_idx": crop_idx,
                    "soil_n": round(n, 2),
                    "soil_p": round(p, 2),
                    "soil_k": round(k, 2),
                    "soil_ph": round(ph, 2),
                    "temp_c": round(temp, 2),
                    "seasonal_rain_mm": round(rain, 1),
                    "humidity_pct": round(hum, 1),
                    "soil_type_idx": SOIL_TO_IDX[soil],
                    "season_idx": SEASON_TO_IDX[season],
                    "fert_idx": FERT_TO_IDX[fert],
                    "yield_kg_ha": round(yield_kg_ha, 1),
                }
            )

    return pd.DataFrame(rows)


def generate_market_cobweb_dataset(samples: int = 7200, seed: int = 314) -> pd.DataFrame:
    """Generate Cobweb Theorem harvest-price regression dataset.

    Captures the core smallholder tragedy:
    High current spot price -> surging regional planting area -> harvest oversupply -> price collapse.
    """
    rng = np.random.default_rng(seed)
    rows = []

    for _ in range(samples):
        crop_id = str(rng.choice(CROP_IDS))
        c = CROP_CATALOG[crop_id]
        crop_idx = CROP_TO_IDX[crop_id]

        # Spot price ratio relative to historical baseline (0.65x to 2.4x)
        spot_ratio = float(np.clip(rng.lognormal(0.08, 0.34), 0.60, 2.45))

        # Farmers react to high current prices by expanding planted acreage (herd behavior!)
        base_area_expansion = (spot_ratio - 1.0) * 42.0 + rng.normal(0.0, 11.0)
        area_change_pct = float(np.clip(base_area_expansion, -28.0, 65.0))

        cold_storage_pct = float(np.clip(rng.normal(52.0, 20.0), 10.0, 96.0))
        weather_supply_shock = float(np.clip(rng.normal(0.0, 0.10), -0.30, 0.30))  # +ve = bumper crop, -ve = drought/flood

        # Cobweb harvest price equilibrium:
        # Excess supply = area_change + weather_shock + high carry-over cold storage
        supply_pressure = (
            (area_change_pct / 100.0) * c.price_elasticity
            + (cold_storage_pct - 50.0) / 100.0 * 0.25 * (1.0 - c.perishability_index * 0.4)
            + weather_supply_shock * 0.65
        )
        # Perishable crops crash harder when oversupplied because farmers must distress-sell at harvest
        perish_amp = 1.0 + 0.38 * c.perishability_index if supply_pressure > 0 else 1.0
        # Mean reversion from temporary spot spikes + supply crash pressure
        mean_revert = 1.0 + 0.18 * (spot_ratio - 1.0)
        harvest_ratio = mean_revert * np.exp(-supply_pressure * perish_amp) + rng.normal(0.0, 0.045)
        harvest_ratio = float(np.clip(harvest_ratio, 0.35, 1.85))

        rows.append(
            {
                "crop_idx": crop_idx,
                "spot_to_base_ratio": round(spot_ratio, 3),
                "regional_area_change_pct": round(area_change_pct, 2),
                "cold_storage_fill_pct": round(cold_storage_pct, 1),
                "price_elasticity": c.price_elasticity,
                "perishability_index": c.perishability_index,
                "weather_supply_shock": round(weather_supply_shock, 3),
                "harvest_to_base_ratio": round(harvest_ratio, 4),
            }
        )

    return pd.DataFrame(rows)
