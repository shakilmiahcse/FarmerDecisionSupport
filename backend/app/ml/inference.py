"""Inference wrapper around locally trained scikit-learn models."""

from __future__ import annotations

import json
from typing import Dict, List, Tuple

import joblib
import numpy as np
import pandas as pd

from app.config import CROP_CATALOG
from app.ml.dataset_generator import (
    CROP_IDS,
    CROP_TO_IDX,
    FERT_TO_IDX,
    SEASON_TO_IDX,
    SOIL_TO_IDX,
    compute_agronomic_fit,
)
from app.ml.train_models import (
    MARKET_FEATURES,
    MARKET_MODEL_PATH,
    METRICS_PATH,
    SUITABILITY_FEATURES,
    SUITABILITY_MODEL_PATH,
    YIELD_FEATURES,
    YIELD_MODEL_PATH,
    train_all_models,
)
from app.schemas.models import BilingualText, FeatureContribution


DRIVER_LABELS: Dict[str, BilingualText] = {
    "nitrogen": BilingualText(en="Soil Nitrogen (N)", bn="মাটির নাইট্রোজেন (N)"),
    "phosphorus": BilingualText(en="Soil Phosphorus (P)", bn="মাটির ফসফরাস (P)"),
    "potassium": BilingualText(en="Soil Potassium (K)", bn="মাটির পটাশিয়াম (K)"),
    "soil_ph": BilingualText(en="Soil pH Balance", bn="মাটির পিএইচ (pH)"),
    "temperature": BilingualText(en="Seasonal Temperature", bn="মৌসুমি তাপমাত্রা"),
    "rainfall": BilingualText(en="Seasonal Moisture / Rain", bn="মৌসুমি বৃষ্টিপাত/আর্দ্রতা"),
    "soil_type": BilingualText(en="Soil Texture Match", bn="মাটির ধরন সামঞ্জস্য"),
    "season": BilingualText(en="Season Alignment", bn="মৌসুম উপযোগিতা"),
}


class LocalMLEngine:
    """Singleton-style local ML inference engine with lazy auto-training."""

    def __init__(self) -> None:
        self._loaded = False
        self.suitability_model = None
        self.yield_model = None
        self.market_model = None
        self.model_card: Dict = {}

    def ensure_loaded(self) -> None:
        if self._loaded:
            return
        artifacts_exist = (
            SUITABILITY_MODEL_PATH.exists()
            and YIELD_MODEL_PATH.exists()
            and MARKET_MODEL_PATH.exists()
            and METRICS_PATH.exists()
        )
        current_metrics = (
            json.loads(METRICS_PATH.read_text(encoding="utf-8"))
            if artifacts_exist
            else {}
        )
        trained_crops = set(current_metrics.get("crops_supported", []))
        if not artifacts_exist or trained_crops != set(CROP_IDS):
            train_all_models()

        self.suitability_model = joblib.load(SUITABILITY_MODEL_PATH)
        self.yield_model = joblib.load(YIELD_MODEL_PATH)
        self.market_model = joblib.load(MARKET_MODEL_PATH)
        self.model_card = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
        self._loaded = True

    def predict_suitability_scores(
        self,
        soil_n: float,
        soil_p: float,
        soil_k: float,
        soil_ph: float,
        temp_c: float,
        seasonal_rain_mm: float,
        humidity_pct: float,
        soil_type: str,
        season: str,
    ) -> Dict[str, float]:
        """Blend RandomForest classifier probability with agronomic envelope score (0-100)."""
        self.ensure_loaded()
        soil_idx = SOIL_TO_IDX.get(soil_type, 0)
        season_idx = SEASON_TO_IDX.get(season, 0)

        row = pd.DataFrame(
            [
                {
                    "soil_n": soil_n,
                    "soil_p": soil_p,
                    "soil_k": soil_k,
                    "soil_ph": soil_ph,
                    "temp_c": temp_c,
                    "seasonal_rain_mm": seasonal_rain_mm,
                    "humidity_pct": humidity_pct,
                    "soil_type_idx": soil_idx,
                    "season_idx": season_idx,
                }
            ],
            columns=SUITABILITY_FEATURES,
        )

        probs = self.suitability_model.predict_proba(row)[0]
        class_probs = {
            cls: float(prob) for cls, prob in zip(self.suitability_model.classes_, probs)
        }
        max_prob = max(class_probs.values()) if class_probs else 1.0

        scores: Dict[str, float] = {}
        for crop_id in CROP_IDS:
            fit = compute_agronomic_fit(
                crop_id,
                soil_n,
                soil_p,
                soil_k,
                soil_ph,
                temp_c,
                seasonal_rain_mm,
                humidity_pct,
                soil_type,
                season,
            )
            rel_ml_prob = class_probs.get(crop_id, 0.0) / max(max_prob, 1e-6)
            # Keep the low-sample multiclass model supportive; agronomic fit remains primary.
            blended = (0.20 * rel_ml_prob + 0.80 * fit["overall"]) * 100.0
            if season not in CROP_CATALOG[crop_id].seasons:
                blended *= 0.35
            scores[crop_id] = round(float(np.clip(blended, 8.0, 99.0)), 1)

        return scores

    def predict_yield_with_interval(
        self,
        crop_id: str,
        soil_n: float,
        soil_p: float,
        soil_k: float,
        soil_ph: float,
        temp_c: float,
        seasonal_rain_mm: float,
        humidity_pct: float,
        soil_type: str,
        season: str,
        fert_strategy: str = "hybrid",
    ) -> Tuple[float, float, float]:
        """Predict yield (kg/ha) along with 15th-85th percentile ensemble confidence interval."""
        self.ensure_loaded()
        X_row = pd.DataFrame(
            [
                {
                    "crop_idx": CROP_TO_IDX[crop_id],
                    "soil_n": soil_n,
                    "soil_p": soil_p,
                    "soil_k": soil_k,
                    "soil_ph": soil_ph,
                    "temp_c": temp_c,
                    "seasonal_rain_mm": seasonal_rain_mm,
                    "humidity_pct": humidity_pct,
                    "soil_type_idx": SOIL_TO_IDX.get(soil_type, 0),
                    "season_idx": SEASON_TO_IDX.get(season, 0),
                    "fert_idx": FERT_TO_IDX.get(fert_strategy, 2),
                }
            ],
            columns=YIELD_FEATURES,
        )

        # Evaluate each tree in the forest to derive calibrated prediction uncertainty
        X_arr = X_row.to_numpy()
        tree_preds = np.array([tree.predict(X_arr)[0] for tree in self.yield_model.estimators_])
        mean_pred = float(np.mean(tree_preds))
        low_pred = float(np.percentile(tree_preds, 15))
        high_pred = float(np.percentile(tree_preds, 85))
        return round(mean_pred, 1), round(low_pred, 1), round(high_pred, 1)

    def predict_harvest_price_ratio(
        self,
        crop_id: str,
        spot_to_base_ratio: float,
        regional_area_change_pct: float,
        cold_storage_fill_pct: float,
        weather_supply_shock: float = 0.0,
    ) -> float:
        """Predict expected harvest price / historical baseline price ratio via trained GBDT."""
        self.ensure_loaded()
        c = CROP_CATALOG[crop_id]
        X_row = pd.DataFrame(
            [
                {
                    "crop_idx": CROP_TO_IDX[crop_id],
                    "spot_to_base_ratio": spot_to_base_ratio,
                    "regional_area_change_pct": regional_area_change_pct,
                    "cold_storage_fill_pct": cold_storage_fill_pct,
                    "price_elasticity": c.price_elasticity,
                    "perishability_index": c.perishability_index,
                    "weather_supply_shock": weather_supply_shock,
                }
            ],
            columns=MARKET_FEATURES,
        )
        ratio = float(self.market_model.predict(X_row)[0])
        return round(float(np.clip(ratio, 0.35, 1.85)), 4)

    def explain_crop_drivers(
        self,
        crop_id: str,
        soil_n: float,
        soil_p: float,
        soil_k: float,
        soil_ph: float,
        temp_c: float,
        seasonal_rain_mm: float,
        humidity_pct: float,
        soil_type: str,
        season: str,
    ) -> List[FeatureContribution]:
        """Return top interpretable agronomic drivers explaining the crop score."""
        fit = compute_agronomic_fit(
            crop_id,
            soil_n,
            soil_p,
            soil_k,
            soil_ph,
            temp_c,
            seasonal_rain_mm,
            humidity_pct,
            soil_type,
            season,
        )
        factors = ["soil_ph", "nitrogen", "potassium", "temperature", "rainfall", "soil_type"]
        contributions: List[FeatureContribution] = []
        for f in factors:
            score = fit[f]
            delta = round((score - 0.72) * 100.0, 1)
            direction = "positive" if delta >= 6.0 else ("negative" if delta <= -8.0 else "neutral")
            contributions.append(
                FeatureContribution(
                    feature=f,
                    label=DRIVER_LABELS[f],
                    impact_score=delta,
                    direction=direction,
                )
            )
        contributions.sort(key=lambda x: abs(x.impact_score), reverse=True)
        return contributions[:4]


ml_engine = LocalMLEngine()
