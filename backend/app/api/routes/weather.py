"""Weather, smart irrigation hold, spray window, and daily decisions routes."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.schemas.models import AreaUnit, WeatherAdvisoryResponse
from app.services.irrigation_engine import build_weather_advisory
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
) -> WeatherAdvisoryResponse:
    live_ok, source, hourly = await fetch_72h_forecast(
        region_id=region_id, simulate_rain=simulate_rain, lat=lat, lon=lon
    )
    return build_weather_advisory(
        region_id=region_id,
        crop_id=crop_id,
        land_area=land_area,
        area_unit=area_unit,
        live_connected=live_ok,
        data_source=source,
        hourly=hourly,
    )
