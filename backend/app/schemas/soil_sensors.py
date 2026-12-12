"""Request and response models for farmer-managed soil sensors."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class SoilSensorCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    active_crop_id: int = Field(..., gt=0)
    name: str = Field(..., min_length=1, max_length=80)
    zone_name: str = Field(..., min_length=1, max_length=80)
    depth_cm: Optional[float] = Field(None, ge=1.0, le=200.0, allow_inf_nan=False)
    dry_reference_pct: Optional[float] = Field(None, ge=0.0, le=100.0, allow_inf_nan=False)
    wet_reference_pct: Optional[float] = Field(None, ge=0.0, le=100.0, allow_inf_nan=False)

    @model_validator(mode="after")
    def validate_sensor_setup(self) -> "SoilSensorCreate":
        if not self.name.strip() or not self.zone_name.strip():
            raise ValueError("Sensor name and zone must not be blank.")
        if (self.dry_reference_pct is None) != (self.wet_reference_pct is None):
            raise ValueError("Provide both dry and field-capacity calibration references.")
        if (
            self.dry_reference_pct is not None
            and self.wet_reference_pct is not None
            and self.wet_reference_pct <= self.dry_reference_pct
        ):
            raise ValueError("Field-capacity reference must be higher than the dry reference.")
        return self


class SoilSensorCalibration(BaseModel):
    model_config = ConfigDict(extra="forbid")

    dry_reference_pct: float = Field(..., ge=0.0, le=100.0, allow_inf_nan=False)
    wet_reference_pct: float = Field(..., ge=0.0, le=100.0, allow_inf_nan=False)

    @model_validator(mode="after")
    def validate_calibration_range(self) -> "SoilSensorCalibration":
        if self.wet_reference_pct <= self.dry_reference_pct:
            raise ValueError("Field-capacity reference must be higher than the dry reference.")
        return self


class SoilSensorView(BaseModel):
    id: int
    device_uid: str
    plot_id: int
    plot_name: str
    active_crop_id: Optional[int] = None
    crop_id: Optional[str] = None
    section_name: Optional[str] = None
    name: str
    zone_name: str
    depth_cm: Optional[float] = None
    dry_reference_pct: Optional[float] = None
    wet_reference_pct: Optional[float] = None
    is_active: bool
    created_at: str
    latest_moisture_pct: Optional[float] = None
    latest_reading_at: Optional[str] = None
    reading_is_fresh: bool
    calibrated_moisture_pct: Optional[float] = None


class SoilSensorCreated(SoilSensorView):
    api_key: str


class SoilSensorReadingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    moisture_pct: float = Field(..., ge=0.0, le=100.0, allow_inf_nan=False)


class SoilSensorReadingAccepted(BaseModel):
    status: str
    received_at: str
