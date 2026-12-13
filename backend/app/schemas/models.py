"""Pydantic v2 request and response schemas for AgriPulse DSS."""

from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator

from app.config import CROP_CATALOG, REGIONS, SOIL_TYPES
from app.services.units import AreaUnit, BighaStandard, DEFAULT_NEW_BIGHA_STANDARD

SeasonType = Literal["rabi", "kharif_1", "kharif_2"]
FertilizerStrategy = Literal["chemical", "organic", "hybrid"]
RiskLevel = Literal["LOW", "MODERATE", "HIGH", "CRITICAL"]
ProductionMethod = Literal["soil", "hydroponic", "protected_substrate", "aquaponic", "aeroponic"]


class BilingualText(BaseModel):
    en: str
    bn: str


# ---------- Weather & Irrigation ----------

class HourlyForecastPoint(BaseModel):
    timestamp: str
    hour_offset: int
    temp_c: float
    humidity_pct: float
    rain_mm: float
    rain_prob_pct: float
    wind_kmh: float
    soil_moisture_pct: float
    et0_mm: float


class IrrigationDecision(BaseModel):
    status: Literal["HOLD_RAIN_COMING", "IRRIGATE_NOW", "OPTIMAL_MOISTURE", "HEAT_STRESS_SPLIT"]
    severity: Literal["success", "warning", "danger", "info"]
    headline: BilingualText
    explanation: BilingualText
    action_steps: List[BilingualText]
    next_rain_hours: Optional[int] = None
    expected_rain_48h_mm: float
    max_rain_prob_48h_pct: float
    current_soil_moisture_pct: float
    estimated_savings_bdt: float
    recommended_water_mm: float


class SprayWindowDecision(BaseModel):
    is_safe_now: bool
    status: Literal["SAFE_TO_SPRAY", "WAIT_WIND_OR_RAIN", "DO_NOT_SPRAY"]
    headline: BilingualText
    detail: BilingualText
    best_window_hours: Optional[str] = None


class PestWeatherRisk(BaseModel):
    risk_level: RiskLevel
    disease_watch: BilingualText
    advice: BilingualText
    trigger_metrics: str


class DailyDecisionCard(BaseModel):
    id: str
    category: Literal["irrigation", "spray", "pest", "market", "fertilizer", "harvest"]
    priority: Literal["URGENT", "HIGH", "MEDIUM", "GOOD"]
    title: BilingualText
    summary: BilingualText
    impact_bdt: Optional[float] = None


class WeatherAdvisoryResponse(BaseModel):
    region_id: str
    region_name: BilingualText
    data_source: str
    fetched_at: str
    live_api_connected: bool
    current_temp_c: float
    current_humidity_pct: float
    current_wind_kmh: float
    current_soil_moisture_pct: float
    soil_moisture_source: Literal["weather_model", "sensor"] = "weather_model"
    soil_sensor_readings_used: int = 0
    soil_sensor_latest_reading_at: Optional[str] = None
    rain_next_24h_mm: float
    rain_next_72h_mm: float
    irrigation: IrrigationDecision
    spray_window: SprayWindowDecision
    pest_risk: PestWeatherRisk
    daily_decisions: List[DailyDecisionCard]
    hourly_forecast: List[HourlyForecastPoint]


# ---------- Crop Recommendation & ML Yield ----------

class CropAdvisorRequest(BaseModel):
    region_id: str = "bogura"
    season: SeasonType = "rabi"
    soil_type: str = "sandy_loam"
    soil_n: float = Field(70.0, ge=5.0, le=250.0, allow_inf_nan=False)
    soil_p: float = Field(45.0, ge=5.0, le=180.0, allow_inf_nan=False)
    soil_k: float = Field(55.0, ge=5.0, le=220.0, allow_inf_nan=False)
    soil_ph: float = Field(6.3, ge=4.0, le=9.0, allow_inf_nan=False)
    land_area: float = Field(3.0, gt=0.0, le=100000.0, allow_inf_nan=False)
    area_unit: AreaUnit = "bigha"
    bigha_standard: BighaStandard = DEFAULT_NEW_BIGHA_STANDARD
    custom_bigha_sqm: Optional[float] = Field(None, gt=50.0, le=50000.0, allow_inf_nan=False)
    labor_wage_bdt: float = Field(650.0, ge=200.0, le=5000.0, allow_inf_nan=False)
    fertilizer_strategy: FertilizerStrategy = "hybrid"
    temperature_c: Optional[float] = Field(None, ge=-20.0, le=60.0, allow_inf_nan=False)
    seasonal_rain_mm: Optional[float] = Field(None, ge=0.0, le=6000.0, allow_inf_nan=False)
    humidity_pct: Optional[float] = Field(None, ge=0.0, le=100.0, allow_inf_nan=False)

    @field_validator("soil_type")
    @classmethod
    def validate_soil_type(cls, value: str) -> str:
        if value not in SOIL_TYPES:
            raise ValueError(f"Unsupported soil_type '{value}'. Allowed: {', '.join(SOIL_TYPES)}.")
        return value

    @field_validator("region_id")
    @classmethod
    def validate_region_id(cls, value: str) -> str:
        if value not in REGIONS:
            raise ValueError(f"Unsupported region_id '{value}'.")
        return value

    @model_validator(mode="after")
    def validate_bigha(self) -> "CropAdvisorRequest":
        if self.bigha_standard == "custom" and self.custom_bigha_sqm is None:
            raise ValueError("custom_bigha_sqm is required when bigha_standard is 'custom'.")
        return self


class FeatureContribution(BaseModel):
    feature: str
    label: BilingualText
    impact_score: float
    direction: Literal["positive", "negative", "neutral"]


class CropRecommendationItem(BaseModel):
    crop_id: str
    name: BilingualText
    category: str
    duration_days: int
    season_match: bool
    # ML outputs
    suitability_score: float          # 0-100 from RandomForestClassifier probability + agronomic check
    predicted_yield_kg_ha: float
    predicted_yield_for_plot_kg: float
    yield_confidence_low_kg: float
    yield_confidence_high_kg: float
    # Market & Cobweb outputs
    current_spot_price_bdt_kg: float
    forecast_harvest_price_bdt_kg: float
    price_change_pct: float
    oversupply_risk: RiskLevel
    oversupply_risk_score: float      # 0-100
    regional_area_change_pct: float
    herd_trap_warning: Optional[BilingualText] = None
    # Economics
    total_cost_bdt: float
    expected_revenue_bdt: float
    expected_net_profit_bdt: float
    crash_scenario_profit_bdt: float
    roi_pct: float
    break_even_price_bdt_kg: float
    # Composite ranking score (balances yield, profit & market crash safety)
    decision_score: float
    verdict: Literal["STRONG_BUY_PLANT", "GOOD_OPTION", "CAUTION_MARKET_RISK", "AVOID_LOSS_RISK"]
    verdict_reason: BilingualText
    top_drivers: List[FeatureContribution]


class CropAdvisorResponse(BaseModel):
    region_id: str
    season: SeasonType
    land_area: float
    area_unit: AreaUnit
    area_hectares: float
    weather_context: Dict[str, float]
    model_version: str
    top_recommendation: CropRecommendationItem
    herd_trap_alerts: List[CropRecommendationItem]
    recommendations: List[CropRecommendationItem]


# ---------- Economics & Fertilizer Strategy Comparison ----------

class EconomicsRequest(BaseModel):
    crop_id: str = "potato"
    region_id: str = "bogura"
    soil_type: str = "sandy_loam"
    soil_n: float = Field(70.0, ge=5.0, le=250.0, allow_inf_nan=False)
    soil_p: float = Field(45.0, ge=5.0, le=180.0, allow_inf_nan=False)
    soil_k: float = Field(55.0, ge=5.0, le=220.0, allow_inf_nan=False)
    soil_ph: float = Field(6.3, ge=4.0, le=9.0, allow_inf_nan=False)
    land_area: float = Field(3.0, gt=0.0, le=100000.0, allow_inf_nan=False)
    area_unit: AreaUnit = "bigha"
    bigha_standard: BighaStandard = DEFAULT_NEW_BIGHA_STANDARD
    custom_bigha_sqm: Optional[float] = Field(None, gt=50.0, le=50000.0, allow_inf_nan=False)
    labor_wage_bdt: float = Field(650.0, ge=200.0, le=5000.0, allow_inf_nan=False)
    custom_expected_price_bdt_kg: Optional[float] = Field(None, gt=1.0, le=1000.0, allow_inf_nan=False)
    irrigations_saved_by_weather: int = Field(1, ge=0, le=6)

    @field_validator("crop_id")
    @classmethod
    def validate_crop_id(cls, value: str) -> str:
        if value not in CROP_CATALOG:
            raise ValueError(f"Unsupported crop_id '{value}'.")
        return value

    @field_validator("soil_type")
    @classmethod
    def validate_soil_type(cls, value: str) -> str:
        if value not in SOIL_TYPES:
            raise ValueError(f"Unsupported soil_type '{value}'. Allowed: {', '.join(SOIL_TYPES)}.")
        return value

    @field_validator("region_id")
    @classmethod
    def validate_region_id(cls, value: str) -> str:
        if value not in REGIONS:
            raise ValueError(f"Unsupported region_id '{value}'.")
        return value

    @model_validator(mode="after")
    def validate_bigha(self) -> "EconomicsRequest":
        if self.bigha_standard == "custom" and self.custom_bigha_sqm is None:
            raise ValueError("custom_bigha_sqm is required when bigha_standard is 'custom'.")
        return self


class CostBreakdown(BaseModel):
    seed_bdt: float
    labor_bdt: float
    fertilizer_bdt: float
    irrigation_bdt: float
    pest_control_bdt: float
    harvest_transport_bdt: float
    total_cost_bdt: float


class StrategyComparison(BaseModel):
    strategy: FertilizerStrategy
    label: BilingualText
    description: BilingualText
    expected_yield_kg: float
    farmgate_price_bdt_kg: float
    cost_breakdown: CostBreakdown
    gross_revenue_bdt: float
    net_profit_bdt: float
    crash_net_profit_bdt: float
    roi_pct: float
    break_even_price_bdt_kg: float
    soil_health_index: int            # 0-100
    weather_irrigation_savings_bdt: float
    recommended: bool


class EconomicsResponse(BaseModel):
    crop_id: str
    crop_name: BilingualText
    land_area: float
    area_unit: AreaUnit
    labor_wage_bdt: float
    total_labor_days: float
    baseline_harvest_price_bdt_kg: float
    crash_price_bdt_kg: float
    best_strategy: FertilizerStrategy
    summary_advice: BilingualText
    strategies: List[StrategyComparison]


# ---------- Market Cobweb & Oversupply Radar ----------

class MarketCropSignal(BaseModel):
    crop_id: str
    name: BilingualText
    category: str
    current_spot_price_bdt_kg: float
    historical_avg_price_bdt_kg: float
    forecast_harvest_price_bdt_kg: float
    expected_price_change_pct: float
    regional_area_change_pct: float
    cold_storage_fill_pct: float
    cobweb_pressure_index: float      # 0-100
    oversupply_risk: RiskLevel
    action_badge: Literal["UNDER_PLANTED_OPPORTUNITY", "BALANCED_STABLE", "OVERCROWDED_CAUTION", "HERD_CRASH_TRAP"]
    advisory: BilingualText
    safer_alternative_id: Optional[str] = None
    safer_alternative_name: Optional[BilingualText] = None


class MarketRadarResponse(BaseModel):
    region_id: str
    season: SeasonType
    updated_at: str
    summary_headline: BilingualText
    high_risk_count: int
    opportunity_count: int
    signals: List[MarketCropSignal]


# ---------- ML Model Card (International Recruiter Transparency) ----------

class ModelMetricCard(BaseModel):
    model_name: str
    algorithm: str
    task_type: str
    training_samples: int
    metrics: Dict[str, float]
    top_features: List[Dict[str, float | str]]


class ModelCardResponse(BaseModel):
    system_name: str
    version: str
    trained_at: str
    models: List[ModelMetricCard]
    external_apis: List[Dict[str, str]]
    economic_frameworks: List[str]
