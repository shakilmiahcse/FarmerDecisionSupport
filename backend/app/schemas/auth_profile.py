"""Pydantic v2 schemas for Authentication, Farmer Profiles, GPS/Travel, and Active Crop Follow-Up."""

from __future__ import annotations

from datetime import date
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator

from app.config import CROP_CATALOG, DECISION_TYPES, SOIL_TYPES
from app.schemas.farm_plots import FarmPlotSectionCreate
from app.schemas.models import (
    AreaUnit,
    BighaStandard,
    BilingualText,
    CropAdvisorResponse,
    EconomicsResponse,
    FertilizerStrategy,
    IrrigationDecision,
    MarketRadarResponse,
    SeasonType,
    WeatherAdvisoryResponse,
)
from app.services.units import DEFAULT_NEW_BIGHA_STANDARD


class AutoSeasonInfo(BaseModel):
    season: SeasonType
    label: BilingualText
    window: BilingualText
    detected_date: str
    reason: BilingualText


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=80)
    identifier: str = Field(..., min_length=3, max_length=120, description="Phone number or email")
    password: str = Field(..., min_length=6, max_length=128)
    preferred_lang: str = Field("bn", pattern="^(bn|en)$")


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: int
    full_name: str
    identifier: str
    preferred_lang: str
    created_at: str


class FarmProfileData(BaseModel):
    farm_name: str = Field(..., min_length=2, max_length=100)
    region_id: str = "bogura"
    location_name: str = Field("Bogura, Bangladesh", min_length=2, max_length=140)
    home_lat: float = Field(24.8465, ge=-90.0, le=90.0, allow_inf_nan=False)
    home_lon: float = Field(89.3773, ge=-180.0, le=180.0, allow_inf_nan=False)
    # Season is automatically detected by the API — never required from the user!
    season: Optional[SeasonType] = None
    soil_type: str = "sandy_loam"
    soil_n: float = Field(68.0, ge=5.0, le=250.0, allow_inf_nan=False)
    soil_p: float = Field(44.0, ge=5.0, le=180.0, allow_inf_nan=False)
    soil_k: float = Field(50.0, ge=5.0, le=220.0, allow_inf_nan=False)
    soil_ph: float = Field(6.3, ge=4.0, le=9.0, allow_inf_nan=False)
    land_area: float = Field(3.0, gt=0.0, le=100000.0, allow_inf_nan=False)
    area_unit: AreaUnit = "bigha"
    bigha_standard: Optional[BighaStandard] = None
    custom_bigha_sqm: Optional[float] = Field(None, gt=50.0, le=50000.0, allow_inf_nan=False)
    labor_wage_bdt: float = Field(650.0, ge=200.0, le=5000.0, allow_inf_nan=False)
    fertilizer_strategy: FertilizerStrategy = "hybrid"
    current_crop_id: str = "tomato"
    budget_bdt: float = Field(150000.0, ge=5000.0, le=50000000.0, allow_inf_nan=False)
    has_cold_storage: bool = False
    start_tracking_crop: bool = False
    plot_sections: List[FarmPlotSectionCreate] = Field(default_factory=list)

    @field_validator("soil_type")
    @classmethod
    def validate_soil_type(cls, value: str) -> str:
        if value not in SOIL_TYPES:
            raise ValueError(f"Unsupported soil_type '{value}'. Allowed: {', '.join(SOIL_TYPES)}.")
        return value

    @field_validator("current_crop_id")
    @classmethod
    def validate_current_crop_id(cls, value: str) -> str:
        if value not in CROP_CATALOG:
            raise ValueError(f"Unsupported current_crop_id '{value}'.")
        return value

    @model_validator(mode="after")
    def validate_bigha_custom(self) -> "FarmProfileData":
        if self.bigha_standard == "custom" and self.custom_bigha_sqm is None:
            raise ValueError("custom_bigha_sqm is required when bigha_standard is 'custom'.")
        return self


class FarmProfileResponse(BaseModel):
    id: int
    user_id: int
    farm_name: str
    region_id: str
    location_name: str
    home_lat: float
    home_lon: float
    season: SeasonType
    soil_type: str
    soil_n: float
    soil_p: float
    soil_k: float
    soil_ph: float
    land_area: float
    area_unit: AreaUnit
    bigha_standard: BighaStandard = DEFAULT_NEW_BIGHA_STANDARD
    custom_bigha_sqm: Optional[float] = None
    bigha_sqm: float = 1335.46
    labor_wage_bdt: float
    fertilizer_strategy: FertilizerStrategy
    current_crop_id: str
    budget_bdt: float
    has_cold_storage: bool
    onboarding_completed: bool
    updated_at: str


class StartActiveCropRequest(BaseModel):
    crop_id: str
    plot_id: int = Field(..., gt=0)
    section_id: Optional[int] = Field(None, gt=0)
    section_name: str = Field(..., min_length=1, max_length=100)
    allocated_area: float = Field(..., gt=0.0, le=10000.0, allow_inf_nan=False)
    area_unit: AreaUnit
    terrain_type: Literal["high", "plain", "low", "haor"] = "plain"
    sowing_date: Optional[str] = None
    notes: str = ""
    flooded_start_month: Optional[int] = Field(None, ge=1, le=12)
    flooded_end_month: Optional[int] = Field(None, ge=1, le=12)

    @field_validator("sowing_date")
    @classmethod
    def validate_sowing_date(cls, value: Optional[str]) -> Optional[str]:
        if value is not None:
            try:
                parsed = date.fromisoformat(value)
            except ValueError as exc:
                raise ValueError("Sowing date must be a valid ISO date (YYYY-MM-DD).") from exc
            if parsed.isoformat() != value:
                raise ValueError("Sowing date must use YYYY-MM-DD format.")
        return value

    @model_validator(mode="after")
    def validate_flood_window(self) -> "StartActiveCropRequest":
        if (self.flooded_start_month is None) != (self.flooded_end_month is None):
            raise ValueError("Provide both start and end months for a seasonal flood window.")
        if self.terrain_type != "haor" and self.flooded_start_month is not None:
            raise ValueError("Flood months can only be set for haor terrain.")
        if not self.section_name.strip():
            raise ValueError("Field section name must not be blank.")
        return self


class CropAllocationUpdateRequest(BaseModel):
    allocated_area: float = Field(..., gt=0.0, le=100000.0, allow_inf_nan=False)
    area_unit: AreaUnit
    section_id: Optional[int] = Field(None, gt=0)
    section_name: str = Field(..., min_length=1, max_length=100)
    terrain_type: Literal["high", "plain", "low", "haor"] = "plain"
    flooded_start_month: Optional[int] = Field(None, ge=1, le=12)
    flooded_end_month: Optional[int] = Field(None, ge=1, le=12)

    @model_validator(mode="after")
    def validate_flood_window(self) -> "CropAllocationUpdateRequest":
        if (self.flooded_start_month is None) != (self.flooded_end_month is None):
            raise ValueError("Provide both start and end months for a seasonal flood window.")
        if self.terrain_type != "haor" and self.flooded_start_month is not None:
            raise ValueError("Flood months can only be set for haor terrain.")
        if not self.section_name.strip():
            raise ValueError("Field section name must not be blank.")
        return self


class ToggleCareTaskRequest(BaseModel):
    active_crop_id: int = Field(..., gt=0)
    task_id: str = Field(..., min_length=1, max_length=120)
    completed: bool
    title_en: str = Field("", max_length=200)
    title_bn: str = Field("", max_length=200)
    impact_bdt: float = Field(0.0, ge=-10_000_000.0, le=10_000_000.0, allow_inf_nan=False)

    @field_validator("task_id")
    @classmethod
    def validate_task_id(cls, value: str) -> str:
        clean = value.strip()
        if not clean:
            raise ValueError("task_id must not be blank.")
        return clean


class AdvanceCropDaysRequest(BaseModel):
    active_crop_id: int = Field(..., gt=0)
    add_days: int = Field(15, ge=1, le=60)


class CareTaskItem(BaseModel):
    task_id: str
    title: BilingualText
    detail: BilingualText
    impact_bdt: float
    completed: bool


class CropStageTimelineItem(BaseModel):
    key: str
    name: BilingualText
    day_range: str
    status: str  # "completed" | "current" | "upcoming"


class ActiveCropFollowUp(BaseModel):
    id: int
    crop_id: str
    crop_name: BilingualText
    plot_id: Optional[int] = None
    plot_name: Optional[str] = None
    section_id: Optional[int] = None
    plot_area: float = 0.0
    plot_area_unit: AreaUnit = "bigha"
    plot_used_area: float = 0.0
    plot_remaining_area: float = 0.0
    section_name: str = "Main field"
    allocated_area: float = 0.0
    area_unit: AreaUnit = "bigha"
    terrain_type: str = "plain"
    flooded_start_month: Optional[int] = None
    flooded_end_month: Optional[int] = None
    flood_period_active: bool = False
    irrigation: IrrigationDecision
    sowing_date: str
    days_elapsed: int
    total_duration_days: int
    progress_pct: float
    current_stage_key: str
    current_stage_name: BilingualText
    stage_goal: BilingualText
    weather_followup: BilingualText
    tasks: List[CareTaskItem]
    timeline: List[CropStageTimelineItem]


class DecisionLogCreate(BaseModel):
    decision_type: str = Field(..., min_length=2, max_length=40)
    crop_id: Optional[str] = None
    title_en: str = Field(..., min_length=2, max_length=200)
    title_bn: str = Field(..., min_length=2, max_length=200)
    notes: str = Field("", max_length=500)
    estimated_impact_bdt: float = Field(0.0, ge=-50_000_000.0, le=50_000_000.0, allow_inf_nan=False)

    @field_validator("decision_type")
    @classmethod
    def validate_decision_type(cls, value: str) -> str:
        clean = value.strip().lower()
        if clean not in DECISION_TYPES:
            raise ValueError(f"Unsupported decision_type '{value}'. Allowed: {', '.join(DECISION_TYPES)}.")
        return clean

    @field_validator("crop_id")
    @classmethod
    def validate_crop_id(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        clean = value.strip()
        if clean not in CROP_CATALOG:
            raise ValueError(f"Unsupported crop_id '{clean}'.")
        return clean


class DecisionLogItem(BaseModel):
    id: int
    decision_type: str
    crop_id: Optional[str] = None
    title_en: str
    title_bn: str
    notes: str
    estimated_impact_bdt: float
    created_at: str


class DecisionLogPage(BaseModel):
    total: int
    limit: int
    offset: int
    items: List[DecisionLogItem]


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic
    farm_profile: FarmProfileResponse


class MeResponse(BaseModel):
    user: UserPublic
    farm_profile: FarmProfileResponse
    decision_logs: List[DecisionLogItem]
    total_estimated_savings_bdt: float


class PublicOverviewResponse(BaseModel):
    featured_region_id: str
    featured_region_name: BilingualText
    auto_season: AutoSeasonInfo
    live_temp_c: float
    live_humidity_pct: float
    live_soil_moisture_pct: float
    live_api_connected: bool
    weather_data_source: str
    public_weather_tip: BilingualText
    high_risk_crop_count: int
    safe_opportunity_count: int
    top_market_warning: BilingualText
    top_safe_crop_teaser: BilingualText
    crops_supported: int
    regions_supported: int
    yield_model_r2: float
    market_model_r2: float
    crop_model_top3_accuracy: float = 0.0
    country: str = "Bangladesh"
    currency_code: str = "BDT"
    currency_symbol: str = "৳"


class TravelLocationContext(BaseModel):
    is_travel_mode: bool
    active_location_name: str
    active_lat: float
    active_lon: float
    distance_from_home_km: float
    home_location_name: str


class PersonalizedInsight(BaseModel):
    budget_status: str  # "WITHIN_BUDGET" | "OVER_BUDGET"
    budget_message: BilingualText
    storage_advice: BilingualText
    personalized_headline: BilingualText


class PersonalizedDashboardResponse(BaseModel):
    user: UserPublic
    farm_profile: FarmProfileResponse
    auto_season: AutoSeasonInfo
    location_context: TravelLocationContext
    active_crop_followup: Optional[ActiveCropFollowUp] = None
    active_crop_followups: List[ActiveCropFollowUp] = Field(default_factory=list)
    insight: PersonalizedInsight
    weather: WeatherAdvisoryResponse
    crop_advisor: CropAdvisorResponse
    market_radar: MarketRadarResponse
    economics: EconomicsResponse
    decision_logs: List[DecisionLogItem]
    total_estimated_savings_bdt: float
