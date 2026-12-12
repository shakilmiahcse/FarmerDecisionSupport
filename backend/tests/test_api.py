"""Automated test suite for AgriPulse DSS ML, domain engines, and FastAPI routes."""

from __future__ import annotations

import asyncio
from fastapi.testclient import TestClient
import uuid

from app.db.database import init_db
from app.main import app

init_db()
client = TestClient(app)


def test_health_and_model_card():
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "healthy"
    assert body["ml_models_loaded"] is True

    mc = client.get("/api/v1/ml/model-card")
    assert mc.status_code == 200
    data = mc.json()
    assert len(data["models"]) == 3
    yield_card = next(m for m in data["models"] if "Yield" in m["model_name"])
    assert yield_card["metrics"]["r2_score"] > 0.90


def test_pre_rain_irrigation_hold_prevents_loss():
    r = client.get(
        "/api/v1/weather/advisory",
        params={
            "region_id": "bogura",
            "crop_id": "potato",
            "land_area": 3.0,
            "area_unit": "bigha",
            "simulate_rain": True,
        },
    )
    assert r.status_code == 200
    data = r.json()
    assert data["irrigation"]["status"] == "HOLD_RAIN_COMING"
    assert data["irrigation"]["estimated_savings_bdt"] > 0
    assert data["spray_window"]["is_safe_now"] is False
    assert len(data["hourly_forecast"]) == 72
    assert data["live_api_connected"] is False
    assert "Synthetic" in data["data_source"]


def test_crop_advisor_detects_herd_planting_trap_and_ranks_safer_crop():
    payload = {
        "region_id": "bogura",
        "season": "rabi",
        "soil_type": "sandy_loam",
        "soil_n": 75.0,
        "soil_p": 50.0,
        "soil_k": 60.0,
        "soil_ph": 6.4,
        "land_area": 3.0,
        "area_unit": "bigha",
        "labor_wage_bdt": 650.0,
        "fertilizer_strategy": "hybrid",
    }
    r = client.post("/api/v1/decisions/crop-advisor", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert len(data["recommendations"]) >= 5
    # High-risk herd-planted crops (like potato/tomato/onion) must be flagged in herd_trap_alerts
    trap_ids = {item["crop_id"] for item in data["herd_trap_alerts"]}
    assert "potato" in trap_ids or "tomato" in trap_ids
    # Top recommendation should have low or moderate oversupply risk
    assert data["top_recommendation"]["oversupply_risk"] in ("LOW", "MODERATE")
    # Confidence interval must be ordered
    top = data["top_recommendation"]
    assert top["yield_confidence_low_kg"] <= top["predicted_yield_for_plot_kg"] <= top["yield_confidence_high_kg"]


def test_economics_organic_vs_chemical_vs_hybrid_with_labor_wage():
    payload = {
        "crop_id": "potato",
        "region_id": "bogura",
        "soil_type": "sandy_loam",
        "soil_n": 80.0,
        "soil_p": 55.0,
        "soil_k": 75.0,
        "soil_ph": 6.1,
        "land_area": 2.0,
        "area_unit": "bigha",
        "labor_wage_bdt": 700.0,
        "irrigations_saved_by_weather": 1,
    }
    r = client.post("/api/v1/decisions/economics", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert len(data["strategies"]) == 3
    names = {s["strategy"] for s in data["strategies"]}
    assert names == {"chemical", "organic", "hybrid"}
    organic = next(s for s in data["strategies"] if s["strategy"] == "organic")
    chemical = next(s for s in data["strategies"] if s["strategy"] == "chemical")
    assert organic["soil_health_index"] > chemical["soil_health_index"]
    assert organic["farmgate_price_bdt_kg"] > chemical["farmgate_price_bdt_kg"]
    assert any(s["recommended"] for s in data["strategies"])


def test_market_oversupply_radar():
    r = client.get("/api/v1/market/oversupply", params={"region_id": "rajshahi", "season": "rabi"})
    assert r.status_code == 200
    data = r.json()
    assert data["high_risk_count"] >= 2
    assert data["opportunity_count"] >= 2
    assert len(data["signals"]) >= 5


def test_public_overview_and_personalized_farmer_lifecycle():
    # 1. Public home overview works without authentication
    pub = client.get("/api/v1/public/overview", params={"region_id": "bogura"})
    assert pub.status_code == 200
    pub_data = pub.json()
    assert pub_data["crops_supported"] >= 100
    assert pub_data["yield_model_r2"] > 0.90
    assert pub_data["market_model_r2"] > 0.90
    assert pub_data["weather_data_source"]
    assert pub_data["currency_code"] == "BDT"
    assert pub_data["crop_model_top3_accuracy"] > 0

    us_pub = client.get("/api/v1/public/overview", params={"region_id": "iowa_usa"})
    assert us_pub.status_code == 200
    assert us_pub.json()["currency_code"] == "USD"


    # 2. Personalized dashboard rejects unauthenticated access
    unauth = client.get("/api/v1/profile/dashboard")
    assert unauth.status_code == 401

    # 3. Register a new farmer account
    unique_email = f"farmer_{uuid.uuid4().hex[:8]}@test.bd"
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "করিম মিয়া",
            "identifier": unique_email,
            "password": "securepassword",
            "preferred_lang": "bn",
        },
    )
    assert reg.status_code == 201
    reg_data = reg.json()
    token = reg_data["access_token"]
    assert reg_data["farm_profile"]["onboarding_completed"] is False

    headers = {"Authorization": f"Bearer {token}"}

    # 4. Complete personalized farm onboarding profile
    prof = client.put(
        "/api/v1/profile/farm",
        headers=headers,
        json={
            "farm_name": "করিম মিয়ার সবুজ খামার",
            "region_id": "rajshahi",
            "season": "rabi",
            "soil_type": "clay_loam",
            "soil_n": 82.0,
            "soil_p": 48.0,
            "soil_k": 58.0,
            "soil_ph": 6.8,
            "land_area": 4.0,
            "area_unit": "bigha",
            "labor_wage_bdt": 600.0,
            "fertilizer_strategy": "hybrid",
            "current_crop_id": "onion",
            "budget_bdt": 90000.0,
            "has_cold_storage": False,
        },
    )
    assert prof.status_code == 200
    assert prof.json()["onboarding_completed"] is True
    assert prof.json()["region_id"] == "rajshahi"

    # 5. Fetch personalized dashboard driven by saved SQLite profile
    dash = client.get("/api/v1/profile/dashboard", headers=headers, params={"simulate_rain": True})
    assert dash.status_code == 200
    dash_data = dash.json()
    assert dash_data["farm_profile"]["farm_name"] == "করিম মিয়ার সবুজ খামার"
    assert dash_data["weather"]["region_id"] == "rajshahi"
    assert len(dash_data["crop_advisor"]["recommendations"]) >= 100
    assert all("season_match" in crop for crop in dash_data["crop_advisor"]["recommendations"])
    assert dash_data["insight"]["budget_status"] in ("WITHIN_BUDGET", "OVER_BUDGET")

    # 6. Save a farm decision to persistent history
    saved = client.post(
        "/api/v1/profile/decisions",
        headers=headers,
        json={
            "decision_type": "irrigation",
            "crop_id": "onion",
            "title_en": "Skipped pre-rain irrigation",
            "title_bn": "বৃষ্টির আগে সেচ বন্ধ রাখা হয়েছে",
            "notes": "Saved pump cost",
            "estimated_impact_bdt": 3200.0,
        },
    )
    assert saved.status_code == 200
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["total_estimated_savings_bdt"] == 3200.0


def test_seeded_demo_farmer_login():
    r = client.post("/api/v1/auth/login", json={"identifier": "rahim@farm.bd", "password": "demo1234"})
    assert r.status_code == 200
    body = r.json()
    assert body["farm_profile"]["region_id"] == "bogura"
    assert body["farm_profile"]["onboarding_completed"] is True


def test_auto_season_location_search_and_crop_followup_and_travel_mode():
    # 1. Auto-season API detects season automatically without user input
    s = client.get("/api/v1/location/season", params={"lat": 24.8465, "lon": 89.3773})
    assert s.status_code == 200
    assert s.json()["season"] in ("rabi", "kharif_1", "kharif_2")

    # 2. Location search works cleanly
    loc = client.get("/api/v1/location/search", params={"q": "Rajshahi"})
    assert loc.status_code == 200
    assert len(loc.json()["results"]) >= 1

    # 3. Login as seeded demo farmer Rahim and verify Active Crop Follow-up + Travel Mode
    login = client.post("/api/v1/auth/login", json={"identifier": "rahim@farm.bd", "password": "demo1234"})
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    initial = client.get("/api/v1/profile/dashboard", headers=headers).json()
    existing = initial["active_crop_followups"][0]
    allocation_update = client.put(
        f"/api/v1/profile/active-crop/{existing['id']}/allocation",
        headers=headers,
        json={
            "allocated_area": 2.0,
            "area_unit": "bigha",
            "section_name": existing["section_name"],
            "terrain_type": "plain",
        },
    )
    assert allocation_update.status_code == 200

    # Start a second field allocation and keep the first crop active.
    started = client.post(
        "/api/v1/profile/active-crop/start",
        headers=headers,
        json={
            "crop_id": "tomato",
            "plot_id": existing["plot_id"],
            "section_name": "South beds",
            "allocated_area": 1.0,
            "area_unit": "bigha",
            "terrain_type": "high",
            "notes": "Started tomato from ML advice",
        },
    )
    assert started.status_code == 200
    fup = started.json()
    assert fup["crop_id"] == "tomato"
    assert len(fup["tasks"]) >= 2
    assert len(fup["timeline"]) == 5
    assert fup["section_name"] == "South beds"
    assert fup["plot_remaining_area"] == 0.0
    assert len(client.get("/api/v1/profile/dashboard", headers=headers).json()["active_crop_followups"]) == 2

    # Complete first care task -> persisted and logged
    task_id = fup["tasks"][0]["task_id"]
    toggled = client.post(
        "/api/v1/profile/active-crop/task",
        headers=headers,
        json={
            "active_crop_id": fup["id"],
            "task_id": task_id,
            "completed": True,
            "title_en": "Completed seedling moisture check",
            "title_bn": "চারার গোড়ার রস যাচাই সম্পন্ন",
            "impact_bdt": 1200.0,
        },
    )
    assert toggled.status_code == 200
    assert any(t["task_id"] == task_id and t["completed"] for t in toggled.json()["tasks"])

    # Advance 35 days -> shifts stage to vegetative/flowering follow-up suggestions
    before_preview = client.get("/api/v1/profile/dashboard", headers=headers).json()
    actual_days_before = next(
        item["days_elapsed"]
        for item in before_preview["active_crop_followups"]
        if item["id"] == fup["id"]
    )
    adv = client.post(
        "/api/v1/profile/active-crop/advance-days",
        headers=headers,
        json={"active_crop_id": fup["id"], "add_days": 35},
    )
    assert adv.status_code == 200
    assert adv.json()["days_elapsed"] >= actual_days_before + 35
    after_preview = client.get("/api/v1/profile/dashboard", headers=headers).json()
    actual_days_after = next(
        item["days_elapsed"]
        for item in after_preview["active_crop_followups"]
        if item["id"] == fup["id"]
    )
    assert actual_days_after == actual_days_before

    # Travel Mode: check dashboard from Rajshahi (~95km away from Bogura home farm)
    travel = client.get(
        "/api/v1/profile/dashboard",
        headers=headers,
        params={
            "override_lat": 24.3745,
            "override_lon": 88.6042,
            "override_location_name": "Rajshahi, Bangladesh",
            "override_soil_type": "clay_loam",
            "override_land_area": 5.0,
        },
    )
    assert travel.status_code == 200
    tdata = travel.json()
    assert tdata["location_context"]["is_travel_mode"] is True
    assert tdata["location_context"]["distance_from_home_km"] > 50.0
    assert tdata["auto_season"]["season"] in ("rabi", "kharif_1", "kharif_2")


def test_irrigation_hold_strictly_requires_over_80_pct_rain_probability():
    from app.schemas.models import HourlyForecastPoint
    from app.services.irrigation_engine import build_weather_advisory

    def make_points(peak_prob: float):
        return [
            HourlyForecastPoint(
                timestamp=f"2026-12-09T{h % 24:02d}:00:00Z",
                hour_offset=h,
                temp_c=24.0,
                humidity_pct=68.0,
                rain_mm=3.0 if 12 <= h <= 16 else 0.0,
                rain_prob_pct=peak_prob if 12 <= h <= 16 else 10.0,
                wind_kmh=8.0,
                soil_moisture_pct=28.0,
                et0_mm=0.18,
            )
            for h in range(72)
        ]

    # 75% rain probability must NOT prohibit irrigation when soil is dry
    res_75 = build_weather_advisory(
        region_id="bogura",
        crop_id="tomato",
        land_area=3.0,
        area_unit="bigha",
        live_connected=True,
        data_source="Test",
        hourly=make_points(75.0),
    )
    assert res_75.irrigation.status != "HOLD_RAIN_COMING"

    # 85% rain probability (>80%) MUST prohibit irrigation
    res_85 = build_weather_advisory(
        region_id="bogura",
        crop_id="tomato",
        land_area=3.0,
        area_unit="bigha",
        live_connected=True,
        data_source="Test",
        hourly=make_points(85.0),
    )
    assert res_85.irrigation.status == "HOLD_RAIN_COMING"


def test_weather_parser_preserves_zero_values_and_distinguishes_nearby_cache_keys(monkeypatch):
    from app.services import weather_service

    requests = []
    monkeypatch.setattr(weather_service, "_weather_cache", {})

    class FakeResponse:
        def raise_for_status(self):
            pass

        def json(self):
            return {
                "hourly": {
                    "time": [f"2026-12-11T{hour:02d}:00" for hour in range(72)],
                    "temperature_2m": [0.0] * 72,
                    "relative_humidity_2m": [0.0] * 72,
                    "precipitation_probability": [0.0] * 72,
                    "precipitation": [0.0] * 72,
                    "wind_speed_10m": [0.0] * 72,
                    "et0_fao_evapotranspiration": [0.0] * 72,
                    "soil_moisture_0_to_1cm": [0.0] * 72,
                    "soil_moisture_3_to_9cm": [0.0] * 72,
                }
            }

    class FakeClient:
        def __init__(self, timeout):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, traceback):
            pass

        async def get(self, url, params):
            requests.append(params)
            return FakeResponse()

    monkeypatch.setattr(weather_service.httpx, "AsyncClient", FakeClient)
    connected1, _, points1 = asyncio.run(
        weather_service.fetch_72h_forecast("bogura", lat=24.8465, lon=89.3773)
    )
    connected2, _, points2 = asyncio.run(
        weather_service.fetch_72h_forecast("bogura", lat=24.8495, lon=89.3773)
    )

    assert connected1 is True
    assert connected2 is True
    assert len(requests) == 2
    assert points1[0].temp_c == 0.0
    assert points1[0].humidity_pct == 0.0
    assert points1[0].wind_kmh == 0.0
    assert points1[0].et0_mm == 0.0
    assert points1[0].soil_moisture_pct == 0.0
    assert points2[0].soil_moisture_pct == 0.0
