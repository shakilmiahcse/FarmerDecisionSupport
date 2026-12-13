"""Request and response models for farmer-managed soil sensors."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.services.time_utils import normalize_iso_timestamp

ReadingSource = Literal["iot_device", "manual", "gateway", "lab_meter"]
ReadingQuality = Literal["valid", "suspect", "out_of_range", "uncalibrated"]
ConnectionStatus = Literal["fresh", "stale", "offline"]


class SoilSensorCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    active_crop_id: int = Field(..., gt=0)
    name: str = Field(..., min_length=1, max_length=80)
    zone_name: str = Field(..., min_length=1, max_length=80)
    depth_cm: Optional[float] = Field(None, ge=1.0, le=200.0, allow_inf_nan=False)
    dry_reference_pct: Optional[float] = Field(None, ge=0.0, le=100.0, allow_inf_nan=False)
    wet_reference_pct: Optional[float] = Field(None, ge=0.0, le=100.0, allow_inf_nan=False)
    freshness_window_minutes: int = Field(30, ge=1, le=1440)
    sensor_model: str = Field("", max_length=80)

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
    plot_id: Optional[int] = None
    plot_name: Optional[str] = None
    active_crop_id: Optional[int] = None
    crop_id: Optional[str] = None
    section_name: Optional[str] = None
    name: str
    zone_name: str
    depth_cm: Optional[float] = None
    dry_reference_pct: Optional[float] = None
    wet_reference_pct: Optional[float] = None
    is_active: bool
    freshness_window_minutes: int = 30
    calibration_updated_at: Optional[str] = None
    sensor_model: str = ""
    created_at: str
    latest_moisture_pct: Optional[float] = None
    latest_reading_at: Optional[str] = None
    latest_measured_at: Optional[str] = None
    latest_source: Optional[str] = None
    latest_unit: Optional[str] = None
    latest_quality_status: Optional[str] = None
    latest_soil_temp_c: Optional[float] = None
    latest_ec_ms_cm: Optional[float] = None
    reading_is_fresh: bool
    reading_age_seconds: Optional[int] = None
    connection_status: ConnectionStatus = "offline"
    calibrated_moisture_pct: Optional[float] = None


class SoilSensorCreated(SoilSensorView):
    api_key: str


class SoilSensorReadingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    moisture_pct: float = Field(..., ge=0.0, le=100.0, allow_inf_nan=False)
    source: ReadingSource = "iot_device"
    unit: Literal["pct", "vwc_pct", "kpa"] = "pct"
    measured_at: Optional[str] = None
    soil_temp_c: Optional[float] = Field(None, ge=-10.0, le=65.0, allow_inf_nan=False)
    ec_ms_cm: Optional[float] = Field(None, ge=0.0, le=20.0, allow_inf_nan=False)
    quality_status: Optional[ReadingQuality] = None

    @field_validator("measured_at")
    @classmethod
    def validate_measured_at(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value)


class SoilSensorReadingAccepted(BaseModel):
    status: str
    reading_id: int
    received_at: str
    measured_at: str
    calibrated_value: Optional[float] = None
    quality_status: str = "valid"


class SoilSensorReadingItem(BaseModel):
    id: int
    sensor_id: int
    moisture_pct: float
    raw_value: Optional[float] = None
    calibrated_value: Optional[float] = None
    source: str
    unit: str
    quality_status: str
    calibration_meta: Dict[str, Any] = Field(default_factory=dict)
    measured_at: Optional[str] = None
    received_at: str
    soil_temp_c: Optional[float] = None
    ec_ms_cm: Optional[float] = None


class SoilSensorReadingPage(BaseModel):
    sensor_id: int
    total: int
    limit: int
    offset: int
    items: List[SoilSensorReadingItem]
