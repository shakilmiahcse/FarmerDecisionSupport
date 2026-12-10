"""Cobweb Oversupply Market Radar, Region/Crop Metadata, and ML Model Card routes."""

from __future__ import annotations

from typing import Dict, List
from fastapi import APIRouter, Query

from app.config import COUNTRY_CURRENCY, CROP_CATALOG, REGIONS, SOIL_TYPE_DEFAULTS, get_country_currency
from app.ml.inference import ml_engine
from app.schemas.models import MarketRadarResponse, ModelCardResponse, SeasonType
from app.services.market_cobweb import build_market_radar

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
    return {
        "regions": regions_list,
        "crops": crops_list,
        "soil_defaults": SOIL_TYPE_DEFAULTS,
        "currencies": COUNTRY_CURRENCY,
    }
