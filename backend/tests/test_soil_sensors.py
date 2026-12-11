"""API tests for sensor provisioning, ingestion, ownership, and irrigation use."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.db.database import init_db
from app.main import app

init_db()
client = TestClient(app)


def _register_farmer(with_plot: bool = True) -> dict:
    email = f"sensor_{uuid.uuid4().hex[:10]}@test.bd"
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Sensor Test Farmer",
            "identifier": email,
            "password": "securepassword",
            "preferred_lang": "en",
        },
    )
    assert response.status_code == 201
    farmer = response.json()
    if with_plot:
        headers = {"Authorization": f"Bearer {farmer['access_token']}"}
        plot = client.post(
            "/api/v1/plots",
            headers=headers,
            json={
                "name": f"Test plot {uuid.uuid4().hex[:6]}",
                "area": 2.5,
                "area_unit": "bigha",
                "location_name": "Test district",
            },
        )
        assert plot.status_code == 201
        farmer["plot_id"] = plot.json()["id"]
    return farmer


def test_sensor_requires_owned_plot_and_plot_search_returns_zone_counts():
    farmer = _register_farmer(with_plot=False)
    headers = {"Authorization": f"Bearer {farmer['access_token']}"}
    assert client.get("/api/v1/plots", headers=headers).json() == []

    missing_plot = client.post(
        "/api/v1/sensors",
        headers=headers,
        json={"name": "North probe", "zone_name": "North bed"},
    )
    assert missing_plot.status_code == 422

    plot_response = client.post(
        "/api/v1/plots",
        headers=headers,
        json={
            "name": "North field",
            "area": 4.25,
            "area_unit": "bigha",
            "location_name": "Test district",
        },
    )
    assert plot_response.status_code == 201
    plot = plot_response.json()

    duplicate_plot = client.post(
        "/api/v1/plots",
        headers=headers,
        json={"name": " north FIELD ", "area": 1, "area_unit": "acre"},
    )
    assert duplicate_plot.status_code == 409

    other_farmer = _register_farmer(with_plot=False)
    other_headers = {"Authorization": f"Bearer {other_farmer['access_token']}"}
    foreign_plot_sensor = client.post(
        "/api/v1/sensors",
        headers=other_headers,
        json={
            "plot_id": plot["id"],
            "name": "Foreign probe",
            "zone_name": "West bed",
        },
    )
    assert foreign_plot_sensor.status_code == 404

    sensor_response = client.post(
        "/api/v1/sensors",
        headers=headers,
        json={
            "plot_id": plot["id"],
            "name": "North probe",
            "zone_name": "North bed",
        },
    )
    assert sensor_response.status_code == 201
    assert sensor_response.json()["plot_name"] == plot["name"]
    saved_plots = client.get("/api/v1/plots", headers=headers).json()
    assert saved_plots[0]["sensor_count"] == 1


def test_irrigation_uses_only_the_selected_plot_sensors():
    farmer = _register_farmer()
    headers = {"Authorization": f"Bearer {farmer['access_token']}"}
    primary_plot_id = farmer["plot_id"]
    secondary_plot = client.post(
        "/api/v1/plots",
        headers=headers,
        json={"name": "South field", "area": 1.5, "area_unit": "acre"},
    ).json()

    for plot_id, name, zone, raw in (
        (primary_plot_id, "North probe", "North bed", 70),
        (secondary_plot["id"], "South probe", "South bed", 10),
    ):
        created = client.post(
            "/api/v1/sensors",
            headers=headers,
            json={
                "plot_id": plot_id,
                "name": name,
                "zone_name": zone,
                "dry_reference_pct": 0,
                "wet_reference_pct": 100,
            },
        )
        assert created.status_code == 201
        sensor = created.json()
        accepted = client.post(
            f"/api/v1/iot/soil-sensors/{sensor['device_uid']}/readings",
            headers={"X-Sensor-Key": sensor["api_key"]},
            json={"moisture_pct": raw},
        )
        assert accepted.status_code == 202

    dashboard = client.get(
        "/api/v1/profile/dashboard",
        headers=headers,
        params={"simulate_rain": True},
    )
    assert dashboard.status_code == 200
    assert dashboard.json()["weather"]["soil_sensor_readings_used"] == 1
    assert dashboard.json()["weather"]["current_soil_moisture_pct"] == 70

    chosen_plot = client.put(
        f"/api/v1/plots/{secondary_plot['id']}/default",
        headers=headers,
    )
    assert chosen_plot.status_code == 200
    assert chosen_plot.json()["is_default"] is True
    updated_dashboard = client.get(
        "/api/v1/profile/dashboard",
        headers=headers,
        params={"simulate_rain": True},
    )
    assert updated_dashboard.status_code == 200
    assert updated_dashboard.json()["weather"]["soil_sensor_readings_used"] == 1
    assert updated_dashboard.json()["weather"]["current_soil_moisture_pct"] == 10


def test_sensor_provisioning_ingestion_and_dashboard_decision():
    farmer = _register_farmer()
    headers = {"Authorization": f"Bearer {farmer['access_token']}"}
    assert client.get("/api/v1/sensors").status_code == 401

    created = client.post(
        "/api/v1/sensors",
        headers=headers,
        json={
            "plot_id": farmer["plot_id"],
            "name": "North bed probe",
            "zone_name": "North tomato plot",
            "depth_cm": 15,
            "dry_reference_pct": 20,
            "wet_reference_pct": 80,
        },
    )
    assert created.status_code == 201
    sensor = created.json()
    assert sensor["api_key"]
    assert "api_key" not in client.get("/api/v1/sensors", headers=headers).json()[0]

    device_path = f"/api/v1/iot/soil-sensors/{sensor['device_uid']}/readings"
    missing_key = client.post(device_path, json={"moisture_pct": 50})
    assert missing_key.status_code == 401
    wrong_key = client.post(
        device_path,
        headers={"X-Sensor-Key": "not-the-device-key"},
        json={"moisture_pct": 50},
    )
    assert wrong_key.status_code == 401
    invalid_value = client.post(
        device_path,
        headers={"X-Sensor-Key": sensor["api_key"]},
        json={"moisture_pct": 101},
    )
    assert invalid_value.status_code == 422

    accepted = client.post(
        device_path,
        headers={"X-Sensor-Key": sensor["api_key"]},
        json={"moisture_pct": 50},
    )
    assert accepted.status_code == 202
    assert accepted.json()["status"] == "accepted"

    second_created = client.post(
        "/api/v1/sensors",
        headers=headers,
        json={
            "plot_id": farmer["plot_id"],
            "name": "South bed probe",
            "zone_name": "South tomato plot",
            "dry_reference_pct": 0,
            "wet_reference_pct": 100,
        },
    )
    assert second_created.status_code == 201
    second_sensor = second_created.json()
    second_reading = client.post(
        f"/api/v1/iot/soil-sensors/{second_sensor['device_uid']}/readings",
        headers={"X-Sensor-Key": second_sensor["api_key"]},
        json={"moisture_pct": 30},
    )
    assert second_reading.status_code == 202

    listed = client.get("/api/v1/sensors", headers=headers)
    assert listed.status_code == 200
    reading = next(item for item in listed.json() if item["id"] == sensor["id"])
    assert reading["reading_is_fresh"] is True
    assert reading["latest_moisture_pct"] == 50
    assert reading["calibrated_moisture_pct"] == 50

    weather_advisory = client.get(
        "/api/v1/weather/advisory",
        headers=headers,
        params={
            "region_id": "bogura",
            "crop_id": "tomato",
            "land_area": 3,
            "area_unit": "bigha",
            "simulate_rain": True,
            "lat": 24.8465,
            "lon": 89.3773,
        },
    )
    assert weather_advisory.status_code == 200
    assert weather_advisory.json()["soil_moisture_source"] == "sensor"
    assert weather_advisory.json()["current_soil_moisture_pct"] == 30

    travel_advisory = client.get(
        "/api/v1/weather/advisory",
        headers=headers,
        params={
            "region_id": "bogura",
            "crop_id": "tomato",
            "land_area": 3,
            "area_unit": "bigha",
            "simulate_rain": True,
            "lat": 23.8103,
            "lon": 90.4125,
        },
    )
    assert travel_advisory.status_code == 200
    assert travel_advisory.json()["soil_moisture_source"] == "weather_model"
    assert travel_advisory.json()["soil_sensor_readings_used"] == 0

    dashboard = client.get(
        "/api/v1/profile/dashboard",
        headers=headers,
        params={"simulate_rain": True},
    )
    assert dashboard.status_code == 200
    weather = dashboard.json()["weather"]
    assert weather["soil_moisture_source"] == "sensor"
    assert weather["soil_sensor_readings_used"] == 2
    assert weather["current_soil_moisture_pct"] == 30
    assert weather["irrigation"]["current_soil_moisture_pct"] == 30

    travel_dashboard = client.get(
        "/api/v1/profile/dashboard",
        headers=headers,
        params={
            "simulate_rain": True,
            "override_lat": 42.0308,
            "override_lon": -93.6319,
            "override_location_name": "Ames, Iowa",
        },
    )
    assert travel_dashboard.status_code == 200
    assert travel_dashboard.json()["weather"]["soil_moisture_source"] == "weather_model"


def test_sensor_keys_are_scoped_and_deactivation_revokes_ingestion():
    owner = _register_farmer()
    other_farmer = _register_farmer()
    owner_headers = {"Authorization": f"Bearer {owner['access_token']}"}
    other_headers = {"Authorization": f"Bearer {other_farmer['access_token']}"}

    created = client.post(
        "/api/v1/sensors",
        headers=owner_headers,
        json={
            "plot_id": owner["plot_id"],
            "name": "East probe",
            "zone_name": "East field",
        },
    )
    assert created.status_code == 201
    sensor = created.json()

    assert client.get("/api/v1/sensors", headers=other_headers).json() == []
    assert client.delete(
        f"/api/v1/sensors/{sensor['id']}",
        headers=other_headers,
    ).status_code == 404

    deactivated = client.delete(
        f"/api/v1/sensors/{sensor['id']}",
        headers=owner_headers,
    )
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False

    rejected = client.post(
        f"/api/v1/iot/soil-sensors/{sensor['device_uid']}/readings",
        headers={"X-Sensor-Key": sensor["api_key"]},
        json={"moisture_pct": 34.2},
    )
    assert rejected.status_code == 401


def test_sensor_calibration_requires_both_references_in_order():
    farmer = _register_farmer()
    headers = {"Authorization": f"Bearer {farmer['access_token']}"}

    partial = client.post(
        "/api/v1/sensors",
        headers=headers,
        json={
            "plot_id": farmer["plot_id"],
            "name": "Uncalibrated probe",
            "zone_name": "South field",
            "dry_reference_pct": 15,
        },
    )
    assert partial.status_code == 422

    created = client.post(
        "/api/v1/sensors",
        headers=headers,
        json={
            "plot_id": farmer["plot_id"],
            "name": "South probe",
            "zone_name": "South field",
        },
    )
    assert created.status_code == 201
    dashboard = client.get(
        "/api/v1/profile/dashboard",
        headers=headers,
        params={"simulate_rain": True},
    )
    assert dashboard.status_code == 200
    assert dashboard.json()["weather"]["soil_moisture_source"] == "weather_model"

    invalid_calibration = client.put(
        f"/api/v1/sensors/{created.json()['id']}/calibration",
        headers=headers,
        json={"dry_reference_pct": 70, "wet_reference_pct": 20},
    )
    assert invalid_calibration.status_code == 422
