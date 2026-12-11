"""Train, cross-validate, and persist local ML models for AgriPulse DSS."""

from __future__ import annotations

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Dict, List

import joblib
import numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestClassifier, RandomForestRegressor
from sklearn.inspection import permutation_importance
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, r2_score
from sklearn.model_selection import cross_val_score, train_test_split

from app.ml.dataset_generator import (
    CROP_IDS,
    generate_market_cobweb_dataset,
    generate_suitability_dataset,
    generate_yield_dataset,
)

ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
SUITABILITY_MODEL_PATH = ARTIFACTS_DIR / "suitability_model.joblib"
YIELD_MODEL_PATH = ARTIFACTS_DIR / "yield_model.joblib"
MARKET_MODEL_PATH = ARTIFACTS_DIR / "market_price_model.joblib"
METRICS_PATH = ARTIFACTS_DIR / "model_metrics.json"

SUITABILITY_FEATURES = [
    "soil_n",
    "soil_p",
    "soil_k",
    "soil_ph",
    "temp_c",
    "seasonal_rain_mm",
    "humidity_pct",
    "soil_type_idx",
    "season_idx",
]

YIELD_FEATURES = [
    "crop_idx",
    "soil_n",
    "soil_p",
    "soil_k",
    "soil_ph",
    "temp_c",
    "seasonal_rain_mm",
    "humidity_pct",
    "soil_type_idx",
    "season_idx",
    "fert_idx",
]

MARKET_FEATURES = [
    "crop_idx",
    "spot_to_base_ratio",
    "regional_area_change_pct",
    "cold_storage_fill_pct",
    "price_elasticity",
    "perishability_index",
    "weather_supply_shock",
]


def _top_features(names: List[str], importances: np.ndarray, top_n: int = 5) -> List[Dict[str, float | str]]:
    total = float(np.sum(np.maximum(importances, 0.0))) or 1.0
    pairs = sorted(zip(names, importances), key=lambda x: x[1], reverse=True)[:top_n]
    return [
        {"feature": name, "importance_pct": round(float(max(val, 0.0)) / total * 100.0, 1)}
        for name, val in pairs
    ]


def train_all_models() -> Dict:
    """Train all 3 local ML models, compute CV & test metrics, and persist artifacts."""
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Crop Suitability Classifier
    df_suit = generate_suitability_dataset(samples_per_crop=100, seed=42)
    X_s = df_suit[SUITABILITY_FEATURES]
    y_s = df_suit["crop_id"]
    Xs_train, Xs_test, ys_train, ys_test = train_test_split(
        X_s, y_s, test_size=0.2, random_state=42, stratify=y_s
    )

    suit_clf = RandomForestClassifier(
        n_estimators=60,
        max_depth=14,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=1,
    )
    suit_clf.fit(Xs_train, ys_train)
    ys_pred = suit_clf.predict(Xs_test)
    ys_probs = suit_clf.predict_proba(Xs_test)
    top3_idx = np.argsort(ys_probs, axis=1)[:, -3:]
    classes = suit_clf.classes_
    top3_hits = sum(
        1 for i, true_label in enumerate(ys_test) if true_label in classes[top3_idx[i]]
    )
    top3_acc = top3_hits / max(len(ys_test), 1)
    suit_cv = cross_val_score(suit_clf, Xs_train, ys_train, cv=3, scoring="f1_macro", n_jobs=1)

    suit_metrics = {
        "model_name": "Crop Suitability Classifier",
        "algorithm": "RandomForestClassifier (60 trees)",
        "task_type": f"Multi-class Classification ({len(CROP_IDS)} Crops)",
        "training_samples": int(len(df_suit)),
        "metrics": {
            "top3_accuracy": round(float(top3_acc), 4),
            "top1_accuracy": round(float(accuracy_score(ys_test, ys_pred)), 4),
            "macro_f1": round(float(f1_score(ys_test, ys_pred, average="macro")), 4),
            "cv3_macro_f1": round(float(np.mean(suit_cv)), 4),
        },
        "top_features": _top_features(SUITABILITY_FEATURES, suit_clf.feature_importances_),
    }
    joblib.dump(suit_clf, SUITABILITY_MODEL_PATH, compress=3)

    # 2. Crop Yield Regressor (Ensemble with per-tree uncertainty intervals)
    df_yield = generate_yield_dataset(samples_per_crop=100, seed=108)
    X_y = df_yield[YIELD_FEATURES]
    y_y = df_yield["yield_kg_ha"]
    Xy_train, Xy_test, yy_train, yy_test = train_test_split(
        X_y, y_y, test_size=0.2, random_state=108
    )

    yield_reg = RandomForestRegressor(
        n_estimators=60,
        max_depth=14,
        min_samples_leaf=2,
        random_state=108,
        n_jobs=1,
    )
    yield_reg.fit(Xy_train, yy_train)
    yy_pred = yield_reg.predict(Xy_test)
    mape = float(np.mean(np.abs((yy_test - yy_pred) / np.maximum(yy_test, 1.0))) * 100.0)

    yield_metrics = {
        "model_name": "Agronomic Yield Forecaster",
        "algorithm": "RandomForestRegressor (60 trees + Quantile Intervals)",
        "task_type": "Nonlinear Yield Regression (kg/ha)",
        "training_samples": int(len(df_yield)),
        "metrics": {
            "r2_score": round(float(r2_score(yy_test, yy_pred)), 4),
            "mae_kg_ha": round(float(mean_absolute_error(yy_test, yy_pred)), 1),
            "mape_pct": round(mape, 2),
        },
        "top_features": _top_features(YIELD_FEATURES, yield_reg.feature_importances_),
    }
    joblib.dump(yield_reg, YIELD_MODEL_PATH, compress=3)

    # 3. Market Cobweb Harvest-Price Crash Predictor
    df_mkt = generate_market_cobweb_dataset(samples=7200, seed=314)
    X_m = df_mkt[MARKET_FEATURES]
    y_m = df_mkt["harvest_to_base_ratio"]
    Xm_train, Xm_test, ym_train, ym_test = train_test_split(
        X_m, y_m, test_size=0.2, random_state=314
    )

    mkt_reg = HistGradientBoostingRegressor(
        max_iter=200,
        max_depth=8,
        learning_rate=0.06,
        random_state=314,
    )
    mkt_reg.fit(Xm_train, ym_train)
    ym_pred = mkt_reg.predict(Xm_test)
    perm = permutation_importance(mkt_reg, Xm_test, ym_test, n_repeats=5, random_state=314, n_jobs=1)

    mkt_metrics = {
        "model_name": "Cobweb Harvest-Price & Oversupply Model",
        "algorithm": "HistGradientBoostingRegressor (200 boosting rounds)",
        "task_type": "Market Supply-Demand Price Ratio Regression",
        "training_samples": int(len(df_mkt)),
        "metrics": {
            "r2_score": round(float(r2_score(ym_test, ym_pred)), 4),
            "mae_price_ratio": round(float(mean_absolute_error(ym_test, ym_pred)), 4),
        },
        "top_features": _top_features(MARKET_FEATURES, perm.importances_mean),
    }
    joblib.dump(mkt_reg, MARKET_MODEL_PATH, compress=3)

    summary = {
        "system_name": "AgriPulse DSS Local ML Suite",
        "version": "1.0.0",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "crops_supported": CROP_IDS,
        "models": [suit_metrics, yield_metrics, mkt_metrics],
        "external_apis": [
            {
                "name": "Open-Meteo High-Resolution Weather Forecast & Soil API",
                "endpoint": "https://api.open-meteo.com/v1/forecast",
                "telemetry": "72h hourly forecast, precipitation probability, FAO ET0, 3-9cm volumetric soil moisture (reported as an approximate index), wind speed",
            }
        ],
        "economic_frameworks": [
            "Liebig's Law of the Minimum (Limiting-Nutrient Agronomic Yield Curves)",
            "Cobweb Theorem Supply-Demand Lag & Herd-Planting Crash Modeling",
            "FAO-56 Evapotranspiration Water Balance for Pre-Rain Irrigation Hold",
            "Integrated Nutrient Management (INM) ROI & Break-Even Stress Testing",
        ],
    }

    METRICS_PATH.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    return summary


if __name__ == "__main__":
    result = train_all_models()
    print(json.dumps(result["models"], indent=2))
