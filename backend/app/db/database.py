"""SQLite database initialization, migrations, repositories, and demo farmer seeding."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
import sqlite3
from typing import Any, Dict, List, Optional

from app.config import ACRE_PER_HECTARE, BIGHA_PER_HECTARE, REGIONS

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
DB_PATH = Path(os.getenv("AGRIPULSE_DB_PATH", str(DATA_DIR / "agripulse.db")))


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt_hex = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 120_000)
    return f"{salt_hex}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, expected_hex = stored_hash.split("$", 1)
    except ValueError:
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 120_000)
    return hmac.compare_digest(dk.hex(), expected_hex)


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, ddl: str) -> None:
    cols = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}")


def _area_to_hectares(area: float, unit: str) -> float:
    if unit == "bigha":
        return area / BIGHA_PER_HECTARE
    if unit == "acre":
        return area / ACRE_PER_HECTARE
    return area


def _hectares_to_area(area: float, unit: str) -> float:
    if unit == "bigha":
        return area * BIGHA_PER_HECTARE
    if unit == "acre":
        return area * ACRE_PER_HECTARE
    return area


def _ensure_default_farm_plot(
    conn: sqlite3.Connection, user_id: int, now: str
) -> Optional[int]:
    profile = conn.execute(
        "SELECT * FROM farm_profiles WHERE user_id = ?", (user_id,)
    ).fetchone()
    if profile is None:
        return None
    has_sensors = conn.execute(
        "SELECT 1 FROM soil_sensors WHERE user_id = ? LIMIT 1", (user_id,)
    ).fetchone()
    if not profile["onboarding_completed"] and not has_sensors:
        return None

    default_plot = conn.execute(
        "SELECT id FROM farm_plots WHERE user_id = ? AND is_default = 1", (user_id,)
    ).fetchone()
    if default_plot:
        plot_id = int(default_plot["id"])
    else:
        same_name_plot = conn.execute(
            "SELECT id FROM farm_plots WHERE user_id = ? AND name = ?",
            (user_id, profile["farm_name"]),
        ).fetchone()
        if same_name_plot:
            plot_id = int(same_name_plot["id"])
            conn.execute("UPDATE farm_plots SET is_default = 1 WHERE id = ?", (plot_id,))
        else:
            plot_cursor = conn.execute(
                """
                INSERT INTO farm_plots (
                    user_id, name, area, area_unit, location_name, is_default, created_at
                ) VALUES (?, ?, ?, ?, ?, 1, ?)
                """,
                (
                    user_id,
                    profile["farm_name"],
                    profile["land_area"],
                    profile["area_unit"],
                    profile["location_name"],
                    now,
                ),
            )
            plot_id = int(plot_cursor.lastrowid)
    conn.execute(
        "UPDATE soil_sensors SET plot_id = ? WHERE user_id = ? AND plot_id IS NULL",
        (plot_id, user_id),
    )
    return plot_id


def _ensure_demo_decision_history(
    conn: sqlite3.Connection,
    user_id: int,
    region_id: str,
    now_dt: datetime,
) -> None:
    existing_count = conn.execute(
        "SELECT COUNT(*) FROM decision_logs WHERE user_id = ?", (user_id,)
    ).fetchone()[0]
    if existing_count >= 4:
        return

    if region_id == "iowa_usa":
        history = [
            ("market", "soybean", "Compared soybean rotation margins", "সয়াবিন ফসলচক্রের লাভ তুলনা",
             "Rotation diversification improved the modeled margin while preserving soil health.", 21600.0, 27),
            ("irrigation", "maize", "Adjusted irrigation after rainfall outlook", "বৃষ্টির পূর্বাভাস দেখে সেচ সমন্বয়",
             "Avoided unnecessary field pass and protected the seasonal water budget.", 14400.0, 18),
            ("crop_plan", "maize", "Reviewed nitrogen timing for maize", "ভুট্টায় নাইট্রোজেন প্রয়োগের সময় পর্যালোচনা",
             "Split application aligned with the modeled crop growth stage.", 9600.0, 9),
        ]
    else:
        history = [
            ("market", "mustard", "Reviewed mustard price and sowing outlook", "সরিষার বাজারদর ও বপনের সময় পর্যালোচনা",
             "A diversified winter crop plan reduced exposure to a single-crop price swing.", 4200.0, 27),
            ("irrigation", "tomato", "Adjusted irrigation before forecast rain", "বৃষ্টির পূর্বাভাসের আগে সেচ সমন্বয়",
             "Used soil moisture and rainfall outlook to avoid an unnecessary irrigation cycle.", 1850.0, 18),
            ("crop_plan", "lentil", "Added lentil to the seasonal rotation", "মৌসুমি ফসলচক্রে মসুর যুক্ত",
             "Legume rotation added a lower-input option alongside the main vegetable crop.", 3100.0, 9),
        ]

    for decision_type, crop_id, title_en, title_bn, notes, impact_bdt, days_ago in history:
        if existing_count >= 4:
            break
        conn.execute(
            """
            INSERT INTO decision_logs (
                user_id, decision_type, crop_id, title_en, title_bn,
                notes, estimated_impact_bdt, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id, decision_type, crop_id, title_en, title_bn, notes,
                impact_bdt, (now_dt - timedelta(days=days_ago)).isoformat(),
            ),
        )
        existing_count += 1


def init_db() -> None:
    """Create tables, run non-destructive migrations, and seed demo farmers."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                identifier TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                preferred_lang TEXT NOT NULL DEFAULT 'bn',
                created_at TEXT NOT NULL
            );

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
            );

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
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                ,
                FOREIGN KEY (section_id) REFERENCES farm_plot_sections(id) ON DELETE SET NULL
            );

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
            );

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
            );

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
            );

            CREATE UNIQUE INDEX IF NOT EXISTS idx_farm_plots_one_default
                ON farm_plots(user_id) WHERE is_default = 1;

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
            );

            CREATE TABLE IF NOT EXISTS soil_sensor_readings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sensor_id INTEGER NOT NULL,
                moisture_pct REAL NOT NULL,
                received_at TEXT NOT NULL,
                FOREIGN KEY (sensor_id) REFERENCES soil_sensors(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_soil_sensor_readings_sensor_time
                ON soil_sensor_readings(sensor_id, received_at DESC, id DESC);
            """
        )

        # Safe migrations for pre-existing databases
        _ensure_column(conn, "farm_profiles", "location_name", "TEXT NOT NULL DEFAULT 'Bogura, Bangladesh'")
        _ensure_column(conn, "farm_profiles", "home_lat", "REAL NOT NULL DEFAULT 24.8465")
        _ensure_column(conn, "farm_profiles", "home_lon", "REAL NOT NULL DEFAULT 89.3773")
        _ensure_column(conn, "soil_sensors", "plot_id", "INTEGER")
        _ensure_column(conn, "soil_sensors", "active_crop_id", "INTEGER")
        _ensure_column(conn, "active_crops", "plot_id", "INTEGER")
        _ensure_column(conn, "active_crops", "section_id", "INTEGER")
        _ensure_column(conn, "active_crops", "section_name", "TEXT NOT NULL DEFAULT 'Main field'")
        _ensure_column(conn, "active_crops", "allocated_area", "REAL")
        _ensure_column(conn, "active_crops", "area_unit", "TEXT NOT NULL DEFAULT 'bigha'")
        _ensure_column(conn, "active_crops", "terrain_type", "TEXT NOT NULL DEFAULT 'plain'")
        _ensure_column(conn, "active_crops", "flooded_start_month", "INTEGER")
        _ensure_column(conn, "active_crops", "flooded_end_month", "INTEGER")
        conn.execute("DROP INDEX IF EXISTS idx_active_crop_section_per_plot")

        # Older stage previews persisted simulated days; they are not real crop age.
        conn.execute(
            "UPDATE active_crops SET simulated_day_offset = 0 WHERE simulated_day_offset != 0"
        )

        now_dt = datetime.now(timezone.utc)
        now = now_dt.isoformat()
        day_24_ago = (now_dt - timedelta(days=24)).isoformat()
        day_36_ago = (now_dt - timedelta(days=36)).isoformat()

        demo_accounts = [
            (
                "রহিম উদ্দিন (Rahim Uddin)",
                "rahim@farm.bd",
                "demo1234",
                "bn",
                {
                    "farm_name": "রহিম এগ্রো খামার · বগুড়া",
                    "region_id": "bogura",
                    "location_name": "Bogura, Bangladesh",
                    "home_lat": 24.8465,
                    "home_lon": 89.3773,
                    "season": "rabi",
                    "soil_type": "sandy_loam",
                    "soil_n": 66.0,
                    "soil_p": 42.0,
                    "soil_k": 48.0,
                    "soil_ph": 6.2,
                    "land_area": 3.0,
                    "area_unit": "bigha",
                    "labor_wage_bdt": 650.0,
                    "fertilizer_strategy": "hybrid",
                    "current_crop_id": "tomato",
                    "budget_bdt": 135000.0,
                    "has_cold_storage": 0,
                    "onboarding_completed": 1,
                },
                ("tomato", day_24_ago, '["establishment:basal_moisture"]'),
                (
                    "irrigation",
                    "tomato",
                    "Held pre-rain irrigation on 3 Bigha Bogura plot",
                    "বগুড়ার ৩ বিঘা জমিতে বৃষ্টির আগে সেচ বন্ধ রাখা হয়েছে",
                    "Saved pump fuel and labor before incoming rainfall.",
                    2729.0,
                ),
            ),
            (
                "Alex Miller (Iowa Agronomist)",
                "alex@agripulse.io",
                "demo1234",
                "en",
                {
                    "farm_name": "Heartland Precision Plot · Ames",
                    "region_id": "iowa_usa",
                    "location_name": "Ames, Iowa, USA",
                    "home_lat": 42.0308,
                    "home_lon": -93.6319,
                    "season": "rabi",
                    "soil_type": "loamy",
                    "soil_n": 92.0,
                    "soil_p": 54.0,
                    "soil_k": 64.0,
                    "soil_ph": 6.6,
                    "land_area": 10.0,
                    "area_unit": "acre",
                    "labor_wage_bdt": 1200.0,
                    "fertilizer_strategy": "hybrid",
                    "current_crop_id": "maize",
                    "budget_bdt": 950000.0,
                    "has_cold_storage": 1,
                    "onboarding_completed": 1,
                },
                ("maize", day_36_ago, '["establishment:basal_moisture","establishment:gap_filling"]'),
                (
                    "crop_plan",
                    "maize",
                    "Selected Hybrid Maize over overcrowded tuber planting",
                    "অতি-চাষ এড়িয়ে হাইব্রিড ভুট্টা নির্বাচন করা হয়েছে",
                    "Low Cobweb oversupply pressure with strong feed-mill demand.",
                    48500.0,
                ),
            ),
        ]

        for full_name, identifier, raw_pw, lang, profile, active_seed, seed_log in demo_accounts:
            existing = conn.execute(
                "SELECT id FROM users WHERE identifier = ?", (identifier,)
            ).fetchone()
            if existing:
                uid = existing["id"]
                # Ensure seeded user has GPS + an active crop if upgrading existing DB
                conn.execute(
                    "UPDATE farm_profiles SET location_name = ?, home_lat = ?, home_lon = ? WHERE user_id = ?",
                    (profile["location_name"], profile["home_lat"], profile["home_lon"], uid),
                )
                has_active = conn.execute(
                    "SELECT id FROM active_crops WHERE user_id = ? AND status = 'active'", (uid,)
                ).fetchone()
                if not has_active:
                    conn.execute(
                        """
                        INSERT INTO active_crops (
                            user_id, crop_id, sowing_date, simulated_day_offset,
                            completed_tasks_json, status, notes, created_at, updated_at
                        ) VALUES (?, ?, ?, 0, ?, 'active', 'Started from ML recommendation', ?, ?)
                        """,
                        (uid, active_seed[0], active_seed[1], active_seed[2], now, now),
                    )
                _ensure_demo_decision_history(conn, uid, profile["region_id"], now_dt)
                continue

            cur = conn.execute(
                "INSERT INTO users (full_name, identifier, password_hash, preferred_lang, created_at) VALUES (?, ?, ?, ?, ?)",
                (full_name, identifier, hash_password(raw_pw), lang, now),
            )
            uid = cur.lastrowid
            conn.execute(
                """
                INSERT INTO farm_profiles (
                    user_id, farm_name, region_id, location_name, home_lat, home_lon,
                    season, soil_type, soil_n, soil_p, soil_k, soil_ph,
                    land_area, area_unit, labor_wage_bdt, fertilizer_strategy,
                    current_crop_id, budget_bdt, has_cold_storage, onboarding_completed, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    uid,
                    profile["farm_name"],
                    profile["region_id"],
                    profile["location_name"],
                    profile["home_lat"],
                    profile["home_lon"],
                    profile["season"],
                    profile["soil_type"],
                    profile["soil_n"],
                    profile["soil_p"],
                    profile["soil_k"],
                    profile["soil_ph"],
                    profile["land_area"],
                    profile["area_unit"],
                    profile["labor_wage_bdt"],
                    profile["fertilizer_strategy"],
                    profile["current_crop_id"],
                    profile["budget_bdt"],
                    profile["has_cold_storage"],
                    profile["onboarding_completed"],
                    now,
                ),
            )
            conn.execute(
                """
                INSERT INTO active_crops (
                    user_id, crop_id, sowing_date, simulated_day_offset,
                    completed_tasks_json, status, notes, created_at, updated_at
                ) VALUES (?, ?, ?, 0, ?, 'active', 'Started from ML recommendation', ?, ?)
                """,
                (uid, active_seed[0], active_seed[1], active_seed[2], now, now),
            )
            conn.execute(
                """
                INSERT INTO decision_logs (
                    user_id, decision_type, crop_id, title_en, title_bn,
                    notes, estimated_impact_bdt, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (uid, *seed_log, now),
            )
            _ensure_demo_decision_history(conn, uid, profile["region_id"], now_dt)
        profiles = conn.execute("SELECT user_id FROM farm_profiles").fetchall()
        for profile in profiles:
            user_id = int(profile["user_id"])
            plot_id = _ensure_default_farm_plot(conn, user_id, now)
            if plot_id is None:
                continue
            farm = conn.execute(
                "SELECT land_area, area_unit, soil_type FROM farm_profiles WHERE user_id = ?",
                (user_id,),
            ).fetchone()
            existing_sections = conn.execute(
                "SELECT id FROM farm_plot_sections WHERE plot_id = ? LIMIT 1",
                (plot_id,),
            ).fetchone()
            if existing_sections is None:
                low_area = round(float(farm["land_area"]) * 0.30, 4)
                plain_area = round(float(farm["land_area"]) - low_area, 4)
                conn.execute(
                    """
                    INSERT INTO farm_plot_sections (
                        plot_id, name, area, area_unit, terrain_type, soil_type, created_at
                    ) VALUES (?, ?, ?, ?, 'low', ?, ?)
                    """,
                    (
                        plot_id,
                        "নিচু জমি / Low land",
                        low_area,
                        farm["area_unit"],
                        farm["soil_type"],
                        now,
                    ),
                )
                conn.execute(
                    """
                    INSERT INTO farm_plot_sections (
                        plot_id, name, area, area_unit, terrain_type, soil_type, created_at
                    ) VALUES (?, ?, ?, ?, 'plain', ?, ?)
                    """,
                    (
                        plot_id,
                        "মাঝারি ও সমতল জমি / Plain land",
                        plain_area,
                        farm["area_unit"],
                        farm["soil_type"],
                        now,
                    ),
                )
            low_section = conn.execute(
                "SELECT id FROM farm_plot_sections WHERE plot_id = ? AND terrain_type = 'low' LIMIT 1",
                (plot_id,),
            ).fetchone()
            plain_section = conn.execute(
                "SELECT id FROM farm_plot_sections WHERE plot_id = ? AND terrain_type = 'plain' LIMIT 1",
                (plot_id,),
            ).fetchone()
            conn.execute(
                """
                UPDATE active_crops
                SET plot_id = ?, section_id = ?, section_name = 'মাঝারি ও সমতল জমি / Plain land',
                    allocated_area = ?, area_unit = ?, terrain_type = 'plain'
                WHERE user_id = ? AND status = 'active' AND plot_id IS NULL
                """,
                (
                    plot_id,
                    plain_section["id"] if plain_section else None,
                    round(float(farm["land_area"]) * 0.20, 4),
                    farm["area_unit"],
                    user_id,
                ),
            )
            conn.execute(
                """
                UPDATE active_crops
                SET section_id = ?, section_name = 'মাঝারি ও সমতল জমি / Plain land',
                    terrain_type = 'plain', allocated_area = ?, area_unit = ?
                WHERE user_id = ? AND status = 'active' AND plot_id = ? AND section_id IS NULL
                """,
                (
                    plain_section["id"] if plain_section else None,
                    round(float(farm["land_area"]) * 0.20, 4),
                    farm["area_unit"],
                    user_id,
                    plot_id,
                ),
            )
            conn.execute(
                """
                UPDATE soil_sensors
                SET active_crop_id = (
                    SELECT ac.id FROM active_crops ac
                    WHERE ac.user_id = soil_sensors.user_id
                      AND ac.plot_id = soil_sensors.plot_id
                      AND ac.status = 'active'
                    ORDER BY ac.id DESC LIMIT 1
                )
                WHERE user_id = ? AND plot_id = ? AND active_crop_id IS NULL
                """,
                (user_id, plot_id),
            )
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
        conn.commit()


def row_to_dict(row: Optional[sqlite3.Row]) -> Optional[Dict[str, Any]]:
    return dict(row) if row is not None else None


def get_user_by_identifier(identifier: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE lower(identifier) = lower(?)", (identifier.strip(),)
        ).fetchone()
        return row_to_dict(row)


def get_user_by_id(user_id: int) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return row_to_dict(row)


def create_user_with_default_farm(
    full_name: str, identifier: str, password: str, preferred_lang: str = "bn"
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            "INSERT INTO users (full_name, identifier, password_hash, preferred_lang, created_at) VALUES (?, ?, ?, ?, ?)",
            (full_name.strip(), identifier.strip().lower(), hash_password(password), preferred_lang, now),
        )
        uid = cur.lastrowid
        conn.execute(
            """
            INSERT INTO farm_profiles (user_id, farm_name, onboarding_completed, updated_at)
            VALUES (?, ?, 0, ?)
            """,
            (uid, f"{full_name.strip()}'s Farm", now),
        )
        conn.commit()
    return get_user_by_id(int(uid))  # type: ignore[return-value]


def get_farm_profile(user_id: int) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM farm_profiles WHERE user_id = ?", (user_id,)).fetchone()
        data = row_to_dict(row)
        if data is not None:
            data["has_cold_storage"] = bool(data["has_cold_storage"])
            data["onboarding_completed"] = bool(data["onboarding_completed"])
            reg = REGIONS.get(data["region_id"], REGIONS["bogura"])
            if not data.get("home_lat"):
                data["home_lat"] = reg.lat
            if not data.get("home_lon"):
                data["home_lon"] = reg.lon
            if not data.get("location_name"):
                data["location_name"] = reg.name_en.split(" (")[0]
        return data


def upsert_farm_profile(user_id: int, updates: Dict[str, Any]) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE farm_profiles
            SET farm_name = ?,
                region_id = ?,
                location_name = ?,
                home_lat = ?,
                home_lon = ?,
                season = ?,
                soil_type = ?,
                soil_n = ?,
                soil_p = ?,
                soil_k = ?,
                soil_ph = ?,
                land_area = ?,
                area_unit = ?,
                labor_wage_bdt = ?,
                fertilizer_strategy = ?,
                current_crop_id = ?,
                budget_bdt = ?,
                has_cold_storage = ?,
                onboarding_completed = 1,
                updated_at = ?
            WHERE user_id = ?
            """,
            (
                updates["farm_name"],
                updates["region_id"],
                updates["location_name"],
                updates["home_lat"],
                updates["home_lon"],
                updates["season"],
                updates["soil_type"],
                updates["soil_n"],
                updates["soil_p"],
                updates["soil_k"],
                updates["soil_ph"],
                updates["land_area"],
                updates["area_unit"],
                updates["labor_wage_bdt"],
                updates["fertilizer_strategy"],
                updates["current_crop_id"],
                updates["budget_bdt"],
                1 if updates.get("has_cold_storage") else 0,
                now,
                user_id,
            ),
        )
        conn.commit()
    return get_farm_profile(user_id)  # type: ignore[return-value]


def _active_crop_from_row(row: Optional[sqlite3.Row]) -> Optional[Dict[str, Any]]:
    data = row_to_dict(row)
    if data:
        try:
            data["completed_tasks"] = json.loads(data.get("completed_tasks_json") or "[]")
        except Exception:
            data["completed_tasks"] = []
    return data


def _enrich_active_crop(user_id: int, data: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if data and data.get("plot_id") is not None:
        plot = next(
            (item for item in list_farm_plots(user_id) if item["id"] == data["plot_id"]),
            None,
        )
        if plot:
            data.update(
                plot_area=plot["area"],
                plot_area_unit=plot["area_unit"],
                plot_used_area=plot["used_area"],
                plot_remaining_area=plot["remaining_area"],
            )
    return data


def get_active_crop(user_id: int, active_crop_id: Optional[int] = None) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        if active_crop_id is None:
            row = conn.execute(
                """
                SELECT ac.*, p.name AS plot_name
                FROM active_crops ac LEFT JOIN farm_plots p ON p.id = ac.plot_id
                WHERE ac.user_id = ? AND ac.status = 'active'
                ORDER BY ac.id DESC LIMIT 1
                """,
                (user_id,),
            ).fetchone()
        else:
            row = conn.execute(
                """
                SELECT ac.*, p.name AS plot_name
                FROM active_crops ac LEFT JOIN farm_plots p ON p.id = ac.plot_id
                WHERE ac.user_id = ? AND ac.id = ? AND ac.status = 'active'
                """,
                (user_id, active_crop_id),
            ).fetchone()
        data = _active_crop_from_row(row)
    return _enrich_active_crop(user_id, data)


def list_active_crops(user_id: int) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT ac.*, p.name AS plot_name
            FROM active_crops ac
            LEFT JOIN farm_plots p ON p.id = ac.plot_id
            WHERE ac.user_id = ? AND ac.status = 'active'
            ORDER BY ac.id DESC
            """,
            (user_id,),
        ).fetchall()
        crops = [crop for row in rows if (crop := _active_crop_from_row(row)) is not None]
    return [
        enriched
        for crop in crops
        if (enriched := _enrich_active_crop(user_id, crop)) is not None
    ]


def start_active_crop(
    user_id: int,
    crop_id: str,
    plot_id: int,
    section_name: str,
    allocated_area: float,
    area_unit: str,
    terrain_type: str,
    sowing_date: Optional[str] = None,
    notes: str = "",
    flooded_start_month: Optional[int] = None,
    flooded_end_month: Optional[int] = None,
    section_id: Optional[int] = None,
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    sow_iso = sowing_date or now
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        plot = conn.execute(
            "SELECT area, area_unit FROM farm_plots WHERE id = ? AND user_id = ?",
            (plot_id, user_id),
        ).fetchone()
        if plot is None:
            raise ValueError("Farm plot not found for this account.")
        capacity_row = plot
        if section_id is not None:
            section = conn.execute(
                "SELECT id, name, area, area_unit, terrain_type FROM farm_plot_sections WHERE id = ? AND plot_id = ?",
                (section_id, plot_id),
            ).fetchone()
            if section is None:
                raise ValueError("Field section not found in this plot.")
            section_name = str(section["name"])
            terrain_type = str(section["terrain_type"])
            capacity_row = section
        existing_section = conn.execute(
            """
            SELECT 1 FROM active_crops
            WHERE user_id = ? AND plot_id = ? AND status = 'active'
              AND lower(section_name) = lower(?)
            LIMIT 1
            """,
            (user_id, plot_id, section_name.strip()),
        ).fetchone()
        if existing_section:
            raise ValueError("This field section already has an active crop allocation.")
        if section_id is not None:
            active_rows = conn.execute(
                """
                SELECT allocated_area, area_unit FROM active_crops
                WHERE user_id = ? AND plot_id = ? AND section_id = ? AND status = 'active'
                """,
                (user_id, plot_id, section_id),
            ).fetchall()
        else:
            active_rows = conn.execute(
                """
                SELECT allocated_area, area_unit FROM active_crops
                WHERE user_id = ? AND plot_id = ? AND status = 'active'
                """,
                (user_id, plot_id),
            ).fetchall()
        used_ha = sum(
            _area_to_hectares(float(row["allocated_area"] or 0), row["area_unit"])
            for row in active_rows
        )
        requested_ha = _area_to_hectares(allocated_area, area_unit)
        capacity_ha = _area_to_hectares(
            float(capacity_row["area"]),
            capacity_row["area_unit"],
        )
        if used_ha + requested_ha > capacity_ha + 1e-8:
            remaining = max(0.0, capacity_ha - used_ha)
            raise ValueError(
                f"Allocation exceeds remaining plot area ({_hectares_to_area(remaining, plot['area_unit']):.3f} {plot['area_unit']} available)."
            )
        cursor = conn.execute(
            """
            INSERT INTO active_crops (
                user_id, crop_id, plot_id, section_id, section_name, allocated_area, area_unit,
                terrain_type, flooded_start_month, flooded_end_month, sowing_date,
                simulated_day_offset, completed_tasks_json, status, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', 'active', ?, ?, ?)
            """,
            (
                user_id, crop_id, plot_id, section_id, section_name.strip(), allocated_area, area_unit,
                terrain_type, flooded_start_month, flooded_end_month, sow_iso, notes, now, now,
            ),
        )
        conn.execute(
            "UPDATE farm_profiles SET current_crop_id = ?, updated_at = ? WHERE user_id = ?",
            (crop_id, now, user_id),
        )
        conn.commit()
    return get_active_crop(user_id, int(cursor.lastrowid))  # type: ignore[return-value]


def toggle_active_crop_task(
    user_id: int, active_crop_id: int, task_id: str, completed: bool
) -> Optional[Dict[str, Any]]:
    active = get_active_crop(user_id, active_crop_id)
    if not active:
        return None
    tasks = set(active.get("completed_tasks", []))
    if completed:
        tasks.add(task_id)
    else:
        tasks.discard(task_id)
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            "UPDATE active_crops SET completed_tasks_json = ?, updated_at = ? WHERE id = ?",
            (json.dumps(sorted(tasks)), now, active["id"]),
        )
        conn.commit()
    return get_active_crop(user_id, active_crop_id)


def update_active_crop_allocation(
    user_id: int,
    active_crop_id: int,
    allocated_area: float,
    area_unit: str,
    section_name: str,
    terrain_type: str,
    flooded_start_month: Optional[int],
    flooded_end_month: Optional[int],
) -> Optional[Dict[str, Any]]:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        active = conn.execute(
            "SELECT plot_id FROM active_crops WHERE id = ? AND user_id = ? AND status = 'active'",
            (active_crop_id, user_id),
        ).fetchone()
        if active is None:
            return None
        existing_section = conn.execute(
            """
            SELECT 1 FROM active_crops
            WHERE user_id = ? AND plot_id = ? AND status = 'active' AND id != ?
              AND lower(section_name) = lower(?)
            LIMIT 1
            """,
            (user_id, active["plot_id"], active_crop_id, section_name.strip()),
        ).fetchone()
        if existing_section:
            raise ValueError("This field section already has an active crop allocation.")
        plot = conn.execute(
            "SELECT area, area_unit FROM farm_plots WHERE id = ? AND user_id = ?",
            (active["plot_id"], user_id),
        ).fetchone()
        if plot is None:
            return None
        rows = conn.execute(
            """
            SELECT id, allocated_area, area_unit FROM active_crops
            WHERE user_id = ? AND plot_id = ? AND status = 'active' AND id != ?
            """,
            (user_id, active["plot_id"], active_crop_id),
        ).fetchall()
        used_ha = sum(
            _area_to_hectares(float(row["allocated_area"] or 0), row["area_unit"])
            for row in rows
        )
        capacity_ha = _area_to_hectares(float(plot["area"]), plot["area_unit"])
        if used_ha + _area_to_hectares(allocated_area, area_unit) > capacity_ha + 1e-8:
            remaining = max(0.0, capacity_ha - used_ha)
            raise ValueError(
                f"Allocation exceeds remaining plot area ({_hectares_to_area(remaining, plot['area_unit']):.3f} {plot['area_unit']} available)."
            )
        conn.execute(
            """
            UPDATE active_crops
            SET allocated_area = ?, area_unit = ?, section_name = ?, terrain_type = ?,
                flooded_start_month = ?, flooded_end_month = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                allocated_area, area_unit, section_name.strip(), terrain_type,
                flooded_start_month, flooded_end_month, now, active_crop_id, user_id,
            ),
        )
        conn.commit()
    return get_active_crop(user_id, active_crop_id)


def archive_active_crop(user_id: int, active_crop_id: int) -> bool:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE active_crops SET status = 'archived', updated_at = ? WHERE id = ? AND user_id = ? AND status = 'active'",
            (now, active_crop_id, user_id),
        )
        if cursor.rowcount:
            conn.execute(
                "UPDATE soil_sensors SET is_active = 0 WHERE active_crop_id = ? AND is_active = 1",
                (active_crop_id,),
            )
        conn.commit()
        return cursor.rowcount > 0


def list_decision_logs(user_id: int, limit: int = 16) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM decision_logs WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?",
            (user_id, limit),
        ).fetchall()
        return [dict(r) for r in rows]


def add_decision_log(
    user_id: int,
    decision_type: str,
    crop_id: Optional[str],
    title_en: str,
    title_bn: str,
    notes: str,
    estimated_impact_bdt: float,
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO decision_logs (
                user_id, decision_type, crop_id, title_en, title_bn,
                notes, estimated_impact_bdt, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, decision_type, crop_id, title_en, title_bn, notes, estimated_impact_bdt, now),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM decision_logs WHERE id = ?", (cur.lastrowid,)).fetchone()
        return dict(row)


def list_farm_plots(user_id: int) -> List[Dict[str, Any]]:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        _ensure_default_farm_plot(conn, user_id, now)
        rows = conn.execute(
            """
            SELECT p.id, p.name, p.area, p.area_unit, p.location_name, p.is_default,
                   p.created_at, COUNT(s.id) AS sensor_count
            FROM farm_plots p
            LEFT JOIN soil_sensors s ON s.plot_id = p.id AND s.is_active = 1
            WHERE p.user_id = ?
            GROUP BY p.id
            ORDER BY p.is_default DESC, p.name COLLATE NOCASE, p.id
            """,
            (user_id,),
        ).fetchall()
        plots = []
        for row in rows:
            plot = dict(row)
            allocations = conn.execute(
                """
                SELECT allocated_area, area_unit FROM active_crops
                WHERE user_id = ? AND plot_id = ? AND status = 'active'
                """,
                (user_id, plot["id"]),
            ).fetchall()
            used_ha = sum(
                _area_to_hectares(float(item["allocated_area"] or 0), item["area_unit"])
                for item in allocations
            )
            capacity_ha = _area_to_hectares(float(plot["area"]), plot["area_unit"])
            used = _hectares_to_area(used_ha, plot["area_unit"])
            section_rows = conn.execute(
                """
                SELECT * FROM farm_plot_sections
                WHERE plot_id = ?
                ORDER BY name COLLATE NOCASE
                """,
                (plot["id"],),
            ).fetchall()
            plot.update(
                used_area=round(used, 4),
                remaining_area=round(max(0.0, float(plot["area"]) - used), 4),
                utilization_pct=round(min(100.0, used_ha / capacity_ha * 100), 1)
                if capacity_ha
                else 0.0,
                is_default=bool(plot["is_default"]),
                sections=[],
            )
            sections = []
            for section_row in section_rows:
                section = dict(section_row)
                section_allocations = conn.execute(
                    """
                    SELECT allocated_area, area_unit FROM active_crops
                    WHERE user_id = ? AND plot_id = ? AND section_id = ? AND status = 'active'
                    """,
                    (user_id, plot["id"], section["id"]),
                ).fetchall()
                section_used_ha = sum(
                    _area_to_hectares(float(item["allocated_area"] or 0), item["area_unit"])
                    for item in section_allocations
                )
                section_capacity_ha = _area_to_hectares(float(section["area"]), section["area_unit"])
                section_used = _hectares_to_area(section_used_ha, section["area_unit"])
                section.update(
                    used_area=round(section_used, 4),
                    remaining_area=round(max(0.0, float(section["area"]) - section_used), 4),
                    utilization_pct=round(
                        min(100.0, section_used_ha / section_capacity_ha * 100),
                        1,
                    ) if section_capacity_ha else 0.0,
                )
                sections.append(section)
            plot["sections"] = sections
            plots.append(plot)
        return plots


def create_farm_plot(
    user_id: int,
    name: str,
    area: float,
    area_unit: str,
    location_name: str,
    sections: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        has_default = conn.execute(
            "SELECT 1 FROM farm_plots WHERE user_id = ? AND is_default = 1",
            (user_id,),
        ).fetchone()
        cursor = conn.execute(
            """
            INSERT INTO farm_plots (
                user_id, name, area, area_unit, location_name, is_default, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                name.strip(),
                area,
                area_unit,
                location_name.strip(),
                0 if has_default else 1,
                now,
            ),
        )
        plot_id = int(cursor.lastrowid)
        normalized_sections = sections or []
        if normalized_sections:
            sections_ha = sum(
                _area_to_hectares(float(section["area"]), area_unit)
                for section in normalized_sections
            )
            plot_ha = _area_to_hectares(area, area_unit)
            if abs(sections_ha - plot_ha) > 1e-6:
                raise ValueError(
                    f"Section areas must equal the total plot area ({area:.3f} {area_unit})."
                )
            for section in normalized_sections:
                conn.execute(
                    """
                    INSERT INTO farm_plot_sections (
                        plot_id, name, area, area_unit, terrain_type, soil_type, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        plot_id,
                        str(section["name"]).strip(),
                        float(section["area"]),
                        area_unit,
                        str(section.get("terrain_type") or "plain"),
                        str(section.get("soil_type") or "sandy_loam"),
                        now,
                    ),
                )
        conn.commit()
    return next(plot for plot in list_farm_plots(user_id) if plot["id"] == cursor.lastrowid)


def set_default_farm_plot(user_id: int, plot_id: int) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        plot = conn.execute(
            "SELECT id FROM farm_plots WHERE id = ? AND user_id = ?",
            (plot_id, user_id),
        ).fetchone()
        if plot is None:
            return None
        conn.execute("UPDATE farm_plots SET is_default = 0 WHERE user_id = ?", (user_id,))
        conn.execute("UPDATE farm_plots SET is_default = 1 WHERE id = ?", (plot_id,))
        conn.commit()
    return next(plot for plot in list_farm_plots(user_id) if plot["id"] == plot_id)


def replace_farm_plot_sections(
    user_id: int,
    plot_id: int,
    sections: List[Dict[str, Any]],
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        plot = conn.execute(
            "SELECT area, area_unit FROM farm_plots WHERE id = ? AND user_id = ?",
            (plot_id, user_id),
        ).fetchone()
        if plot is None:
            raise ValueError("Farm plot not found for this account.")
        section_ha = sum(
            _area_to_hectares(float(section["area"]), plot["area_unit"])
            for section in sections
        )
        plot_ha = _area_to_hectares(float(plot["area"]), plot["area_unit"])
        if abs(section_ha - plot_ha) > 1e-6:
            raise ValueError(
                f"Section areas must equal the total plot area ({plot['area']:.3f} {plot['area_unit']})."
            )
        conn.execute("DELETE FROM farm_plot_sections WHERE plot_id = ?", (plot_id,))
        for section in sections:
            conn.execute(
                """
                INSERT INTO farm_plot_sections (
                    plot_id, name, area, area_unit, terrain_type, soil_type, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    plot_id,
                    str(section["name"]).strip(),
                    float(section["area"]),
                    plot["area_unit"],
                    str(section.get("terrain_type") or "plain"),
                    str(section.get("soil_type") or "sandy_loam"),
                    now,
                ),
            )
        conn.commit()
    return next(plot for plot in list_farm_plots(user_id) if plot["id"] == plot_id)


def create_soil_sensor(
    user_id: int,
    active_crop_id: int,
    name: str,
    zone_name: str,
    depth_cm: Optional[float],
    dry_reference_pct: Optional[float],
    wet_reference_pct: Optional[float],
) -> Optional[Dict[str, Any]]:
    device_uid = secrets.token_urlsafe(18)
    api_key = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        crop = conn.execute(
            """
            SELECT id, plot_id FROM active_crops
            WHERE id = ? AND user_id = ? AND status = 'active' AND plot_id IS NOT NULL
            """,
            (active_crop_id, user_id),
        ).fetchone()
        if crop is None:
            return None
        cur = conn.execute(
            """
            INSERT INTO soil_sensors (
                device_uid, user_id, plot_id, active_crop_id, api_key_hash, name, zone_name, depth_cm,
                dry_reference_pct, wet_reference_pct, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                device_uid,
                user_id,
                crop["plot_id"],
                active_crop_id,
                hashlib.sha256(api_key.encode("utf-8")).hexdigest(),
                name.strip(),
                zone_name.strip(),
                depth_cm,
                dry_reference_pct,
                wet_reference_pct,
                now,
            ),
        )
        conn.commit()
        sensor_id = int(cur.lastrowid)
    sensor = next(item for item in list_soil_sensors(user_id) if item["id"] == sensor_id)
    return {**sensor, "api_key": api_key}


def list_soil_sensors(user_id: int) -> List[Dict[str, Any]]:
    now = datetime.now(timezone.utc)
    fresh_after = now - timedelta(minutes=30)
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT s.id, s.device_uid, s.plot_id, p.name AS plot_name,
                   s.active_crop_id, ac.crop_id, ac.section_name,
                   p.area AS plot_area, p.area_unit AS plot_area_unit,
                   s.name, s.zone_name, s.depth_cm,
                   s.dry_reference_pct, s.wet_reference_pct, s.is_active, s.created_at,
                   r.moisture_pct AS latest_moisture_pct,
                   r.received_at AS latest_reading_at
            FROM soil_sensors s
            LEFT JOIN farm_plots p ON p.id = s.plot_id
            LEFT JOIN active_crops ac ON ac.id = s.active_crop_id
            LEFT JOIN soil_sensor_readings r ON r.id = (
                SELECT sr.id
                FROM soil_sensor_readings sr
                WHERE sr.sensor_id = s.id
                ORDER BY sr.received_at DESC, sr.id DESC
                LIMIT 1
            )
            WHERE s.user_id = ?
            ORDER BY s.created_at DESC, s.id DESC
            """,
            (user_id,),
        ).fetchall()

    sensors: List[Dict[str, Any]] = []
    for row in rows:
        sensor = dict(row)
        sensor["is_active"] = bool(sensor["is_active"])
        reading_at = sensor["latest_reading_at"]
        sensor["reading_is_fresh"] = bool(
            sensor["is_active"]
            and reading_at
            and fresh_after <= datetime.fromisoformat(reading_at) <= now
        )
        dry = sensor["dry_reference_pct"]
        wet = sensor["wet_reference_pct"]
        raw_moisture = sensor["latest_moisture_pct"]
        sensor["calibrated_moisture_pct"] = None
        if dry is not None and wet is not None and raw_moisture is not None:
            normalized = (float(raw_moisture) - float(dry)) / (float(wet) - float(dry)) * 100.0
            sensor["calibrated_moisture_pct"] = round(min(100.0, max(0.0, normalized)), 1)
        sensors.append(sensor)
    return sensors


def update_soil_sensor_calibration(
    user_id: int,
    sensor_id: int,
    dry_reference_pct: float,
    wet_reference_pct: float,
) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        result = conn.execute(
            """
            UPDATE soil_sensors
            SET dry_reference_pct = ?, wet_reference_pct = ?
            WHERE id = ? AND user_id = ? AND is_active = 1
            """,
            (dry_reference_pct, wet_reference_pct, sensor_id, user_id),
        )
        conn.commit()
        if result.rowcount == 0:
            return None
    return next(
        (item for item in list_soil_sensors(user_id) if item["id"] == sensor_id),
        None,
    )


def deactivate_soil_sensor(user_id: int, sensor_id: int) -> bool:
    with get_connection() as conn:
        result = conn.execute(
            "UPDATE soil_sensors SET is_active = 0 WHERE id = ? AND user_id = ? AND is_active = 1",
            (sensor_id, user_id),
        )
        conn.commit()
        return result.rowcount > 0


def record_soil_sensor_reading(
    device_uid: str,
    api_key: str,
    moisture_pct: float,
) -> Optional[str]:
    provided_hash = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
    received_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        sensor = conn.execute(
            "SELECT id, api_key_hash FROM soil_sensors WHERE device_uid = ? AND is_active = 1",
            (device_uid,),
        ).fetchone()
        if sensor is None or not hmac.compare_digest(provided_hash, sensor["api_key_hash"]):
            return None
        conn.execute(
            """
            INSERT INTO soil_sensor_readings (sensor_id, moisture_pct, received_at)
            VALUES (?, ?, ?)
            """,
            (sensor["id"], moisture_pct, received_at),
        )
        conn.execute(
            """
            DELETE FROM soil_sensor_readings
            WHERE sensor_id = ?
              AND id NOT IN (
                  SELECT id FROM soil_sensor_readings
                  WHERE sensor_id = ?
                  ORDER BY id DESC
                  LIMIT 2000
              )
            """,
            (sensor["id"], sensor["id"]),
        )
        conn.commit()
    return received_at


def get_fresh_soil_sensor_moisture(
    user_id: int, active_crop_id: Optional[int] = None
) -> Optional[Dict[str, Any]]:
    if active_crop_id is None:
        active_crop = get_active_crop(user_id)
        active_crop_id = int(active_crop["id"]) if active_crop else None
    if active_crop_id is None:
        return None
    calibrated_readings = [
        sensor
        for sensor in list_soil_sensors(user_id)
        if sensor["active_crop_id"] == active_crop_id
        and sensor["is_active"]
        and sensor["reading_is_fresh"]
        and sensor["calibrated_moisture_pct"] is not None
    ]
    if not calibrated_readings:
        return None

    # Use the driest calibrated sensor so a dry area is not hidden by wetter readings elsewhere.
    driest = min(calibrated_readings, key=lambda sensor: sensor["calibrated_moisture_pct"])
    return {
        "moisture_pct": driest["calibrated_moisture_pct"],
        "reading_count": len(calibrated_readings),
        "latest_reading_at": driest["latest_reading_at"],
    }
