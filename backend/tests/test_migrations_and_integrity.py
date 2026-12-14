"""Tests for versioned SQLite migrations, DB FK/ownership triggers, tasks, units, timestamps & pagination."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
import shutil
import sqlite3
import tempfile
import uuid

from fastapi.testclient import TestClient
import pytest

from app.db.backup import create_sqlite_backup
from app.db.database import get_connection, init_db
from app.db.migrations import LATEST_SCHEMA_VERSION, run_migrations
from app.main import app
from app.services.units import (
    DEFAULT_NEW_BIGHA_STANDARD,
    LEGACY_BIGHA_STANDARD,
    area_to_sqm,
    convert_area,
)

init_db()
client = TestClient(app)


def _register(prefix: str = "mig") -> dict:
    email = f"{prefix}_{uuid.uuid4().hex[:8]}@test.bd"
    r = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Integrity Test Farmer",
            "identifier": email,
            "password": "securepassword",
            "preferred_lang": "bn",
        },
    )
    assert r.status_code == 201
    return r.json()


def test_real_db_clone_migration_preserves_rows_tasks_and_legacy_bigha():
    """Clone the real pre-migration backup / DB, migrate it, and verify zero data loss."""
    data_dir = Path(__file__).resolve().parents[1] / "data"
    backups = sorted((data_dir / "backups").glob("agripulse_pre_migration_*.db"))
    source_db = backups[-1] if backups else data_dir / "agripulse.db"
    assert source_db.exists(), f"Expected source DB at {source_db}"

    tmp_dir = Path(tempfile.mkdtemp(prefix="agripulse-clone-test-"))
    try:
        clone = tmp_dir / "clone.db"
        shutil.copy2(source_db, clone)

        # Also exercise the Online Backup utility on the clone
        bkp = create_sqlite_backup(clone, backup_dir=tmp_dir / "bkps", label="test")
        assert bkp["integrity_check"] == "ok"

        conn = sqlite3.connect(str(clone))
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("PRAGMA foreign_keys = ON;")

        orig_tables = [
            r[0]
            for r in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()
        ]
        before_counts = {
            t: conn.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
            for t in orig_tables
        }

        applied = run_migrations(conn)
        assert applied == [1, 2, 3, 4]
        # Second run must be strictly idempotent
        assert run_migrations(conn) == []

        assert conn.execute("PRAGMA user_version;").fetchone()[0] == LATEST_SCHEMA_VERSION
        assert conn.execute("PRAGMA integrity_check;").fetchall() == [("ok",)]
        assert conn.execute("PRAGMA foreign_key_check;").fetchall() == []

        after_counts = {
            t: conn.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
            for t in orig_tables
        }
        assert after_counts == before_counts

        # Verify all 20 legacy tasks migrated from completed_tasks_json
        migrated_tasks = conn.execute("SELECT COUNT(*) FROM active_crop_tasks").fetchone()[0]
        assert migrated_tasks == 20

        # Existing records MUST preserve legacy 33.06-decimal bigha preset (1337.80 m²)
        profile_presets = conn.execute(
            "SELECT DISTINCT bigha_standard FROM farm_profiles"
        ).fetchall()
        plot_presets = conn.execute(
            "SELECT DISTINCT bigha_standard FROM farm_plots"
        ).fetchall()
        assert profile_presets == [(LEGACY_BIGHA_STANDARD,)]
        assert plot_presets == [(LEGACY_BIGHA_STANDARD,)]

        # Verify real FKs now exist on active_crops and soil_sensors
        ac_fk_targets = {r[2] for r in conn.execute("PRAGMA foreign_key_list('active_crops')").fetchall()}
        ss_fk_targets = {r[2] for r in conn.execute("PRAGMA foreign_key_list('soil_sensors')").fetchall()}
        assert {"users", "farm_plots", "farm_plot_sections"}.issubset(ac_fk_targets)
        assert {"users", "farm_plots", "active_crops"}.issubset(ss_fk_targets)
        conn.close()
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def test_db_triggers_enforce_same_user_and_same_plot_ownership():
    u1 = _register("own1")
    u2 = _register("own2")
    h1 = {"Authorization": f"Bearer {u1['access_token']}"}
    h2 = {"Authorization": f"Bearer {u2['access_token']}"}

    p1 = client.post(
        "/api/v1/plots",
        headers=h1,
        json={
            "name": "Owner1 Plot",
            "area": 2.0,
            "area_unit": "bigha",
            "sections": [
                {"name": "North", "area": 1.0, "terrain_type": "plain", "soil_type": "loamy"},
                {"name": "South", "area": 1.0, "terrain_type": "low", "soil_type": "loamy"},
            ],
        },
    ).json()
    p2 = client.post(
        "/api/v1/plots",
        headers=h2,
        json={"name": "Owner2 Plot", "area": 2.0, "area_unit": "bigha"},
    ).json()

    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        # Cross-user active_crops.plot_id MUST be rejected by trigger
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                """
                INSERT INTO active_crops (
                    user_id, crop_id, plot_id, section_name, allocated_area, area_unit,
                    terrain_type, sowing_date, status, notes, created_at, updated_at
                ) VALUES (?, 'tomato', ?, 'Bad', 0.5, 'bigha', 'plain', ?, 'active', '', ?, ?)
                """,
                (u1["user"]["id"], p2["id"], now, now, now),
            )

        # Cross-plot section_id MUST be rejected by trigger
        sec1_id = p1["sections"][0]["id"]
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                """
                INSERT INTO active_crops (
                    user_id, crop_id, plot_id, section_id, section_name, allocated_area, area_unit,
                    terrain_type, sowing_date, status, notes, created_at, updated_at
                ) VALUES (?, 'tomato', ?, ?, 'Bad', 0.5, 'bigha', 'plain', ?, 'active', '', ?, ?)
                """,
                (u2["user"]["id"], p2["id"], sec1_id, now, now, now),
            )

        # Cross-user soil_sensors.plot_id MUST be rejected by trigger
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                """
                INSERT INTO soil_sensors (
                    device_uid, user_id, plot_id, api_key_hash, name, zone_name, created_at
                ) VALUES (?, ?, ?, 'hash', 'Bad Sensor', 'Zone', ?)
                """,
                (f"dev_{uuid.uuid4().hex[:8]}", u2["user"]["id"], p1["id"], now),
            )

        # Out-of-range soil_ph MUST be rejected by trigger
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                "UPDATE farm_profiles SET soil_ph = 12.5 WHERE user_id = ?",
                (u1["user"]["id"],),
            )


def test_new_farm_defaults_to_bd_33_decimal_bigha_and_supports_preset_changes():
    user = _register("bigha")
    headers = {"Authorization": f"Bearer {user['access_token']}"}
    assert user["farm_profile"]["bigha_standard"] == DEFAULT_NEW_BIGHA_STANDARD
    assert abs(user["farm_profile"]["bigha_sqm"] - 1335.46) < 0.01

    # Verify unit math distinguishes 33 decimal vs legacy 33.06 decimal vs Bihar/UP pucca vs custom
    assert abs(area_to_sqm(1.0, "bigha", bigha_standard="bd_standard_33_decimal") - 1335.46) < 0.01
    assert abs(area_to_sqm(1.0, "bigha", bigha_standard="bd_33_06_decimal") - 1337.80) < 0.01
    assert abs(area_to_sqm(1.0, "bigha", bigha_standard="bihar_up_pucca") - 2529.29) < 0.01
    assert abs(area_to_sqm(2.0, "bigha", bigha_standard="custom", custom_bigha_sqm=1600.0) - 3200.0) < 0.01
    assert abs(convert_area(100.0, "decimal", "acre") - 1.0) < 1e-6

    # User can switch their farm profile to custom bigha preset
    updated = client.put(
        "/api/v1/profile/farm",
        headers=headers,
        json={
            "farm_name": "Custom Bigha Farm",
            "region_id": "bogura",
            "soil_type": "loamy",
            "land_area": 2.0,
            "area_unit": "bigha",
            "bigha_standard": "custom",
            "custom_bigha_sqm": 1600.0,
            "current_crop_id": "tomato",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["bigha_standard"] == "custom"
    assert updated.json()["bigha_sqm"] == 1600.0


def test_task_normalization_sensor_metadata_timestamps_and_decision_pagination():
    user = _register("norm")
    headers = {"Authorization": f"Bearer {user['access_token']}"}
    plot = client.post(
        "/api/v1/plots",
        headers=headers,
        json={"name": "Main Field", "area": 500.0, "area_unit": "sqm"},
    ).json()
    crop = client.post(
        "/api/v1/profile/active-crop/start",
        headers=headers,
        json={
            "crop_id": "tomato",
            "plot_id": plot["id"],
            "section_name": "Bed A",
            "allocated_area": 250.0,
            "area_unit": "sqm",
            "terrain_type": "plain",
        },
    ).json()

    # Toggle a care task -> persisted in normalized active_crop_tasks table
    toggled = client.post(
        "/api/v1/profile/active-crop/task",
        headers=headers,
        json={
            "active_crop_id": crop["id"],
            "task_id": "establishment:basal_moisture",
            "completed": True,
            "title_en": "Checked moisture",
            "title_bn": "আর্দ্রতা যাচাই",
            "impact_bdt": 500.0,
        },
    )
    assert toggled.status_code == 200
    with get_connection() as conn:
        row = conn.execute(
            "SELECT completed, stage_key FROM active_crop_tasks WHERE active_crop_id = ? AND task_id = ?",
            (crop["id"], "establishment:basal_moisture"),
        ).fetchone()
        assert row is not None and row["completed"] == 1 and row["stage_key"] == "establishment"

    # Sensor reading rejects naive timestamp without timezone
    sensor = client.post(
        "/api/v1/sensors",
        headers=headers,
        json={
            "active_crop_id": crop["id"],
            "name": "Probe 1",
            "zone_name": "Bed A",
            "dry_reference_pct": 10.0,
            "wet_reference_pct": 90.0,
        },
    ).json()

    bad_ts = client.post(
        f"/api/v1/iot/soil-sensors/{sensor['device_uid']}/readings",
        headers={"X-Sensor-Key": sensor["api_key"]},
        json={"moisture_pct": 50.0, "measured_at": "2026-12-13T10:00:00"},
    )
    assert bad_ts.status_code == 422

    good_reading = client.post(
        f"/api/v1/iot/soil-sensors/{sensor['device_uid']}/readings",
        headers={"X-Sensor-Key": sensor["api_key"]},
        json={
            "moisture_pct": 50.0,
            "source": "gateway",
            "unit": "vwc_pct",
            "soil_temp_c": 22.4,
            "ec_ms_cm": 1.3,
            "measured_at": "2026-12-13T10:00:00Z",
        },
    )
    assert good_reading.status_code == 202
    body = good_reading.json()
    assert body["calibrated_value"] == 50.0
    assert body["quality_status"] == "valid"

    readings_page = client.get(
        f"/api/v1/sensors/{sensor['id']}/readings",
        headers=headers,
        params={"limit": 10, "offset": 0},
    )
    assert readings_page.status_code == 200
    assert readings_page.json()["total"] == 1
    assert readings_page.json()["items"][0]["source"] == "gateway"
    assert readings_page.json()["items"][0]["soil_temp_c"] == 22.4

    # Decision pagination & filtering
    for i in range(3):
        r = client.post(
            "/api/v1/profile/decisions",
            headers=headers,
            json={
                "decision_type": "irrigation",
                "crop_id": "tomato",
                "title_en": f"Decision {i}",
                "title_bn": f"সিদ্ধান্ত {i}",
                "notes": "Test note",
                "estimated_impact_bdt": 100.0 * (i + 1),
            },
        )
        assert r.status_code == 200

    paged = client.get(
        "/api/v1/profile/decisions/paged",
        headers=headers,
        params={"decision_type": "irrigation", "limit": 2, "offset": 0},
    )
    assert paged.status_code == 200
    assert paged.json()["total"] == 3
    assert len(paged.json()["items"]) == 2

    # Invalid crop_id in decision log is rejected
    bad_dec = client.post(
        "/api/v1/profile/decisions",
        headers=headers,
        json={
            "decision_type": "irrigation",
            "crop_id": "nonexistent_crop_xyz",
            "title_en": "Bad",
            "title_bn": "ভুল",
        },
    )
    assert bad_dec.status_code == 422


def test_update_plot_sections_and_auto_inherit_terrain():
    user = _register("plotcfg")
    headers = {"Authorization": f"Bearer {user['access_token']}"}

    created = client.post(
        "/api/v1/plots",
        headers=headers,
        json={
            "name": "North Block",
            "area": 3.0,
            "area_unit": "bigha",
            "location_name": "Bogura",
            "sections": [
                {"name": "Main", "area": 3.0, "terrain_type": "plain", "soil_type": "loamy"},
            ],
        },
    )
    assert created.status_code == 201
    plot_id = created.json()["id"]

    # Update sections via PUT /api/v1/plots/{plot_id}/sections
    updated = client.put(
        f"/api/v1/plots/{plot_id}/sections",
        headers=headers,
        json={
            "sections": [
                {"name": "Low South", "area": 1.0, "terrain_type": "low", "soil_type": "clay_loam"},
                {"name": "High North", "area": 2.0, "terrain_type": "high", "soil_type": "sandy_loam"},
            ],
        },
    )
    assert updated.status_code == 200
    sections = updated.json()["sections"]
    assert len(sections) == 2
    low_sec = next(s for s in sections if s["name"] == "Low South")
    assert low_sec["terrain_type"] == "low"

    # Allocate crop to "Low South" -> backend inherits section terrain_type ("low")
    alloc = client.post(
        "/api/v1/profile/active-crop/start",
        headers=headers,
        json={
            "crop_id": "mustard",
            "plot_id": plot_id,
            "section_id": low_sec["id"],
            "section_name": low_sec["name"],
            "allocated_area": 0.9,
            "area_unit": "bigha",
            "terrain_type": "high",  # even if mismatched, section terrain_type ("low") wins
        },
    )
    assert alloc.status_code == 200
    assert alloc.json()["terrain_type"] == "low"


def test_websocket_live_notifications_and_test_push():
    user = _register("wslive")
    token = user["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Unauthenticated/invalid token WebSocket is rejected cleanly with code 1008
    import pytest
    from starlette.websockets import WebSocketDisconnect

    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect("/api/v1/ws/notifications?token=invalid.token.value"):
            pass
    assert exc_info.value.code == 1008

    # Valid authenticated WebSocket receives connected event + ping/pong + real-time test-push
    with client.websocket_connect(f"/api/v1/ws/notifications?token={token}") as ws:
        connected = ws.receive_json()
        assert connected["type"] == "connected"
        assert connected["user_id"] == user["user"]["id"]

        ws.send_text("ping")
        pong = ws.receive_json()
        assert pong["type"] == "pong"

        res = client.post("/api/v1/notifications/test-push", headers=headers)
        assert res.status_code == 200
        assert res.json()["delivered_connections"] >= 1

        pushed = ws.receive_json()
        assert pushed["type"] == "urgent_alert"
        assert pushed["alert"]["id"].startswith("ws-test-")


