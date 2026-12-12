"""Farmer sensor management and API-key authenticated sensor ingestion."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.db.database import (
    create_soil_sensor,
    deactivate_soil_sensor,
    list_soil_sensors,
    record_soil_sensor_reading,
    update_soil_sensor_calibration,
)
from app.schemas.soil_sensors import (
    SoilSensorCalibration,
    SoilSensorCreate,
    SoilSensorCreated,
    SoilSensorReadingAccepted,
    SoilSensorReadingCreate,
    SoilSensorView,
)
from app.services.auth_service import get_current_user

management_router = APIRouter(prefix="/api/v1/sensors", tags=["Soil Sensors"])
iot_router = APIRouter(prefix="/api/v1/iot", tags=["Sensor Ingestion"])


@management_router.get("", response_model=List[SoilSensorView])
def get_sensors(current_user: dict = Depends(get_current_user)) -> List[dict]:
    return list_soil_sensors(current_user["id"])


@management_router.post("", response_model=SoilSensorCreated, status_code=status.HTTP_201_CREATED)
def add_sensor(
    payload: SoilSensorCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    sensor = create_soil_sensor(
        user_id=current_user["id"],
        active_crop_id=payload.active_crop_id,
        name=payload.name,
        zone_name=payload.zone_name,
        depth_cm=payload.depth_cm,
        dry_reference_pct=payload.dry_reference_pct,
        wet_reference_pct=payload.wet_reference_pct,
    )
    if sensor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active crop allocation not found for this account.",
        )
    return sensor


@management_router.put("/{sensor_id}/calibration", response_model=SoilSensorView)
def calibrate_sensor(
    sensor_id: int,
    payload: SoilSensorCalibration,
    current_user: dict = Depends(get_current_user),
) -> dict:
    sensor = update_soil_sensor_calibration(
        user_id=current_user["id"],
        sensor_id=sensor_id,
        dry_reference_pct=payload.dry_reference_pct,
        wet_reference_pct=payload.wet_reference_pct,
    )
    if sensor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active sensor not found.")
    return sensor


@management_router.delete("/{sensor_id}", response_model=SoilSensorView)
def remove_sensor(sensor_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    if not deactivate_soil_sensor(current_user["id"], sensor_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active sensor not found.")
    return next(
        sensor for sensor in list_soil_sensors(current_user["id"]) if sensor["id"] == sensor_id
    )


@iot_router.post(
    "/soil-sensors/{device_uid}/readings",
    response_model=SoilSensorReadingAccepted,
    status_code=status.HTTP_202_ACCEPTED,
)
def receive_sensor_reading(
    device_uid: str,
    payload: SoilSensorReadingCreate,
    sensor_key: str | None = Header(default=None, alias="X-Sensor-Key"),
) -> dict:
    if not sensor_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sensor key required.")
    received_at = record_soil_sensor_reading(device_uid, sensor_key, payload.moisture_pct)
    if received_at is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or inactive sensor credentials.")
    return {"status": "accepted", "received_at": received_at}
