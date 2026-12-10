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

from app.config import REGIONS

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
                sowing_date TEXT NOT NULL,
                simulated_day_offset INTEGER NOT NULL DEFAULT 0,
                completed_tasks_json TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL DEFAULT 'active',
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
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
            """
        )

        # Safe migrations for pre-existing databases
        _ensure_column(conn, "farm_profiles", "location_name", "TEXT NOT NULL DEFAULT 'Bogura, Bangladesh'")
        _ensure_column(conn, "farm_profiles", "home_lat", "REAL NOT NULL DEFAULT 24.8465")
        _ensure_column(conn, "farm_profiles", "home_lon", "REAL NOT NULL DEFAULT 89.3773")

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


def get_active_crop(user_id: int) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM active_crops WHERE user_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1",
            (user_id,),
        ).fetchone()
        data = row_to_dict(row)
        if data:
            try:
                data["completed_tasks"] = json.loads(data.get("completed_tasks_json") or "[]")
            except Exception:
                data["completed_tasks"] = []
        return data


def start_active_crop(
    user_id: int,
    crop_id: str,
    sowing_date: Optional[str] = None,
    notes: str = "",
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    sow_iso = sowing_date or now
    with get_connection() as conn:
        conn.execute(
            "UPDATE active_crops SET status = 'archived', updated_at = ? WHERE user_id = ? AND status = 'active'",
            (now, user_id),
        )
        conn.execute(
            """
            INSERT INTO active_crops (
                user_id, crop_id, sowing_date, simulated_day_offset,
                completed_tasks_json, status, notes, created_at, updated_at
            ) VALUES (?, ?, ?, 0, '[]', 'active', ?, ?, ?)
            """,
            (user_id, crop_id, sow_iso, notes, now, now),
        )
        conn.execute(
            "UPDATE farm_profiles SET current_crop_id = ?, updated_at = ? WHERE user_id = ?",
            (crop_id, now, user_id),
        )
        conn.commit()
    return get_active_crop(user_id)  # type: ignore[return-value]


def toggle_active_crop_task(user_id: int, task_id: str, completed: bool) -> Optional[Dict[str, Any]]:
    active = get_active_crop(user_id)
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
    return get_active_crop(user_id)


def advance_active_crop_days(user_id: int, add_days: int) -> Optional[Dict[str, Any]]:
    active = get_active_crop(user_id)
    if not active:
        return None
    new_offset = max(0, min(140, int(active.get("simulated_day_offset", 0)) + add_days))
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            "UPDATE active_crops SET simulated_day_offset = ?, updated_at = ? WHERE id = ?",
            (new_offset, now, active["id"]),
        )
        conn.commit()
    return get_active_crop(user_id)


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
