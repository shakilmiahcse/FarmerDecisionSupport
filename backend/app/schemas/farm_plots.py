"""Request and response models for farmer-managed land plots."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.models import AreaUnit


class FarmPlotCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=100)
    area: float = Field(..., gt=0.0, le=10000.0, allow_inf_nan=False)
    area_unit: AreaUnit = "bigha"
    location_name: str = Field("", max_length=140)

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
