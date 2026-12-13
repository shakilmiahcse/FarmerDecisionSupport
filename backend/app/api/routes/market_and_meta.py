"""Cobweb Oversupply Market Radar, Region/Crop Metadata, and ML Model Card routes."""

from __future__ import annotations

from typing import Dict, List
from fastapi import APIRouter, Query

from app.config import (
    COUNTRY_CURRENCY,
    CROP_CATALOG,
    HYDRO_CROP_DEFAULTS,
    HYDRO_SYSTEM_TYPES,
    PRODUCTION_METHODS,
    REGIONS,
    SOIL_TYPE_DEFAULTS,
    get_country_currency,
)
from app.ml.inference import ml_engine
from app.schemas.models import MarketRadarResponse, ModelCardResponse, SeasonType
from app.services.market_cobweb import build_market_radar
from app.services.units import AREA_UNITS_META, BIGHA_PRESETS, DEFAULT_NEW_BIGHA_STANDARD

router = APIRouter(prefix="/api/v1", tags=["Market Intelligence & ML Transparency"])


@router.get("/market/oversupply", response_model=MarketRadarResponse)
def get_market_oversupply_radar(
    region_id: str = Query("bogura"),
    season: SeasonType = Query("rabi"),
) -> MarketRadarResponse:
    return build_market_radar(region_id=region_id, season=season)


@router.get("/ml/model-card", response_model=ModelCardResponse)
def get_model_card() -> ModelCardResponse:
    ml_engine.ensure_loaded()
    return ModelCardResponse(**ml_engine.model_card)


@router.get("/meta/catalog")
def get_catalog_metadata() -> Dict:
    regions_list: List[Dict] = [
        {
            "id": r.id,
            "name_en": r.name_en,
            "name_bn": r.name_bn,
            "country": r.country,
            "lat": r.lat,
            "lon": r.lon,
            "default_soil": r.default_soil,
            "default_labor_wage_bdt": r.default_labor_wage_bdt,
            "agro_zone": r.agro_zone,
            "currency": get_country_currency(r.country),
        }
        for r in REGIONS.values()
    ]
    crops_list: List[Dict] = [
        {
            "id": c.id,
            "name_en": c.name_en,
            "name_bn": c.name_bn,
            "category": c.category,
            "seasons": list(c.seasons),
            "duration_days": c.duration_days,
        }
        for c in CROP_CATALOG.values()
    ]
    bigha_presets_list: List[Dict] = [
        {
            "id": p.id,
            "name_en": p.name_en,
            "name_bn": p.name_bn,
            "sqm_per_bigha": p.sqm_per_bigha,
            "decimals_approx": p.decimals_approx,
            "region_note_en": p.region_note_en,
            "region_note_bn": p.region_note_bn,
            "is_default": p.id == DEFAULT_NEW_BIGHA_STANDARD,
        }
        for p in BIGHA_PRESETS.values()
    ]
    return {
        "regions": regions_list,
        "crops": crops_list,
        "soil_defaults": SOIL_TYPE_DEFAULTS,
        "currencies": COUNTRY_CURRENCY,
        "area_units": AREA_UNITS_META,
        "bigha_presets": bigha_presets_list,
        "default_bigha_standard": DEFAULT_NEW_BIGHA_STANDARD,
        "production_methods": list(PRODUCTION_METHODS.values()),
        "hydro_system_types": list(HYDRO_SYSTEM_TYPES.values()),
        "hydro_crop_defaults": HYDRO_CROP_DEFAULTS,
    }
