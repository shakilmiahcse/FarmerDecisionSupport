"""In-memory per-user WebSocket notification hub for live VPS push alerts."""

from __future__ import annotations

import asyncio
from collections import defaultdict
from datetime import datetime, timezone
from threading import Lock
from typing import Any, Dict, Set

from fastapi import WebSocket


class NotificationHub:
    """Tracks live WebSocket connections per authenticated user_id."""

    def __init__(self) -> None:
        self._connections: Dict[int, Set[WebSocket]] = defaultdict(set)
        self._lock = Lock()
        self._loop: asyncio.AbstractEventLoop | None = None

    def bind_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    async def connect(self, user_id: int, websocket: WebSocket) -> None:
        self._loop = asyncio.get_running_loop()
        await websocket.accept()
        with self._lock:
            self._connections[user_id].add(websocket)
        await websocket.send_json(
            {
                "type": "connected",
                "user_id": user_id,
                "ts": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            }
        )

    def disconnect(self, user_id: int, websocket: WebSocket) -> None:
        with self._lock:
            sockets = self._connections.get(user_id)
            if sockets and websocket in sockets:
                sockets.discard(websocket)
            if sockets is not None and len(sockets) == 0:
                self._connections.pop(user_id, None)

    def active_count(self, user_id: int) -> int:
        with self._lock:
            return len(self._connections.get(user_id, ()))

    async def publish_to_user(self, user_id: int, event: Dict[str, Any]) -> int:
        with self._lock:
            targets = list(self._connections.get(user_id, ()))
        if not targets:
            return 0
        delivered = 0
        dead: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_json(event)
                delivered += 1
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(user_id, ws)
        return delivered

    def publish_to_user_sync(self, user_id: int, event: Dict[str, Any]) -> int:
        """Safe bridge for synchronous FastAPI route handlers (e.g. IoT ingestion)."""
        loop = self._loop
        if loop is None or loop.is_closed():
            return 0
        if self.active_count(user_id) == 0:
            return 0
        try:
            future = asyncio.run_coroutine_threadsafe(
                self.publish_to_user(user_id, event),
                loop,
            )
            return int(future.result(timeout=2.0))
        except Exception:
            return 0


notification_hub = NotificationHub()
