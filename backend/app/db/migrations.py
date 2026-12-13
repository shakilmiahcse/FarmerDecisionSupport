"""Versioned, idempotent, transactional SQLite migration runner for AgriPulse DSS."""

from __future__ import annotations

from datetime import datetime, timezone
import json
import sqlite3
from typing import Callable, List, Sequence, Tuple

from app.config import PRODUCTION_METHODS, SEASONS, SOIL_TYPES
from app.services.units import (
    BIGHA_PRESETS,
    DEFAULT_NEW_BIGHA_STANDARD,
    LEGACY_BIGHA_STANDARD,
)

LATEST_SCHEMA_VERSION = 4


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _column_names(conn: sqlite3.Connection, table: str) -> set[str]:
    return {row[1] for row in conn.execute(f'PRAGMA table_info("{table}")').fetchall()}


def _table_exists(conn: sqlite3.Connection, table: str) -> bool:
    row = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name = ?",
        (table,),
    ).fetchone()
    return row is not None


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, ddl: str) -> bool:
    """Add a column if absent. Returns True if the column was newly added."""
    if column not in _column_names(conn, table):
        conn.execute(f'ALTER TABLE "{table}" ADD COLUMN {column} {ddl}')
        return True
    return False


def _sql_in_list(values: Sequence[str]) -> str:
    escaped = [v.replace("'", "''") for v in values]
    return ", ".join(f"'{v}'" for v in escaped)


def _create_base_tables(conn: sqlite3.Connection) -> None:
    """Ensure base tables exist on brand-new databases before running versioned migrations."""
    statements = [
        """
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            applied_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            identifier TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            preferred_lang TEXT NOT NULL DEFAULT 'bn',
            created_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS farm_profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL UNIQUE,
            farm_name TEXT NOT NULL DEFAULT 'My Farm',
            region_id TEXT NOT NULL DEFAULT 'bogura',
            location_name TEXT NOT NULL DEFAULT 'Bogura, Bangladesh',
            home_lat REAL NOT NULL DEFAULT 24.8465,
            home_lon REAL NOT NULL DEFAULT 89.3773,
            season TEXT NOT NULL DEFAULT 'rabi',
            soil_type TEXT NOT NULL DEFAULT 'sandy_loam',
            soil_n REAL NOT NULL DEFAULT 68.0,
            soil_p REAL NOT NULL DEFAULT 44.0,
            soil_k REAL NOT NULL DEFAULT 50.0,
            soil_ph REAL NOT NULL DEFAULT 6.3,
            land_area REAL NOT NULL DEFAULT 3.0,
            area_unit TEXT NOT NULL DEFAULT 'bigha',
            labor_wage_bdt REAL NOT NULL DEFAULT 650.0,
            fertilizer_strategy TEXT NOT NULL DEFAULT 'hybrid',
            current_crop_id TEXT NOT NULL DEFAULT 'tomato',
            budget_bdt REAL NOT NULL DEFAULT 150000.0,
            has_cold_storage INTEGER NOT NULL DEFAULT 0,
            onboarding_completed INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS farm_plots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL COLLATE NOCASE,
            area REAL NOT NULL,
            area_unit TEXT NOT NULL,
            location_name TEXT NOT NULL DEFAULT '',
            is_default INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE (user_id, name)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS farm_plot_sections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            plot_id INTEGER NOT NULL,
            name TEXT NOT NULL COLLATE NOCASE,
            area REAL NOT NULL,
            area_unit TEXT NOT NULL,
            terrain_type TEXT NOT NULL DEFAULT 'plain',
            soil_type TEXT NOT NULL DEFAULT 'sandy_loam',
            created_at TEXT NOT NULL,
            FOREIGN KEY (plot_id) REFERENCES farm_plots(id) ON DELETE CASCADE,
            UNIQUE (plot_id, name)
        )
        """,
        """
        CREATE UNIQUE INDEX IF NOT EXISTS idx_farm_plots_one_default
            ON farm_plots(user_id) WHERE is_default = 1
        """,
        """
        CREATE TABLE IF NOT EXISTS active_crops (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            crop_id TEXT NOT NULL,
            plot_id INTEGER,
            section_id INTEGER,
            section_name TEXT NOT NULL DEFAULT 'Main field',
            allocated_area REAL,
            area_unit TEXT NOT NULL DEFAULT 'bigha',
            terrain_type TEXT NOT NULL DEFAULT 'plain',
            flooded_start_month INTEGER,
            flooded_end_month INTEGER,
            sowing_date TEXT NOT NULL,
            simulated_day_offset INTEGER NOT NULL DEFAULT 0,
            completed_tasks_json TEXT NOT NULL DEFAULT '[]',
            status TEXT NOT NULL DEFAULT 'active',
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (plot_id) REFERENCES farm_plots(id) ON DELETE SET NULL,
            FOREIGN KEY (section_id) REFERENCES farm_plot_sections(id) ON DELETE SET NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS decision_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            decision_type TEXT NOT NULL,
            crop_id TEXT,
            title_en TEXT NOT NULL,
            title_bn TEXT NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            estimated_impact_bdt REAL NOT NULL DEFAULT 0.0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS soil_sensors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            device_uid TEXT NOT NULL UNIQUE,
            user_id INTEGER NOT NULL,
            plot_id INTEGER,
            active_crop_id INTEGER,
            api_key_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            zone_name TEXT NOT NULL,
            depth_cm REAL,
            dry_reference_pct REAL,
            wet_reference_pct REAL,
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (plot_id) REFERENCES farm_plots(id) ON DELETE SET NULL,
            FOREIGN KEY (active_crop_id) REFERENCES active_crops(id) ON DELETE SET NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS soil_sensor_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sensor_id INTEGER NOT NULL,
            moisture_pct REAL NOT NULL,
            received_at TEXT NOT NULL,
            FOREIGN KEY (sensor_id) REFERENCES soil_sensors(id) ON DELETE CASCADE
        )
        """,
    ]
    for stmt in statements:
        conn.execute(stmt)

    # Ensure legacy pre-v1 columns exist before v1 table rebuilds copy them
    _ensure_column(conn, "farm_profiles", "location_name", "TEXT NOT NULL DEFAULT 'Bogura, Bangladesh'")
    _ensure_column(conn, "farm_profiles", "home_lat", "REAL NOT NULL DEFAULT 24.8465")
    _ensure_column(conn, "farm_profiles", "home_lon", "REAL NOT NULL DEFAULT 89.3773")
    _ensure_column(conn, "active_crops", "plot_id", "INTEGER")
    _ensure_column(conn, "active_crops", "section_id", "INTEGER")
    _ensure_column(conn, "active_crops", "section_name", "TEXT NOT NULL DEFAULT 'Main field'")
    _ensure_column(conn, "active_crops", "allocated_area", "REAL")
    _ensure_column(conn, "active_crops", "area_unit", "TEXT NOT NULL DEFAULT 'bigha'")
    _ensure_column(conn, "active_crops", "terrain_type", "TEXT NOT NULL DEFAULT 'plain'")
    _ensure_column(conn, "active_crops", "flooded_start_month", "INTEGER")
    _ensure_column(conn, "active_crops", "flooded_end_month", "INTEGER")
    _ensure_column(conn, "soil_sensors", "plot_id", "INTEGER")
    _ensure_column(conn, "soil_sensors", "active_crop_id", "INTEGER")


def _migrate_v1_core_fk_and_ownership(conn: sqlite3.Connection) -> None:
    """Rebuild active_crops & soil_sensors with real FKs + CHECK constraints & ownership triggers."""
    now = _utc_now_iso()

    # 1. Production methods registry (extensible beyond soil & hydroponic)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS production_methods (
            code TEXT PRIMARY KEY,
            name_en TEXT NOT NULL,
            name_bn TEXT NOT NULL,
            category TEXT NOT NULL CHECK (category IN ('soil', 'soilless', 'hybrid')),
            is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL
        )
        """
    )
    for meta in PRODUCTION_METHODS.values():
        conn.execute(
            """
            INSERT OR IGNORE INTO production_methods (code, name_en, name_bn, category, is_active, created_at)
            VALUES (?, ?, ?, ?, 1, ?)
            """,
            (meta["code"], meta["name_en"], meta["name_bn"], meta["category"], now),
        )

    # 2. Rebuild active_crops so plot_id & section_id have real SQLite FOREIGN KEYs & CHECK constraints
    conn.execute("DROP TABLE IF EXISTS active_crops_v1_new")
    conn.execute(
        """
        CREATE TABLE active_crops_v1_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            crop_id TEXT NOT NULL,
            plot_id INTEGER,
            section_id INTEGER,
            section_name TEXT NOT NULL DEFAULT 'Main field',
            allocated_area REAL CHECK (allocated_area IS NULL OR allocated_area > 0),
            area_unit TEXT NOT NULL DEFAULT 'bigha'
                CHECK (area_unit IN ('sqm', 'decimal', 'bigha', 'acre', 'hectare')),
            terrain_type TEXT NOT NULL DEFAULT 'plain'
                CHECK (terrain_type IN ('high', 'plain', 'low', 'haor')),
            flooded_start_month INTEGER
                CHECK (flooded_start_month IS NULL OR (flooded_start_month BETWEEN 1 AND 12)),
            flooded_end_month INTEGER
                CHECK (flooded_end_month IS NULL OR (flooded_end_month BETWEEN 1 AND 12)),
            sowing_date TEXT NOT NULL,
            simulated_day_offset INTEGER NOT NULL DEFAULT 0,
            completed_tasks_json TEXT NOT NULL DEFAULT '[]',
            status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            CHECK (
                (flooded_start_month IS NULL AND flooded_end_month IS NULL)
                OR (terrain_type = 'haor' AND flooded_start_month IS NOT NULL AND flooded_end_month IS NOT NULL)
            ),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (plot_id) REFERENCES farm_plots(id) ON DELETE SET NULL,
            FOREIGN KEY (section_id) REFERENCES farm_plot_sections(id) ON DELETE SET NULL
        )
        """
    )
    conn.execute(
        """
        INSERT INTO active_crops_v1_new (
            id, user_id, crop_id, plot_id, section_id, section_name, allocated_area,
            area_unit, terrain_type, flooded_start_month, flooded_end_month,
            sowing_date, simulated_day_offset, completed_tasks_json, status,
            notes, created_at, updated_at
        )
        SELECT
            id, user_id, crop_id, plot_id, section_id, section_name, allocated_area,
            area_unit, terrain_type, flooded_start_month, flooded_end_month,
            sowing_date, simulated_day_offset, completed_tasks_json, status,
            notes, created_at, updated_at
        FROM active_crops
        """
    )
    conn.execute("DROP TABLE active_crops")
    conn.execute("ALTER TABLE active_crops_v1_new RENAME TO active_crops")

    # 3. Rebuild soil_sensors so plot_id & active_crop_id have real SQLite FOREIGN KEYs & CHECK constraints
    conn.execute("DROP TABLE IF EXISTS soil_sensors_v1_new")
    conn.execute(
        """
        CREATE TABLE soil_sensors_v1_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            device_uid TEXT NOT NULL UNIQUE,
            user_id INTEGER NOT NULL,
            plot_id INTEGER,
            active_crop_id INTEGER,
            api_key_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            zone_name TEXT NOT NULL,
            depth_cm REAL CHECK (depth_cm IS NULL OR (depth_cm >= 1.0 AND depth_cm <= 200.0)),
            dry_reference_pct REAL CHECK (dry_reference_pct IS NULL OR (dry_reference_pct >= 0.0 AND dry_reference_pct <= 100.0)),
            wet_reference_pct REAL CHECK (wet_reference_pct IS NULL OR (wet_reference_pct >= 0.0 AND wet_reference_pct <= 100.0)),
            is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL,
            CHECK (
                (dry_reference_pct IS NULL AND wet_reference_pct IS NULL)
                OR (dry_reference_pct IS NOT NULL AND wet_reference_pct IS NOT NULL AND wet_reference_pct > dry_reference_pct)
            ),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (plot_id) REFERENCES farm_plots(id) ON DELETE SET NULL,
            FOREIGN KEY (active_crop_id) REFERENCES active_crops(id) ON DELETE SET NULL
        )
        """
    )
    conn.execute(
        """
        INSERT INTO soil_sensors_v1_new (
            id, device_uid, user_id, plot_id, active_crop_id, api_key_hash,
            name, zone_name, depth_cm, dry_reference_pct, wet_reference_pct,
            is_active, created_at
        )
        SELECT
            id, device_uid, user_id, plot_id, active_crop_id, api_key_hash,
            name, zone_name, depth_cm, dry_reference_pct, wet_reference_pct,
            is_active, created_at
        FROM soil_sensors
        """
    )
    conn.execute("DROP TABLE soil_sensors")
    conn.execute("ALTER TABLE soil_sensors_v1_new RENAME TO soil_sensors")

    # Recreate core indexes on rebuilt tables
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_active_crops_user_status ON active_crops(user_id, status, id)"
    )
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_active_crop_section_per_plot
        ON active_crops(user_id, plot_id, section_id, status)
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_soil_sensors_crop ON soil_sensors(active_crop_id, is_active)"
    )
    conn.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_soil_sensor_readings_sensor_time
        ON soil_sensor_readings(sensor_id, received_at DESC, id DESC)
        """
    )

    # 4. Ownership & domain validation triggers
    soil_types_sql = _sql_in_list(SOIL_TYPES)
    seasons_sql = _sql_in_list(SEASONS)
    area_units_sql = "'sqm', 'decimal', 'bigha', 'acre', 'hectare'"
    terrains_sql = "'high', 'plain', 'low', 'haor'"

    triggers = [
        # active_crops ownership & plot-section consistency
        "DROP TRIGGER IF EXISTS trg_active_crops_ownership_ins",
        """
        CREATE TRIGGER trg_active_crops_ownership_ins
        BEFORE INSERT ON active_crops
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.plot_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM farm_plots p WHERE p.id = NEW.plot_id AND p.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'active_crops.plot_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.section_id IS NOT NULL AND (
                    NEW.plot_id IS NULL OR NOT EXISTS (
                        SELECT 1 FROM farm_plot_sections s
                        WHERE s.id = NEW.section_id AND s.plot_id = NEW.plot_id
                    )
                )
                THEN RAISE(ABORT, 'active_crops.section_id must belong to active_crops.plot_id')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_active_crops_ownership_upd",
        """
        CREATE TRIGGER trg_active_crops_ownership_upd
        BEFORE UPDATE ON active_crops
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.plot_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM farm_plots p WHERE p.id = NEW.plot_id AND p.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'active_crops.plot_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.section_id IS NOT NULL AND (
                    NEW.plot_id IS NULL OR NOT EXISTS (
                        SELECT 1 FROM farm_plot_sections s
                        WHERE s.id = NEW.section_id AND s.plot_id = NEW.plot_id
                    )
                )
                THEN RAISE(ABORT, 'active_crops.section_id must belong to active_crops.plot_id')
            END;
        END
        """,
        # soil_sensors ownership & plot-crop consistency
        "DROP TRIGGER IF EXISTS trg_soil_sensors_ownership_ins",
        """
        CREATE TRIGGER trg_soil_sensors_ownership_ins
        BEFORE INSERT ON soil_sensors
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.plot_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM farm_plots p WHERE p.id = NEW.plot_id AND p.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'soil_sensors.plot_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.active_crop_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM active_crops ac
                    WHERE ac.id = NEW.active_crop_id
                      AND ac.user_id = NEW.user_id
                      AND (NEW.plot_id IS NULL OR ac.plot_id IS NULL OR ac.plot_id = NEW.plot_id)
                )
                THEN RAISE(ABORT, 'soil_sensors.active_crop_id must belong to the same user and plot')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_soil_sensors_ownership_upd",
        """
        CREATE TRIGGER trg_soil_sensors_ownership_upd
        BEFORE UPDATE ON soil_sensors
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.plot_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM farm_plots p WHERE p.id = NEW.plot_id AND p.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'soil_sensors.plot_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.active_crop_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM active_crops ac
                    WHERE ac.id = NEW.active_crop_id
                      AND ac.user_id = NEW.user_id
                      AND (NEW.plot_id IS NULL OR ac.plot_id IS NULL OR ac.plot_id = NEW.plot_id)
                )
                THEN RAISE(ABORT, 'soil_sensors.active_crop_id must belong to the same user and plot')
            END;
        END
        """,
        # Domain value validation triggers on pre-existing tables
        "DROP TRIGGER IF EXISTS trg_users_validate_ins",
        """
        CREATE TRIGGER trg_users_validate_ins
        BEFORE INSERT ON users
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.preferred_lang NOT IN ('bn', 'en')
                THEN RAISE(ABORT, 'users.preferred_lang must be bn or en')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_users_validate_upd",
        """
        CREATE TRIGGER trg_users_validate_upd
        BEFORE UPDATE ON users
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.preferred_lang NOT IN ('bn', 'en')
                THEN RAISE(ABORT, 'users.preferred_lang must be bn or en')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_farm_profiles_validate_ins",
        f"""
        CREATE TRIGGER trg_farm_profiles_validate_ins
        BEFORE INSERT ON farm_profiles
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.season NOT IN ({seasons_sql})
                THEN RAISE(ABORT, 'Invalid farm_profiles.season')
            END;
            SELECT CASE
                WHEN NEW.soil_type NOT IN ({soil_types_sql})
                THEN RAISE(ABORT, 'Invalid farm_profiles.soil_type')
            END;
            SELECT CASE
                WHEN NEW.area_unit NOT IN ({area_units_sql})
                THEN RAISE(ABORT, 'Invalid farm_profiles.area_unit')
            END;
            SELECT CASE
                WHEN NEW.fertilizer_strategy NOT IN ('chemical', 'organic', 'hybrid')
                THEN RAISE(ABORT, 'Invalid farm_profiles.fertilizer_strategy')
            END;
            SELECT CASE
                WHEN NEW.land_area <= 0 OR NEW.soil_ph < 4.0 OR NEW.soil_ph > 9.0
                     OR NEW.home_lat < -90.0 OR NEW.home_lat > 90.0
                     OR NEW.home_lon < -180.0 OR NEW.home_lon > 180.0
                THEN RAISE(ABORT, 'farm_profiles numeric field out of range')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_farm_profiles_validate_upd",
        f"""
        CREATE TRIGGER trg_farm_profiles_validate_upd
        BEFORE UPDATE ON farm_profiles
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.season NOT IN ({seasons_sql})
                THEN RAISE(ABORT, 'Invalid farm_profiles.season')
            END;
            SELECT CASE
                WHEN NEW.soil_type NOT IN ({soil_types_sql})
                THEN RAISE(ABORT, 'Invalid farm_profiles.soil_type')
            END;
            SELECT CASE
                WHEN NEW.area_unit NOT IN ({area_units_sql})
                THEN RAISE(ABORT, 'Invalid farm_profiles.area_unit')
            END;
            SELECT CASE
                WHEN NEW.fertilizer_strategy NOT IN ('chemical', 'organic', 'hybrid')
                THEN RAISE(ABORT, 'Invalid farm_profiles.fertilizer_strategy')
            END;
            SELECT CASE
                WHEN NEW.land_area <= 0 OR NEW.soil_ph < 4.0 OR NEW.soil_ph > 9.0
                     OR NEW.home_lat < -90.0 OR NEW.home_lat > 90.0
                     OR NEW.home_lon < -180.0 OR NEW.home_lon > 180.0
                THEN RAISE(ABORT, 'farm_profiles numeric field out of range')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_farm_plots_validate_ins",
        f"""
        CREATE TRIGGER trg_farm_plots_validate_ins
        BEFORE INSERT ON farm_plots
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.area <= 0 OR NEW.area_unit NOT IN ({area_units_sql})
                THEN RAISE(ABORT, 'Invalid farm_plots area or area_unit')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_farm_plots_validate_upd",
        f"""
        CREATE TRIGGER trg_farm_plots_validate_upd
        BEFORE UPDATE ON farm_plots
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.area <= 0 OR NEW.area_unit NOT IN ({area_units_sql})
                THEN RAISE(ABORT, 'Invalid farm_plots area or area_unit')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_farm_plot_sections_validate_ins",
        f"""
        CREATE TRIGGER trg_farm_plot_sections_validate_ins
        BEFORE INSERT ON farm_plot_sections
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.area <= 0
                     OR NEW.area_unit NOT IN ({area_units_sql})
                     OR NEW.terrain_type NOT IN ({terrains_sql})
                     OR NEW.soil_type NOT IN ({soil_types_sql})
                THEN RAISE(ABORT, 'Invalid farm_plot_sections values')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_farm_plot_sections_validate_upd",
        f"""
        CREATE TRIGGER trg_farm_plot_sections_validate_upd
        BEFORE UPDATE ON farm_plot_sections
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.area <= 0
                     OR NEW.area_unit NOT IN ({area_units_sql})
                     OR NEW.terrain_type NOT IN ({terrains_sql})
                     OR NEW.soil_type NOT IN ({soil_types_sql})
                THEN RAISE(ABORT, 'Invalid farm_plot_sections values')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_soil_sensor_readings_validate_ins",
        """
        CREATE TRIGGER trg_soil_sensor_readings_validate_ins
        BEFORE INSERT ON soil_sensor_readings
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.moisture_pct < 0.0 OR NEW.moisture_pct > 100.0
                THEN RAISE(ABORT, 'soil_sensor_readings.moisture_pct must be between 0 and 100')
            END;
        END
        """,
    ]
    for stmt in triggers:
        conn.execute(stmt)


def _migrate_v2_normalize_active_crop_tasks(conn: sqlite3.Connection) -> None:
    """Create queryable active_crop_tasks table and migrate all completed_tasks_json records."""
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS active_crop_tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            active_crop_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            task_id TEXT NOT NULL,
            stage_key TEXT NOT NULL DEFAULT '',
            completed INTEGER NOT NULL DEFAULT 1 CHECK (completed IN (0, 1)),
            completed_at TEXT,
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (active_crop_id) REFERENCES active_crops(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE (active_crop_id, task_id)
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_active_crop_tasks_crop ON active_crop_tasks(active_crop_id, completed, task_id)"
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_active_crop_tasks_user ON active_crop_tasks(user_id, completed, updated_at DESC)"
    )
    conn.execute("DROP TRIGGER IF EXISTS trg_active_crop_tasks_ownership_ins")
    conn.execute(
        """
        CREATE TRIGGER trg_active_crop_tasks_ownership_ins
        BEFORE INSERT ON active_crop_tasks
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM active_crops ac
                    WHERE ac.id = NEW.active_crop_id AND ac.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'active_crop_tasks.user_id must match active_crops.user_id')
            END;
        END
        """
    )
    conn.execute("DROP TRIGGER IF EXISTS trg_active_crop_tasks_ownership_upd")
    conn.execute(
        """
        CREATE TRIGGER trg_active_crop_tasks_ownership_upd
        BEFORE UPDATE ON active_crop_tasks
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM active_crops ac
                    WHERE ac.id = NEW.active_crop_id AND ac.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'active_crop_tasks.user_id must match active_crops.user_id')
            END;
        END
        """
    )

    rows = conn.execute(
        "SELECT id, user_id, completed_tasks_json, created_at, updated_at FROM active_crops"
    ).fetchall()
    for row in rows:
        raw = row[2] or "[]"
        try:
            items = json.loads(raw)
        except Exception:
            items = []
        if not isinstance(items, list):
            continue
        for item in items:
            task_id = str(item).strip()
            if not task_id:
                continue
            stage_key = task_id.split(":", 1)[0] if ":" in task_id else ""
            conn.execute(
                """
                INSERT OR IGNORE INTO active_crop_tasks (
                    active_crop_id, user_id, task_id, stage_key, completed,
                    completed_at, notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, 1, ?, 'Migrated from completed_tasks_json', ?, ?)
                """,
                (row[0], row[1], task_id, stage_key, row[4], row[3], row[4]),
            )


def _migrate_v3_units_sensors_and_indexes(conn: sqlite3.Connection) -> None:
    """Add regional bigha presets, production_method on plots, sensor metadata, and query indexes."""
    # Capture pre-existing row IDs BEFORE adding bigha_standard so legacy rows keep 1337.80 m²
    existing_profile_ids = [
        r[0] for r in conn.execute("SELECT id FROM farm_profiles").fetchall()
    ]
    existing_plot_ids = [
        r[0] for r in conn.execute("SELECT id FROM farm_plots").fetchall()
    ]

    added_profile_bigha = _ensure_column(
        conn,
        "farm_profiles",
        "bigha_standard",
        f"TEXT NOT NULL DEFAULT '{DEFAULT_NEW_BIGHA_STANDARD}'",
    )
    _ensure_column(conn, "farm_profiles", "custom_bigha_sqm", "REAL")

    added_plot_bigha = _ensure_column(
        conn,
        "farm_plots",
        "bigha_standard",
        f"TEXT NOT NULL DEFAULT '{DEFAULT_NEW_BIGHA_STANDARD}'",
    )
    _ensure_column(conn, "farm_plots", "custom_bigha_sqm", "REAL")
    _ensure_column(conn, "farm_plots", "production_method", "TEXT NOT NULL DEFAULT 'soil'")

    if added_profile_bigha and existing_profile_ids:
        conn.execute(
            "UPDATE farm_profiles SET bigha_standard = ?",
            (LEGACY_BIGHA_STANDARD,),
        )
    if added_plot_bigha and existing_plot_ids:
        conn.execute(
            "UPDATE farm_plots SET bigha_standard = ?",
            (LEGACY_BIGHA_STANDARD,),
        )

    # Enrich soil_sensors and soil_sensor_readings
    _ensure_column(conn, "soil_sensors", "freshness_window_minutes", "INTEGER NOT NULL DEFAULT 30")
    _ensure_column(conn, "soil_sensors", "calibration_updated_at", "TEXT")
    _ensure_column(conn, "soil_sensors", "sensor_model", "TEXT NOT NULL DEFAULT ''")

    _ensure_column(conn, "soil_sensor_readings", "source", "TEXT NOT NULL DEFAULT 'iot_device'")
    _ensure_column(conn, "soil_sensor_readings", "unit", "TEXT NOT NULL DEFAULT 'pct'")
    _ensure_column(conn, "soil_sensor_readings", "raw_value", "REAL")
    _ensure_column(conn, "soil_sensor_readings", "calibrated_value", "REAL")
    _ensure_column(conn, "soil_sensor_readings", "quality_status", "TEXT NOT NULL DEFAULT 'valid'")
    _ensure_column(conn, "soil_sensor_readings", "calibration_meta_json", "TEXT NOT NULL DEFAULT '{}'")
    _ensure_column(conn, "soil_sensor_readings", "measured_at", "TEXT")
    _ensure_column(conn, "soil_sensor_readings", "soil_temp_c", "REAL")
    _ensure_column(conn, "soil_sensor_readings", "ec_ms_cm", "REAL")

    # Backfill existing soil_sensor_readings metadata without altering moisture_pct
    conn.execute(
        """
        UPDATE soil_sensor_readings
        SET raw_value = COALESCE(raw_value, moisture_pct),
            measured_at = COALESCE(measured_at, received_at)
        WHERE raw_value IS NULL OR measured_at IS NULL
        """
    )
    reading_rows = conn.execute(
        """
        SELECT r.id, r.moisture_pct, s.dry_reference_pct, s.wet_reference_pct
        FROM soil_sensor_readings r
        JOIN soil_sensors s ON s.id = r.sensor_id
        WHERE r.calibrated_value IS NULL
        """
    ).fetchall()
    for r_id, raw_val, dry, wet in reading_rows:
        if dry is not None and wet is not None and float(wet) > float(dry):
            norm = (float(raw_val) - float(dry)) / (float(wet) - float(dry)) * 100.0
            cal = round(min(100.0, max(0.0, norm)), 1)
            meta = json.dumps({"dry_reference_pct": dry, "wet_reference_pct": wet})
            conn.execute(
                """
                UPDATE soil_sensor_readings
                SET calibrated_value = ?, calibration_meta_json = ?, quality_status = 'valid'
                WHERE id = ?
                """,
                (cal, meta, r_id),
            )
        else:
            conn.execute(
                "UPDATE soil_sensor_readings SET quality_status = 'uncalibrated' WHERE id = ?",
                (r_id,),
            )

    # Validation triggers for bigha_standard and production_method
    bigha_sql = _sql_in_list(list(BIGHA_PRESETS.keys()))
    conn.execute("DROP TRIGGER IF EXISTS trg_farm_profiles_bigha_ins")
    conn.execute(
        f"""
        CREATE TRIGGER trg_farm_profiles_bigha_ins
        BEFORE INSERT ON farm_profiles
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.bigha_standard NOT IN ({bigha_sql})
                     OR (NEW.bigha_standard = 'custom' AND (NEW.custom_bigha_sqm IS NULL OR NEW.custom_bigha_sqm <= 0))
                THEN RAISE(ABORT, 'Invalid farm_profiles.bigha_standard or custom_bigha_sqm')
            END;
        END
        """
    )
    conn.execute("DROP TRIGGER IF EXISTS trg_farm_profiles_bigha_upd")
    conn.execute(
        f"""
        CREATE TRIGGER trg_farm_profiles_bigha_upd
        BEFORE UPDATE ON farm_profiles
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.bigha_standard NOT IN ({bigha_sql})
                     OR (NEW.bigha_standard = 'custom' AND (NEW.custom_bigha_sqm IS NULL OR NEW.custom_bigha_sqm <= 0))
                THEN RAISE(ABORT, 'Invalid farm_profiles.bigha_standard or custom_bigha_sqm')
            END;
        END
        """
    )
    conn.execute("DROP TRIGGER IF EXISTS trg_farm_plots_bigha_method_ins")
    conn.execute(
        f"""
        CREATE TRIGGER trg_farm_plots_bigha_method_ins
        BEFORE INSERT ON farm_plots
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.bigha_standard NOT IN ({bigha_sql})
                     OR (NEW.bigha_standard = 'custom' AND (NEW.custom_bigha_sqm IS NULL OR NEW.custom_bigha_sqm <= 0))
                THEN RAISE(ABORT, 'Invalid farm_plots.bigha_standard or custom_bigha_sqm')
            END;
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM production_methods pm WHERE pm.code = NEW.production_method
                )
                THEN RAISE(ABORT, 'Invalid farm_plots.production_method')
            END;
        END
        """
    )
    conn.execute("DROP TRIGGER IF EXISTS trg_farm_plots_bigha_method_upd")
    conn.execute(
        f"""
        CREATE TRIGGER trg_farm_plots_bigha_method_upd
        BEFORE UPDATE ON farm_plots
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.bigha_standard NOT IN ({bigha_sql})
                     OR (NEW.bigha_standard = 'custom' AND (NEW.custom_bigha_sqm IS NULL OR NEW.custom_bigha_sqm <= 0))
                THEN RAISE(ABORT, 'Invalid farm_plots.bigha_standard or custom_bigha_sqm')
            END;
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM production_methods pm WHERE pm.code = NEW.production_method
                )
                THEN RAISE(ABORT, 'Invalid farm_plots.production_method')
            END;
        END
        """
    )

    # Query performance indexes
    indexes = [
        "CREATE INDEX IF NOT EXISTS idx_decision_logs_user_time ON decision_logs(user_id, created_at DESC, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_decision_logs_user_type_time ON decision_logs(user_id, decision_type, created_at DESC)",
        "CREATE INDEX IF NOT EXISTS idx_farm_plots_user_method ON farm_plots(user_id, production_method, is_default DESC)",
        "CREATE INDEX IF NOT EXISTS idx_farm_plot_sections_plot ON farm_plot_sections(plot_id)",
        "CREATE INDEX IF NOT EXISTS idx_active_crops_plot_status ON active_crops(plot_id, status)",
        "CREATE INDEX IF NOT EXISTS idx_soil_sensors_user_active_time ON soil_sensors(user_id, is_active, created_at DESC, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_soil_sensors_plot_active ON soil_sensors(plot_id, is_active)",
        "CREATE INDEX IF NOT EXISTS idx_soil_sensor_readings_sensor_measured ON soil_sensor_readings(sensor_id, measured_at DESC, id DESC)",
    ]
    for stmt in indexes:
        conn.execute(stmt)


def _migrate_v4_hydroponics_domain(conn: sqlite3.Connection) -> None:
    """Create production-method-aware hydroponic farming tables, ownership triggers, and indexes."""
    statements = [
        # 1. Hydroponic systems (grow zones, channels/beds, capacity)
        """
        CREATE TABLE IF NOT EXISTS hydro_systems (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            plot_id INTEGER,
            production_method TEXT NOT NULL DEFAULT 'hydroponic'
                REFERENCES production_methods(code),
            name TEXT NOT NULL COLLATE NOCASE,
            system_type TEXT NOT NULL
                CHECK (system_type IN ('nft', 'dwc', 'substrate', 'drip', 'ebb_flow', 'kratky', 'aeroponic', 'other')),
            grow_zone TEXT NOT NULL DEFAULT 'Main Greenhouse',
            channel_count INTEGER NOT NULL DEFAULT 0 CHECK (channel_count >= 0),
            bed_count INTEGER NOT NULL DEFAULT 0 CHECK (bed_count >= 0),
            plant_site_capacity INTEGER NOT NULL CHECK (plant_site_capacity > 0),
            growing_area_sqm REAL NOT NULL CHECK (growing_area_sqm > 0),
            status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'inactive', 'archived')),
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (plot_id) REFERENCES farm_plots(id) ON DELETE SET NULL,
            UNIQUE (user_id, name)
        )
        """,
        # 2. Reservoirs / nutrient tanks
        """
        CREATE TABLE IF NOT EXISTS hydro_reservoirs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            system_id INTEGER NOT NULL,
            name TEXT NOT NULL COLLATE NOCASE,
            capacity_liters REAL NOT NULL CHECK (capacity_liters > 0),
            current_volume_liters REAL CHECK (current_volume_liters IS NULL OR (current_volume_liters >= 0 AND current_volume_liters <= capacity_liters * 1.1)),
            target_ph_min REAL NOT NULL DEFAULT 5.5 CHECK (target_ph_min >= 0.0 AND target_ph_min <= 14.0),
            target_ph_max REAL NOT NULL DEFAULT 6.5 CHECK (target_ph_max >= 0.0 AND target_ph_max <= 14.0 AND target_ph_max > target_ph_min),
            target_ec_min_ms_cm REAL NOT NULL DEFAULT 1.0 CHECK (target_ec_min_ms_cm >= 0.0 AND target_ec_min_ms_cm <= 20.0),
            target_ec_max_ms_cm REAL NOT NULL DEFAULT 2.5 CHECK (target_ec_max_ms_cm >= 0.0 AND target_ec_max_ms_cm <= 20.0 AND target_ec_max_ms_cm > target_ec_min_ms_cm),
            target_do_min_mg_l REAL NOT NULL DEFAULT 6.0 CHECK (target_do_min_mg_l >= 0.0 AND target_do_min_mg_l <= 25.0),
            target_water_temp_min_c REAL NOT NULL DEFAULT 18.0 CHECK (target_water_temp_min_c >= 0.0 AND target_water_temp_min_c <= 50.0),
            target_water_temp_max_c REAL NOT NULL DEFAULT 25.0 CHECK (target_water_temp_max_c >= 0.0 AND target_water_temp_max_c <= 50.0 AND target_water_temp_max_c > target_water_temp_min_c),
            aeration_type TEXT NOT NULL DEFAULT 'air_stone',
            chiller_installed INTEGER NOT NULL DEFAULT 0 CHECK (chiller_installed IN (0, 1)),
            status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cleaning', 'offline')),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (system_id) REFERENCES hydro_systems(id) ON DELETE CASCADE,
            UNIQUE (system_id, name)
        )
        """,
        # 3. Versioned nutrient recipes
        """
        CREATE TABLE IF NOT EXISTS hydro_nutrient_recipes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            recipe_code TEXT NOT NULL COLLATE NOCASE,
            version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
            parent_recipe_id INTEGER,
            name TEXT NOT NULL,
            crop_id TEXT,
            growth_stage TEXT NOT NULL DEFAULT 'vegetative'
                CHECK (growth_stage IN ('seedling', 'vegetative', 'flowering', 'fruiting', 'all_stages')),
            target_ph_min REAL NOT NULL DEFAULT 5.5 CHECK (target_ph_min >= 0.0 AND target_ph_min <= 14.0),
            target_ph_max REAL NOT NULL DEFAULT 6.5 CHECK (target_ph_max > target_ph_min AND target_ph_max <= 14.0),
            target_ec_min_ms_cm REAL NOT NULL DEFAULT 1.2 CHECK (target_ec_min_ms_cm >= 0.0 AND target_ec_min_ms_cm <= 20.0),
            target_ec_max_ms_cm REAL NOT NULL DEFAULT 2.4 CHECK (target_ec_max_ms_cm > target_ec_min_ms_cm AND target_ec_max_ms_cm <= 20.0),
            part_a_ml_per_100l REAL NOT NULL DEFAULT 0.0 CHECK (part_a_ml_per_100l >= 0.0),
            part_b_ml_per_100l REAL NOT NULL DEFAULT 0.0 CHECK (part_b_ml_per_100l >= 0.0),
            micro_ml_per_100l REAL NOT NULL DEFAULT 0.0 CHECK (micro_ml_per_100l >= 0.0),
            composition_json TEXT NOT NULL DEFAULT '{}',
            notes TEXT NOT NULL DEFAULT '',
            is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (parent_recipe_id) REFERENCES hydro_nutrient_recipes(id) ON DELETE SET NULL,
            UNIQUE (user_id, recipe_code, version)
        )
        """,
        # 4. Hydroponic crop cycles
        """
        CREATE TABLE IF NOT EXISTS hydro_crop_cycles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            system_id INTEGER NOT NULL,
            reservoir_id INTEGER,
            recipe_id INTEGER,
            crop_id TEXT NOT NULL,
            variety TEXT NOT NULL DEFAULT '',
            seedling_batch_code TEXT NOT NULL DEFAULT '',
            seeding_date TEXT,
            transplant_date TEXT NOT NULL,
            expected_harvest_date TEXT,
            plant_count INTEGER NOT NULL CHECK (plant_count > 0),
            channel_or_bed_count INTEGER NOT NULL DEFAULT 1 CHECK (channel_or_bed_count > 0),
            allocated_area_sqm REAL NOT NULL CHECK (allocated_area_sqm > 0),
            spacing_cm REAL CHECK (spacing_cm IS NULL OR (spacing_cm > 0 AND spacing_cm <= 500)),
            growth_stage TEXT NOT NULL DEFAULT 'seedling'
                CHECK (growth_stage IN ('seedling', 'vegetative', 'flowering', 'fruiting', 'harvest', 'completed', 'terminated')),
            status TEXT NOT NULL DEFAULT 'active'
                CHECK (status IN ('planned', 'active', 'harvested', 'archived')),
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (system_id) REFERENCES hydro_systems(id) ON DELETE CASCADE,
            FOREIGN KEY (reservoir_id) REFERENCES hydro_reservoirs(id) ON DELETE SET NULL,
            FOREIGN KEY (recipe_id) REFERENCES hydro_nutrient_recipes(id) ON DELETE SET NULL
        )
        """,
        # 5. Nutrient dosing & tank refill/change/sanitation history
        """
        CREATE TABLE IF NOT EXISTS hydro_reservoir_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            reservoir_id INTEGER NOT NULL,
            cycle_id INTEGER,
            recipe_id INTEGER,
            event_type TEXT NOT NULL
                CHECK (event_type IN ('dosing', 'top_up', 'full_refill', 'water_change', 'ph_adjust', 'flush', 'sanitation')),
            volume_liters REAL CHECK (volume_liters IS NULL OR volume_liters >= 0),
            part_a_ml REAL NOT NULL DEFAULT 0.0 CHECK (part_a_ml >= 0),
            part_b_ml REAL NOT NULL DEFAULT 0.0 CHECK (part_b_ml >= 0),
            micro_ml REAL NOT NULL DEFAULT 0.0 CHECK (micro_ml >= 0),
            ph_adjuster_ml REAL NOT NULL DEFAULT 0.0,
            ph_before REAL CHECK (ph_before IS NULL OR (ph_before >= 0.0 AND ph_before <= 14.0)),
            ph_after REAL CHECK (ph_after IS NULL OR (ph_after >= 0.0 AND ph_after <= 14.0)),
            ec_before_ms_cm REAL CHECK (ec_before_ms_cm IS NULL OR (ec_before_ms_cm >= 0.0 AND ec_before_ms_cm <= 20.0)),
            ec_after_ms_cm REAL CHECK (ec_after_ms_cm IS NULL OR (ec_after_ms_cm >= 0.0 AND ec_after_ms_cm <= 20.0)),
            notes TEXT NOT NULL DEFAULT '',
            performed_at TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (reservoir_id) REFERENCES hydro_reservoirs(id) ON DELETE CASCADE,
            FOREIGN KEY (cycle_id) REFERENCES hydro_crop_cycles(id) ON DELETE SET NULL,
            FOREIGN KEY (recipe_id) REFERENCES hydro_nutrient_recipes(id) ON DELETE SET NULL
        )
        """,
        # 6. Hydroponic sensors
        """
        CREATE TABLE IF NOT EXISTS hydro_sensors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            device_uid TEXT NOT NULL UNIQUE,
            user_id INTEGER NOT NULL,
            system_id INTEGER NOT NULL,
            reservoir_id INTEGER,
            api_key_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            sensor_kind TEXT NOT NULL DEFAULT 'multiparameter'
                CHECK (sensor_kind IN ('multiparameter', 'ph', 'ec', 'dissolved_oxygen', 'water_temp', 'root_temp', 'water_level', 'environment')),
            unit_map_json TEXT NOT NULL DEFAULT '{"ph":"pH","ec_ms_cm":"mS/cm","dissolved_oxygen_mg_l":"mg/L","water_temp_c":"C","root_zone_temp_c":"C"}',
            calibration_date TEXT,
            calibration_meta_json TEXT NOT NULL DEFAULT '{}',
            freshness_window_minutes INTEGER NOT NULL DEFAULT 30 CHECK (freshness_window_minutes BETWEEN 1 AND 1440),
            is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (system_id) REFERENCES hydro_systems(id) ON DELETE CASCADE,
            FOREIGN KEY (reservoir_id) REFERENCES hydro_reservoirs(id) ON DELETE SET NULL
        )
        """,
        # 7. Hydroponic water/root-zone telemetry readings
        """
        CREATE TABLE IF NOT EXISTS hydro_sensor_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            system_id INTEGER NOT NULL,
            reservoir_id INTEGER,
            sensor_id INTEGER,
            cycle_id INTEGER,
            source TEXT NOT NULL DEFAULT 'manual'
                CHECK (source IN ('iot_device', 'manual', 'gateway', 'lab_meter')),
            ph REAL CHECK (ph IS NULL OR (ph >= 0.0 AND ph <= 14.0)),
            ec_ms_cm REAL CHECK (ec_ms_cm IS NULL OR (ec_ms_cm >= 0.0 AND ec_ms_cm <= 20.0)),
            tds_ppm REAL CHECK (tds_ppm IS NULL OR (tds_ppm >= 0.0 AND tds_ppm <= 15000.0)),
            dissolved_oxygen_mg_l REAL CHECK (dissolved_oxygen_mg_l IS NULL OR (dissolved_oxygen_mg_l >= 0.0 AND dissolved_oxygen_mg_l <= 25.0)),
            water_temp_c REAL CHECK (water_temp_c IS NULL OR (water_temp_c >= -5.0 AND water_temp_c <= 60.0)),
            root_zone_temp_c REAL CHECK (root_zone_temp_c IS NULL OR (root_zone_temp_c >= -5.0 AND root_zone_temp_c <= 60.0)),
            water_level_pct REAL CHECK (water_level_pct IS NULL OR (water_level_pct >= 0.0 AND water_level_pct <= 100.0)),
            air_temp_c REAL CHECK (air_temp_c IS NULL OR (air_temp_c >= -10.0 AND air_temp_c <= 65.0)),
            humidity_pct REAL CHECK (humidity_pct IS NULL OR (humidity_pct >= 0.0 AND humidity_pct <= 100.0)),
            quality_status TEXT NOT NULL DEFAULT 'valid'
                CHECK (quality_status IN ('valid', 'suspect', 'out_of_range', 'uncalibrated')),
            calibration_meta_json TEXT NOT NULL DEFAULT '{}',
            measured_at TEXT NOT NULL,
            received_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (system_id) REFERENCES hydro_systems(id) ON DELETE CASCADE,
            FOREIGN KEY (reservoir_id) REFERENCES hydro_reservoirs(id) ON DELETE SET NULL,
            FOREIGN KEY (sensor_id) REFERENCES hydro_sensors(id) ON DELETE SET NULL,
            FOREIGN KEY (cycle_id) REFERENCES hydro_crop_cycles(id) ON DELETE SET NULL
        )
        """,
        # 8. Harvest batches (marketable yield, grades, rejects)
        """
        CREATE TABLE IF NOT EXISTS hydro_harvest_batches (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            cycle_id INTEGER NOT NULL,
            batch_code TEXT NOT NULL DEFAULT '',
            harvested_at TEXT NOT NULL,
            total_yield_kg REAL NOT NULL CHECK (total_yield_kg > 0),
            marketable_yield_kg REAL NOT NULL CHECK (marketable_yield_kg >= 0),
            grade_a_kg REAL NOT NULL DEFAULT 0.0 CHECK (grade_a_kg >= 0),
            grade_b_kg REAL NOT NULL DEFAULT 0.0 CHECK (grade_b_kg >= 0),
            rejected_kg REAL NOT NULL DEFAULT 0.0 CHECK (rejected_kg >= 0),
            reject_reason TEXT NOT NULL DEFAULT '',
            sale_price_per_kg_bdt REAL NOT NULL DEFAULT 0.0 CHECK (sale_price_per_kg_bdt >= 0),
            buyer_channel TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            CHECK (marketable_yield_kg + rejected_kg <= total_yield_kg + 1e-6),
            CHECK (grade_a_kg + grade_b_kg <= marketable_yield_kg + 1e-6),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (cycle_id) REFERENCES hydro_crop_cycles(id) ON DELETE CASCADE
        )
        """,
        # 9. Disease/pest observations, sanitation, pump/power/leak incidents & emergency alerts
        """
        CREATE TABLE IF NOT EXISTS hydro_observations_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            system_id INTEGER NOT NULL,
            reservoir_id INTEGER,
            cycle_id INTEGER,
            category TEXT NOT NULL CHECK (category IN (
                'pest', 'disease', 'root_rot', 'algae',
                'pump_failure', 'power_outage', 'leak', 'sanitation',
                'ph_drift', 'ec_drift', 'low_do', 'high_water_temp', 'sensor_offline', 'other'
            )),
            severity TEXT NOT NULL DEFAULT 'warning'
                CHECK (severity IN ('info', 'warning', 'high', 'critical')),
            status TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'acknowledged', 'resolved')),
            title TEXT NOT NULL,
            details TEXT NOT NULL DEFAULT '',
            action_taken TEXT NOT NULL DEFAULT '',
            is_auto_generated INTEGER NOT NULL DEFAULT 0 CHECK (is_auto_generated IN (0, 1)),
            detected_at TEXT NOT NULL,
            resolved_at TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (system_id) REFERENCES hydro_systems(id) ON DELETE CASCADE,
            FOREIGN KEY (reservoir_id) REFERENCES hydro_reservoirs(id) ON DELETE SET NULL,
            FOREIGN KEY (cycle_id) REFERENCES hydro_crop_cycles(id) ON DELETE SET NULL
        )
        """,
        # 10. Hydroponic costs (water, nutrient, electricity, labor, packaging, equipment, etc.)
        """
        CREATE TABLE IF NOT EXISTS hydro_cost_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            system_id INTEGER NOT NULL,
            cycle_id INTEGER,
            category TEXT NOT NULL CHECK (category IN (
                'water', 'nutrient', 'electricity', 'labor', 'packaging',
                'seedling', 'equipment', 'sanitation', 'other'
            )),
            amount_bdt REAL NOT NULL CHECK (amount_bdt >= 0),
            quantity REAL CHECK (quantity IS NULL OR quantity >= 0),
            unit TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            incurred_at TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (system_id) REFERENCES hydro_systems(id) ON DELETE CASCADE,
            FOREIGN KEY (cycle_id) REFERENCES hydro_crop_cycles(id) ON DELETE SET NULL
        )
        """,
        # Indexes for hydroponics queries
        "CREATE INDEX IF NOT EXISTS idx_hydro_systems_user ON hydro_systems(user_id, status, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_reservoirs_system ON hydro_reservoirs(system_id, user_id)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_cycles_user_status ON hydro_crop_cycles(user_id, status, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_cycles_system ON hydro_crop_cycles(system_id, status)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_recipes_user_code ON hydro_nutrient_recipes(user_id, recipe_code, version DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_events_reservoir_time ON hydro_reservoir_events(reservoir_id, performed_at DESC, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_sensors_user_system ON hydro_sensors(user_id, system_id, is_active)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_readings_system_time ON hydro_sensor_readings(system_id, measured_at DESC, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_readings_reservoir_time ON hydro_sensor_readings(reservoir_id, measured_at DESC, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_readings_sensor_time ON hydro_sensor_readings(sensor_id, received_at DESC, id DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_harvest_cycle_time ON hydro_harvest_batches(cycle_id, harvested_at DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_alerts_user_status_time ON hydro_observations_alerts(user_id, status, detected_at DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_costs_cycle_cat ON hydro_cost_entries(cycle_id, category, incurred_at DESC)",
        "CREATE INDEX IF NOT EXISTS idx_hydro_costs_system_time ON hydro_cost_entries(system_id, incurred_at DESC)",
        # Ownership consistency triggers for hydroponic tables
        "DROP TRIGGER IF EXISTS trg_hydro_systems_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_systems_ownership_ins
        BEFORE INSERT ON hydro_systems
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NEW.plot_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM farm_plots p WHERE p.id = NEW.plot_id AND p.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_systems.plot_id must belong to the same user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_reservoirs_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_reservoirs_ownership_ins
        BEFORE INSERT ON hydro_reservoirs
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_systems s WHERE s.id = NEW.system_id AND s.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_reservoirs.system_id must belong to the same user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_cycles_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_cycles_ownership_ins
        BEFORE INSERT ON hydro_crop_cycles
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_systems s WHERE s.id = NEW.system_id AND s.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_crop_cycles.system_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.reservoir_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM hydro_reservoirs r
                    WHERE r.id = NEW.reservoir_id AND r.system_id = NEW.system_id AND r.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_crop_cycles.reservoir_id must belong to the same system and user')
            END;
            SELECT CASE
                WHEN NEW.recipe_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM hydro_nutrient_recipes rec
                    WHERE rec.id = NEW.recipe_id AND rec.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_crop_cycles.recipe_id must belong to the same user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_events_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_events_ownership_ins
        BEFORE INSERT ON hydro_reservoir_events
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_reservoirs r WHERE r.id = NEW.reservoir_id AND r.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_reservoir_events.reservoir_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.cycle_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM hydro_crop_cycles c WHERE c.id = NEW.cycle_id AND c.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_reservoir_events.cycle_id must belong to the same user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_sensors_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_sensors_ownership_ins
        BEFORE INSERT ON hydro_sensors
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_systems s WHERE s.id = NEW.system_id AND s.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_sensors.system_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.reservoir_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM hydro_reservoirs r
                    WHERE r.id = NEW.reservoir_id AND r.system_id = NEW.system_id AND r.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_sensors.reservoir_id must belong to the same system and user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_readings_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_readings_ownership_ins
        BEFORE INSERT ON hydro_sensor_readings
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_systems s WHERE s.id = NEW.system_id AND s.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_sensor_readings.system_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.reservoir_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM hydro_reservoirs r
                    WHERE r.id = NEW.reservoir_id AND r.system_id = NEW.system_id AND r.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_sensor_readings.reservoir_id must belong to the same system and user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_harvest_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_harvest_ownership_ins
        BEFORE INSERT ON hydro_harvest_batches
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_crop_cycles c WHERE c.id = NEW.cycle_id AND c.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_harvest_batches.cycle_id must belong to the same user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_alerts_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_alerts_ownership_ins
        BEFORE INSERT ON hydro_observations_alerts
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_systems s WHERE s.id = NEW.system_id AND s.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_observations_alerts.system_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.cycle_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM hydro_crop_cycles c
                    WHERE c.id = NEW.cycle_id AND c.system_id = NEW.system_id AND c.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_observations_alerts.cycle_id must belong to the same system and user')
            END;
        END
        """,
        "DROP TRIGGER IF EXISTS trg_hydro_costs_ownership_ins",
        """
        CREATE TRIGGER trg_hydro_costs_ownership_ins
        BEFORE INSERT ON hydro_cost_entries
        FOR EACH ROW
        BEGIN
            SELECT CASE
                WHEN NOT EXISTS (
                    SELECT 1 FROM hydro_systems s WHERE s.id = NEW.system_id AND s.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_cost_entries.system_id must belong to the same user')
            END;
            SELECT CASE
                WHEN NEW.cycle_id IS NOT NULL AND NOT EXISTS (
                    SELECT 1 FROM hydro_crop_cycles c
                    WHERE c.id = NEW.cycle_id AND c.system_id = NEW.system_id AND c.user_id = NEW.user_id
                )
                THEN RAISE(ABORT, 'hydro_cost_entries.cycle_id must belong to the same system and user')
            END;
        END
        """,
    ]
    for stmt in statements:
        conn.execute(stmt)


MIGRATIONS: List[Tuple[int, str, bool, Callable[[sqlite3.Connection], None]]] = [
    (1, "core_fk_constraints_and_ownership_triggers", True, _migrate_v1_core_fk_and_ownership),
    (2, "normalize_active_crop_tasks", False, _migrate_v2_normalize_active_crop_tasks),
    (3, "units_sensor_metadata_and_indexes", False, _migrate_v3_units_sensors_and_indexes),
    (4, "hydroponics_domain_schema", False, _migrate_v4_hydroponics_domain),
]


def get_applied_migrations(conn: sqlite3.Connection) -> List[dict]:
    if not _table_exists(conn, "schema_migrations"):
        return []
    rows = conn.execute(
        "SELECT version, name, applied_at FROM schema_migrations ORDER BY version"
    ).fetchall()
    return [
        {"version": int(r[0]), "name": str(r[1]), "applied_at": str(r[2])}
        for r in rows
    ]


def run_migrations(conn: sqlite3.Connection) -> List[int]:
    """Run all pending versioned SQLite migrations atomically and idempotently.

    Returns the list of newly applied migration version numbers.
    """
    prev_isolation = conn.isolation_level
    conn.commit()
    conn.isolation_level = None  # Explicit transaction control for DDL + PRAGMA safety
    newly_applied: List[int] = []
    try:
        conn.execute("PRAGMA busy_timeout = 5000;")
        conn.execute("PRAGMA foreign_keys = ON;")

        conn.execute("BEGIN IMMEDIATE")
        try:
            _create_base_tables(conn)
            conn.execute("COMMIT")
        except Exception:
            conn.execute("ROLLBACK")
            raise

        applied_versions = {
            int(row[0])
            for row in conn.execute("SELECT version FROM schema_migrations").fetchall()
        }

        for version, name, needs_fk_off, fn in MIGRATIONS:
            if version in applied_versions:
                continue

            if needs_fk_off:
                conn.execute("PRAGMA foreign_keys = OFF;")
            conn.execute("BEGIN IMMEDIATE")
            try:
                fn(conn)
                fk_errors = conn.execute("PRAGMA foreign_key_check;").fetchall()
                if fk_errors:
                    raise sqlite3.IntegrityError(
                        f"Foreign key check failed during migration v{version} ({name}): {fk_errors[:5]}"
                    )
                conn.execute(
                    "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
                    (version, name, _utc_now_iso()),
                )
                conn.execute(f"PRAGMA user_version = {int(version)};")
                conn.execute("COMMIT")
                newly_applied.append(version)
            except Exception:
                conn.execute("ROLLBACK")
                raise
            finally:
                if needs_fk_off:
                    conn.execute("PRAGMA foreign_keys = ON;")

        # Ensure user_version matches highest applied version
        max_ver = conn.execute(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migrations"
        ).fetchone()[0]
        conn.execute(f"PRAGMA user_version = {int(max_ver)};")
    finally:
        conn.isolation_level = prev_isolation
        conn.execute("PRAGMA foreign_keys = ON;")

    return newly_applied
