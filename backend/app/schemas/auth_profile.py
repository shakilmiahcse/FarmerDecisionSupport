"""Pydantic v2 schemas for Authentication, Farmer Profiles, GPS/Travel, and Active Crop Follow-Up."""

from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel, Field

from app.schemas.models import (
    AreaUnit,
    BilingualText,
    CropAdvisorResponse,
    EconomicsResponse,
    FertilizerStrategy,
    MarketRadarResponse,
    SeasonType,
    WeatherAdvisoryResponse,
)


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
    home_lat: float = Field(24.8465, ge=-90.0, le=90.0)
    home_lon: float = Field(89.3773, ge=-180.0, le=180.0)
    # Season is automatically detected by the API — never required from the user!
    season: Optional[SeasonType] = None
    soil_type: str = "sandy_loam"
    soil_n: float = Field(68.0, ge=5.0, le=250.0)
    soil_p: float = Field(44.0, ge=5.0, le=180.0)
    soil_k: float = Field(50.0, ge=5.0, le=220.0)
    soil_ph: float = Field(6.3, ge=4.0, le=9.0)
    land_area: float = Field(3.0, gt=0.05, le=1000.0)
    area_unit: AreaUnit = "bigha"
    labor_wage_bdt: float = Field(650.0, ge=200.0, le=5000.0)
    fertilizer_strategy: FertilizerStrategy = "hybrid"
    current_crop_id: str = "tomato"
    budget_bdt: float = Field(150000.0, ge=5000.0, le=50000000.0)
    has_cold_storage: bool = False
    start_tracking_crop: bool = False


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
    labor_wage_bdt: float
    fertilizer_strategy: FertilizerStrategy
    current_crop_id: str
    budget_bdt: float
    has_cold_storage: bool
    onboarding_completed: bool
    updated_at: str


class StartActiveCropRequest(BaseModel):
    crop_id: str
    sowing_date: Optional[str] = None
    notes: str = ""


class ToggleCareTaskRequest(BaseModel):
    task_id: str
    completed: bool
    title_en: str = ""
    title_bn: str = ""
    impact_bdt: float = 0.0


class AdvanceCropDaysRequest(BaseModel):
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
    estimated_impact_bdt: float = 0.0


class DecisionLogItem(BaseModel):
    id: int
    decision_type: str
    crop_id: Optional[str] = None
    title_en: str
    title_bn: str
    notes: str
    estimated_impact_bdt: float
    created_at: str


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
    insight: PersonalizedInsight
    weather: WeatherAdvisoryResponse
    crop_advisor: CropAdvisorResponse
    market_radar: MarketRadarResponse
    economics: EconomicsResponse
    decision_logs: List[DecisionLogItem]
    total_estimated_savings_bdt: float
