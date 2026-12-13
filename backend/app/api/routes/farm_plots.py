"""Farmer-managed land plots."""

from __future__ import annotations

import sqlite3
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status

from app.db.database import (
    create_farm_plot,
    list_farm_plots,
    replace_farm_plot_sections,
    set_default_farm_plot,
)
from app.schemas.farm_plots import FarmPlotCreate, FarmPlotSectionsUpdate, FarmPlotView
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/v1/plots", tags=["Farm Plots"])


@router.get("", response_model=List[FarmPlotView])
def get_plots(current_user: dict = Depends(get_current_user)) -> List[dict]:
    return list_farm_plots(current_user["id"])


@router.post("", response_model=FarmPlotView, status_code=status.HTTP_201_CREATED)
def add_plot(
    payload: FarmPlotCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return create_farm_plot(
            user_id=current_user["id"],
            name=payload.name,
            area=payload.area,
            area_unit=payload.area_unit,
            location_name=payload.location_name,
            sections=[section.model_dump() for section in payload.sections],
            bigha_standard=payload.bigha_standard,
            custom_bigha_sqm=payload.custom_bigha_sqm,
            production_method=payload.production_method,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A plot with this name already exists in your farm.",
        ) from exc


@router.put("/{plot_id}/default", response_model=FarmPlotView)
def choose_default_plot(
    plot_id: int,
    current_user: dict = Depends(get_current_user),
) -> dict:
    plot = set_default_farm_plot(current_user["id"], plot_id)
    if plot is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farm plot not found for this account.",
        )
    return plot


@router.put("/{plot_id}/sections", response_model=FarmPlotView)
def update_plot_sections(
    plot_id: int,
    payload: FarmPlotSectionsUpdate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return replace_farm_plot_sections(
            user_id=current_user["id"],
            plot_id=plot_id,
            sections=[section.model_dump() for section in payload.sections],
        )
    except ValueError as exc:
        msg = str(exc)
        code = status.HTTP_404_NOT_FOUND if "not found" in msg.lower() else status.HTTP_409_CONFLICT
        raise HTTPException(status_code=code, detail=msg) from exc
