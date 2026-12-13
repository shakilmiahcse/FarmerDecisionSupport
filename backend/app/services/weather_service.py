"""Open-Meteo forecast and soil-model client with caching and resilient fallback."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import math
import time
from typing import Dict, List, Tuple

import httpx

from app.config import REGIONS, RegionPreset
from app.schemas.models import HourlyForecastPoint

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
CACHE_TTL_SECONDS = 600  # 10-minute cache

_weather_cache: Dict[str, Tuple[float, bool, str, List[HourlyForecastPoint]]] = {}


def _build_synthetic_fallback(region: RegionPreset, simulate_rain: bool = False) -> List[HourlyForecastPoint]:
    """Deterministic agronomic fallback weather if external API is offline or simulation requested."""
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    points: List[HourlyForecastPoint] = []
    for h in range(72):
        ts = now + timedelta(hours=h)
        diurnal = math.sin((h - 8) / 24.0 * 2.0 * math.pi)
        temp = round(region.avg_temp_c + 4.8 * diurnal, 1)
        hum = round(min(96.0, max(42.0, region.avg_humidity - 11.0 * diurnal)), 1)
        wind = round(7.5 + 3.5 * abs(math.cos(h / 10.0)), 1)

        if simulate_rain and 12 <= h <= 20:
            rain_prob = float(min(92, 62 + (h - 12) * 5))
            rain_mm = round(2.8 + 1.4 * math.sin((h - 12) / 8.0 * math.pi), 1)
            hum = min(94.0, hum + 14.0)
        elif simulate_rain and 40 <= h <= 45:
            rain_prob = 58.0
            rain_mm = 1.6
        else:
            rain_prob = 18.0 if (h % 24) in (15, 16, 17) else 8.0
            rain_mm = 0.0

        soil_m = 21.0 if not simulate_rain else (19.5 if h < 12 else min(36.0, 19.5 + (h - 11) * 1.4))
        et0 = round(max(0.02, 0.24 * max(0.0, diurnal + 0.35)), 2)

        points.append(
            HourlyForecastPoint(
                timestamp=ts.isoformat(),
                hour_offset=h,
                temp_c=temp,
                humidity_pct=hum,
                rain_mm=rain_mm,
                rain_prob_pct=rain_prob,
                wind_kmh=wind,
                soil_moisture_pct=round(soil_m, 1),
                et0_mm=et0,
            )
        )
    return points


async def fetch_72h_forecast(
    region_id: str,
    simulate_rain: bool = False,
    lat: float | None = None,
    lon: float | None = None,
) -> Tuple[bool, str, List[HourlyForecastPoint]]:
    """Fetch a 72-hour location-specific forecast and soil-moisture model from Open-Meteo."""
    region = REGIONS.get(region_id, REGIONS["bogura"])
    eff_lat = round(lat, 4) if lat is not None else region.lat
    eff_lon = round(lon, 4) if lon is not None else region.lon

    if simulate_rain:
        return (
            False,
            "Synthetic Pre-Rain Irrigation Simulation",
            _build_synthetic_fallback(region, simulate_rain=True),
        )

    cache_key = f"{eff_lat:.4f},{eff_lon:.4f}"
    cached = _weather_cache.get(cache_key)
    if cached and (time.time() - cached[0]) < CACHE_TTL_SECONDS:
        return cached[1], cached[2], cached[3]

    params = {
        "latitude": eff_lat,
        "longitude": eff_lon,
        "hourly": ",".join(
            [
                "temperature_2m",
                "relative_humidity_2m",
                "precipitation_probability",
                "precipitation",
                "wind_speed_10m",
                "et0_fao_evapotranspiration",
                "soil_moisture_0_to_1cm",
                "soil_moisture_3_to_9cm",
            ]
        ),
        "forecast_days": 3,
        "timezone": "UTC",
    }

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(OPEN_METEO_URL, params=params)
            resp.raise_for_status()
            payload = resp.json()

        hourly = payload.get("hourly", {})
        times = hourly.get("time", [])
        temps = hourly.get("temperature_2m", [])
        hums = hourly.get("relative_humidity_2m", [])
        rprobs = hourly.get("precipitation_probability", [])
        rains = hourly.get("precipitation", [])
        winds = hourly.get("wind_speed_10m", [])
        et0s = hourly.get("et0_fao_evapotranspiration", [])
        sm0 = hourly.get("soil_moisture_0_to_1cm", [])
        sm3 = hourly.get("soil_moisture_3_to_9cm", [])

        if not times:
            raise ValueError("Empty Open-Meteo hourly array")

        points: List[HourlyForecastPoint] = []
        limit = min(72, len(times))

        def value_at(values: list, index: int, fallback: float) -> float:
            value = values[index] if index < len(values) else None
            return fallback if value is None else float(value)

        for idx in range(limit):
            m0 = sm0[idx] if idx < len(sm0) and sm0[idx] is not None else None
            m3 = sm3[idx] if idx < len(sm3) and sm3[idx] is not None else None
            volumetric_moisture = m3 if m3 is not None else m0
            if volumetric_moisture is None:
                volumetric_moisture = 0.24
            # Approximate index from the 3-9 cm layer; 0.45 is a generic, not soil-specific, reference.
            soil_pct = round(min(100.0, max(0.0, (volumetric_moisture / 0.45) * 100.0)), 1)

            raw_ts = str(times[idx])
            try:
                dt = datetime.fromisoformat(raw_ts.replace("Z", "+00:00"))
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                norm_ts = dt.astimezone(timezone.utc).isoformat()
            except ValueError:
                norm_ts = raw_ts

            points.append(
                HourlyForecastPoint(
                    timestamp=norm_ts,
                    hour_offset=idx,
                    temp_c=round(value_at(temps, idx, region.avg_temp_c), 1),
                    humidity_pct=round(value_at(hums, idx, region.avg_humidity), 1),
                    rain_mm=round(value_at(rains, idx, 0.0), 2),
                    rain_prob_pct=round(value_at(rprobs, idx, 0.0), 1),
                    wind_kmh=round(value_at(winds, idx, 6.0), 1),
                    soil_moisture_pct=soil_pct,
                    et0_mm=round(value_at(et0s, idx, 0.1), 2),
                )
            )

        source = "Open-Meteo 72-hour Weather Forecast & Soil Model API"
        _weather_cache[cache_key] = (time.time(), True, source, points)
        return True, source, points
    except Exception:
        fallback = _build_synthetic_fallback(region, simulate_rain=False)
        source = "Local Climatology Model (Offline Resilient Fallback)"
        return False, source, fallback
