"""Hydroponics management & IoT telemetry ingestion API routes."""

from __future__ import annotations

import sqlite3
from typing import List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status

from app.db.hydroponics_repo import (
    create_hydro_alert,
    create_hydro_cost,
    create_hydro_cycle,
    create_hydro_harvest,
    create_hydro_recipe,
    create_hydro_reservoir,
    create_hydro_reservoir_event,
    create_hydro_sensor,
    create_hydro_system,
    get_hydro_cycle_profitability,
    list_hydro_alerts,
    list_hydro_costs,
    list_hydro_cycles,
    list_hydro_harvests,
    list_hydro_readings,
    list_hydro_recipes,
    list_hydro_reservoir_events,
    list_hydro_sensors,
    list_hydro_systems,
    record_hydro_reading_authenticated,
    record_hydro_reading_iot,
    update_hydro_alert_status,
    update_hydro_cycle,
    update_hydro_sensor_calibration,
)
from app.schemas.hydroponics import (
    HydroAlertStatusUpdate,
    HydroCostEntryCreate,
    HydroCostEntryView,
    HydroCropCycleCreate,
    HydroCropCycleUpdate,
    HydroCropCycleView,
    HydroCycleProfitability,
    HydroHarvestCreate,
    HydroHarvestView,
    HydroObservationAlertCreate,
    HydroObservationAlertView,
    HydroReadingCreate,
    HydroReadingPage,
    HydroReadingView,
    HydroRecipeCreate,
    HydroRecipeView,
    HydroReservoirCreate,
    HydroReservoirEventCreate,
    HydroReservoirEventView,
    HydroReservoirView,
    HydroSensorCalibrationUpdate,
    HydroSensorCreate,
    HydroSensorCreated,
    HydroSensorView,
    HydroSystemCreate,
    HydroSystemView,
)
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/v1/hydroponics", tags=["Hydroponic Farming"])
iot_router = APIRouter(prefix="/api/v1/iot", tags=["Sensor Ingestion"])


def _handle_value_error(exc: ValueError) -> HTTPException:
    msg = str(exc)
    code = status.HTTP_404_NOT_FOUND if "not found" in msg.lower() else status.HTTP_409_CONFLICT
    return HTTPException(status_code=code, detail=msg)


# ---------- Systems & Reservoirs ----------

@router.get("/systems", response_model=List[HydroSystemView])
def get_systems(current_user: dict = Depends(get_current_user)) -> List[dict]:
    return list_hydro_systems(current_user["id"])


@router.post("/systems", response_model=HydroSystemView, status_code=status.HTTP_201_CREATED)
def add_system(
    payload: HydroSystemCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_system(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A hydroponic system with this name already exists.",
        ) from exc


@router.post("/reservoirs", response_model=HydroReservoirView, status_code=status.HTTP_201_CREATED)
def add_reservoir(
    payload: HydroReservoirCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_reservoir(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A reservoir with this name already exists in the system.",
        ) from exc


# ---------- Nutrient Recipes (Versioned) & Reservoir Events ----------

@router.get("/recipes", response_model=List[HydroRecipeView])
def get_recipes(current_user: dict = Depends(get_current_user)) -> List[dict]:
    return list_hydro_recipes(current_user["id"])


@router.post("/recipes", response_model=HydroRecipeView, status_code=status.HTTP_201_CREATED)
def add_recipe(
    payload: HydroRecipeCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    return create_hydro_recipe(current_user["id"], payload.model_dump())


@router.get("/reservoir-events", response_model=List[HydroReservoirEventView])
def get_reservoir_events(
    reservoir_id: Optional[int] = Query(None, gt=0),
    cycle_id: Optional[int] = Query(None, gt=0),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> List[dict]:
    return list_hydro_reservoir_events(
        current_user["id"],
        reservoir_id=reservoir_id,
        cycle_id=cycle_id,
        limit=limit,
        offset=offset,
    )


@router.post("/reservoir-events", response_model=HydroReservoirEventView, status_code=status.HTTP_201_CREATED)
def add_reservoir_event(
    payload: HydroReservoirEventCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_reservoir_event(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc


# ---------- Crop Cycles ----------

@router.get("/cycles", response_model=List[HydroCropCycleView])
def get_cycles(
    system_id: Optional[int] = Query(None, gt=0),
    cycle_status: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> List[dict]:
    return list_hydro_cycles(
        current_user["id"],
        system_id=system_id,
        status=cycle_status,
        limit=limit,
        offset=offset,
    )


@router.post("/cycles", response_model=HydroCropCycleView, status_code=status.HTTP_201_CREATED)
def add_cycle(
    payload: HydroCropCycleCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_cycle(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc


@router.patch("/cycles/{cycle_id}", response_model=HydroCropCycleView)
def edit_cycle(
    cycle_id: int,
    payload: HydroCropCycleUpdate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        updated = update_hydro_cycle(current_user["id"], cycle_id, payload.model_dump(exclude_none=True))
    except ValueError as exc:
        raise _handle_value_error(exc) from exc
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hydroponic crop cycle not found.")
    return updated


@router.get("/cycles/{cycle_id}/profitability", response_model=HydroCycleProfitability)
def get_cycle_profitability(
    cycle_id: int,
    current_user: dict = Depends(get_current_user),
) -> dict:
    result = get_hydro_cycle_profitability(current_user["id"], cycle_id)
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hydroponic crop cycle not found.")
    return result


# ---------- Sensors & Water Quality Readings ----------

@router.get("/sensors", response_model=List[HydroSensorView])
def get_hydro_sensors(
    system_id: Optional[int] = Query(None, gt=0),
    current_user: dict = Depends(get_current_user),
) -> List[dict]:
    return list_hydro_sensors(current_user["id"], system_id=system_id)


@router.post("/sensors", response_model=HydroSensorCreated, status_code=status.HTTP_201_CREATED)
def add_hydro_sensor(
    payload: HydroSensorCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_sensor(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc


@router.put("/sensors/{sensor_id}/calibration", response_model=HydroSensorView)
def calibrate_hydro_sensor(
    sensor_id: int,
    payload: HydroSensorCalibrationUpdate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    updated = update_hydro_sensor_calibration(current_user["id"], sensor_id, payload.model_dump())
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active hydroponic sensor not found.")
    return updated


@router.get("/readings", response_model=HydroReadingPage)
def get_readings(
    system_id: Optional[int] = Query(None, gt=0),
    reservoir_id: Optional[int] = Query(None, gt=0),
    sensor_id: Optional[int] = Query(None, gt=0),
    from_ts: Optional[str] = Query(None),
    to_ts: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        items, total = list_hydro_readings(
            current_user["id"],
            system_id=system_id,
            reservoir_id=reservoir_id,
            sensor_id=sensor_id,
            from_ts=from_ts,
            to_ts=to_ts,
            limit=limit,
            offset=offset,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"total": total, "limit": limit, "offset": offset, "items": items}


@router.post("/readings", response_model=HydroReadingView, status_code=status.HTTP_201_CREATED)
def add_reading(
    payload: HydroReadingCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return record_hydro_reading_authenticated(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc


@iot_router.post(
    "/hydro-sensors/{device_uid}/readings",
    response_model=HydroReadingView,
    status_code=status.HTTP_202_ACCEPTED,
)
def ingest_hydro_iot_reading(
    device_uid: str,
    payload: HydroReadingCreate,
    sensor_key: str | None = Header(default=None, alias="X-Sensor-Key"),
) -> dict:
    if not sensor_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sensor key required.")
    result = record_hydro_reading_iot(device_uid, sensor_key, payload.model_dump())
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or inactive hydroponic sensor credentials.",
        )
    return result


# ---------- Harvest Batches ----------

@router.get("/harvests", response_model=List[HydroHarvestView])
def get_harvests(
    cycle_id: Optional[int] = Query(None, gt=0),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> List[dict]:
    return list_hydro_harvests(current_user["id"], cycle_id=cycle_id, limit=limit, offset=offset)


@router.post("/harvests", response_model=HydroHarvestView, status_code=status.HTTP_201_CREATED)
def add_harvest(
    payload: HydroHarvestCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_harvest(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc


# ---------- Observations & Alerts ----------

@router.get("/alerts", response_model=List[HydroObservationAlertView])
def get_alerts(
    system_id: Optional[int] = Query(None, gt=0),
    alert_status: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> List[dict]:
    return list_hydro_alerts(
        current_user["id"],
        system_id=system_id,
        status=alert_status,
        limit=limit,
        offset=offset,
    )


@router.post("/alerts", response_model=HydroObservationAlertView, status_code=status.HTTP_201_CREATED)
def add_alert(
    payload: HydroObservationAlertCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_alert(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc


@router.patch("/alerts/{alert_id}", response_model=HydroObservationAlertView)
def change_alert_status(
    alert_id: int,
    payload: HydroAlertStatusUpdate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    updated = update_hydro_alert_status(
        current_user["id"], alert_id, payload.status, payload.action_taken
    )
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert or observation not found.")
    return updated


# ---------- Cost Entries ----------

@router.get("/costs", response_model=List[HydroCostEntryView])
def get_costs(
    system_id: Optional[int] = Query(None, gt=0),
    cycle_id: Optional[int] = Query(None, gt=0),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> List[dict]:
    return list_hydro_costs(
        current_user["id"],
        system_id=system_id,
        cycle_id=cycle_id,
        limit=limit,
        offset=offset,
    )


@router.post("/costs", response_model=HydroCostEntryView, status_code=status.HTTP_201_CREATED)
def add_cost(
    payload: HydroCostEntryCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_hydro_cost(current_user["id"], payload.model_dump())
    except ValueError as exc:
        raise _handle_value_error(exc) from exc
