"""SQLite database initialization, versioned migrations, repositories, and demo farmer seeding."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
import sqlite3
from typing import Any, Dict, List, Optional, Tuple

from app.config import REGIONS
from app.db.migrations import get_applied_migrations, run_migrations
from app.services.time_utils import (
    evaluate_reading_freshness,
    normalize_iso_timestamp,
    parse_stored_timestamp,
    utc_now,
    utc_now_iso,
)
from app.services.units import (
    DEFAULT_NEW_BIGHA_STANDARD,
    area_to_hectares,
    hectares_to_area,
    resolve_bigha_sqm,
)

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
    conn = sqlite3.connect(str(DB_PATH), timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    return conn


def _area_to_hectares(
    area: float,
    unit: str,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    return area_to_hectares(
        area,
        unit,
        bigha_standard=bigha_standard,
        custom_bigha_sqm=custom_bigha_sqm,
    )


def _hectares_to_area(
    area: float,
    unit: str,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    return hectares_to_area(
        area,
        unit,
        bigha_standard=bigha_standard,
        custom_bigha_sqm=custom_bigha_sqm,
    )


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
            bigha_std = profile["bigha_standard"] or DEFAULT_NEW_BIGHA_STANDARD
            custom_sqm = profile["custom_bigha_sqm"]
            plot_cursor = conn.execute(
                """
                INSERT INTO farm_plots (
                    user_id, name, area, area_unit, location_name, is_default,
                    bigha_standard, custom_bigha_sqm, production_method, created_at
                ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, 'soil', ?)
                """,
                (
                    user_id,
                    profile["farm_name"],
                    profile["land_area"],
                    profile["area_unit"],
                    profile["location_name"],
                    bigha_std,
                    custom_sqm,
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
            (
                "market",
                "soybean",
                "Compared soybean rotation margins",
                "সয়াবিন ফসলচক্রের লাভ তুলনা",
                "Rotation diversification improved the modeled margin while preserving soil health.",
                21600.0,
                27,
            ),
            (
                "irrigation",
                "maize",
                "Adjusted irrigation after rainfall outlook",
                "বৃষ্টির পূর্বাভাস দেখে সেচ সমন্বয়",
                "Avoided unnecessary field pass and protected the seasonal water budget.",
                14400.0,
                18,
            ),
            (
                "crop_plan",
                "maize",
                "Reviewed nitrogen timing for maize",
                "ভুট্টায় নাইট্রোজেন প্রয়োগের সময় পর্যালোচনা",
                "Split application aligned with the modeled crop growth stage.",
                9600.0,
                9,
            ),
        ]
    else:
        history = [
            (
                "market",
                "mustard",
                "Reviewed mustard price and sowing outlook",
                "সরিষার বাজারদর ও বপনের সময় পর্যালোচনা",
                "A diversified winter crop plan reduced exposure to a single-crop price swing.",
                4200.0,
                27,
            ),
            (
                "irrigation",
                "tomato",
                "Adjusted irrigation before forecast rain",
                "বৃষ্টির পূর্বাভাসের আগে সেচ সমন্বয়",
                "Used soil moisture and rainfall outlook to avoid an unnecessary irrigation cycle.",
                1850.0,
                18,
            ),
            (
                "crop_plan",
                "lentil",
                "Added lentil to the seasonal rotation",
                "মৌসুমি ফসলচক্রে মসুর যুক্ত",
                "Legume rotation added a lower-input option alongside the main vegetable crop.",
                3100.0,
                9,
            ),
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
                user_id,
                decision_type,
                crop_id,
                title_en,
                title_bn,
                notes,
                impact_bdt,
                (now_dt - timedelta(days=days_ago)).isoformat(),
            ),
        )
        existing_count += 1


def _seed_demo_accounts_if_missing(conn: sqlite3.Connection) -> None:
    """Seed demo farmer accounts ONLY when absent; never overwrite existing user records."""
    now_dt = utc_now()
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
                "bigha_standard": DEFAULT_NEW_BIGHA_STANDARD,
                "labor_wage_bdt": 650.0,
                "fertilizer_strategy": "hybrid",
                "current_crop_id": "tomato",
                "budget_bdt": 135000.0,
                "has_cold_storage": 0,
                "onboarding_completed": 1,
            },
            ("tomato", day_24_ago, ["establishment:basal_moisture"]),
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
                "bigha_standard": DEFAULT_NEW_BIGHA_STANDARD,
                "labor_wage_bdt": 1200.0,
                "fertilizer_strategy": "hybrid",
                "current_crop_id": "maize",
                "budget_bdt": 950000.0,
                "has_cold_storage": 1,
                "onboarding_completed": 1,
            },
            ("maize", day_36_ago, ["establishment:basal_moisture", "establishment:gap_filling"]),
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
            "SELECT id FROM users WHERE lower(identifier) = lower(?)", (identifier,)
        ).fetchone()
        if existing:
            continue

        cur = conn.execute(
            "INSERT INTO users (full_name, identifier, password_hash, preferred_lang, created_at) VALUES (?, ?, ?, ?, ?)",
            (full_name, identifier, hash_password(raw_pw), lang, now),
        )
        uid = int(cur.lastrowid)
        conn.execute(
            """
            INSERT INTO farm_profiles (
                user_id, farm_name, region_id, location_name, home_lat, home_lon,
                season, soil_type, soil_n, soil_p, soil_k, soil_ph,
                land_area, area_unit, bigha_standard, labor_wage_bdt, fertilizer_strategy,
                current_crop_id, budget_bdt, has_cold_storage, onboarding_completed, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
                profile["bigha_standard"],
                profile["labor_wage_bdt"],
                profile["fertilizer_strategy"],
                profile["current_crop_id"],
                profile["budget_bdt"],
                profile["has_cold_storage"],
                profile["onboarding_completed"],
                now,
            ),
        )
        plot_id = _ensure_default_farm_plot(conn, uid, now)
        plain_section_id: Optional[int] = None
        if plot_id is not None:
            low_area = round(float(profile["land_area"]) * 0.30, 4)
            plain_area = round(float(profile["land_area"]) - low_area, 4)
            conn.execute(
                """
                INSERT INTO farm_plot_sections (
                    plot_id, name, area, area_unit, terrain_type, soil_type, created_at
                ) VALUES (?, ?, ?, ?, 'low', ?, ?)
                """,
                (plot_id, "নিচু জমি / Low land", low_area, profile["area_unit"], profile["soil_type"], now),
            )
            plain_cur = conn.execute(
                """
                INSERT INTO farm_plot_sections (
                    plot_id, name, area, area_unit, terrain_type, soil_type, created_at
                ) VALUES (?, ?, ?, ?, 'plain', ?, ?)
                """,
                (
                    plot_id,
                    "মাঝারি ও সমতল জমি / Plain land",
                    plain_area,
                    profile["area_unit"],
                    profile["soil_type"],
                    now,
                ),
            )
            plain_section_id = int(plain_cur.lastrowid)

        tasks_list = active_seed[2]
        crop_cur = conn.execute(
            """
            INSERT INTO active_crops (
                user_id, crop_id, plot_id, section_id, section_name,
                allocated_area, area_unit, terrain_type, sowing_date,
                simulated_day_offset, completed_tasks_json, status, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, 'মাঝারি ও সমতল জমি / Plain land', ?, ?, 'plain', ?, 0, ?, 'active', 'Started from ML recommendation', ?, ?)
            """,
            (
                uid,
                active_seed[0],
                plot_id,
                plain_section_id,
                round(float(profile["land_area"]) * 0.20, 4),
                profile["area_unit"],
                active_seed[1],
                json.dumps(tasks_list),
                now,
                now,
            ),
        )
        active_crop_id = int(crop_cur.lastrowid)
        for task_id in tasks_list:
            stage_key = task_id.split(":", 1)[0] if ":" in task_id else ""
            conn.execute(
                """
                INSERT OR IGNORE INTO active_crop_tasks (
                    active_crop_id, user_id, task_id, stage_key, completed,
                    completed_at, notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, 1, ?, 'Seeded demo task', ?, ?)
                """,
                (active_crop_id, uid, task_id, stage_key, now, now, now),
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


def init_db() -> Dict[str, Any]:
    """Configure WAL, run versioned idempotent migrations, and seed missing demo accounts."""
    with get_connection() as conn:
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("PRAGMA synchronous = NORMAL;")
        applied = run_migrations(conn)
        _seed_demo_accounts_if_missing(conn)
        conn.commit()
        return {
            "newly_applied_migrations": applied,
            "applied_migrations": get_applied_migrations(conn),
        }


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
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        cur = conn.execute(
            "INSERT INTO users (full_name, identifier, password_hash, preferred_lang, created_at) VALUES (?, ?, ?, ?, ?)",
            (full_name.strip(), identifier.strip().lower(), hash_password(password), preferred_lang, now),
        )
        uid = int(cur.lastrowid)
        conn.execute(
            """
            INSERT INTO farm_profiles (
                user_id, farm_name, bigha_standard, onboarding_completed, updated_at
            ) VALUES (?, ?, ?, 0, ?)
            """,
            (uid, f"{full_name.strip()}'s Farm", DEFAULT_NEW_BIGHA_STANDARD, now),
        )
        conn.commit()
    return get_user_by_id(uid)  # type: ignore[return-value]


def get_farm_profile(user_id: int) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM farm_profiles WHERE user_id = ?", (user_id,)).fetchone()
        data = row_to_dict(row)
        if data is not None:
            data["has_cold_storage"] = bool(data["has_cold_storage"])
            data["onboarding_completed"] = bool(data["onboarding_completed"])
            data["bigha_standard"] = data.get("bigha_standard") or DEFAULT_NEW_BIGHA_STANDARD
            data["bigha_sqm"] = resolve_bigha_sqm(
                data["bigha_standard"], data.get("custom_bigha_sqm")
            )
            reg = REGIONS.get(data["region_id"], REGIONS["bogura"])
            if data.get("home_lat") is None:
                data["home_lat"] = reg.lat
            if data.get("home_lon") is None:
                data["home_lon"] = reg.lon
            if not data.get("location_name"):
                data["location_name"] = reg.name_en.split(" (")[0]
        return data


def upsert_farm_profile(user_id: int, updates: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        current = conn.execute(
            "SELECT bigha_standard, custom_bigha_sqm FROM farm_profiles WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        bigha_standard = updates.get("bigha_standard") or (
            current["bigha_standard"] if current and current["bigha_standard"] else DEFAULT_NEW_BIGHA_STANDARD
        )
        custom_bigha_sqm = (
            updates.get("custom_bigha_sqm")
            if "custom_bigha_sqm" in updates and updates.get("custom_bigha_sqm") is not None
            else (
                current["custom_bigha_sqm"]
                if bigha_standard == "custom" and current
                else None
            )
        )
        resolve_bigha_sqm(bigha_standard, custom_bigha_sqm)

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
                bigha_standard = ?,
                custom_bigha_sqm = ?,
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
                bigha_standard,
                custom_bigha_sqm if bigha_standard == "custom" else None,
                updates["labor_wage_bdt"],
                updates["fertilizer_strategy"],
                updates["current_crop_id"],
                updates["budget_bdt"],
                1 if updates.get("has_cold_storage") else 0,
                now,
                user_id,
            ),
        )
        if updates.get("bigha_standard"):
            conn.execute(
                """
                UPDATE farm_plots
                SET bigha_standard = ?, custom_bigha_sqm = ?
                WHERE user_id = ? AND is_default = 1
                """,
                (
                    bigha_standard,
                    custom_bigha_sqm if bigha_standard == "custom" else None,
                    user_id,
                ),
            )
        conn.commit()
    return get_farm_profile(user_id)  # type: ignore[return-value]


def _load_completed_tasks_map(
    conn: sqlite3.Connection, crop_ids: List[int]
) -> Dict[int, List[str]]:
    if not crop_ids:
        return {}
    placeholders = ",".join("?" for _ in crop_ids)
    rows = conn.execute(
        f"""
        SELECT active_crop_id, task_id
        FROM active_crop_tasks
        WHERE active_crop_id IN ({placeholders}) AND completed = 1
        ORDER BY task_id
        """,
        crop_ids,
    ).fetchall()
    result: Dict[int, List[str]] = {cid: [] for cid in crop_ids}
    for row in rows:
        result[int(row["active_crop_id"])].append(str(row["task_id"]))
    return result


def list_active_crop_tasks(user_id: int, active_crop_id: int) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, active_crop_id, task_id, stage_key, completed, completed_at, notes, created_at, updated_at
            FROM active_crop_tasks
            WHERE user_id = ? AND active_crop_id = ?
            ORDER BY task_id
            """,
            (user_id, active_crop_id),
        ).fetchall()
        out = []
        for row in rows:
            item = dict(row)
            item["completed"] = bool(item["completed"])
            out.append(item)
        return out


def _list_farm_plots_with_conn(conn: sqlite3.Connection, user_id: int) -> List[Dict[str, Any]]:
    """Fetch all plots, sections, sensor counts, and allocations without N+1 queries."""
    rows = conn.execute(
        """
        SELECT p.id, p.name, p.area, p.area_unit, p.location_name, p.is_default,
               p.bigha_standard, p.custom_bigha_sqm, p.production_method,
               p.created_at, COUNT(s.id) AS sensor_count
        FROM farm_plots p
        LEFT JOIN soil_sensors s ON s.plot_id = p.id AND s.is_active = 1
        WHERE p.user_id = ?
        GROUP BY p.id
        ORDER BY p.is_default DESC, p.name COLLATE NOCASE, p.id
        """,
        (user_id,),
    ).fetchall()
    if not rows:
        return []

    plot_ids = [int(r["id"]) for r in rows]
    placeholders = ",".join("?" for _ in plot_ids)

    all_allocs = conn.execute(
        f"""
        SELECT plot_id, section_id, allocated_area, area_unit
        FROM active_crops
        WHERE user_id = ? AND plot_id IN ({placeholders}) AND status = 'active'
        """,
        [user_id, *plot_ids],
    ).fetchall()

    allocs_by_plot: Dict[int, List[sqlite3.Row]] = {pid: [] for pid in plot_ids}
    allocs_by_section: Dict[int, List[sqlite3.Row]] = {}
    for alloc in all_allocs:
        pid = int(alloc["plot_id"])
        allocs_by_plot.setdefault(pid, []).append(alloc)
        if alloc["section_id"] is not None:
            sid = int(alloc["section_id"])
            allocs_by_section.setdefault(sid, []).append(alloc)

    all_sections = conn.execute(
        f"""
        SELECT * FROM farm_plot_sections
        WHERE plot_id IN ({placeholders})
        ORDER BY name COLLATE NOCASE
        """,
        plot_ids,
    ).fetchall()
    sections_by_plot: Dict[int, List[sqlite3.Row]] = {pid: [] for pid in plot_ids}
    for sec in all_sections:
        sections_by_plot.setdefault(int(sec["plot_id"]), []).append(sec)

    plots: List[Dict[str, Any]] = []
    for row in rows:
        plot = dict(row)
        pid = int(plot["id"])
        bigha_std = plot.get("bigha_standard") or DEFAULT_NEW_BIGHA_STANDARD
        custom_sqm = plot.get("custom_bigha_sqm")
        plot["bigha_standard"] = bigha_std
        plot["bigha_sqm"] = resolve_bigha_sqm(bigha_std, custom_sqm)

        used_ha = sum(
            _area_to_hectares(
                float(item["allocated_area"] or 0),
                item["area_unit"],
                bigha_std,
                custom_sqm,
            )
            for item in allocs_by_plot.get(pid, [])
        )
        capacity_ha = _area_to_hectares(float(plot["area"]), plot["area_unit"], bigha_std, custom_sqm)
        used = _hectares_to_area(used_ha, plot["area_unit"], bigha_std, custom_sqm)
        plot.update(
            used_area=round(used, 4),
            remaining_area=round(max(0.0, float(plot["area"]) - used), 4),
            utilization_pct=round(min(100.0, used_ha / capacity_ha * 100), 1) if capacity_ha else 0.0,
            is_default=bool(plot["is_default"]),
            sections=[],
        )

        sections: List[Dict[str, Any]] = []
        for section_row in sections_by_plot.get(pid, []):
            section = dict(section_row)
            sid = int(section["id"])
            section_used_ha = sum(
                _area_to_hectares(
                    float(item["allocated_area"] or 0),
                    item["area_unit"],
                    bigha_std,
                    custom_sqm,
                )
                for item in allocs_by_section.get(sid, [])
            )
            section_capacity_ha = _area_to_hectares(
                float(section["area"]), section["area_unit"], bigha_std, custom_sqm
            )
            section_used = _hectares_to_area(section_used_ha, section["area_unit"], bigha_std, custom_sqm)
            section.update(
                used_area=round(section_used, 4),
                remaining_area=round(max(0.0, float(section["area"]) - section_used), 4),
                utilization_pct=round(min(100.0, section_used_ha / section_capacity_ha * 100), 1)
                if section_capacity_ha
                else 0.0,
            )
            sections.append(section)
        plot["sections"] = sections
        plots.append(plot)
    return plots


def _enrich_crops_with_plots(
    crops: List[Dict[str, Any]],
    plots_by_id: Dict[int, Dict[str, Any]],
    tasks_by_crop: Dict[int, List[str]],
) -> List[Dict[str, Any]]:
    for data in crops:
        cid = int(data["id"])
        data["completed_tasks"] = tasks_by_crop.get(cid, [])
        pid = data.get("plot_id")
        if pid is not None and int(pid) in plots_by_id:
            plot = plots_by_id[int(pid)]
            data.update(
                plot_area=plot["area"],
                plot_area_unit=plot["area_unit"],
                plot_used_area=plot["used_area"],
                plot_remaining_area=plot["remaining_area"],
            )
    return crops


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
        if row is None:
            return None
        crop = dict(row)
        plots = _list_farm_plots_with_conn(conn, user_id)
        plots_by_id = {int(p["id"]): p for p in plots}
        tasks_map = _load_completed_tasks_map(conn, [int(crop["id"])])
        return _enrich_crops_with_plots([crop], plots_by_id, tasks_map)[0]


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
        if not rows:
            return []
        crops = [dict(row) for row in rows]
        plots = _list_farm_plots_with_conn(conn, user_id)
        plots_by_id = {int(p["id"]): p for p in plots}
        tasks_map = _load_completed_tasks_map(conn, [int(c["id"]) for c in crops])
        return _enrich_crops_with_plots(crops, plots_by_id, tasks_map)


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
    now = utc_now_iso()
    sow_iso = normalize_iso_timestamp(sowing_date, allow_date_only=True) if sowing_date else now
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        plot = conn.execute(
            "SELECT area, area_unit, bigha_standard, custom_bigha_sqm FROM farm_plots WHERE id = ? AND user_id = ?",
            (plot_id, user_id),
        ).fetchone()
        if plot is None:
            raise ValueError("Farm plot not found for this account.")
        bigha_std = plot["bigha_standard"] or DEFAULT_NEW_BIGHA_STANDARD
        custom_sqm = plot["custom_bigha_sqm"]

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

        # Always verify plot-level remaining capacity
        plot_active_rows = conn.execute(
            """
            SELECT allocated_area, area_unit FROM active_crops
            WHERE user_id = ? AND plot_id = ? AND status = 'active'
            """,
            (user_id, plot_id),
        ).fetchall()
        plot_used_ha = sum(
            _area_to_hectares(float(r["allocated_area"] or 0), r["area_unit"], bigha_std, custom_sqm)
            for r in plot_active_rows
        )
        plot_cap_ha = _area_to_hectares(float(plot["area"]), plot["area_unit"], bigha_std, custom_sqm)
        requested_ha = _area_to_hectares(allocated_area, area_unit, bigha_std, custom_sqm)
        if plot_used_ha + requested_ha > plot_cap_ha + 1e-8:
            remaining = max(0.0, plot_cap_ha - plot_used_ha)
            raise ValueError(
                f"Allocation exceeds remaining plot area ({_hectares_to_area(remaining, plot['area_unit'], bigha_std, custom_sqm):.3f} {plot['area_unit']} available)."
            )

        # Also verify section-level capacity when section_id is specified
        if section_id is not None:
            sec_rows = conn.execute(
                """
                SELECT allocated_area, area_unit FROM active_crops
                WHERE user_id = ? AND plot_id = ? AND section_id = ? AND status = 'active'
                """,
                (user_id, plot_id, section_id),
            ).fetchall()
            sec_used_ha = sum(
                _area_to_hectares(float(r["allocated_area"] or 0), r["area_unit"], bigha_std, custom_sqm)
                for r in sec_rows
            )
            sec_cap_ha = _area_to_hectares(
                float(capacity_row["area"]), capacity_row["area_unit"], bigha_std, custom_sqm
            )
            if sec_used_ha + requested_ha > sec_cap_ha + 1e-8:
                remaining = max(0.0, sec_cap_ha - sec_used_ha)
                raise ValueError(
                    f"Allocation exceeds remaining section area ({_hectares_to_area(remaining, capacity_row['area_unit'], bigha_std, custom_sqm):.3f} {capacity_row['area_unit']} available)."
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
                user_id,
                crop_id,
                plot_id,
                section_id,
                section_name.strip(),
                allocated_area,
                area_unit,
                terrain_type,
                flooded_start_month,
                flooded_end_month,
                sow_iso,
                notes,
                now,
                now,
            ),
        )
        conn.execute(
            "UPDATE farm_profiles SET current_crop_id = ?, updated_at = ? WHERE user_id = ?",
            (crop_id, now, user_id),
        )
        conn.commit()
        new_id = int(cursor.lastrowid)
    return get_active_crop(user_id, new_id)  # type: ignore[return-value]


def toggle_active_crop_task(
    user_id: int, active_crop_id: int, task_id: str, completed: bool
) -> Optional[Dict[str, Any]]:
    now = utc_now_iso()
    clean_task_id = task_id.strip()
    stage_key = clean_task_id.split(":", 1)[0] if ":" in clean_task_id else ""
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        active = conn.execute(
            "SELECT id FROM active_crops WHERE id = ? AND user_id = ? AND status = 'active'",
            (active_crop_id, user_id),
        ).fetchone()
        if active is None:
            return None
        conn.execute(
            """
            INSERT INTO active_crop_tasks (
                active_crop_id, user_id, task_id, stage_key, completed,
                completed_at, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, '', ?, ?)
            ON CONFLICT(active_crop_id, task_id) DO UPDATE SET
                completed = excluded.completed,
                completed_at = CASE WHEN excluded.completed = 1 THEN excluded.updated_at ELSE NULL END,
                updated_at = excluded.updated_at
            """,
            (
                active_crop_id,
                user_id,
                clean_task_id,
                stage_key,
                1 if completed else 0,
                now if completed else None,
                now,
                now,
            ),
        )
        completed_rows = conn.execute(
            """
            SELECT task_id FROM active_crop_tasks
            WHERE active_crop_id = ? AND user_id = ? AND completed = 1
            ORDER BY task_id
            """,
            (active_crop_id, user_id),
        ).fetchall()
        completed_list = [str(r["task_id"]) for r in completed_rows]
        conn.execute(
            "UPDATE active_crops SET completed_tasks_json = ?, updated_at = ? WHERE id = ? AND user_id = ?",
            (json.dumps(completed_list), now, active_crop_id, user_id),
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
    section_id: Optional[int] = None,
) -> Optional[Dict[str, Any]]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        active = conn.execute(
            "SELECT plot_id, section_id FROM active_crops WHERE id = ? AND user_id = ? AND status = 'active'",
            (active_crop_id, user_id),
        ).fetchone()
        if active is None:
            return None
        plot = conn.execute(
            "SELECT area, area_unit, bigha_standard, custom_bigha_sqm FROM farm_plots WHERE id = ? AND user_id = ?",
            (active["plot_id"], user_id),
        ).fetchone()
        if plot is None:
            return None
        bigha_std = plot["bigha_standard"] or DEFAULT_NEW_BIGHA_STANDARD
        custom_sqm = plot["custom_bigha_sqm"]

        effective_section_id = section_id if section_id is not None else active["section_id"]
        section_row = None
        if section_id is not None:
            section_row = conn.execute(
                "SELECT id, name, area, area_unit, terrain_type FROM farm_plot_sections WHERE id = ? AND plot_id = ?",
                (section_id, active["plot_id"]),
            ).fetchone()
            if section_row is None:
                raise ValueError("Field section not found in this plot.")
            section_name = str(section_row["name"])
            terrain_type = str(section_row["terrain_type"])
        elif effective_section_id is not None:
            existing_sec = conn.execute(
                "SELECT id, name, area, area_unit, terrain_type FROM farm_plot_sections WHERE id = ? AND plot_id = ?",
                (effective_section_id, active["plot_id"]),
            ).fetchone()
            if existing_sec and existing_sec["name"].strip().lower() == section_name.strip().lower():
                section_row = existing_sec
            else:
                # Farmer renamed section to a custom section label not matching the old section_id
                effective_section_id = None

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

        rows = conn.execute(
            """
            SELECT id, allocated_area, area_unit FROM active_crops
            WHERE user_id = ? AND plot_id = ? AND status = 'active' AND id != ?
            """,
            (user_id, active["plot_id"], active_crop_id),
        ).fetchall()
        used_ha = sum(
            _area_to_hectares(float(r["allocated_area"] or 0), r["area_unit"], bigha_std, custom_sqm)
            for r in rows
        )
        capacity_ha = _area_to_hectares(float(plot["area"]), plot["area_unit"], bigha_std, custom_sqm)
        req_ha = _area_to_hectares(allocated_area, area_unit, bigha_std, custom_sqm)
        if used_ha + req_ha > capacity_ha + 1e-8:
            remaining = max(0.0, capacity_ha - used_ha)
            raise ValueError(
                f"Allocation exceeds remaining plot area ({_hectares_to_area(remaining, plot['area_unit'], bigha_std, custom_sqm):.3f} {plot['area_unit']} available)."
            )

        if section_row is not None:
            sec_rows = conn.execute(
                """
                SELECT allocated_area, area_unit FROM active_crops
                WHERE user_id = ? AND plot_id = ? AND section_id = ? AND status = 'active' AND id != ?
                """,
                (user_id, active["plot_id"], effective_section_id, active_crop_id),
            ).fetchall()
            sec_used_ha = sum(
                _area_to_hectares(float(r["allocated_area"] or 0), r["area_unit"], bigha_std, custom_sqm)
                for r in sec_rows
            )
            sec_cap_ha = _area_to_hectares(
                float(section_row["area"]), section_row["area_unit"], bigha_std, custom_sqm
            )
            if sec_used_ha + req_ha > sec_cap_ha + 1e-8:
                remaining = max(0.0, sec_cap_ha - sec_used_ha)
                raise ValueError(
                    f"Allocation exceeds remaining section area ({_hectares_to_area(remaining, section_row['area_unit'], bigha_std, custom_sqm):.3f} {section_row['area_unit']} available)."
                )

        conn.execute(
            """
            UPDATE active_crops
            SET allocated_area = ?, area_unit = ?, section_id = ?, section_name = ?, terrain_type = ?,
                flooded_start_month = ?, flooded_end_month = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                allocated_area,
                area_unit,
                effective_section_id,
                section_name.strip(),
                terrain_type,
                flooded_start_month,
                flooded_end_month,
                now,
                active_crop_id,
                user_id,
            ),
        )
        conn.commit()
    return get_active_crop(user_id, active_crop_id)


def archive_active_crop(user_id: int, active_crop_id: int) -> bool:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        cursor = conn.execute(
            "UPDATE active_crops SET status = 'archived', updated_at = ? WHERE id = ? AND user_id = ? AND status = 'active'",
            (now, active_crop_id, user_id),
        )
        if cursor.rowcount:
            conn.execute(
                "UPDATE soil_sensors SET is_active = 0 WHERE active_crop_id = ? AND user_id = ? AND is_active = 1",
                (active_crop_id, user_id),
            )
        conn.commit()
        return cursor.rowcount > 0


def list_decision_logs(
    user_id: int,
    limit: int = 16,
    offset: int = 0,
    decision_type: Optional[str] = None,
    from_ts: Optional[str] = None,
    to_ts: Optional[str] = None,
) -> List[Dict[str, Any]]:
    where = ["user_id = ?"]
    params: List[Any] = [user_id]
    if decision_type:
        where.append("decision_type = ?")
        params.append(decision_type)
    if from_ts:
        where.append("created_at >= ?")
        params.append(normalize_iso_timestamp(from_ts, allow_date_only=True))
    if to_ts:
        where.append("created_at <= ?")
        params.append(normalize_iso_timestamp(to_ts, allow_date_only=True))

    sql = (
        f"SELECT * FROM decision_logs WHERE {' AND '.join(where)} "
        "ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?"
    )
    params.extend([limit, offset])
    with get_connection() as conn:
        rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]


def count_decision_logs(
    user_id: int,
    decision_type: Optional[str] = None,
    from_ts: Optional[str] = None,
    to_ts: Optional[str] = None,
) -> int:
    where = ["user_id = ?"]
    params: List[Any] = [user_id]
    if decision_type:
        where.append("decision_type = ?")
        params.append(decision_type)
    if from_ts:
        where.append("created_at >= ?")
        params.append(normalize_iso_timestamp(from_ts, allow_date_only=True))
    if to_ts:
        where.append("created_at <= ?")
        params.append(normalize_iso_timestamp(to_ts, allow_date_only=True))
    with get_connection() as conn:
        return int(
            conn.execute(
                f"SELECT COUNT(*) FROM decision_logs WHERE {' AND '.join(where)}",
                params,
            ).fetchone()[0]
        )


def add_decision_log(
    user_id: int,
    decision_type: str,
    crop_id: Optional[str],
    title_en: str,
    title_bn: str,
    notes: str,
    estimated_impact_bdt: float,
) -> Dict[str, Any]:
    now = utc_now_iso()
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
    now = utc_now_iso()
    with get_connection() as conn:
        _ensure_default_farm_plot(conn, user_id, now)
        conn.commit()
        return _list_farm_plots_with_conn(conn, user_id)


def create_farm_plot(
    user_id: int,
    name: str,
    area: float,
    area_unit: str,
    location_name: str,
    sections: Optional[List[Dict[str, Any]]] = None,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
    production_method: str = "soil",
) -> Dict[str, Any]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        profile = conn.execute(
            "SELECT bigha_standard, custom_bigha_sqm FROM farm_profiles WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        eff_bigha = bigha_standard or (
            profile["bigha_standard"] if profile and profile["bigha_standard"] else DEFAULT_NEW_BIGHA_STANDARD
        )
        eff_custom_sqm = (
            custom_bigha_sqm
            if custom_bigha_sqm is not None
            else (profile["custom_bigha_sqm"] if eff_bigha == "custom" and profile else None)
        )
        resolve_bigha_sqm(eff_bigha, eff_custom_sqm)

        has_default = conn.execute(
            "SELECT 1 FROM farm_plots WHERE user_id = ? AND is_default = 1",
            (user_id,),
        ).fetchone()
        cursor = conn.execute(
            """
            INSERT INTO farm_plots (
                user_id, name, area, area_unit, location_name, is_default,
                bigha_standard, custom_bigha_sqm, production_method, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                name.strip(),
                area,
                area_unit,
                location_name.strip(),
                0 if has_default else 1,
                eff_bigha,
                eff_custom_sqm if eff_bigha == "custom" else None,
                production_method,
                now,
            ),
        )
        plot_id = int(cursor.lastrowid)
        normalized_sections = sections or []
        if normalized_sections:
            sections_ha = sum(
                _area_to_hectares(float(section["area"]), area_unit, eff_bigha, eff_custom_sqm)
                for section in normalized_sections
            )
            plot_ha = _area_to_hectares(area, area_unit, eff_bigha, eff_custom_sqm)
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
    return next(plot for plot in list_farm_plots(user_id) if plot["id"] == plot_id)


def set_default_farm_plot(user_id: int, plot_id: int) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        plot = conn.execute(
            "SELECT id FROM farm_plots WHERE id = ? AND user_id = ?",
            (plot_id, user_id),
        ).fetchone()
        if plot is None:
            return None
        conn.execute("UPDATE farm_plots SET is_default = 0 WHERE user_id = ?", (user_id,))
        conn.execute("UPDATE farm_plots SET is_default = 1 WHERE id = ? AND user_id = ?", (plot_id, user_id))
        conn.commit()
    return next(plot for plot in list_farm_plots(user_id) if plot["id"] == plot_id)


def replace_farm_plot_sections(
    user_id: int,
    plot_id: int,
    sections: List[Dict[str, Any]],
) -> Dict[str, Any]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        plot = conn.execute(
            "SELECT area, area_unit, bigha_standard, custom_bigha_sqm FROM farm_plots WHERE id = ? AND user_id = ?",
            (plot_id, user_id),
        ).fetchone()
        if plot is None:
            raise ValueError("Farm plot not found for this account.")
        active_linked = conn.execute(
            """
            SELECT 1 FROM active_crops
            WHERE user_id = ? AND plot_id = ? AND status = 'active' AND section_id IS NOT NULL
            LIMIT 1
            """,
            (user_id, plot_id),
        ).fetchone()
        if active_linked:
            raise ValueError(
                "Cannot replace plot sections while active crops are allocated to existing sections. Archive them first."
            )

        bigha_std = plot["bigha_standard"] or DEFAULT_NEW_BIGHA_STANDARD
        custom_sqm = plot["custom_bigha_sqm"]
        section_ha = sum(
            _area_to_hectares(float(section["area"]), plot["area_unit"], bigha_std, custom_sqm)
            for section in sections
        )
        plot_ha = _area_to_hectares(float(plot["area"]), plot["area_unit"], bigha_std, custom_sqm)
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
    freshness_window_minutes: int = 30,
    sensor_model: str = "",
) -> Optional[Dict[str, Any]]:
    device_uid = secrets.token_urlsafe(18)
    api_key = secrets.token_urlsafe(32)
    now = utc_now_iso()
    cal_ts = now if dry_reference_pct is not None and wet_reference_pct is not None else None
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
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
                device_uid, user_id, plot_id, active_crop_id, api_key_hash, name, zone_name,
                depth_cm, dry_reference_pct, wet_reference_pct, freshness_window_minutes,
                calibration_updated_at, sensor_model, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
                freshness_window_minutes,
                cal_ts,
                sensor_model.strip(),
                now,
            ),
        )
        conn.commit()
        sensor_id = int(cur.lastrowid)
    sensor = next(item for item in list_soil_sensors(user_id) if item["id"] == sensor_id)
    return {**sensor, "api_key": api_key}


def list_soil_sensors(
    user_id: int,
    *,
    limit: Optional[int] = None,
    offset: int = 0,
    active_only: bool = False,
) -> List[Dict[str, Any]]:
    now = utc_now()
    where = ["s.user_id = ?"]
    params: List[Any] = [user_id]
    if active_only:
        where.append("s.is_active = 1")
    limit_sql = ""
    if limit is not None:
        limit_sql = " LIMIT ? OFFSET ?"
        params.extend([limit, offset])

    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT s.id, s.device_uid, s.plot_id, p.name AS plot_name,
                   s.active_crop_id, ac.crop_id, ac.section_name,
                   s.name, s.zone_name, s.depth_cm,
                   s.dry_reference_pct, s.wet_reference_pct, s.is_active,
                   s.freshness_window_minutes, s.calibration_updated_at, s.sensor_model,
                   s.created_at,
                   r.moisture_pct AS latest_moisture_pct,
                   r.received_at AS latest_reading_at,
                   r.measured_at AS latest_measured_at,
                   r.source AS latest_source,
                   r.unit AS latest_unit,
                   r.quality_status AS latest_quality_status,
                   r.soil_temp_c AS latest_soil_temp_c,
                   r.ec_ms_cm AS latest_ec_ms_cm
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
            WHERE {' AND '.join(where)}
            ORDER BY s.created_at DESC, s.id DESC
            {limit_sql}
            """,
            params,
        ).fetchall()

    sensors: List[Dict[str, Any]] = []
    for row in rows:
        sensor = dict(row)
        sensor["is_active"] = bool(sensor["is_active"])
        window_min = int(sensor.get("freshness_window_minutes") or 30)
        sensor["freshness_window_minutes"] = window_min
        is_fresh, age_sec, conn_status = evaluate_reading_freshness(
            sensor["latest_reading_at"],
            is_active=sensor["is_active"],
            freshness_window_minutes=window_min,
            now=now,
        )
        sensor["reading_is_fresh"] = is_fresh
        sensor["reading_age_seconds"] = age_sec
        sensor["connection_status"] = conn_status

        dry = sensor["dry_reference_pct"]
        wet = sensor["wet_reference_pct"]
        raw_moisture = sensor["latest_moisture_pct"]
        sensor["calibrated_moisture_pct"] = None
        if dry is not None and wet is not None and raw_moisture is not None and float(wet) > float(dry):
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
    now = utc_now_iso()
    with get_connection() as conn:
        result = conn.execute(
            """
            UPDATE soil_sensors
            SET dry_reference_pct = ?, wet_reference_pct = ?, calibration_updated_at = ?
            WHERE id = ? AND user_id = ? AND is_active = 1
            """,
            (dry_reference_pct, wet_reference_pct, now, sensor_id, user_id),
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
    *,
    source: str = "iot_device",
    unit: str = "pct",
    measured_at: Optional[str] = None,
    soil_temp_c: Optional[float] = None,
    ec_ms_cm: Optional[float] = None,
    quality_status: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    provided_hash = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
    received_at = utc_now_iso()
    eff_measured_at = normalize_iso_timestamp(measured_at) if measured_at else received_at

    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sensor = conn.execute(
            """
            SELECT id, user_id, name, zone_name, api_key_hash, dry_reference_pct, wet_reference_pct
            FROM soil_sensors
            WHERE device_uid = ? AND is_active = 1
            """,
            (device_uid,),
        ).fetchone()
        if sensor is None or not hmac.compare_digest(provided_hash, sensor["api_key_hash"]):
            return None

        dry = sensor["dry_reference_pct"]
        wet = sensor["wet_reference_pct"]
        calibrated: Optional[float] = None
        cal_meta: Dict[str, Any] = {}
        eff_quality = quality_status
        if dry is not None and wet is not None and float(wet) > float(dry):
            normalized = (float(moisture_pct) - float(dry)) / (float(wet) - float(dry)) * 100.0
            calibrated = round(min(100.0, max(0.0, normalized)), 1)
            cal_meta = {"dry_reference_pct": float(dry), "wet_reference_pct": float(wet)}
            if eff_quality is None:
                eff_quality = "out_of_range" if (moisture_pct < dry or moisture_pct > wet) else "valid"
        else:
            if eff_quality is None:
                eff_quality = "uncalibrated"

        cur = conn.execute(
            """
            INSERT INTO soil_sensor_readings (
                sensor_id, moisture_pct, received_at, source, unit,
                raw_value, calibrated_value, quality_status, calibration_meta_json,
                measured_at, soil_temp_c, ec_ms_cm
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sensor["id"],
                moisture_pct,
                received_at,
                source,
                unit,
                moisture_pct,
                calibrated,
                eff_quality,
                json.dumps(cal_meta),
                eff_measured_at,
                soil_temp_c,
                ec_ms_cm,
            ),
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
        sensor_user_id = int(sensor["user_id"])
        sensor_name = str(sensor["name"])
        sensor_zone = str(sensor["zone_name"])
    eff_moisture = calibrated if calibrated is not None else float(moisture_pct)
    if eff_moisture <= 25.0:
        from app.services.notification_hub import notification_hub

        notification_hub.publish_to_user_sync(
            sensor_user_id,
            {
                "type": "urgent_alert",
                "alert": {
                    "id": f"soil-dry-{int(cur.lastrowid)}",
                    "severity": "critical" if eff_moisture <= 15.0 else "high",
                    "category": "weather",
                    "titleBn": f"মাটি শুষ্ক সতর্কতা ({sensor_name})",
                    "titleEn": f"Dry Soil Alert ({sensor_name})",
                    "bodyBn": f"{sensor_zone} অংশে মাটির আর্দ্রতা কমে {eff_moisture:.1f}% হয়েছে—সেচ যাচাই করুন।",
                    "bodyEn": f"Soil moisture in {sensor_zone} dropped to {eff_moisture:.1f}%—check irrigation.",
                    "targetPage": "sensors",
                    "createdAt": received_at,
                },
                "ts": received_at,
            },
        )
    return {
        "reading_id": int(cur.lastrowid),
        "received_at": received_at,
        "measured_at": eff_measured_at,
        "calibrated_value": calibrated,
        "quality_status": eff_quality,
    }


def list_soil_sensor_readings(
    user_id: int,
    sensor_id: int,
    *,
    limit: int = 50,
    offset: int = 0,
    from_ts: Optional[str] = None,
    to_ts: Optional[str] = None,
) -> Optional[Tuple[List[Dict[str, Any]], int]]:
    with get_connection() as conn:
        owner = conn.execute(
            "SELECT id FROM soil_sensors WHERE id = ? AND user_id = ?",
            (sensor_id, user_id),
        ).fetchone()
        if owner is None:
            return None

        where = ["sensor_id = ?"]
        params: List[Any] = [sensor_id]
        if from_ts:
            where.append("COALESCE(measured_at, received_at) >= ?")
            params.append(normalize_iso_timestamp(from_ts, allow_date_only=True))
        if to_ts:
            where.append("COALESCE(measured_at, received_at) <= ?")
            params.append(normalize_iso_timestamp(to_ts, allow_date_only=True))

        where_sql = " AND ".join(where)
        total = int(
            conn.execute(
                f"SELECT COUNT(*) FROM soil_sensor_readings WHERE {where_sql}",
                params,
            ).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT id, sensor_id, moisture_pct, raw_value, calibrated_value,
                   source, unit, quality_status, calibration_meta_json,
                   measured_at, received_at, soil_temp_c, ec_ms_cm
            FROM soil_sensor_readings
            WHERE {where_sql}
            ORDER BY COALESCE(measured_at, received_at) DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
        items = []
        for row in rows:
            item = dict(row)
            try:
                item["calibration_meta"] = json.loads(item.pop("calibration_meta_json") or "{}")
            except Exception:
                item["calibration_meta"] = {}
            items.append(item)
        return items, total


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
        for sensor in list_soil_sensors(user_id, active_only=True)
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
