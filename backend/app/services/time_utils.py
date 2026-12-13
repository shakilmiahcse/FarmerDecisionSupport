"""Unified UTC ISO-8601 datetime/date parsing, validation, and freshness helpers."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Optional, Tuple


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def utc_now_iso() -> str:
    return utc_now().isoformat()


def parse_iso_datetime(value: str, *, allow_date_only: bool = False) -> datetime:
    """Parse an ISO-8601 datetime string and return a timezone-aware UTC datetime.

    If `allow_date_only` is True, `YYYY-MM-DD` strings are parsed as midnight UTC.
    Naive datetime strings (without timezone offset) are rejected unless `allow_date_only`
    matches an exact ISO date (`YYYY-MM-DD`).
    """
    raw = value.strip()
    if not raw:
        raise ValueError("Timestamp must not be blank.")

    if allow_date_only and len(raw) == 10 and raw[4] == "-" and raw[7] == "-":
        parsed_date = date.fromisoformat(raw)
        if parsed_date.isoformat() != raw:
            raise ValueError("Date must use YYYY-MM-DD format.")
        return datetime(parsed_date.year, parsed_date.month, parsed_date.day, tzinfo=timezone.utc)

    normalized = raw[:-1] + "+00:00" if raw.endswith(("Z", "z")) else raw
    parsed = datetime.fromisoformat(normalized)
    if parsed.tzinfo is None:
        raise ValueError("Timestamp must include a timezone offset (e.g. 'Z' or '+00:00').")
    return parsed.astimezone(timezone.utc)


def normalize_iso_timestamp(value: str, *, allow_date_only: bool = False) -> str:
    """Validate and canonicalize an ISO-8601 string to UTC ISO-8601 (`+00:00`)."""
    return parse_iso_datetime(value, allow_date_only=allow_date_only).isoformat()


def parse_stored_timestamp(value: Optional[str]) -> Optional[datetime]:
    """Safely parse a stored ISO timestamp or date string into a UTC-aware datetime."""
    if not value:
        return None
    raw = value.strip()
    if not raw:
        return None
    if len(raw) == 10 and raw[4] == "-" and raw[7] == "-":
        d = date.fromisoformat(raw)
        return datetime(d.year, d.month, d.day, tzinfo=timezone.utc)
    normalized = raw[:-1] + "+00:00" if raw.endswith(("Z", "z")) else raw
    dt = datetime.fromisoformat(normalized)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def parse_iso_date(value: str) -> str:
    """Validate a strict YYYY-MM-DD ISO date string."""
    raw = value.strip()
    parsed = date.fromisoformat(raw)
    if parsed.isoformat() != raw:
        raise ValueError("Date must use YYYY-MM-DD format.")
    return parsed.isoformat()


def evaluate_reading_freshness(
    latest_reading_at: Optional[str],
    *,
    is_active: bool = True,
    freshness_window_minutes: int = 30,
    offline_after_minutes: int = 180,
    now: Optional[datetime] = None,
) -> Tuple[bool, Optional[int], str]:
    """Return `(is_fresh, age_seconds, status)` where status is `fresh`, `stale`, or `offline`."""
    if not is_active:
        return False, None, "offline"
    parsed = parse_stored_timestamp(latest_reading_at)
    if parsed is None:
        return False, None, "offline"
    ref = now or utc_now()
    age_sec = int((ref - parsed).total_seconds())
    if age_sec < -300:
        # Reading far in the future is treated as stale/untrusted
        return False, age_sec, "stale"
    clamped_age = max(0, age_sec)
    if clamped_age <= freshness_window_minutes * 60:
        return True, clamped_age, "fresh"
    if clamped_age <= offline_after_minutes * 60:
        return False, clamped_age, "stale"
    return False, clamped_age, "offline"
