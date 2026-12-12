export type Lang = 'bn' | 'en';
export type AreaUnit = 'bigha' | 'acre' | 'hectare';
export type SeasonType = 'rabi' | 'kharif_1' | 'kharif_2';
export type FertilizerStrategy = 'hybrid' | 'organic' | 'chemical';
export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface BilingualText {
  en: string;
  bn: string;
}

export interface AutoSeasonInfo {
  season: SeasonType;
  label: BilingualText;
  window: BilingualText;
  detected_date: string;
  reason: BilingualText;
}

export interface LocationSearchResult {
  name: string;
  name_bn: string;
  admin: string;
  country: string;
  lat: number;
  lon: number;
  region_id: string;
}

export interface ReverseGeocodeResponse {
  lat: number;
  lon: number;
  location_name_en: string;
  location_name_bn: string;
  country: string;
  nearest_region_id: string;
  season: SeasonType;
  season_label: BilingualText;
  season_reason: BilingualText;
}

export interface HourlyForecastPoint {
  timestamp: string;
  hour_offset: number;
  temp_c: number;
  humidity_pct: number;
  rain_mm: number;
  rain_prob_pct: number;
  wind_kmh: number;
  soil_moisture_pct: number;
  et0_mm: number;
}

export interface IrrigationDecision {
  status: 'HOLD_RAIN_COMING' | 'IRRIGATE_NOW' | 'OPTIMAL_MOISTURE' | 'HEAT_STRESS_SPLIT';
  severity: 'success' | 'warning' | 'danger' | 'info';
  headline: BilingualText;
  explanation: BilingualText;
  action_steps: BilingualText[];
  next_rain_hours: number | null;
  expected_rain_48h_mm: number;
  max_rain_prob_48h_pct: number;
  current_soil_moisture_pct: number;
  estimated_savings_bdt: number;
  recommended_water_mm: number;
}

export interface SprayWindowDecision {
  is_safe_now: boolean;
  status: 'SAFE_TO_SPRAY' | 'WAIT_WIND_OR_RAIN' | 'DO_NOT_SPRAY';
  headline: BilingualText;
  detail: BilingualText;
  best_window_hours: string | null;
}

export interface PestWeatherRisk {
  risk_level: RiskLevel;
  disease_watch: BilingualText;
  advice: BilingualText;
  trigger_metrics: string;
}

export interface DailyDecisionCard {
  id: string;
  category: 'irrigation' | 'spray' | 'pest' | 'market' | 'fertilizer' | 'harvest';
  priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'GOOD';
  title: BilingualText;
  summary: BilingualText;
  impact_bdt: number | null;
}

export interface WeatherAdvisoryResponse {
  region_id: string;
  region_name: BilingualText;
  data_source: string;
  fetched_at: string;
  live_api_connected: boolean;
  current_temp_c: number;
  current_humidity_pct: number;
  current_wind_kmh: number;
  current_soil_moisture_pct: number;
  soil_moisture_source?: 'weather_model' | 'sensor';
  soil_sensor_readings_used?: number;
  soil_sensor_latest_reading_at?: string | null;
  rain_next_24h_mm: number;
  rain_next_72h_mm: number;
  irrigation: IrrigationDecision;
  spray_window: SprayWindowDecision;
  pest_risk: PestWeatherRisk;
  daily_decisions: DailyDecisionCard[];
  hourly_forecast: HourlyForecastPoint[];
}

export interface FeatureContribution {
  feature: string;
  label: BilingualText;
  impact_score: number;
  direction: 'positive' | 'negative' | 'neutral';
}

export interface CropRecommendationItem {
  crop_id: string;
  name: BilingualText;
  category: string;
  duration_days: number;
  season_match: boolean;
  suitability_score: number;
  predicted_yield_kg_ha: number;
  predicted_yield_for_plot_kg: number;
  yield_confidence_low_kg: number;
  yield_confidence_high_kg: number;
  current_spot_price_bdt_kg: number;
  forecast_harvest_price_bdt_kg: number;
  price_change_pct: number;
  oversupply_risk: RiskLevel;
  oversupply_risk_score: number;
  regional_area_change_pct: number;
  herd_trap_warning: BilingualText | null;
  total_cost_bdt: number;
  expected_revenue_bdt: number;
  expected_net_profit_bdt: number;
  crash_scenario_profit_bdt: number;
  roi_pct: number;
  break_even_price_bdt_kg: number;
  decision_score: number;
  verdict: 'STRONG_BUY_PLANT' | 'GOOD_OPTION' | 'CAUTION_MARKET_RISK' | 'AVOID_LOSS_RISK';
  verdict_reason: BilingualText;
  top_drivers: FeatureContribution[];
}

export interface CropAdvisorResponse {
  region_id: string;
  season: SeasonType;
  land_area: number;
  area_unit: AreaUnit;
  area_hectares: number;
  weather_context: Record<string, number>;
  model_version: string;
  top_recommendation: CropRecommendationItem;
  herd_trap_alerts: CropRecommendationItem[];
  recommendations: CropRecommendationItem[];
}

export interface CostBreakdown {
  seed_bdt: number;
  labor_bdt: number;
  fertilizer_bdt: number;
  irrigation_bdt: number;
  pest_control_bdt: number;
  harvest_transport_bdt: number;
  total_cost_bdt: number;
}

export interface StrategyComparison {
  strategy: FertilizerStrategy;
  label: BilingualText;
  description: BilingualText;
  expected_yield_kg: number;
  farmgate_price_bdt_kg: number;
  cost_breakdown: CostBreakdown;
  gross_revenue_bdt: number;
  net_profit_bdt: number;
  crash_net_profit_bdt: number;
  roi_pct: number;
  break_even_price_bdt_kg: number;
  soil_health_index: number;
  weather_irrigation_savings_bdt: number;
  recommended: boolean;
}

export interface EconomicsResponse {
  crop_id: string;
  crop_name: BilingualText;
  land_area: number;
  area_unit: AreaUnit;
  labor_wage_bdt: number;
  total_labor_days: number;
  baseline_harvest_price_bdt_kg: number;
  crash_price_bdt_kg: number;
  best_strategy: FertilizerStrategy;
  summary_advice: BilingualText;
  strategies: StrategyComparison[];
}

export interface MarketCropSignal {
  crop_id: string;
  name: BilingualText;
  category: string;
  current_spot_price_bdt_kg: number;
  historical_avg_price_bdt_kg: number;
  forecast_harvest_price_bdt_kg: number;
  expected_price_change_pct: number;
  regional_area_change_pct: number;
  cold_storage_fill_pct: number;
  cobweb_pressure_index: number;
  oversupply_risk: RiskLevel;
  action_badge:
    | 'UNDER_PLANTED_OPPORTUNITY'
    | 'BALANCED_STABLE'
    | 'OVERCROWDED_CAUTION'
    | 'HERD_CRASH_TRAP';
  advisory: BilingualText;
  safer_alternative_id: string | null;
  safer_alternative_name: BilingualText | null;
}

export interface MarketRadarResponse {
  region_id: string;
  season: SeasonType;
  updated_at: string;
  summary_headline: BilingualText;
  high_risk_count: number;
  opportunity_count: number;
  signals: MarketCropSignal[];
}

export interface ModelMetricCard {
  model_name: string;
  algorithm: string;
  task_type: string;
  training_samples: number;
  metrics: Record<string, number>;
  top_features: Array<{ feature: string; importance_pct: number }>;
}

export interface ModelCardResponse {
  system_name: string;
  version: string;
  trained_at: string;
  models: ModelMetricCard[];
  external_apis: Array<{ name: string; endpoint: string; telemetry: string }>;
  economic_frameworks: string[];
}

export interface RegionMeta {
  id: string;
  name_en: string;
  name_bn: string;
  country: string;
  lat: number;
  lon: number;
  default_soil: string;
  default_labor_wage_bdt: number;
  agro_zone: string;
  currency: {
    code: string;
    symbol: string;
    per_bdt: number;
  };
}

export interface CropMeta {
  id: string;
  name_en: string;
  name_bn: string;
  category: string;
  seasons: SeasonType[];
  duration_days: number;
}

export interface CatalogMetaResponse {
  regions: RegionMeta[];
  crops: CropMeta[];
  soil_defaults: Record<string, { n: number; p: number; k: number; ph: number; water_holding: number }>;
  currencies: Record<string, { code: string; symbol: string; per_bdt: number }>;
}

export interface UserPublic {
  id: number;
  full_name: string;
  identifier: string;
  preferred_lang: string;
  created_at: string;
}

export interface SoilSensorView {
  id: number;
  device_uid: string;
  plot_id: number;
  plot_name: string;
  active_crop_id: number | null;
  crop_id: string | null;
  section_name: string | null;
  name: string;
  zone_name: string;
  depth_cm: number | null;
  dry_reference_pct: number | null;
  wet_reference_pct: number | null;
  is_active: boolean;
  created_at: string;
  latest_moisture_pct: number | null;
  latest_reading_at: string | null;
  reading_is_fresh: boolean;
  calibrated_moisture_pct: number | null;
}

export interface SoilSensorCreated extends SoilSensorView {
  api_key: string;
}

export interface FarmPlot {
  id: number;
  name: string;
  area: number;
  area_unit: AreaUnit;
  location_name: string;
  is_default: boolean;
  created_at: string;
  sensor_count: number;
  used_area: number;
  remaining_area: number;
  utilization_pct: number;
  sections: FarmPlotSection[];
}

export interface FarmPlotSection {
  id: number;
  plot_id: number;
  name: string;
  area: number;
  area_unit: AreaUnit;
  terrain_type: 'high' | 'plain' | 'low' | 'haor';
  soil_type: string;
  used_area: number;
  remaining_area: number;
  utilization_pct: number;
}

export interface FarmProfileData {
  farm_name: string;
  region_id: string;
  location_name: string;
  home_lat: number;
  home_lon: number;
  soil_type: string;
  soil_n: number;
  soil_p: number;
  soil_k: number;
  soil_ph: number;
  land_area: number;
  area_unit: AreaUnit;
  labor_wage_bdt: number;
  fertilizer_strategy: FertilizerStrategy;
  current_crop_id: string;
  budget_bdt: number;
  has_cold_storage: boolean;
  start_tracking_crop?: boolean;
  plot_sections?: Array<{
    name: string;
    area: number;
    terrain_type: 'high' | 'plain' | 'low' | 'haor';
    soil_type: string;
  }>;
}

export interface FarmProfileResponse extends FarmProfileData {
  id: number;
  user_id: number;
  season: SeasonType;
  onboarding_completed: boolean;
  updated_at: string;
}

export interface CareTaskItem {
  task_id: string;
  title: BilingualText;
  detail: BilingualText;
  impact_bdt: number;
  completed: boolean;
}

export interface CropStageTimelineItem {
  key: string;
  name: BilingualText;
  day_range: string;
  status: 'completed' | 'current' | 'upcoming';
}

export interface ActiveCropFollowUp {
  id: number;
  crop_id: string;
  crop_name: BilingualText;
  plot_id: number | null;
  plot_name: string | null;
  plot_area: number;
  plot_area_unit: AreaUnit;
  plot_used_area: number;
  plot_remaining_area: number;
  section_name: string;
  allocated_area: number;
  area_unit: AreaUnit;
  terrain_type: 'high' | 'plain' | 'low' | 'haor';
  flooded_start_month: number | null;
  flooded_end_month: number | null;
  flood_period_active: boolean;
  irrigation: IrrigationDecision;
  sowing_date: string;
  days_elapsed: number;
  total_duration_days: number;
  progress_pct: number;
  current_stage_key: string;
  current_stage_name: BilingualText;
  stage_goal: BilingualText;
  weather_followup: BilingualText;
  tasks: CareTaskItem[];
  timeline: CropStageTimelineItem[];
}

export interface DecisionLogItem {
  id: number;
  decision_type: string;
  crop_id: string | null;
  title_en: string;
  title_bn: string;
  notes: string;
  estimated_impact_bdt: number;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserPublic;
  farm_profile: FarmProfileResponse;
}

export interface MeResponse {
  user: UserPublic;
  farm_profile: FarmProfileResponse;
  decision_logs: DecisionLogItem[];
  total_estimated_savings_bdt: number;
}

export interface PublicOverviewResponse {
  featured_region_id: string;
  featured_region_name: BilingualText;
  auto_season: AutoSeasonInfo;
  live_temp_c: number;
  live_humidity_pct: number;
  live_soil_moisture_pct: number;
  live_api_connected: boolean;
  weather_data_source?: string;
  public_weather_tip: BilingualText;
  high_risk_crop_count: number;
  safe_opportunity_count: number;
  top_market_warning: BilingualText;
  top_safe_crop_teaser: BilingualText;
  crops_supported: number;
  regions_supported: number;
  yield_model_r2: number;
  market_model_r2?: number;
  country: string;
  currency_code: string;
  currency_symbol: string;
  crop_model_top3_accuracy: number;
}

export interface TravelLocationContext {
  is_travel_mode: boolean;
  active_location_name: string;
  active_lat: number;
  active_lon: number;
  distance_from_home_km: number;
  home_location_name: string;
}

export interface PersonalizedInsight {
  budget_status: 'WITHIN_BUDGET' | 'OVER_BUDGET';
  budget_message: BilingualText;
  storage_advice: BilingualText;
  personalized_headline: BilingualText;
}

export interface PersonalizedDashboardResponse {
  user: UserPublic;
  farm_profile: FarmProfileResponse;
  auto_season: AutoSeasonInfo;
  location_context: TravelLocationContext;
  active_crop_followup: ActiveCropFollowUp | null;
  active_crop_followups: ActiveCropFollowUp[];
  insight: PersonalizedInsight;
  weather: WeatherAdvisoryResponse;
  crop_advisor: CropAdvisorResponse;
  market_radar: MarketRadarResponse;
  economics: EconomicsResponse;
  decision_logs: DecisionLogItem[];
  total_estimated_savings_bdt: number;
}

export interface TravelOverrideInputs {
  lat: number;
  lon: number;
  location_name: string;
  soil_type?: string;
  land_area?: number;
  labor_wage?: number;
}
