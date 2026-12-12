"""Request and response models for farmer-managed land plots."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.models import AreaUnit
from typing import Literal, Optional


class FarmPlotSectionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=100)
    area: float = Field(..., gt=0.0, le=10000.0, allow_inf_nan=False)
    terrain_type: Literal["high", "plain", "low", "haor"] = "plain"
    soil_type: str = Field("sandy_loam", max_length=50)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Field section name must not be blank.")
        return normalized


class FarmPlotCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=100)
    area: float = Field(..., gt=0.0, le=10000.0, allow_inf_nan=False)
    area_unit: AreaUnit = "bigha"
    location_name: str = Field("", max_length=140)
    sections: list[FarmPlotSectionCreate] = Field(default_factory=list)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Plot name must not be blank.")
        return normalized


class FarmPlotView(BaseModel):
    id: int
    name: str
    area: float
    area_unit: AreaUnit
    location_name: str
    is_default: bool
    created_at: str
    sensor_count: int
    used_area: float = 0.0
    remaining_area: float = 0.0
    utilization_pct: float = 0.0
    sections: list["FarmPlotSectionView"] = Field(default_factory=list)


class FarmPlotSectionView(BaseModel):
    id: int
    plot_id: int
    name: str
    area: float
    area_unit: AreaUnit
    terrain_type: Literal["high", "plain", "low", "haor"]
    soil_type: str
    used_area: float = 0.0
    remaining_area: float = 0.0
    utilization_pct: float = 0.0
