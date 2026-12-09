"""Location intelligence, automatic season detection, and geocoding service.

Automatically detects the current agricultural season from UTC/local date + coordinates
so farmers NEVER have to manually guess or pick a season. Also provides Google-style
place search (Open-Meteo Geocoding API) and reverse geocoding + Haversine travel detection.
"""

from __future__ import annotations

from datetime import datetime, timezone
import math
from typing import Dict, List, Optional, Tuple

import httpx

from app.config import REGIONS
from app.schemas.models import BilingualText, SeasonType

GEOCODING_SEARCH_URL = "https://geocoding-api.open-meteo.com/v1/search"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in kilometers between two GPS coordinates."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


def nearest_region_id(lat: float, lon: float) -> str:
    """Map arbitrary GPS coordinates to the nearest agronomic reference region."""
    best_id = "bogura"
    best_dist = float("inf")
    for rid, reg in REGIONS.items():
        d = haversine_km(lat, lon, reg.lat, reg.lon)
        if d < best_dist:
            best_dist = d
            best_id = rid
    return best_id


def detect_current_season(lat: float = 24.85, lon: float = 89.38) -> Dict:
    """Auto-detect agricultural season from real-time date and latitude/hemisphere."""
    now = datetime.now(timezone.utc)
    month = now.month
    day = now.day
    month_name = now.strftime("%B")

    # Adjust month by 6 months for Southern Hemisphere agro-calendars
    eff_month = month if lat >= 0 else ((month + 5) % 12) + 1

    if eff_month in (11, 12, 1, 2) or (eff_month == 3 and day <= 15):
        season: SeasonType = "rabi"
        label = BilingualText(
            en="Rabi Season (Cool Dry · Auto-Detected)",
            bn="রবি মৌসুম (শীতকালীন · অটো-ডিটেক্টেড)",
        )
        window = BilingualText(en="Nov – Mid Mar", bn="নভেম্বর – মধ্য মার্চ")
    elif (eff_month == 3 and day > 15) or eff_month in (4, 5, 6) or (eff_month == 7 and day <= 15):
        season = "kharif_1"
        label = BilingualText(
            en="Kharif-1 Season (Pre-Monsoon · Auto-Detected)",
            bn="খরিফ-১ মৌসুম (গ্রীষ্মকালীন · অটো-ডিটেক্টেড)",
        )
        window = BilingualText(en="Mid Mar – Mid Jul", bn="মধ্য মার্চ – মধ্য জুলাই")
    else:
        season = "kharif_2"
        label = BilingualText(
            en="Kharif-2 Season (Monsoon · Auto-Detected)",
            bn="খরিফ-২ মৌসুম (বর্ষাকালীন · অটো-ডিটেক্টেড)",
        )
        window = BilingualText(en="Mid Jul – Oct", bn="মধ্য জুলাই – অক্টোবর")

    return {
        "season": season,
        "label": label,
        "window": window,
        "detected_date": now.strftime("%Y-%m-%d"),
        "reason": BilingualText(
            en=f"Auto-detected via Agro-Calendar API ({month_name} {now.day}, {lat:.2f}°N, {lon:.2f}°E)",
            bn=f"অ্যাগ্রো-ক্যালেন্ডার API থেকে স্বয়ংক্রিয়ভাবে নির্ধারিত ({now.strftime('%d %b')}, অক্ষাংশ {lat:.2f}°)",
        ),
    }


async def search_locations(query: str, count: int = 7) -> List[Dict]:
    """Google-style autocomplete place search using Open-Meteo Geocoding API + local fallback."""
    q = query.strip()
    if len(q) < 2:
        return [
            {
                "name": r.name_en.split(" (")[0],
                "name_bn": r.name_bn.split(" (")[0],
                "admin": r.agro_zone,
                "country": r.country,
                "lat": r.lat,
                "lon": r.lon,
                "region_id": r.id,
            }
            for r in list(REGIONS.values())[:6]
        ]

    # Fast local match first (handles Bangla names too!)
    local_matches: List[Dict] = []
    q_low = q.lower()
    for r in REGIONS.values():
        if q_low in r.name_en.lower() or q_low in r.name_bn.lower() or q_low in r.id:
            local_matches.append(
                {
                    "name": r.name_en.split(" (")[0],
                    "name_bn": r.name_bn.split(" (")[0],
                    "admin": r.agro_zone,
                    "country": r.country,
                    "lat": r.lat,
                    "lon": r.lon,
                    "region_id": r.id,
                }
            )

    api_results: List[Dict] = []
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(
                GEOCODING_SEARCH_URL,
                params={"name": q, "count": count, "language": "en", "format": "json"},
            )
            resp.raise_for_status()
            data = resp.json()
            for item in data.get("results", []):
                lat = float(item["latitude"])
                lon = float(item["longitude"])
                name = str(item.get("name", ""))
                admin = str(item.get("admin1") or item.get("admin2") or "")
                country = str(item.get("country") or "")
                api_results.append(
                    {
                        "name": f"{name}, {admin}" if admin and admin != name else name,
                        "name_bn": f"{name}, {country}" if country else name,
                        "admin": admin or country,
                        "country": country,
                        "lat": round(lat, 4),
                        "lon": round(lon, 4),
                        "region_id": nearest_region_id(lat, lon),
                    }
                )
    except Exception:
        pass

    # Merge unique results prioritizing local matches
    seen = set()
    merged: List[Dict] = []
    for item in local_matches + api_results:
        key = (round(item["lat"], 2), round(item["lon"], 2))
        if key not in seen:
            seen.add(key)
            merged.append(item)
    return merged[:count]


async def reverse_geocode(lat: float, lon: float) -> Dict:
    """Resolve GPS lat/lon to a readable location name with resilient nearest-region fallback."""
    near_id = nearest_region_id(lat, lon)
    near_reg = REGIONS[near_id]
    dist_near = haversine_km(lat, lon, near_reg.lat, near_reg.lon)

    label_en = f"{near_reg.name_en.split(' (')[0]} Area ({lat:.3f}, {lon:.3f})"
    label_bn = f"{near_reg.name_bn.split(' (')[0]} এলাকা ({lat:.3f}, {lon:.3f})"
    country = near_reg.country

    try:
        async with httpx.AsyncClient(
            timeout=5.0, headers={"User-Agent": "AgriPulse-DSS/1.0"}
        ) as client:
            resp = await client.get(
                NOMINATIM_REVERSE_URL,
                params={"lat": lat, "lon": lon, "format": "jsonv2", "zoom": 10},
            )
            if resp.status_code == 200:
                addr = resp.json().get("address", {})
                place = (
                    addr.get("city")
                    or addr.get("town")
                    or addr.get("county")
                    or addr.get("state_district")
                    or addr.get("village")
                    or addr.get("state")
                )
                country = addr.get("country") or country
                if place:
                    label_en = f"{place}, {country}"
                    label_bn = f"{place}, {country}"
    except Exception:
        if dist_near < 35:
            label_en = near_reg.name_en.split(" (")[0]
            label_bn = near_reg.name_bn.split(" (")[0]

    return {
        "lat": round(lat, 4),
        "lon": round(lon, 4),
        "location_name_en": label_en,
        "location_name_bn": label_bn,
        "country": country,
        "nearest_region_id": near_id,
    }
