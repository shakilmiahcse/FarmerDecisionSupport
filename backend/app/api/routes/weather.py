"""Weather, smart irrigation hold, spray window, and daily decisions routes."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.config import CROP_CATALOG, REGIONS
from app.db.database import get_farm_profile, get_fresh_soil_sensor_moisture
from app.schemas.models import AreaUnit, BighaStandard, WeatherAdvisoryResponse
from app.services.auth_service import get_optional_current_user
from app.services.irrigation_engine import build_weather_advisory
from app.services.location_service import haversine_km
from app.services.units import DEFAULT_NEW_BIGHA_STANDARD
from app.services.weather_service import fetch_72h_forecast

router = APIRouter(prefix="/api/v1/weather", tags=["Weather & Smart Irrigation"])


@router.get("/advisory", response_model=WeatherAdvisoryResponse)
async def get_weather_advisory(
    region_id: str = Query("bogura", description="Agro-ecological region ID"),
    crop_id: str = Query("potato", description="Active crop ID"),
    land_area: float = Query(3.0, gt=0.0, le=100000.0),
    area_unit: AreaUnit = Query("bigha"),
    bigha_standard: Optional[BighaStandard] = Query(None),
    custom_bigha_sqm: Optional[float] = Query(None, gt=50.0, le=50000.0),
    simulate_rain: bool = Query(
        False,
        description="Simulate an incoming rainstorm in ~14h to test pre-rain irrigation hold alerts",
    ),
    lat: float | None = Query(None, ge=-90.0, le=90.0),
    lon: float | None = Query(None, ge=-180.0, le=180.0),
    current_user: dict | None = Depends(get_optional_current_user),
) -> WeatherAdvisoryResponse:
    if region_id not in REGIONS:
        raise HTTPException(status_code=422, detail=f"Unsupported region_id '{region_id}'.")
    if crop_id not in CROP_CATALOG:
        raise HTTPException(status_code=422, detail=f"Unsupported crop_id '{crop_id}'.")
    if bigha_standard == "custom" and custom_bigha_sqm is None:
        raise HTTPException(status_code=422, detail="custom_bigha_sqm is required when bigha_standard is 'custom'.")

    live_ok, source, hourly = await fetch_72h_forecast(
        region_id=region_id, simulate_rain=simulate_rain, lat=lat, lon=lon
    )
    sensor_moisture = None
    eff_bigha = bigha_standard
    eff_custom = custom_bigha_sqm
    if current_user:
        farm = get_farm_profile(current_user["id"])
        if farm:
            if eff_bigha is None:
                eff_bigha = farm.get("bigha_standard") or DEFAULT_NEW_BIGHA_STANDARD
                eff_custom = farm.get("custom_bigha_sqm")
            if lat is not None and lon is not None and haversine_km(farm["home_lat"], farm["home_lon"], lat, lon) < 2.0:
                sensor_moisture = get_fresh_soil_sensor_moisture(current_user["id"])

    return build_weather_advisory(
        region_id=region_id,
        crop_id=crop_id,
        land_area=land_area,
        area_unit=area_unit,
        live_connected=live_ok,
        data_source=source,
        hourly=hourly,
        sensor_moisture_pct=sensor_moisture["moisture_pct"] if sensor_moisture else None,
        sensor_readings_used=sensor_moisture["reading_count"] if sensor_moisture else 0,
        sensor_latest_reading_at=sensor_moisture["latest_reading_at"] if sensor_moisture else None,
        bigha_standard=eff_bigha or DEFAULT_NEW_BIGHA_STANDARD,
        custom_bigha_sqm=eff_custom,
    )
