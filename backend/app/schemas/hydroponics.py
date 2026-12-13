"""Pydantic v2 request and response schemas for production-method-aware Hydroponics."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.config import CROP_CATALOG
from app.services.time_utils import normalize_iso_timestamp, parse_iso_date

HydroSystemType = Literal["nft", "dwc", "substrate", "drip", "ebb_flow", "kratky", "aeroponic", "other"]
HydroSystemStatus = Literal["active", "maintenance", "inactive", "archived"]
HydroReservoirStatus = Literal["active", "cleaning", "offline"]
HydroGrowthStage = Literal["seedling", "vegetative", "flowering", "fruiting", "harvest", "completed", "terminated"]
HydroCycleStatus = Literal["planned", "active", "harvested", "archived"]
HydroRecipeStage = Literal["seedling", "vegetative", "flowering", "fruiting", "all_stages"]
HydroEventType = Literal["dosing", "top_up", "full_refill", "water_change", "ph_adjust", "flush", "sanitation"]
HydroSensorKind = Literal["multiparameter", "ph", "ec", "dissolved_oxygen", "water_temp", "root_temp", "water_level", "environment"]
HydroReadingSource = Literal["iot_device", "manual", "gateway", "lab_meter"]
HydroReadingQuality = Literal["valid", "suspect", "out_of_range", "uncalibrated"]
HydroAlertCategory = Literal[
    "pest", "disease", "root_rot", "algae",
    "pump_failure", "power_outage", "leak", "sanitation",
    "ph_drift", "ec_drift", "low_do", "high_water_temp", "sensor_offline", "other"
]
HydroAlertSeverity = Literal["info", "warning", "high", "critical"]
HydroAlertStatus = Literal["open", "acknowledged", "resolved"]
HydroCostCategory = Literal[
    "water", "nutrient", "electricity", "labor", "packaging",
    "seedling", "equipment", "sanitation", "other"
]
ConnectionStatus = Literal["fresh", "stale", "offline"]


# ---------- Systems & Reservoirs ----------

class HydroSystemCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plot_id: Optional[int] = Field(None, gt=0)
    production_method: Literal["hydroponic", "protected_substrate", "aquaponic", "aeroponic"] = "hydroponic"
    name: str = Field(..., min_length=2, max_length=100)
    system_type: HydroSystemType = "nft"
    grow_zone: str = Field("Main Greenhouse", min_length=1, max_length=100)
    channel_count: int = Field(0, ge=0, le=50000)
    bed_count: int = Field(0, ge=0, le=50000)
    plant_site_capacity: int = Field(..., ge=1, le=5_000_000)
    growing_area_sqm: float = Field(..., gt=0.0, le=500_000.0, allow_inf_nan=False)
    notes: str = Field("", max_length=500)

    @model_validator(mode="after")
    def validate_units(self) -> "HydroSystemCreate":
        if not self.name.strip() or not self.grow_zone.strip():
            raise ValueError("System name and grow zone must not be blank.")
        if self.channel_count == 0 and self.bed_count == 0:
            raise ValueError("Provide at least one channel or bed count for capacity tracking.")
        return self


class HydroReservoirCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    system_id: int = Field(..., gt=0)
    name: str = Field(..., min_length=1, max_length=100)
    capacity_liters: float = Field(..., gt=0.0, le=1_000_000.0, allow_inf_nan=False)
    current_volume_liters: Optional[float] = Field(None, ge=0.0, le=1_100_000.0, allow_inf_nan=False)
    target_ph_min: float = Field(5.5, ge=0.0, le=14.0, allow_inf_nan=False)
    target_ph_max: float = Field(6.5, ge=0.0, le=14.0, allow_inf_nan=False)
    target_ec_min_ms_cm: float = Field(1.0, ge=0.0, le=20.0, allow_inf_nan=False)
    target_ec_max_ms_cm: float = Field(2.5, ge=0.0, le=20.0, allow_inf_nan=False)
    target_do_min_mg_l: float = Field(6.0, ge=0.0, le=25.0, allow_inf_nan=False)
    target_water_temp_min_c: float = Field(18.0, ge=0.0, le=50.0, allow_inf_nan=False)
    target_water_temp_max_c: float = Field(25.0, ge=0.0, le=50.0, allow_inf_nan=False)
    aeration_type: str = Field("air_stone", max_length=60)
    chiller_installed: bool = False

    @model_validator(mode="after")
    def validate_targets(self) -> "HydroReservoirCreate":
        if not self.name.strip():
            raise ValueError("Reservoir name must not be blank.")
        if self.target_ph_max <= self.target_ph_min:
            raise ValueError("target_ph_max must be greater than target_ph_min.")
        if self.target_ec_max_ms_cm <= self.target_ec_min_ms_cm:
            raise ValueError("target_ec_max_ms_cm must be greater than target_ec_min_ms_cm.")
        if self.target_water_temp_max_c <= self.target_water_temp_min_c:
            raise ValueError("target_water_temp_max_c must be greater than target_water_temp_min_c.")
        if self.current_volume_liters is not None and self.current_volume_liters > self.capacity_liters * 1.1:
            raise ValueError("current_volume_liters cannot exceed reservoir capacity by more than 10%.")
        return self


class HydroReservoirView(BaseModel):
    id: int
    system_id: int
    name: str
    capacity_liters: float
    current_volume_liters: Optional[float] = None
    target_ph_min: float
    target_ph_max: float
    target_ec_min_ms_cm: float
    target_ec_max_ms_cm: float
    target_do_min_mg_l: float
    target_water_temp_min_c: float
    target_water_temp_max_c: float
    aeration_type: str
    chiller_installed: bool
    status: HydroReservoirStatus
    latest_ph: Optional[float] = None
    latest_ec_ms_cm: Optional[float] = None
    latest_do_mg_l: Optional[float] = None
    latest_water_temp_c: Optional[float] = None
    latest_reading_at: Optional[str] = None
    created_at: str
    updated_at: str


class HydroSystemView(BaseModel):
    id: int
    plot_id: Optional[int] = None
    plot_name: Optional[str] = None
    production_method: str
    name: str
    system_type: HydroSystemType
    grow_zone: str
    channel_count: int
    bed_count: int
    plant_site_capacity: int
    used_plant_sites: int = 0
    remaining_plant_sites: int = 0
    growing_area_sqm: float
    used_area_sqm: float = 0.0
    remaining_area_sqm: float = 0.0
    utilization_pct: float = 0.0
    active_cycles_count: int = 0
    open_alerts_count: int = 0
    status: HydroSystemStatus
    notes: str
    created_at: str
    updated_at: str
    reservoirs: List[HydroReservoirView] = Field(default_factory=list)


# ---------- Nutrient Recipes (Versioned) & Reservoir Events ----------

class HydroRecipeCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    recipe_code: str = Field(..., min_length=2, max_length=60)
    name: str = Field(..., min_length=2, max_length=120)
    crop_id: Optional[str] = None
    growth_stage: HydroRecipeStage = "vegetative"
    target_ph_min: float = Field(5.5, ge=0.0, le=14.0, allow_inf_nan=False)
    target_ph_max: float = Field(6.5, ge=0.0, le=14.0, allow_inf_nan=False)
    target_ec_min_ms_cm: float = Field(1.2, ge=0.0, le=20.0, allow_inf_nan=False)
    target_ec_max_ms_cm: float = Field(2.4, ge=0.0, le=20.0, allow_inf_nan=False)
    part_a_ml_per_100l: float = Field(0.0, ge=0.0, le=50000.0, allow_inf_nan=False)
    part_b_ml_per_100l: float = Field(0.0, ge=0.0, le=50000.0, allow_inf_nan=False)
    micro_ml_per_100l: float = Field(0.0, ge=0.0, le=50000.0, allow_inf_nan=False)
    composition: Dict[str, Any] = Field(default_factory=dict)
    notes: str = Field("", max_length=500)

    @field_validator("crop_id")
    @classmethod
    def validate_crop(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        clean = value.strip()
        if clean not in CROP_CATALOG:
            raise ValueError(f"Unsupported crop_id '{clean}'.")
        return clean

    @model_validator(mode="after")
    def validate_ranges(self) -> "HydroRecipeCreate":
        if not self.recipe_code.strip() or not self.name.strip():
            raise ValueError("recipe_code and name must not be blank.")
        if self.target_ph_max <= self.target_ph_min:
            raise ValueError("target_ph_max must exceed target_ph_min.")
        if self.target_ec_max_ms_cm <= self.target_ec_min_ms_cm:
            raise ValueError("target_ec_max_ms_cm must exceed target_ec_min_ms_cm.")
        return self


class HydroRecipeView(BaseModel):
    id: int
    recipe_code: str
    version: int
    parent_recipe_id: Optional[int] = None
    name: str
    crop_id: Optional[str] = None
    growth_stage: HydroRecipeStage
    target_ph_min: float
    target_ph_max: float
    target_ec_min_ms_cm: float
    target_ec_max_ms_cm: float
    part_a_ml_per_100l: float
    part_b_ml_per_100l: float
    micro_ml_per_100l: float
    composition: Dict[str, Any] = Field(default_factory=dict)
    notes: str
    is_active: bool
    created_at: str


class HydroReservoirEventCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reservoir_id: int = Field(..., gt=0)
    cycle_id: Optional[int] = Field(None, gt=0)
    recipe_id: Optional[int] = Field(None, gt=0)
    event_type: HydroEventType
    volume_liters: Optional[float] = Field(None, ge=0.0, le=1_000_000.0, allow_inf_nan=False)
    part_a_ml: float = Field(0.0, ge=0.0, le=100_000.0, allow_inf_nan=False)
    part_b_ml: float = Field(0.0, ge=0.0, le=100_000.0, allow_inf_nan=False)
    micro_ml: float = Field(0.0, ge=0.0, le=100_000.0, allow_inf_nan=False)
    ph_adjuster_ml: float = Field(0.0, ge=-50_000.0, le=50_000.0, allow_inf_nan=False)
    ph_before: Optional[float] = Field(None, ge=0.0, le=14.0, allow_inf_nan=False)
    ph_after: Optional[float] = Field(None, ge=0.0, le=14.0, allow_inf_nan=False)
    ec_before_ms_cm: Optional[float] = Field(None, ge=0.0, le=20.0, allow_inf_nan=False)
    ec_after_ms_cm: Optional[float] = Field(None, ge=0.0, le=20.0, allow_inf_nan=False)
    notes: str = Field("", max_length=500)
    performed_at: Optional[str] = None

    @field_validator("performed_at")
    @classmethod
    def validate_performed_at(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value, allow_date_only=True)


class HydroReservoirEventView(BaseModel):
    id: int
    reservoir_id: int
    reservoir_name: Optional[str] = None
    cycle_id: Optional[int] = None
    recipe_id: Optional[int] = None
    recipe_name: Optional[str] = None
    recipe_version: Optional[int] = None
    event_type: HydroEventType
    volume_liters: Optional[float] = None
    part_a_ml: float
    part_b_ml: float
    micro_ml: float
    ph_adjuster_ml: float
    ph_before: Optional[float] = None
    ph_after: Optional[float] = None
    ec_before_ms_cm: Optional[float] = None
    ec_after_ms_cm: Optional[float] = None
    notes: str
    performed_at: str
    created_at: str


# ---------- Crop Cycles ----------

class HydroCropCycleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    system_id: int = Field(..., gt=0)
    reservoir_id: Optional[int] = Field(None, gt=0)
    recipe_id: Optional[int] = Field(None, gt=0)
    crop_id: str
    variety: str = Field("", max_length=100)
    seedling_batch_code: str = Field("", max_length=80)
    seeding_date: Optional[str] = None
    transplant_date: str
    expected_harvest_date: Optional[str] = None
    plant_count: int = Field(..., ge=1, le=5_000_000)
    channel_or_bed_count: int = Field(1, ge=1, le=50_000)
    allocated_area_sqm: float = Field(..., gt=0.0, le=500_000.0, allow_inf_nan=False)
    spacing_cm: Optional[float] = Field(None, gt=0.0, le=500.0, allow_inf_nan=False)
    growth_stage: HydroGrowthStage = "seedling"
    notes: str = Field("", max_length=500)

    @field_validator("crop_id")
    @classmethod
    def validate_crop_id(cls, value: str) -> str:
        clean = value.strip()
        if clean not in CROP_CATALOG:
            raise ValueError(f"Unsupported crop_id '{clean}'.")
        return clean

    @field_validator("seeding_date", "transplant_date", "expected_harvest_date")
    @classmethod
    def validate_dates(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return parse_iso_date(value)


class HydroCropCycleUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    growth_stage: Optional[HydroGrowthStage] = None
    status: Optional[HydroCycleStatus] = None
    recipe_id: Optional[int] = Field(None, gt=0)
    reservoir_id: Optional[int] = Field(None, gt=0)
    expected_harvest_date: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=500)

    @field_validator("expected_harvest_date")
    @classmethod
    def validate_date(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return parse_iso_date(value)


class HydroCropCycleView(BaseModel):
    id: int
    system_id: int
    system_name: str
    system_type: HydroSystemType
    reservoir_id: Optional[int] = None
    reservoir_name: Optional[str] = None
    recipe_id: Optional[int] = None
    recipe_name: Optional[str] = None
    recipe_version: Optional[int] = None
    crop_id: str
    crop_name_en: str
    crop_name_bn: str
    variety: str
    seedling_batch_code: str
    seeding_date: Optional[str] = None
    transplant_date: str
    expected_harvest_date: Optional[str] = None
    days_since_transplant: int = 0
    plant_count: int
    channel_or_bed_count: int
    allocated_area_sqm: float
    spacing_cm: Optional[float] = None
    growth_stage: HydroGrowthStage
    status: HydroCycleStatus
    notes: str
    total_harvested_kg: float = 0.0
    total_marketable_kg: float = 0.0
    total_cost_bdt: float = 0.0
    total_revenue_bdt: float = 0.0
    created_at: str
    updated_at: str


# ---------- Hydro Sensors & Water Quality Readings ----------

class HydroSensorCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    system_id: int = Field(..., gt=0)
    reservoir_id: Optional[int] = Field(None, gt=0)
    name: str = Field(..., min_length=1, max_length=100)
    sensor_kind: HydroSensorKind = "multiparameter"
    unit_map: Dict[str, str] = Field(
        default_factory=lambda: {
            "ph": "pH",
            "ec_ms_cm": "mS/cm",
            "tds_ppm": "ppm",
            "dissolved_oxygen_mg_l": "mg/L",
            "water_temp_c": "C",
            "root_zone_temp_c": "C",
            "water_level_pct": "%",
        }
    )
    calibration_date: Optional[str] = None
    calibration_meta: Dict[str, Any] = Field(default_factory=dict)
    freshness_window_minutes: int = Field(30, ge=1, le=1440)

    @field_validator("calibration_date")
    @classmethod
    def validate_cal_date(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value, allow_date_only=True)


class HydroSensorCalibrationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    calibration_date: Optional[str] = None
    calibration_meta: Dict[str, Any] = Field(default_factory=dict)
    freshness_window_minutes: Optional[int] = Field(None, ge=1, le=1440)

    @field_validator("calibration_date")
    @classmethod
    def validate_cal_date(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value, allow_date_only=True)


class HydroSensorView(BaseModel):
    id: int
    device_uid: str
    system_id: int
    system_name: str
    reservoir_id: Optional[int] = None
    reservoir_name: Optional[str] = None
    name: str
    sensor_kind: HydroSensorKind
    unit_map: Dict[str, str] = Field(default_factory=dict)
    calibration_date: Optional[str] = None
    calibration_meta: Dict[str, Any] = Field(default_factory=dict)
    freshness_window_minutes: int
    is_active: bool
    latest_reading_at: Optional[str] = None
    reading_is_fresh: bool = False
    reading_age_seconds: Optional[int] = None
    connection_status: ConnectionStatus = "offline"
    latest_ph: Optional[float] = None
    latest_ec_ms_cm: Optional[float] = None
    latest_do_mg_l: Optional[float] = None
    latest_water_temp_c: Optional[float] = None
    latest_root_zone_temp_c: Optional[float] = None
    latest_quality_status: Optional[str] = None
    created_at: str
    updated_at: str


class HydroSensorCreated(HydroSensorView):
    api_key: str


class HydroReadingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    system_id: Optional[int] = Field(None, gt=0)
    reservoir_id: Optional[int] = Field(None, gt=0)
    sensor_id: Optional[int] = Field(None, gt=0)
    cycle_id: Optional[int] = Field(None, gt=0)
    source: HydroReadingSource = "manual"
    ph: Optional[float] = Field(None, ge=0.0, le=14.0, allow_inf_nan=False)
    ec_ms_cm: Optional[float] = Field(None, ge=0.0, le=20.0, allow_inf_nan=False)
    tds_ppm: Optional[float] = Field(None, ge=0.0, le=15000.0, allow_inf_nan=False)
    dissolved_oxygen_mg_l: Optional[float] = Field(None, ge=0.0, le=25.0, allow_inf_nan=False)
    water_temp_c: Optional[float] = Field(None, ge=-5.0, le=60.0, allow_inf_nan=False)
    root_zone_temp_c: Optional[float] = Field(None, ge=-5.0, le=60.0, allow_inf_nan=False)
    water_level_pct: Optional[float] = Field(None, ge=0.0, le=100.0, allow_inf_nan=False)
    air_temp_c: Optional[float] = Field(None, ge=-10.0, le=65.0, allow_inf_nan=False)
    humidity_pct: Optional[float] = Field(None, ge=0.0, le=100.0, allow_inf_nan=False)
    quality_status: HydroReadingQuality = "valid"
    calibration_meta: Dict[str, Any] = Field(default_factory=dict)
    measured_at: Optional[str] = None

    @field_validator("measured_at")
    @classmethod
    def validate_measured_at(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value)

    @model_validator(mode="after")
    def validate_has_metric(self) -> "HydroReadingCreate":
        metrics = (
            self.ph, self.ec_ms_cm, self.tds_ppm, self.dissolved_oxygen_mg_l,
            self.water_temp_c, self.root_zone_temp_c, self.water_level_pct,
            self.air_temp_c, self.humidity_pct,
        )
        if all(m is None for m in metrics):
            raise ValueError("At least one water quality or environment metric is required.")
        return self


class HydroReadingView(BaseModel):
    id: int
    system_id: int
    reservoir_id: Optional[int] = None
    sensor_id: Optional[int] = None
    cycle_id: Optional[int] = None
    source: HydroReadingSource
    ph: Optional[float] = None
    ec_ms_cm: Optional[float] = None
    tds_ppm: Optional[float] = None
    dissolved_oxygen_mg_l: Optional[float] = None
    water_temp_c: Optional[float] = None
    root_zone_temp_c: Optional[float] = None
    water_level_pct: Optional[float] = None
    air_temp_c: Optional[float] = None
    humidity_pct: Optional[float] = None
    quality_status: HydroReadingQuality
    calibration_meta: Dict[str, Any] = Field(default_factory=dict)
    measured_at: str
    received_at: str
    triggered_alerts: List[Dict[str, Any]] = Field(default_factory=list)


class HydroReadingPage(BaseModel):
    total: int
    limit: int
    offset: int
    items: List[HydroReadingView]


# ---------- Harvest Batches ----------

class HydroHarvestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    cycle_id: int = Field(..., gt=0)
    batch_code: str = Field("", max_length=80)
    harvested_at: Optional[str] = None
    total_yield_kg: float = Field(..., gt=0.0, le=1_000_000.0, allow_inf_nan=False)
    marketable_yield_kg: float = Field(..., ge=0.0, le=1_000_000.0, allow_inf_nan=False)
    grade_a_kg: float = Field(0.0, ge=0.0, le=1_000_000.0, allow_inf_nan=False)
    grade_b_kg: float = Field(0.0, ge=0.0, le=1_000_000.0, allow_inf_nan=False)
    rejected_kg: float = Field(0.0, ge=0.0, le=1_000_000.0, allow_inf_nan=False)
    reject_reason: str = Field("", max_length=250)
    sale_price_per_kg_bdt: float = Field(0.0, ge=0.0, le=100_000.0, allow_inf_nan=False)
    buyer_channel: str = Field("", max_length=120)
    notes: str = Field("", max_length=500)

    @field_validator("harvested_at")
    @classmethod
    def validate_harvested_at(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value, allow_date_only=True)

    @model_validator(mode="after")
    def validate_weights(self) -> "HydroHarvestCreate":
        if self.marketable_yield_kg + self.rejected_kg > self.total_yield_kg + 1e-6:
            raise ValueError("marketable_yield_kg + rejected_kg cannot exceed total_yield_kg.")
        if self.grade_a_kg + self.grade_b_kg > self.marketable_yield_kg + 1e-6:
            raise ValueError("grade_a_kg + grade_b_kg cannot exceed marketable_yield_kg.")
        return self


class HydroHarvestView(BaseModel):
    id: int
    cycle_id: int
    batch_code: str
    harvested_at: str
    total_yield_kg: float
    marketable_yield_kg: float
    grade_a_kg: float
    grade_b_kg: float
    rejected_kg: float
    reject_reason: str
    sale_price_per_kg_bdt: float
    revenue_bdt: float
    marketable_pct: float
    buyer_channel: str
    notes: str
    created_at: str


# ---------- Observations & Emergency Alerts ----------

class HydroObservationAlertCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    system_id: int = Field(..., gt=0)
    reservoir_id: Optional[int] = Field(None, gt=0)
    cycle_id: Optional[int] = Field(None, gt=0)
    category: HydroAlertCategory
    severity: HydroAlertSeverity = "warning"
    title: str = Field(..., min_length=2, max_length=160)
    details: str = Field("", max_length=1000)
    action_taken: str = Field("", max_length=500)
    detected_at: Optional[str] = None

    @field_validator("detected_at")
    @classmethod
    def validate_detected_at(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value, allow_date_only=True)


class HydroAlertStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: HydroAlertStatus
    action_taken: Optional[str] = Field(None, max_length=500)


class HydroObservationAlertView(BaseModel):
    id: int
    system_id: int
    system_name: Optional[str] = None
    reservoir_id: Optional[int] = None
    cycle_id: Optional[int] = None
    category: HydroAlertCategory
    severity: HydroAlertSeverity
    status: HydroAlertStatus
    title: str
    details: str
    action_taken: str
    is_auto_generated: bool
    detected_at: str
    resolved_at: Optional[str] = None
    created_at: str


# ---------- Costs & Profitability ----------

class HydroCostEntryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    system_id: int = Field(..., gt=0)
    cycle_id: Optional[int] = Field(None, gt=0)
    category: HydroCostCategory
    amount_bdt: float = Field(..., ge=0.0, le=50_000_000.0, allow_inf_nan=False)
    quantity: Optional[float] = Field(None, ge=0.0, le=10_000_000.0, allow_inf_nan=False)
    unit: str = Field("", max_length=40)
    notes: str = Field("", max_length=500)
    incurred_at: Optional[str] = None

    @field_validator("incurred_at")
    @classmethod
    def validate_incurred_at(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_iso_timestamp(value, allow_date_only=True)


class HydroCostEntryView(BaseModel):
    id: int
    system_id: int
    cycle_id: Optional[int] = None
    category: HydroCostCategory
    amount_bdt: float
    quantity: Optional[float] = None
    unit: str
    notes: str
    incurred_at: str
    created_at: str


class HydroCycleProfitability(BaseModel):
    cycle_id: int
    crop_id: str
    crop_name_en: str
    crop_name_bn: str
    system_name: str
    plant_count: int
    channel_or_bed_count: int
    allocated_area_sqm: float
    total_yield_kg: float
    marketable_yield_kg: float
    rejected_kg: float
    reject_rate_pct: float
    total_revenue_bdt: float
    cost_by_category_bdt: Dict[str, float]
    total_cost_bdt: float
    net_profit_bdt: float
    roi_pct: float
    break_even_price_per_kg_bdt: Optional[float] = None
    # Unit economics requested: per plant, per channel/bed, per sqm, per cycle
    cost_per_plant_bdt: float
    profit_per_plant_bdt: float
    cost_per_channel_or_bed_bdt: float
    profit_per_channel_or_bed_bdt: float
    cost_per_sqm_bdt: float
    profit_per_sqm_bdt: float
    profit_per_cycle_bdt: float
    yield_per_sqm_kg: float
    yield_per_plant_kg: float
