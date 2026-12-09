"""Google-style Location Search, Reverse Geocoding, and Auto-Season API routes."""

from __future__ import annotations

from typing import Dict, List
from fastapi import APIRouter, Query

from app.services.location_service import (
    detect_current_season,
    haversine_km,
    reverse_geocode,
    search_locations,
)

router = APIRouter(prefix="/api/v1/location", tags=["Location & Auto-Season Intelligence"])


@router.get("/search")
async def search_places(q: str = Query("", max_length=100)) -> Dict[str, List[Dict]]:
    results = await search_locations(q)
    return {"results": results}


@router.get("/reverse")
async def reverse_gps(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
) -> Dict:
    place = await reverse_geocode(lat, lon)
    season_info = detect_current_season(lat, lon)
    return {
        **place,
        "season": season_info["season"],
        "season_label": season_info["label"].model_dump(),
        "season_reason": season_info["reason"].model_dump(),
    }


@router.get("/season")
def get_auto_season(
    lat: float = Query(24.8465, ge=-90.0, le=90.0),
    lon: float = Query(89.3773, ge=-180.0, le=180.0),
) -> Dict:
    info = detect_current_season(lat, lon)
    return {
        "season": info["season"],
        "label": info["label"].model_dump(),
        "window": info["window"].model_dump(),
        "detected_date": info["detected_date"],
        "reason": info["reason"].model_dump(),
    }


@router.get("/distance")
def compute_travel_distance(
    home_lat: float = Query(...),
    home_lon: float = Query(...),
    current_lat: float = Query(...),
    current_lon: float = Query(...),
) -> Dict:
    dist = haversine_km(home_lat, home_lon, current_lat, current_lon)
    return {
        "distance_km": dist,
        "is_traveling": dist >= 15.0,
    }
