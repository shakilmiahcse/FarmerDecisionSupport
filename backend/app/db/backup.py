"""Safe SQLite Online Backup utility for AgriPulse DSS."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
import sqlite3
from typing import Dict, Any


def create_sqlite_backup(
    source_db: Path,
    backup_dir: Path | None = None,
    label: str = "pre_migration",
) -> Dict[str, Any]:
    """Create a consistent backup using SQLite's online backup API and verify integrity."""
    source_path = Path(source_db).resolve()
    if not source_path.exists():
        raise FileNotFoundError(f"Database file not found: {source_path}")

    target_dir = Path(backup_dir).resolve() if backup_dir else source_path.parent / "backups"
    target_dir.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    safe_label = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in label).strip("_") or "backup"
    backup_path = target_dir / f"{source_path.stem}_{safe_label}_{timestamp}{source_path.suffix}"

    src_conn = sqlite3.connect(f"file:{source_path.as_posix()}?mode=ro", uri=True)
    dst_conn = sqlite3.connect(str(backup_path))
    try:
        src_conn.backup(dst_conn)
        integrity = dst_conn.execute("PRAGMA integrity_check;").fetchall()
        integrity_ok = len(integrity) == 1 and integrity[0][0] == "ok"
        if not integrity_ok:
            raise RuntimeError(f"Backup integrity check failed: {integrity}")
        tables = [
            row[0]
            for row in dst_conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()
        ]
        row_counts = {
            tbl: int(dst_conn.execute(f'SELECT COUNT(*) FROM "{tbl}"').fetchone()[0])
            for tbl in tables
        }
    finally:
        dst_conn.close()
        src_conn.close()

    return {
        "source_path": str(source_path),
        "backup_path": str(backup_path),
        "size_bytes": backup_path.stat().st_size,
        "integrity_check": "ok",
        "row_counts": row_counts,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


if __name__ == "__main__":
    import json
    import sys

    default_db = Path(__file__).resolve().parents[2] / "data" / "agripulse.db"
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else default_db
    lbl = sys.argv[2] if len(sys.argv) > 2 else "pre_migration"
    result = create_sqlite_backup(src, label=lbl)
    print(json.dumps(result, indent=2, ensure_ascii=False))
