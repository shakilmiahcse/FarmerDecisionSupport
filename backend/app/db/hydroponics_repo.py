"""SQLite repository for production-method-aware Hydroponic farming operations."""

from __future__ import annotations

import hashlib
import hmac
import json
import secrets
from typing import Any, Dict, List, Optional, Tuple

from app.config import CROP_CATALOG
from app.db.database import get_connection
from app.services.hydroponics_service import (
    compute_cycle_profitability,
    evaluate_water_quality_alerts,
)
from app.services.notification_hub import notification_hub
from app.services.time_utils import (
    evaluate_reading_freshness,
    normalize_iso_timestamp,
    parse_stored_timestamp,
    utc_now,
    utc_now_iso,
)


def _push_hydro_alert_live(user_id: int, alert: Dict[str, Any]) -> None:
    sev = str(alert.get("severity") or "medium").lower()
    mapped = "critical" if sev == "critical" else "high" if sev in ("high", "warning") else "medium"
    now_iso = utc_now_iso()
    notification_hub.publish_to_user_sync(
        user_id,
        {
            "type": "urgent_alert",
            "alert": {
                "id": f"hydro-{alert['id']}-open",
                "severity": mapped,
                "category": "hydroponics",
                "titleBn": f"হাইড্রোপনিক সতর্কতা: {alert['title']}",
                "titleEn": f"Hydroponic Alert: {alert['title']}",
                "bodyBn": alert.get("details") or "পানির মান বা সিস্টেম দ্রুত পরীক্ষা করুন।",
                "bodyEn": alert.get("details") or "Inspect reservoir parameters or pump immediately.",
                "targetPage": "hydroponics",
                "createdAt": now_iso,
            },
            "ts": now_iso,
        },
    )


# ---------- Systems & Reservoirs ----------

def list_hydro_systems(user_id: int) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        sys_rows = conn.execute(
            """
            SELECT hs.*, p.name AS plot_name
            FROM hydro_systems hs
            LEFT JOIN farm_plots p ON p.id = hs.plot_id
            WHERE hs.user_id = ?
            ORDER BY hs.created_at DESC, hs.id DESC
            """,
            (user_id,),
        ).fetchall()
        if not sys_rows:
            return []

        sys_ids = [int(r["id"]) for r in sys_rows]
        placeholders = ",".join("?" for _ in sys_ids)

        cycle_agg = {
            int(r["system_id"]): dict(r)
            for r in conn.execute(
                f"""
                SELECT system_id,
                       COUNT(*) AS active_cycles_count,
                       COALESCE(SUM(plant_count), 0) AS used_plant_sites,
                       COALESCE(SUM(allocated_area_sqm), 0.0) AS used_area_sqm
                FROM hydro_crop_cycles
                WHERE user_id = ? AND system_id IN ({placeholders}) AND status IN ('planned', 'active')
                GROUP BY system_id
                """,
                [user_id, *sys_ids],
            ).fetchall()
        }

        alert_agg = {
            int(r["system_id"]): int(r["open_alerts_count"])
            for r in conn.execute(
                f"""
                SELECT system_id, COUNT(*) AS open_alerts_count
                FROM hydro_observations_alerts
                WHERE user_id = ? AND system_id IN ({placeholders}) AND status != 'resolved'
                GROUP BY system_id
                """,
                [user_id, *sys_ids],
            ).fetchall()
        }

        res_rows = conn.execute(
            f"""
            SELECT r.*,
                   lr.ph AS latest_ph,
                   lr.ec_ms_cm AS latest_ec_ms_cm,
                   lr.dissolved_oxygen_mg_l AS latest_do_mg_l,
                   lr.water_temp_c AS latest_water_temp_c,
                   lr.measured_at AS latest_reading_at
            FROM hydro_reservoirs r
            LEFT JOIN hydro_sensor_readings lr ON lr.id = (
                SELECT hsr.id FROM hydro_sensor_readings hsr
                WHERE hsr.reservoir_id = r.id
                ORDER BY hsr.measured_at DESC, hsr.id DESC
                LIMIT 1
            )
            WHERE r.user_id = ? AND r.system_id IN ({placeholders})
            ORDER BY r.name COLLATE NOCASE, r.id
            """,
            [user_id, *sys_ids],
        ).fetchall()

        res_by_sys: Dict[int, List[Dict[str, Any]]] = {sid: [] for sid in sys_ids}
        for r in res_rows:
            d = dict(r)
            d["chiller_installed"] = bool(d["chiller_installed"])
            res_by_sys.setdefault(int(d["system_id"]), []).append(d)

        systems: List[Dict[str, Any]] = []
        for row in sys_rows:
            s = dict(row)
            sid = int(s["id"])
            agg = cycle_agg.get(sid, {})
            used_sites = int(agg.get("used_plant_sites") or 0)
            used_area = float(agg.get("used_area_sqm") or 0.0)
            cap_sites = int(s["plant_site_capacity"])
            cap_area = float(s["growing_area_sqm"])
            s.update(
                used_plant_sites=used_sites,
                remaining_plant_sites=max(0, cap_sites - used_sites),
                used_area_sqm=round(used_area, 2),
                remaining_area_sqm=round(max(0.0, cap_area - used_area), 2),
                utilization_pct=round(min(100.0, (used_sites / max(cap_sites, 1)) * 100.0), 1),
                active_cycles_count=int(agg.get("active_cycles_count") or 0),
                open_alerts_count=alert_agg.get(sid, 0),
                reservoirs=res_by_sys.get(sid, []),
            )
            systems.append(s)
        return systems


def create_hydro_system(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        plot_id = data.get("plot_id")
        if plot_id is not None:
            owned_plot = conn.execute(
                "SELECT id FROM farm_plots WHERE id = ? AND user_id = ?",
                (plot_id, user_id),
            ).fetchone()
            if owned_plot is None:
                raise ValueError("Farm plot not found for this account.")
        cur = conn.execute(
            """
            INSERT INTO hydro_systems (
                user_id, plot_id, production_method, name, system_type, grow_zone,
                channel_count, bed_count, plant_site_capacity, growing_area_sqm,
                status, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)
            """,
            (
                user_id,
                plot_id,
                data.get("production_method", "hydroponic"),
                data["name"].strip(),
                data["system_type"],
                data["grow_zone"].strip(),
                data["channel_count"],
                data["bed_count"],
                data["plant_site_capacity"],
                data["growing_area_sqm"],
                data.get("notes", "").strip(),
                now,
                now,
            ),
        )
        conn.commit()
        sys_id = int(cur.lastrowid)
    return next(s for s in list_hydro_systems(user_id) if s["id"] == sys_id)


def create_hydro_reservoir(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        owned_sys = conn.execute(
            "SELECT id FROM hydro_systems WHERE id = ? AND user_id = ?",
            (data["system_id"], user_id),
        ).fetchone()
        if owned_sys is None:
            raise ValueError("Hydroponic system not found for this account.")
        cur = conn.execute(
            """
            INSERT INTO hydro_reservoirs (
                user_id, system_id, name, capacity_liters, current_volume_liters,
                target_ph_min, target_ph_max, target_ec_min_ms_cm, target_ec_max_ms_cm,
                target_do_min_mg_l, target_water_temp_min_c, target_water_temp_max_c,
                aeration_type, chiller_installed, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
            """,
            (
                user_id,
                data["system_id"],
                data["name"].strip(),
                data["capacity_liters"],
                data.get("current_volume_liters"),
                data["target_ph_min"],
                data["target_ph_max"],
                data["target_ec_min_ms_cm"],
                data["target_ec_max_ms_cm"],
                data["target_do_min_mg_l"],
                data["target_water_temp_min_c"],
                data["target_water_temp_max_c"],
                data.get("aeration_type", "air_stone"),
                1 if data.get("chiller_installed") else 0,
                now,
                now,
            ),
        )
        conn.commit()
        res_id = int(cur.lastrowid)
    systems = list_hydro_systems(user_id)
    for sys_item in systems:
        for r in sys_item["reservoirs"]:
            if r["id"] == res_id:
                return r
    raise RuntimeError("Created reservoir could not be reloaded.")


# ---------- Nutrient Recipes (Versioned) & Reservoir Events ----------

def list_hydro_recipes(user_id: int) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT * FROM hydro_nutrient_recipes
            WHERE user_id = ?
            ORDER BY recipe_code COLLATE NOCASE, version DESC
            """,
            (user_id,),
        ).fetchall()
        out = []
        for row in rows:
            item = dict(row)
            item["is_active"] = bool(item["is_active"])
            try:
                item["composition"] = json.loads(item.pop("composition_json") or "{}")
            except Exception:
                item["composition"] = {}
            out.append(item)
        return out


def create_hydro_recipe(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    """Create a nutrient recipe or auto-increment its version when recipe_code already exists."""
    now = utc_now_iso()
    code = data["recipe_code"].strip()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        latest = conn.execute(
            """
            SELECT id, version FROM hydro_nutrient_recipes
            WHERE user_id = ? AND lower(recipe_code) = lower(?)
            ORDER BY version DESC LIMIT 1
            """,
            (user_id, code),
        ).fetchone()
        next_version = int(latest["version"]) + 1 if latest else 1
        parent_id = int(latest["id"]) if latest else None
        if latest:
            conn.execute(
                "UPDATE hydro_nutrient_recipes SET is_active = 0 WHERE user_id = ? AND lower(recipe_code) = lower(?)",
                (user_id, code),
            )
        cur = conn.execute(
            """
            INSERT INTO hydro_nutrient_recipes (
                user_id, recipe_code, version, parent_recipe_id, name, crop_id, growth_stage,
                target_ph_min, target_ph_max, target_ec_min_ms_cm, target_ec_max_ms_cm,
                part_a_ml_per_100l, part_b_ml_per_100l, micro_ml_per_100l,
                composition_json, notes, is_active, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
            """,
            (
                user_id,
                code,
                next_version,
                parent_id,
                data["name"].strip(),
                data.get("crop_id"),
                data["growth_stage"],
                data["target_ph_min"],
                data["target_ph_max"],
                data["target_ec_min_ms_cm"],
                data["target_ec_max_ms_cm"],
                data["part_a_ml_per_100l"],
                data["part_b_ml_per_100l"],
                data["micro_ml_per_100l"],
                json.dumps(data.get("composition") or {}),
                data.get("notes", "").strip(),
                now,
            ),
        )
        conn.commit()
        rec_id = int(cur.lastrowid)
    return next(r for r in list_hydro_recipes(user_id) if r["id"] == rec_id)


def create_hydro_reservoir_event(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    performed_at = data.get("performed_at") or now
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        res = conn.execute(
            "SELECT id, system_id, capacity_liters, current_volume_liters FROM hydro_reservoirs WHERE id = ? AND user_id = ?",
            (data["reservoir_id"], user_id),
        ).fetchone()
        if res is None:
            raise ValueError("Reservoir not found for this account.")

        cycle_id = data.get("cycle_id")
        if cycle_id is not None:
            cyc = conn.execute(
                "SELECT id FROM hydro_crop_cycles WHERE id = ? AND user_id = ?",
                (cycle_id, user_id),
            ).fetchone()
            if cyc is None:
                raise ValueError("Hydroponic crop cycle not found for this account.")

        recipe_id = data.get("recipe_id")
        if recipe_id is not None:
            rec = conn.execute(
                "SELECT id FROM hydro_nutrient_recipes WHERE id = ? AND user_id = ?",
                (recipe_id, user_id),
            ).fetchone()
            if rec is None:
                raise ValueError("Nutrient recipe not found for this account.")

        cur = conn.execute(
            """
            INSERT INTO hydro_reservoir_events (
                user_id, reservoir_id, cycle_id, recipe_id, event_type,
                volume_liters, part_a_ml, part_b_ml, micro_ml, ph_adjuster_ml,
                ph_before, ph_after, ec_before_ms_cm, ec_after_ms_cm,
                notes, performed_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                data["reservoir_id"],
                cycle_id,
                recipe_id,
                data["event_type"],
                data.get("volume_liters"),
                data.get("part_a_ml", 0.0),
                data.get("part_b_ml", 0.0),
                data.get("micro_ml", 0.0),
                data.get("ph_adjuster_ml", 0.0),
                data.get("ph_before"),
                data.get("ph_after"),
                data.get("ec_before_ms_cm"),
                data.get("ec_after_ms_cm"),
                data.get("notes", "").strip(),
                performed_at,
                now,
            ),
        )
        # Update reservoir volume on refill/top_up
        vol = data.get("volume_liters")
        if vol is not None:
            cap = float(res["capacity_liters"])
            if data["event_type"] in ("full_refill", "water_change"):
                new_vol = min(cap, float(vol))
                conn.execute(
                    "UPDATE hydro_reservoirs SET current_volume_liters = ?, updated_at = ? WHERE id = ?",
                    (new_vol, now, res["id"]),
                )
            elif data["event_type"] == "top_up":
                base_vol = float(res["current_volume_liters"] or 0.0)
                new_vol = min(cap, base_vol + float(vol))
                conn.execute(
                    "UPDATE hydro_reservoirs SET current_volume_liters = ?, updated_at = ? WHERE id = ?",
                    (new_vol, now, res["id"]),
                )
        conn.commit()
        ev_id = int(cur.lastrowid)
    events = list_hydro_reservoir_events(user_id, reservoir_id=data["reservoir_id"], limit=50)
    return next(e for e in events if e["id"] == ev_id)


def list_hydro_reservoir_events(
    user_id: int,
    *,
    reservoir_id: Optional[int] = None,
    cycle_id: Optional[int] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[Dict[str, Any]]:
    where = ["e.user_id = ?"]
    params: List[Any] = [user_id]
    if reservoir_id is not None:
        where.append("e.reservoir_id = ?")
        params.append(reservoir_id)
    if cycle_id is not None:
        where.append("e.cycle_id = ?")
        params.append(cycle_id)
    params.extend([limit, offset])
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT e.*, r.name AS reservoir_name,
                   rec.name AS recipe_name, rec.version AS recipe_version
            FROM hydro_reservoir_events e
            JOIN hydro_reservoirs r ON r.id = e.reservoir_id
            LEFT JOIN hydro_nutrient_recipes rec ON rec.id = e.recipe_id
            WHERE {' AND '.join(where)}
            ORDER BY e.performed_at DESC, e.id DESC
            LIMIT ? OFFSET ?
            """,
            params,
        ).fetchall()
        return [dict(r) for r in rows]


# ---------- Crop Cycles ----------

def list_hydro_cycles(
    user_id: int,
    *,
    system_id: Optional[int] = None,
    status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[Dict[str, Any]]:
    where = ["c.user_id = ?"]
    params: List[Any] = [user_id]
    if system_id is not None:
        where.append("c.system_id = ?")
        params.append(system_id)
    if status is not None:
        where.append("c.status = ?")
        params.append(status)
    params.extend([limit, offset])

    now = utc_now()
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT c.*,
                   s.name AS system_name, s.system_type,
                   r.name AS reservoir_name,
                   rec.name AS recipe_name, rec.version AS recipe_version
            FROM hydro_crop_cycles c
            JOIN hydro_systems s ON s.id = c.system_id
            LEFT JOIN hydro_reservoirs r ON r.id = c.reservoir_id
            LEFT JOIN hydro_nutrient_recipes rec ON rec.id = c.recipe_id
            WHERE {' AND '.join(where)}
            ORDER BY c.created_at DESC, c.id DESC
            LIMIT ? OFFSET ?
            """,
            params,
        ).fetchall()
        if not rows:
            return []
        cycle_ids = [int(r["id"]) for r in rows]
        placeholders = ",".join("?" for _ in cycle_ids)
        harvest_agg = {
            int(r["cycle_id"]): dict(r)
            for r in conn.execute(
                f"""
                SELECT cycle_id,
                       COALESCE(SUM(total_yield_kg), 0.0) AS total_harvested_kg,
                       COALESCE(SUM(marketable_yield_kg), 0.0) AS total_marketable_kg,
                       COALESCE(SUM(marketable_yield_kg * sale_price_per_kg_bdt), 0.0) AS total_revenue_bdt
                FROM hydro_harvest_batches
                WHERE user_id = ? AND cycle_id IN ({placeholders})
                GROUP BY cycle_id
                """,
                [user_id, *cycle_ids],
            ).fetchall()
        }
        cost_agg = {
            int(r["cycle_id"]): float(r["total_cost_bdt"] or 0.0)
            for r in conn.execute(
                f"""
                SELECT cycle_id, COALESCE(SUM(amount_bdt), 0.0) AS total_cost_bdt
                FROM hydro_cost_entries
                WHERE user_id = ? AND cycle_id IN ({placeholders})
                GROUP BY cycle_id
                """,
                [user_id, *cycle_ids],
            ).fetchall()
        }

        out = []
        for row in rows:
            d = dict(row)
            cid = int(d["id"])
            crop = CROP_CATALOG.get(d["crop_id"])
            d["crop_name_en"] = crop.name_en if crop else d["crop_id"]
            d["crop_name_bn"] = crop.name_bn if crop else d["crop_id"]
            t_dt = parse_stored_timestamp(d["transplant_date"])
            d["days_since_transplant"] = max(0, (now - t_dt).days) if t_dt else 0
            h = harvest_agg.get(cid, {})
            d["total_harvested_kg"] = round(float(h.get("total_harvested_kg") or 0.0), 2)
            d["total_marketable_kg"] = round(float(h.get("total_marketable_kg") or 0.0), 2)
            d["total_revenue_bdt"] = round(float(h.get("total_revenue_bdt") or 0.0), 2)
            d["total_cost_bdt"] = round(cost_agg.get(cid, 0.0), 2)
            out.append(d)
        return out


def create_hydro_cycle(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sys_row = conn.execute(
            "SELECT id, plant_site_capacity, growing_area_sqm FROM hydro_systems WHERE id = ? AND user_id = ?",
            (data["system_id"], user_id),
        ).fetchone()
        if sys_row is None:
            raise ValueError("Hydroponic system not found for this account.")

        if data.get("reservoir_id") is not None:
            res_row = conn.execute(
                "SELECT id FROM hydro_reservoirs WHERE id = ? AND system_id = ? AND user_id = ?",
                (data["reservoir_id"], data["system_id"], user_id),
            ).fetchone()
            if res_row is None:
                raise ValueError("Reservoir not found in this hydroponic system.")

        if data.get("recipe_id") is not None:
            rec_row = conn.execute(
                "SELECT id FROM hydro_nutrient_recipes WHERE id = ? AND user_id = ?",
                (data["recipe_id"], user_id),
            ).fetchone()
            if rec_row is None:
                raise ValueError("Nutrient recipe not found for this account.")

        used = conn.execute(
            """
            SELECT COALESCE(SUM(plant_count), 0) AS used_sites,
                   COALESCE(SUM(allocated_area_sqm), 0.0) AS used_area
            FROM hydro_crop_cycles
            WHERE user_id = ? AND system_id = ? AND status IN ('planned', 'active')
            """,
            (user_id, data["system_id"]),
        ).fetchone()
        if int(used["used_sites"]) + int(data["plant_count"]) > int(sys_row["plant_site_capacity"]):
            rem = max(0, int(sys_row["plant_site_capacity"]) - int(used["used_sites"]))
            raise ValueError(f"Plant count exceeds remaining system capacity ({rem} plant sites available).")
        if float(used["used_area"]) + float(data["allocated_area_sqm"]) > float(sys_row["growing_area_sqm"]) + 1e-6:
            rem_sqm = max(0.0, float(sys_row["growing_area_sqm"]) - float(used["used_area"]))
            raise ValueError(f"Allocated area exceeds remaining system area ({rem_sqm:.2f} m² available).")

        cur = conn.execute(
            """
            INSERT INTO hydro_crop_cycles (
                user_id, system_id, reservoir_id, recipe_id, crop_id, variety,
                seedling_batch_code, seeding_date, transplant_date, expected_harvest_date,
                plant_count, channel_or_bed_count, allocated_area_sqm, spacing_cm,
                growth_stage, status, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)
            """,
            (
                user_id,
                data["system_id"],
                data.get("reservoir_id"),
                data.get("recipe_id"),
                data["crop_id"],
                data.get("variety", "").strip(),
                data.get("seedling_batch_code", "").strip(),
                data.get("seeding_date"),
                data["transplant_date"],
                data.get("expected_harvest_date"),
                data["plant_count"],
                data["channel_or_bed_count"],
                data["allocated_area_sqm"],
                data.get("spacing_cm"),
                data.get("growth_stage", "seedling"),
                data.get("notes", "").strip(),
                now,
                now,
            ),
        )
        conn.commit()
        cycle_id = int(cur.lastrowid)
    return next(c for c in list_hydro_cycles(user_id, limit=200) if c["id"] == cycle_id)


def update_hydro_cycle(user_id: int, cycle_id: int, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    now = utc_now_iso()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT * FROM hydro_crop_cycles WHERE id = ? AND user_id = ?",
            (cycle_id, user_id),
        ).fetchone()
        if row is None:
            return None

        if updates.get("reservoir_id") is not None:
            res = conn.execute(
                "SELECT id FROM hydro_reservoirs WHERE id = ? AND system_id = ? AND user_id = ?",
                (updates["reservoir_id"], row["system_id"], user_id),
            ).fetchone()
            if res is None:
                raise ValueError("Reservoir not found in this hydroponic system.")
        if updates.get("recipe_id") is not None:
            rec = conn.execute(
                "SELECT id FROM hydro_nutrient_recipes WHERE id = ? AND user_id = ?",
                (updates["recipe_id"], user_id),
            ).fetchone()
            if rec is None:
                raise ValueError("Nutrient recipe not found for this account.")

        fields = []
        vals: List[Any] = []
        for col in ("growth_stage", "status", "recipe_id", "reservoir_id", "expected_harvest_date", "notes"):
            if col in updates and updates[col] is not None:
                fields.append(f"{col} = ?")
                vals.append(updates[col])
        if fields:
            fields.append("updated_at = ?")
            vals.extend([now, cycle_id, user_id])
            conn.execute(
                f"UPDATE hydro_crop_cycles SET {', '.join(fields)} WHERE id = ? AND user_id = ?",
                vals,
            )
            conn.commit()
    return next((c for c in list_hydro_cycles(user_id, limit=200) if c["id"] == cycle_id), None)


# ---------- Hydro Sensors & Water Quality Readings ----------

def create_hydro_sensor(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    device_uid = f"hydro_{secrets.token_urlsafe(14)}"
    api_key = secrets.token_urlsafe(32)
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sys_row = conn.execute(
            "SELECT id FROM hydro_systems WHERE id = ? AND user_id = ?",
            (data["system_id"], user_id),
        ).fetchone()
        if sys_row is None:
            raise ValueError("Hydroponic system not found for this account.")
        if data.get("reservoir_id") is not None:
            res_row = conn.execute(
                "SELECT id FROM hydro_reservoirs WHERE id = ? AND system_id = ? AND user_id = ?",
                (data["reservoir_id"], data["system_id"], user_id),
            ).fetchone()
            if res_row is None:
                raise ValueError("Reservoir not found in this hydroponic system.")
        cur = conn.execute(
            """
            INSERT INTO hydro_sensors (
                device_uid, user_id, system_id, reservoir_id, api_key_hash,
                name, sensor_kind, unit_map_json, calibration_date,
                calibration_meta_json, freshness_window_minutes, is_active, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
            """,
            (
                device_uid,
                user_id,
                data["system_id"],
                data.get("reservoir_id"),
                hashlib.sha256(api_key.encode("utf-8")).hexdigest(),
                data["name"].strip(),
                data["sensor_kind"],
                json.dumps(data.get("unit_map") or {}),
                data.get("calibration_date"),
                json.dumps(data.get("calibration_meta") or {}),
                data.get("freshness_window_minutes", 30),
                now,
                now,
            ),
        )
        conn.commit()
        sensor_id = int(cur.lastrowid)
    sensor = next(s for s in list_hydro_sensors(user_id) if s["id"] == sensor_id)
    return {**sensor, "api_key": api_key}


def list_hydro_sensors(
    user_id: int, *, system_id: Optional[int] = None
) -> List[Dict[str, Any]]:
    now = utc_now()
    where = ["hs.user_id = ?"]
    params: List[Any] = [user_id]
    if system_id is not None:
        where.append("hs.system_id = ?")
        params.append(system_id)
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT hs.*,
                   sys.name AS system_name,
                   res.name AS reservoir_name,
                   lr.received_at AS latest_reading_at,
                   lr.ph AS latest_ph,
                   lr.ec_ms_cm AS latest_ec_ms_cm,
                   lr.dissolved_oxygen_mg_l AS latest_do_mg_l,
                   lr.water_temp_c AS latest_water_temp_c,
                   lr.root_zone_temp_c AS latest_root_zone_temp_c,
                   lr.quality_status AS latest_quality_status
            FROM hydro_sensors hs
            JOIN hydro_systems sys ON sys.id = hs.system_id
            LEFT JOIN hydro_reservoirs res ON res.id = hs.reservoir_id
            LEFT JOIN hydro_sensor_readings lr ON lr.id = (
                SELECT hsr.id FROM hydro_sensor_readings hsr
                WHERE hsr.sensor_id = hs.id
                ORDER BY hsr.received_at DESC, hsr.id DESC
                LIMIT 1
            )
            WHERE {' AND '.join(where)}
            ORDER BY hs.created_at DESC, hs.id DESC
            """,
            params,
        ).fetchall()
    out = []
    for row in rows:
        item = dict(row)
        item["is_active"] = bool(item["is_active"])
        try:
            item["unit_map"] = json.loads(item.pop("unit_map_json") or "{}")
        except Exception:
            item["unit_map"] = {}
        try:
            item["calibration_meta"] = json.loads(item.pop("calibration_meta_json") or "{}")
        except Exception:
            item["calibration_meta"] = {}
        is_fresh, age_sec, conn_status = evaluate_reading_freshness(
            item["latest_reading_at"],
            is_active=item["is_active"],
            freshness_window_minutes=int(item["freshness_window_minutes"]),
            now=now,
        )
        item["reading_is_fresh"] = is_fresh
        item["reading_age_seconds"] = age_sec
        item["connection_status"] = conn_status
        out.append(item)
    return out


def update_hydro_sensor_calibration(
    user_id: int, sensor_id: int, data: Dict[str, Any]
) -> Optional[Dict[str, Any]]:
    now = utc_now_iso()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT freshness_window_minutes FROM hydro_sensors WHERE id = ? AND user_id = ? AND is_active = 1",
            (sensor_id, user_id),
        ).fetchone()
        if row is None:
            return None
        cal_date = data.get("calibration_date") or now
        window = data.get("freshness_window_minutes") or int(row["freshness_window_minutes"])
        conn.execute(
            """
            UPDATE hydro_sensors
            SET calibration_date = ?, calibration_meta_json = ?, freshness_window_minutes = ?, updated_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (cal_date, json.dumps(data.get("calibration_meta") or {}), window, now, sensor_id, user_id),
        )
        conn.commit()
    return next((s for s in list_hydro_sensors(user_id) if s["id"] == sensor_id), None)


def _insert_hydro_reading_and_evaluate(
    conn: Any,
    *,
    user_id: int,
    system_id: int,
    reservoir_id: Optional[int],
    sensor_id: Optional[int],
    cycle_id: Optional[int],
    data: Dict[str, Any],
) -> Dict[str, Any]:
    received_at = utc_now_iso()
    measured_at = data.get("measured_at") or received_at
    reservoir_row = None
    if reservoir_id is not None:
        r = conn.execute(
            "SELECT * FROM hydro_reservoirs WHERE id = ? AND system_id = ? AND user_id = ?",
            (reservoir_id, system_id, user_id),
        ).fetchone()
        if r is None:
            raise ValueError("Reservoir not found in this hydroponic system.")
        reservoir_row = dict(r)

    if cycle_id is not None:
        c = conn.execute(
            "SELECT id FROM hydro_crop_cycles WHERE id = ? AND system_id = ? AND user_id = ?",
            (cycle_id, system_id, user_id),
        ).fetchone()
        if c is None:
            raise ValueError("Hydroponic crop cycle not found in this system.")

    cur = conn.execute(
        """
        INSERT INTO hydro_sensor_readings (
            user_id, system_id, reservoir_id, sensor_id, cycle_id, source,
            ph, ec_ms_cm, tds_ppm, dissolved_oxygen_mg_l, water_temp_c,
            root_zone_temp_c, water_level_pct, air_temp_c, humidity_pct,
            quality_status, calibration_meta_json, measured_at, received_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            system_id,
            reservoir_id,
            sensor_id,
            cycle_id,
            data.get("source", "manual"),
            data.get("ph"),
            data.get("ec_ms_cm"),
            data.get("tds_ppm"),
            data.get("dissolved_oxygen_mg_l"),
            data.get("water_temp_c"),
            data.get("root_zone_temp_c"),
            data.get("water_level_pct"),
            data.get("air_temp_c"),
            data.get("humidity_pct"),
            data.get("quality_status", "valid"),
            json.dumps(data.get("calibration_meta") or {}),
            measured_at,
            received_at,
        ),
    )
    reading_id = int(cur.lastrowid)

    # Evaluate automatic threshold alerts against reservoir target ranges
    alert_specs = evaluate_water_quality_alerts(data, reservoir_row)
    triggered_alerts: List[Dict[str, Any]] = []
    for spec in alert_specs:
        a_cur = conn.execute(
            """
            INSERT INTO hydro_observations_alerts (
                user_id, system_id, reservoir_id, cycle_id, category, severity,
                status, title, details, action_taken, is_auto_generated,
                detected_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, '', 1, ?, ?)
            """,
            (
                user_id,
                system_id,
                reservoir_id,
                cycle_id,
                spec["category"],
                spec["severity"],
                spec["title"],
                spec["details"],
                measured_at,
                received_at,
            ),
        )
        triggered_alerts.append({"id": int(a_cur.lastrowid), **spec})

    row = conn.execute(
        "SELECT * FROM hydro_sensor_readings WHERE id = ?", (reading_id,)
    ).fetchone()
    out = dict(row)
    out["calibration_meta"] = json.loads(out.pop("calibration_meta_json") or "{}")
    out["triggered_alerts"] = triggered_alerts
    return out


def record_hydro_reading_authenticated(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sensor_id = data.get("sensor_id")
        system_id = data.get("system_id")
        reservoir_id = data.get("reservoir_id")

        if sensor_id is not None:
            s = conn.execute(
                "SELECT id, system_id, reservoir_id FROM hydro_sensors WHERE id = ? AND user_id = ?",
                (sensor_id, user_id),
            ).fetchone()
            if s is None:
                raise ValueError("Hydroponic sensor not found for this account.")
            system_id = int(s["system_id"])
            if reservoir_id is None:
                reservoir_id = s["reservoir_id"]
        if system_id is None:
            raise ValueError("system_id or sensor_id must be provided.")
        sys_row = conn.execute(
            "SELECT id FROM hydro_systems WHERE id = ? AND user_id = ?",
            (system_id, user_id),
        ).fetchone()
        if sys_row is None:
            raise ValueError("Hydroponic system not found for this account.")

        out = _insert_hydro_reading_and_evaluate(
            conn,
            user_id=user_id,
            system_id=system_id,
            reservoir_id=reservoir_id,
            sensor_id=sensor_id,
            cycle_id=data.get("cycle_id"),
            data=data,
        )
        conn.commit()
    for alert in out.get("triggered_alerts", []):
        _push_hydro_alert_live(user_id, alert)
    return out


def record_hydro_reading_iot(
    device_uid: str, api_key: str, data: Dict[str, Any]
) -> Optional[Dict[str, Any]]:
    provided_hash = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sensor = conn.execute(
            """
            SELECT id, user_id, system_id, reservoir_id, api_key_hash, calibration_date
            FROM hydro_sensors
            WHERE device_uid = ? AND is_active = 1
            """,
            (device_uid,),
        ).fetchone()
        if sensor is None or not hmac.compare_digest(provided_hash, sensor["api_key_hash"]):
            return None
        payload = dict(data)
        payload["source"] = payload.get("source") or "iot_device"
        if payload.get("quality_status") == "valid" and not sensor["calibration_date"]:
            payload["quality_status"] = "uncalibrated"
        out = _insert_hydro_reading_and_evaluate(
            conn,
            user_id=int(sensor["user_id"]),
            system_id=int(sensor["system_id"]),
            reservoir_id=sensor["reservoir_id"],
            sensor_id=int(sensor["id"]),
            cycle_id=payload.get("cycle_id"),
            data=payload,
        )
        conn.commit()
        owner_id = int(sensor["user_id"])
    for alert in out.get("triggered_alerts", []):
        _push_hydro_alert_live(owner_id, alert)
    return out


def list_hydro_readings(
    user_id: int,
    *,
    system_id: Optional[int] = None,
    reservoir_id: Optional[int] = None,
    sensor_id: Optional[int] = None,
    from_ts: Optional[str] = None,
    to_ts: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> Tuple[List[Dict[str, Any]], int]:
    where = ["user_id = ?"]
    params: List[Any] = [user_id]
    if system_id is not None:
        where.append("system_id = ?")
        params.append(system_id)
    if reservoir_id is not None:
        where.append("reservoir_id = ?")
        params.append(reservoir_id)
    if sensor_id is not None:
        where.append("sensor_id = ?")
        params.append(sensor_id)
    if from_ts:
        where.append("measured_at >= ?")
        params.append(normalize_iso_timestamp(from_ts, allow_date_only=True))
    if to_ts:
        where.append("measured_at <= ?")
        params.append(normalize_iso_timestamp(to_ts, allow_date_only=True))
    where_sql = " AND ".join(where)
    with get_connection() as conn:
        total = int(
            conn.execute(
                f"SELECT COUNT(*) FROM hydro_sensor_readings WHERE {where_sql}",
                params,
            ).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT * FROM hydro_sensor_readings
            WHERE {where_sql}
            ORDER BY measured_at DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
    items = []
    for row in rows:
        item = dict(row)
        item["calibration_meta"] = json.loads(item.pop("calibration_meta_json") or "{}")
        item["triggered_alerts"] = []
        items.append(item)
    return items, total


# ---------- Harvest Batches ----------

def create_hydro_harvest(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    harvested_at = data.get("harvested_at") or now
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        cyc = conn.execute(
            "SELECT id FROM hydro_crop_cycles WHERE id = ? AND user_id = ?",
            (data["cycle_id"], user_id),
        ).fetchone()
        if cyc is None:
            raise ValueError("Hydroponic crop cycle not found for this account.")
        cur = conn.execute(
            """
            INSERT INTO hydro_harvest_batches (
                user_id, cycle_id, batch_code, harvested_at,
                total_yield_kg, marketable_yield_kg, grade_a_kg, grade_b_kg,
                rejected_kg, reject_reason, sale_price_per_kg_bdt, buyer_channel,
                notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                data["cycle_id"],
                data.get("batch_code", "").strip() or f"HB-{data['cycle_id']}-{int(utc_now().timestamp()) % 10000}",
                harvested_at,
                data["total_yield_kg"],
                data["marketable_yield_kg"],
                data.get("grade_a_kg", 0.0),
                data.get("grade_b_kg", 0.0),
                data.get("rejected_kg", 0.0),
                data.get("reject_reason", "").strip(),
                data.get("sale_price_per_kg_bdt", 0.0),
                data.get("buyer_channel", "").strip(),
                data.get("notes", "").strip(),
                now,
            ),
        )
        conn.commit()
        hid = int(cur.lastrowid)
    return next(h for h in list_hydro_harvests(user_id, cycle_id=data["cycle_id"]) if h["id"] == hid)


def list_hydro_harvests(
    user_id: int, *, cycle_id: Optional[int] = None, limit: int = 50, offset: int = 0
) -> List[Dict[str, Any]]:
    where = ["user_id = ?"]
    params: List[Any] = [user_id]
    if cycle_id is not None:
        where.append("cycle_id = ?")
        params.append(cycle_id)
    params.extend([limit, offset])
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT * FROM hydro_harvest_batches
            WHERE {' AND '.join(where)}
            ORDER BY harvested_at DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            params,
        ).fetchall()
    out = []
    for row in rows:
        item = dict(row)
        total_kg = float(item["total_yield_kg"])
        mkt_kg = float(item["marketable_yield_kg"])
        price = float(item["sale_price_per_kg_bdt"])
        item["revenue_bdt"] = round(mkt_kg * price, 2)
        item["marketable_pct"] = round((mkt_kg / total_kg) * 100.0, 1) if total_kg > 0 else 0.0
        out.append(item)
    return out


# ---------- Observations & Alerts ----------

def create_hydro_alert(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    detected_at = data.get("detected_at") or now
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sys_row = conn.execute(
            "SELECT id FROM hydro_systems WHERE id = ? AND user_id = ?",
            (data["system_id"], user_id),
        ).fetchone()
        if sys_row is None:
            raise ValueError("Hydroponic system not found for this account.")
        if data.get("reservoir_id") is not None:
            r = conn.execute(
                "SELECT id FROM hydro_reservoirs WHERE id = ? AND system_id = ? AND user_id = ?",
                (data["reservoir_id"], data["system_id"], user_id),
            ).fetchone()
            if r is None:
                raise ValueError("Reservoir not found in this hydroponic system.")
        if data.get("cycle_id") is not None:
            c = conn.execute(
                "SELECT id FROM hydro_crop_cycles WHERE id = ? AND system_id = ? AND user_id = ?",
                (data["cycle_id"], data["system_id"], user_id),
            ).fetchone()
            if c is None:
                raise ValueError("Hydroponic crop cycle not found in this system.")
        cur = conn.execute(
            """
            INSERT INTO hydro_observations_alerts (
                user_id, system_id, reservoir_id, cycle_id, category, severity,
                status, title, details, action_taken, is_auto_generated,
                detected_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, 0, ?, ?)
            """,
            (
                user_id,
                data["system_id"],
                data.get("reservoir_id"),
                data.get("cycle_id"),
                data["category"],
                data.get("severity", "warning"),
                data["title"].strip(),
                data.get("details", "").strip(),
                data.get("action_taken", "").strip(),
                detected_at,
                now,
            ),
        )
        conn.commit()
        aid = int(cur.lastrowid)
    created = next(a for a in list_hydro_alerts(user_id, limit=100) if a["id"] == aid)
    _push_hydro_alert_live(user_id, created)
    return created


def list_hydro_alerts(
    user_id: int,
    *,
    system_id: Optional[int] = None,
    status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[Dict[str, Any]]:
    where = ["a.user_id = ?"]
    params: List[Any] = [user_id]
    if system_id is not None:
        where.append("a.system_id = ?")
        params.append(system_id)
    if status is not None:
        where.append("a.status = ?")
        params.append(status)
    params.extend([limit, offset])
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT a.*, s.name AS system_name
            FROM hydro_observations_alerts a
            JOIN hydro_systems s ON s.id = a.system_id
            WHERE {' AND '.join(where)}
            ORDER BY CASE a.status WHEN 'open' THEN 0 WHEN 'acknowledged' THEN 1 ELSE 2 END,
                     a.detected_at DESC, a.id DESC
            LIMIT ? OFFSET ?
            """,
            params,
        ).fetchall()
    out = []
    for row in rows:
        item = dict(row)
        item["is_auto_generated"] = bool(item["is_auto_generated"])
        out.append(item)
    return out


def update_hydro_alert_status(
    user_id: int, alert_id: int, status: str, action_taken: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    now = utc_now_iso()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, action_taken FROM hydro_observations_alerts WHERE id = ? AND user_id = ?",
            (alert_id, user_id),
        ).fetchone()
        if row is None:
            return None
        resolved_at = now if status == "resolved" else None
        eff_action = action_taken.strip() if action_taken is not None else row["action_taken"]
        conn.execute(
            """
            UPDATE hydro_observations_alerts
            SET status = ?, action_taken = ?, resolved_at = ?
            WHERE id = ? AND user_id = ?
            """,
            (status, eff_action, resolved_at, alert_id, user_id),
        )
        conn.commit()
    return next((a for a in list_hydro_alerts(user_id, limit=200) if a["id"] == alert_id), None)


# ---------- Costs & Profitability ----------

def create_hydro_cost(user_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
    now = utc_now_iso()
    incurred_at = data.get("incurred_at") or now
    with get_connection() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sys_row = conn.execute(
            "SELECT id FROM hydro_systems WHERE id = ? AND user_id = ?",
            (data["system_id"], user_id),
        ).fetchone()
        if sys_row is None:
            raise ValueError("Hydroponic system not found for this account.")
        if data.get("cycle_id") is not None:
            c = conn.execute(
                "SELECT id FROM hydro_crop_cycles WHERE id = ? AND system_id = ? AND user_id = ?",
                (data["cycle_id"], data["system_id"], user_id),
            ).fetchone()
            if c is None:
                raise ValueError("Hydroponic crop cycle not found in this system.")
        cur = conn.execute(
            """
            INSERT INTO hydro_cost_entries (
                user_id, system_id, cycle_id, category, amount_bdt,
                quantity, unit, notes, incurred_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                data["system_id"],
                data.get("cycle_id"),
                data["category"],
                data["amount_bdt"],
                data.get("quantity"),
                data.get("unit", "").strip(),
                data.get("notes", "").strip(),
                incurred_at,
                now,
            ),
        )
        conn.commit()
        cid = int(cur.lastrowid)
        row = conn.execute("SELECT * FROM hydro_cost_entries WHERE id = ?", (cid,)).fetchone()
        return dict(row)


def list_hydro_costs(
    user_id: int,
    *,
    system_id: Optional[int] = None,
    cycle_id: Optional[int] = None,
    limit: int = 100,
    offset: int = 0,
) -> List[Dict[str, Any]]:
    where = ["user_id = ?"]
    params: List[Any] = [user_id]
    if system_id is not None:
        where.append("system_id = ?")
        params.append(system_id)
    if cycle_id is not None:
        where.append("cycle_id = ?")
        params.append(cycle_id)
    params.extend([limit, offset])
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT * FROM hydro_cost_entries
            WHERE {' AND '.join(where)}
            ORDER BY incurred_at DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            params,
        ).fetchall()
        return [dict(r) for r in rows]


def get_hydro_cycle_profitability(user_id: int, cycle_id: int) -> Optional[Dict[str, Any]]:
    cycles = list_hydro_cycles(user_id, limit=500)
    cycle = next((c for c in cycles if c["id"] == cycle_id), None)
    if cycle is None:
        return None
    harvests = list_hydro_harvests(user_id, cycle_id=cycle_id, limit=500)
    costs = list_hydro_costs(user_id, cycle_id=cycle_id, limit=500)
    return compute_cycle_profitability(cycle, harvests, costs)
