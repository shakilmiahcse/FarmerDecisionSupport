"""End-to-end API tests for production-method-aware Hydroponics workflow & unit economics."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.db.database import init_db
from app.main import app

init_db()
client = TestClient(app)


def _register_farmer(prefix: str = "hydro") -> dict:
    email = f"{prefix}_{uuid.uuid4().hex[:8]}@test.bd"
    r = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Hydroponic Grower",
            "identifier": email,
            "password": "securepassword",
            "preferred_lang": "bn",
        },
    )
    assert r.status_code == 201
    return r.json()


def test_complete_hydroponic_lifecycle_and_unit_profitability():
    grower = _register_farmer("nft")
    headers = {"Authorization": f"Bearer {grower['access_token']}"}

    # 1. Create NFT Hydroponic System (12 channels, 240 plant sites, 36 m²)
    sys_res = client.post(
        "/api/v1/hydroponics/systems",
        headers=headers,
        json={
            "name": "Greenhouse NFT Bay 1",
            "system_type": "nft",
            "grow_zone": "Polyhouse North",
            "channel_count": 12,
            "bed_count": 0,
            "plant_site_capacity": 240,
            "growing_area_sqm": 36.0,
            "notes": "Recirculating 4-inch gullies with 2% slope",
        },
    )
    assert sys_res.status_code == 201, sys_res.text
    system = sys_res.json()
    assert system["system_type"] == "nft"
    assert system["remaining_plant_sites"] == 240

    # 2. Create Reservoir with target pH/EC/DO/Water Temp bounds
    res_resp = client.post(
        "/api/v1/hydroponics/reservoirs",
        headers=headers,
        json={
            "system_id": system["id"],
            "name": "Main Tank A",
            "capacity_liters": 500.0,
            "current_volume_liters": 420.0,
            "target_ph_min": 5.5,
            "target_ph_max": 6.2,
            "target_ec_min_ms_cm": 1.0,
            "target_ec_max_ms_cm": 1.8,
            "target_do_min_mg_l": 6.0,
            "target_water_temp_min_c": 18.0,
            "target_water_temp_max_c": 24.0,
            "chiller_installed": True,
        },
    )
    assert res_resp.status_code == 201, res_resp.text
    reservoir = res_resp.json()

    # 3. Create versioned Nutrient Recipe (v1 -> v2)
    rec1 = client.post(
        "/api/v1/hydroponics/recipes",
        headers=headers,
        json={
            "recipe_code": "LETTUCE-AB",
            "name": "Butterhead Lettuce A+B",
            "crop_id": "lettuce",
            "growth_stage": "vegetative",
            "target_ph_min": 5.5,
            "target_ph_max": 6.2,
            "target_ec_min_ms_cm": 1.0,
            "target_ec_max_ms_cm": 1.5,
            "part_a_ml_per_100l": 200.0,
            "part_b_ml_per_100l": 200.0,
            "micro_ml_per_100l": 40.0,
        },
    )
    assert rec1.status_code == 201
    assert rec1.json()["version"] == 1

    rec2 = client.post(
        "/api/v1/hydroponics/recipes",
        headers=headers,
        json={
            "recipe_code": "LETTUCE-AB",
            "name": "Butterhead Lettuce A+B (Hot Weather)",
            "crop_id": "lettuce",
            "growth_stage": "vegetative",
            "target_ph_min": 5.6,
            "target_ph_max": 6.1,
            "target_ec_min_ms_cm": 1.1,
            "target_ec_max_ms_cm": 1.6,
            "part_a_ml_per_100l": 220.0,
            "part_b_ml_per_100l": 220.0,
            "micro_ml_per_100l": 45.0,
        },
    )
    assert rec2.status_code == 201
    assert rec2.json()["version"] == 2
    assert rec2.json()["parent_recipe_id"] == rec1.json()["id"]

    # 4. Start Crop Cycle (120 plants, 6 channels, 18 m²)
    cyc_resp = client.post(
        "/api/v1/hydroponics/cycles",
        headers=headers,
        json={
            "system_id": system["id"],
            "reservoir_id": reservoir["id"],
            "recipe_id": rec2.json()["id"],
            "crop_id": "lettuce",
            "variety": "Butterhead Green",
            "seedling_batch_code": "SB-2026-12A",
            "seeding_date": "2026-11-15",
            "transplant_date": "2026-11-28",
            "expected_harvest_date": "2026-12-28",
            "plant_count": 120,
            "channel_or_bed_count": 6,
            "allocated_area_sqm": 18.0,
            "spacing_cm": 20.0,
            "growth_stage": "vegetative",
        },
    )
    assert cyc_resp.status_code == 201, cyc_resp.text
    cycle = cyc_resp.json()
    assert cycle["plant_count"] == 120

    # Capacity guard: requesting 150 more plants (exceeding 120 remaining) returns 409
    over_cap = client.post(
        "/api/v1/hydroponics/cycles",
        headers=headers,
        json={
            "system_id": system["id"],
            "crop_id": "spinach",
            "transplant_date": "2026-12-01",
            "plant_count": 150,
            "channel_or_bed_count": 6,
            "allocated_area_sqm": 18.0,
        },
    )
    assert over_cap.status_code == 409

    # 5. Register IoT Water Quality Sensor + Ingest readings (normal + out-of-range -> auto alerts)
    sensor_resp = client.post(
        "/api/v1/hydroponics/sensors",
        headers=headers,
        json={
            "system_id": system["id"],
            "reservoir_id": reservoir["id"],
            "name": "Tank A Multiprobe",
            "sensor_kind": "multiparameter",
            "freshness_window_minutes": 30,
        },
    )
    assert sensor_resp.status_code == 201
    sensor = sensor_resp.json()

    # Normal reading -> 0 alerts
    ok_read = client.post(
        f"/api/v1/iot/hydro-sensors/{sensor['device_uid']}/readings",
        headers={"X-Sensor-Key": sensor["api_key"]},
        json={
            "source": "iot_device",
            "ph": 5.9,
            "ec_ms_cm": 1.4,
            "dissolved_oxygen_mg_l": 7.5,
            "water_temp_c": 21.0,
            "root_zone_temp_c": 20.5,
            "water_level_pct": 85.0,
        },
    )
    assert ok_read.status_code == 202
    assert ok_read.json()["triggered_alerts"] == []

    # Out-of-range reading -> auto triggers pH drift, low DO, high water temp alerts
    bad_read = client.post(
        f"/api/v1/iot/hydro-sensors/{sensor['device_uid']}/readings",
        headers={"X-Sensor-Key": sensor["api_key"]},
        json={
            "source": "iot_device",
            "ph": 7.3,
            "ec_ms_cm": 1.4,
            "dissolved_oxygen_mg_l": 4.2,
            "water_temp_c": 28.5,
        },
    )
    assert bad_read.status_code == 202
    alert_cats = {a["category"] for a in bad_read.json()["triggered_alerts"]}
    assert {"ph_drift", "low_do", "high_water_temp"}.issubset(alert_cats)

    sensors_list = client.get("/api/v1/hydroponics/sensors", headers=headers).json()
    assert sensors_list[0]["connection_status"] == "fresh"
    assert sensors_list[0]["latest_ph"] == 7.3

    # 6. Log Dosing + Tank Refill event
    ev_resp = client.post(
        "/api/v1/hydroponics/reservoir-events",
        headers=headers,
        json={
            "reservoir_id": reservoir["id"],
            "cycle_id": cycle["id"],
            "recipe_id": rec2.json()["id"],
            "event_type": "water_change",
            "volume_liters": 480.0,
            "part_a_ml": 1056.0,
            "part_b_ml": 1056.0,
            "micro_ml": 216.0,
            "ph_before": 7.3,
            "ph_after": 5.8,
            "ec_before_ms_cm": 1.4,
            "ec_after_ms_cm": 1.5,
            "notes": "Full flush & chiller check",
        },
    )
    assert ev_resp.status_code == 201

    # 7. Log manual emergency alert (pump failure) & resolve it
    manual_alert = client.post(
        "/api/v1/hydroponics/alerts",
        headers=headers,
        json={
            "system_id": system["id"],
            "reservoir_id": reservoir["id"],
            "cycle_id": cycle["id"],
            "category": "pump_failure",
            "severity": "critical",
            "title": "Primary submersible pump tripped",
            "details": "Switched to backup 40W circulation pump within 10 minutes.",
        },
    )
    assert manual_alert.status_code == 201
    resolved = client.patch(
        f"/api/v1/hydroponics/alerts/{manual_alert.json()['id']}",
        headers=headers,
        json={"status": "resolved", "action_taken": "Replaced impeller & verified flow"},
    )
    assert resolved.status_code == 200
    assert resolved.json()["status"] == "resolved"

    # 8. Record Harvest Batch (30 kg total: 27 kg marketable @ 300 BDT/kg = 8,100 BDT; 3 kg rejected)
    harv = client.post(
        "/api/v1/hydroponics/harvests",
        headers=headers,
        json={
            "cycle_id": cycle["id"],
            "total_yield_kg": 30.0,
            "marketable_yield_kg": 27.0,
            "grade_a_kg": 22.0,
            "grade_b_kg": 5.0,
            "rejected_kg": 3.0,
            "reject_reason": "Minor outer leaf tipburn",
            "sale_price_per_kg_bdt": 300.0,
            "buyer_channel": "Dhaka Organic Mart",
        },
    )
    assert harv.status_code == 201
    assert harv.json()["revenue_bdt"] == 8100.0

    # 9. Record Costs totaling 4,500 BDT (water, nutrient, electricity, labor, packaging, equipment)
    cost_entries = [
        ("water", 200.0),
        ("nutrient", 1200.0),
        ("electricity", 900.0),
        ("labor", 1000.0),
        ("packaging", 400.0),
        ("seedling", 300.0),
        ("equipment", 500.0),
    ]
    for cat, amt in cost_entries:
        c_res = client.post(
            "/api/v1/hydroponics/costs",
            headers=headers,
            json={
                "system_id": system["id"],
                "cycle_id": cycle["id"],
                "category": cat,
                "amount_bdt": amt,
            },
        )
        assert c_res.status_code == 201

    # 10. Verify Profitability per plant, per channel, per m², and per cycle!
    # Revenue = 8100, Cost = 4500, Net Profit = 3600
    # Per plant (120) = 30.0 BDT; Per channel (6) = 600.0 BDT; Per sqm (18) = 200.0 BDT; ROI = 80.0%
    prof = client.get(
        f"/api/v1/hydroponics/cycles/{cycle['id']}/profitability",
        headers=headers,
    )
    assert prof.status_code == 200
    p = prof.json()
    assert p["total_revenue_bdt"] == 8100.0
    assert p["total_cost_bdt"] == 4500.0
    assert p["net_profit_bdt"] == 3600.0
    assert p["profit_per_cycle_bdt"] == 3600.0
    assert p["profit_per_plant_bdt"] == 30.0
    assert p["profit_per_channel_or_bed_bdt"] == 600.0
    assert p["profit_per_sqm_bdt"] == 200.0
    assert p["roi_pct"] == 80.0
    assert abs(p["break_even_price_per_kg_bdt"] - (4500.0 / 27.0)) < 0.05

    # 11. Cross-user ownership isolation check
    other = _register_farmer("intruder")
    other_headers = {"Authorization": f"Bearer {other['access_token']}"}
    assert client.get(f"/api/v1/hydroponics/cycles/{cycle['id']}/profitability", headers=other_headers).status_code == 404
    assert client.post(
        "/api/v1/hydroponics/reservoirs",
        headers=other_headers,
        json={"system_id": system["id"], "name": "Stolen Tank", "capacity_liters": 100.0},
    ).status_code == 404
