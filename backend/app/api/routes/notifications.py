"""Live WebSocket notification stream and push test endpoint."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect, status

from app.db.database import get_user_by_id
from app.services.auth_service import decode_access_token, get_current_user
from app.services.notification_hub import notification_hub

router = APIRouter(tags=["Live Notifications"])


@router.websocket("/api/v1/ws/notifications")
async def websocket_notifications(
    websocket: WebSocket,
    token: str = Query(..., min_length=10),
) -> None:
    try:
        claims = decode_access_token(token)
        user = get_user_by_id(int(claims["sub"]))
        if not user:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    user_id = int(user["id"])
    await notification_hub.connect(user_id, websocket)
    try:
        while True:
            msg = await websocket.receive_text()
            if msg.strip().lower() == "ping":
                await websocket.send_json(
                    {
                        "type": "pong",
                        "ts": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                    }
                )
    except WebSocketDisconnect:
        notification_hub.disconnect(user_id, websocket)
    except Exception:
        notification_hub.disconnect(user_id, websocket)


@router.post("/api/v1/notifications/test-push")
async def trigger_test_live_notification(
    current_user: dict = Depends(get_current_user),
) -> Dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    alert_payload = {
        "id": f"ws-test-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "severity": "high",
        "category": "weather",
        "titleBn": "লাইভ WebSocket সতর্কতা পরীক্ষা সফল!",
        "titleEn": "Live WebSocket Alert Test Delivered!",
        "bodyBn": "সার্ভার থেকে তাৎক্ষণিক রিয়েল-টাইম নোটিফিকেশন সংযোগ সক্রিয় রয়েছে।",
        "bodyEn": "Real-time server-to-device WebSocket notifications are active.",
        "targetPage": "weather",
        "createdAt": now_iso,
    }
    delivered = await notification_hub.publish_to_user(
        int(current_user["id"]),
        {"type": "urgent_alert", "alert": alert_payload, "ts": now_iso},
    )
    return {
        "delivered_connections": delivered,
        "alert": alert_payload,
    }
