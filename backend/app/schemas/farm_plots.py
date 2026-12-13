"""Request and response models for farmer-managed land plots."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.config import SOIL_TYPES
from app.schemas.models import AreaUnit, BighaStandard, ProductionMethod
from app.services.units import DEFAULT_NEW_BIGHA_STANDARD


class FarmPlotSectionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=100)
    area: float = Field(..., gt=0.0, le=100000.0, allow_inf_nan=False)
    terrain_type: Literal["high", "plain", "low", "haor"] = "plain"
    soil_type: str = Field("sandy_loam", max_length=50)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Field section name must not be blank.")
        return normalized

    @field_validator("soil_type")
    @classmethod
    def validate_soil_type(cls, value: str) -> str:
        if value not in SOIL_TYPES:
            raise ValueError(f"Unsupported soil_type '{value}'. Allowed: {', '.join(SOIL_TYPES)}.")
        return value


class FarmPlotCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=2, max_length=100)
    area: float = Field(..., gt=0.0, le=100000.0, allow_inf_nan=False)
    area_unit: AreaUnit = "bigha"
    bigha_standard: Optional[BighaStandard] = None
    custom_bigha_sqm: Optional[float] = Field(None, gt=50.0, le=50000.0, allow_inf_nan=False)
    production_method: ProductionMethod = "soil"
    location_name: str = Field("", max_length=140)
    sections: list[FarmPlotSectionCreate] = Field(default_factory=list)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Plot name must not be blank.")
        return normalized

    @model_validator(mode="after")
    def validate_bigha_custom(self) -> "FarmPlotCreate":
        if self.bigha_standard == "custom" and self.custom_bigha_sqm is None:
            raise ValueError("custom_bigha_sqm is required when bigha_standard is 'custom'.")
        return self


class FarmPlotSectionsUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    sections: list[FarmPlotSectionCreate] = Field(..., min_length=1, max_length=25)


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


class FarmPlotView(BaseModel):
    id: int
    name: str
    area: float
    area_unit: AreaUnit
    bigha_standard: BighaStandard = DEFAULT_NEW_BIGHA_STANDARD
    custom_bigha_sqm: Optional[float] = None
    bigha_sqm: float = 1335.46
    production_method: ProductionMethod = "soil"
    location_name: str
    is_default: bool
    created_at: str
    sensor_count: int
    used_area: float = 0.0
    remaining_area: float = 0.0
    utilization_pct: float = 0.0
    sections: list[FarmPlotSectionView] = Field(default_factory=list)
