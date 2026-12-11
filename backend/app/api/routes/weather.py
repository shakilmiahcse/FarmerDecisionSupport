"""Weather, smart irrigation hold, spray window, and daily decisions routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.db.database import get_farm_profile, get_fresh_soil_sensor_moisture
from app.schemas.models import AreaUnit, WeatherAdvisoryResponse
from app.services.auth_service import get_optional_current_user
from app.services.irrigation_engine import build_weather_advisory
from app.services.location_service import haversine_km
from app.services.weather_service import fetch_72h_forecast

router = APIRouter(prefix="/api/v1/weather", tags=["Weather & Smart Irrigation"])


@router.get("/advisory", response_model=WeatherAdvisoryResponse)
async def get_weather_advisory(
    region_id: str = Query("bogura", description="Agro-ecological region ID"),
    crop_id: str = Query("potato", description="Active crop ID"),
    land_area: float = Query(3.0, gt=0.05, le=1000.0),
    area_unit: AreaUnit = Query("bigha"),
    simulate_rain: bool = Query(
        False,
        description="Simulate an incoming rainstorm in ~14h to test pre-rain irrigation hold alerts",
    ),
    lat: float | None = Query(None),
    lon: float | None = Query(None),
    current_user: dict | None = Depends(get_optional_current_user),
) -> WeatherAdvisoryResponse:
    live_ok, source, hourly = await fetch_72h_forecast(
        region_id=region_id, simulate_rain=simulate_rain, lat=lat, lon=lon
    )
    sensor_moisture = None
    if current_user and lat is not None and lon is not None:
        farm = get_farm_profile(current_user["id"])
        if farm and haversine_km(farm["home_lat"], farm["home_lon"], lat, lon) < 2.0:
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
    )
