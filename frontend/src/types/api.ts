export type Lang = 'bn' | 'en';
export type AreaUnit = 'sqm' | 'decimal' | 'bigha' | 'acre' | 'hectare';
export type BighaStandard =
  | 'bd_standard_33_decimal'
  | 'bd_33_06_decimal'
  | 'west_bengal_20_katha'
  | 'assam'
  | 'bihar_up_pucca'
  | 'nepal_terai'
  | 'custom';
export type ProductionMethod = 'soil' | 'hydroponic' | 'protected_substrate' | 'aquaponic' | 'aeroponic';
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
  bigha_standard?: BighaStandard;
  custom_bigha_sqm?: number | null;
  bigha_sqm?: number;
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

export interface BighaPresetMeta {
  id: BighaStandard;
  name_en: string;
  name_bn: string;
  sqm_per_bigha: number;
  decimals_approx: number;
  region_note_en: string;
  region_note_bn: string;
  is_default: boolean;
}

export interface CatalogMetaResponse {
  regions: RegionMeta[];
  crops: CropMeta[];
  soil_defaults: Record<string, { n: number; p: number; k: number; ph: number; water_holding: number }>;
  currencies: Record<string, { code: string; symbol: string; per_bdt: number }>;
  area_units?: Array<{ id: AreaUnit; name_en: string; name_bn: string }>;
  bigha_presets?: BighaPresetMeta[];
  default_bigha_standard?: BighaStandard;
  production_methods?: Array<{ code: string; name_en: string; name_bn: string; category: string }>;
  hydro_system_types?: Array<{ id: string; name_en: string; name_bn: string }>;
  hydro_crop_defaults?: Record<string, Record<string, number | string>>;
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
  plot_id: number | null;
  plot_name: string | null;
  active_crop_id: number | null;
  crop_id: string | null;
  section_name: string | null;
  name: string;
  zone_name: string;
  depth_cm: number | null;
  dry_reference_pct: number | null;
  wet_reference_pct: number | null;
  is_active: boolean;
  freshness_window_minutes?: number;
  calibration_updated_at?: string | null;
  sensor_model?: string;
  created_at: string;
  latest_moisture_pct: number | null;
  latest_reading_at: string | null;
  latest_measured_at?: string | null;
  latest_source?: string | null;
  latest_unit?: string | null;
  latest_quality_status?: string | null;
  reading_is_fresh: boolean;
  reading_age_seconds?: number | null;
  connection_status?: 'fresh' | 'stale' | 'offline';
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
  bigha_standard?: BighaStandard;
  custom_bigha_sqm?: number | null;
  bigha_sqm?: number;
  production_method?: ProductionMethod;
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
  bigha_standard?: BighaStandard;
  custom_bigha_sqm?: number | null;
  bigha_sqm?: number;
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
  section_id?: number | null;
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

// ---------- Hydroponics Domain Types ----------

export type HydroSystemType = 'nft' | 'dwc' | 'substrate' | 'drip' | 'ebb_flow' | 'kratky' | 'aeroponic' | 'other';
export type HydroGrowthStage = 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'harvest' | 'completed' | 'terminated';
export type HydroCycleStatus = 'planned' | 'active' | 'harvested' | 'archived';
export type HydroEventType = 'dosing' | 'top_up' | 'full_refill' | 'water_change' | 'ph_adjust' | 'flush' | 'sanitation';
export type HydroAlertCategory =
  | 'pest' | 'disease' | 'root_rot' | 'algae'
  | 'pump_failure' | 'power_outage' | 'leak' | 'sanitation'
  | 'ph_drift' | 'ec_drift' | 'low_do' | 'high_water_temp' | 'sensor_offline' | 'other';
export type HydroAlertSeverity = 'info' | 'warning' | 'high' | 'critical';
export type HydroAlertStatus = 'open' | 'acknowledged' | 'resolved';
export type HydroCostCategory =
  | 'water' | 'nutrient' | 'electricity' | 'labor' | 'packaging'
  | 'seedling' | 'equipment' | 'sanitation' | 'other';

export interface HydroReservoirView {
  id: number;
  system_id: number;
  name: string;
  capacity_liters: number;
  current_volume_liters: number | null;
  target_ph_min: number;
  target_ph_max: number;
  target_ec_min_ms_cm: number;
  target_ec_max_ms_cm: number;
  target_do_min_mg_l: number;
  target_water_temp_min_c: number;
  target_water_temp_max_c: number;
  aeration_type: string;
  chiller_installed: boolean;
  status: 'active' | 'cleaning' | 'offline';
  latest_ph: number | null;
  latest_ec_ms_cm: number | null;
  latest_do_mg_l: number | null;
  latest_water_temp_c: number | null;
  latest_reading_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HydroSystemView {
  id: number;
  plot_id: number | null;
  plot_name: string | null;
  production_method: string;
  name: string;
  system_type: HydroSystemType;
  grow_zone: string;
  channel_count: number;
  bed_count: number;
  plant_site_capacity: number;
  used_plant_sites: number;
  remaining_plant_sites: number;
  growing_area_sqm: number;
  used_area_sqm: number;
  remaining_area_sqm: number;
  utilization_pct: number;
  active_cycles_count: number;
  open_alerts_count: number;
  status: 'active' | 'maintenance' | 'inactive' | 'archived';
  notes: string;
  created_at: string;
  updated_at: string;
  reservoirs: HydroReservoirView[];
}

export interface HydroRecipeView {
  id: number;
  recipe_code: string;
  version: number;
  parent_recipe_id: number | null;
  name: string;
  crop_id: string | null;
  growth_stage: 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'all_stages';
  target_ph_min: number;
  target_ph_max: number;
  target_ec_min_ms_cm: number;
  target_ec_max_ms_cm: number;
  part_a_ml_per_100l: number;
  part_b_ml_per_100l: number;
  micro_ml_per_100l: number;
  composition: Record<string, unknown>;
  notes: string;
  is_active: boolean;
  created_at: string;
}

export interface HydroCropCycleView {
  id: number;
  system_id: number;
  system_name: string;
  system_type: HydroSystemType;
  reservoir_id: number | null;
  reservoir_name: string | null;
  recipe_id: number | null;
  recipe_name: string | null;
  recipe_version: number | null;
  crop_id: string;
  crop_name_en: string;
  crop_name_bn: string;
  variety: string;
  seedling_batch_code: string;
  seeding_date: string | null;
  transplant_date: string;
  expected_harvest_date: string | null;
  days_since_transplant: number;
  plant_count: number;
  channel_or_bed_count: number;
  allocated_area_sqm: number;
  spacing_cm: number | null;
  growth_stage: HydroGrowthStage;
  status: HydroCycleStatus;
  notes: string;
  total_harvested_kg: number;
  total_marketable_kg: number;
  total_cost_bdt: number;
  total_revenue_bdt: number;
  created_at: string;
  updated_at: string;
}

export interface HydroSensorView {
  id: number;
  device_uid: string;
  system_id: number;
  system_name: string;
  reservoir_id: number | null;
  reservoir_name: string | null;
  name: string;
  sensor_kind: string;
  unit_map: Record<string, string>;
  calibration_date: string | null;
  calibration_meta: Record<string, unknown>;
  freshness_window_minutes: number;
  is_active: boolean;
  latest_reading_at: string | null;
  reading_is_fresh: boolean;
  reading_age_seconds: number | null;
  connection_status: 'fresh' | 'stale' | 'offline';
  latest_ph: number | null;
  latest_ec_ms_cm: number | null;
  latest_do_mg_l: number | null;
  latest_water_temp_c: number | null;
  latest_root_zone_temp_c: number | null;
  latest_quality_status: string | null;
  created_at: string;
  updated_at: string;
}

export interface HydroSensorCreated extends HydroSensorView {
  api_key: string;
}

export interface HydroReadingView {
  id: number;
  system_id: number;
  reservoir_id: number | null;
  sensor_id: number | null;
  cycle_id: number | null;
  source: 'iot_device' | 'manual' | 'gateway' | 'lab_meter';
  ph: number | null;
  ec_ms_cm: number | null;
  tds_ppm: number | null;
  dissolved_oxygen_mg_l: number | null;
  water_temp_c: number | null;
  root_zone_temp_c: number | null;
  water_level_pct: number | null;
  air_temp_c: number | null;
  humidity_pct: number | null;
  quality_status: 'valid' | 'suspect' | 'out_of_range' | 'uncalibrated';
  calibration_meta: Record<string, unknown>;
  measured_at: string;
  received_at: string;
  triggered_alerts: Array<{ id: number; category: string; severity: string; title: string }>;
}

export interface HydroReadingPage {
  total: number;
  limit: number;
  offset: number;
  items: HydroReadingView[];
}

export interface HydroReservoirEventView {
  id: number;
  reservoir_id: number;
  reservoir_name: string | null;
  cycle_id: number | null;
  recipe_id: number | null;
  recipe_name: string | null;
  recipe_version: number | null;
  event_type: HydroEventType;
  volume_liters: number | null;
  part_a_ml: number;
  part_b_ml: number;
  micro_ml: number;
  ph_adjuster_ml: number;
  ph_before: number | null;
  ph_after: number | null;
  ec_before_ms_cm: number | null;
  ec_after_ms_cm: number | null;
  notes: string;
  performed_at: string;
  created_at: string;
}

export interface HydroHarvestView {
  id: number;
  cycle_id: number;
  batch_code: string;
  harvested_at: string;
  total_yield_kg: number;
  marketable_yield_kg: number;
  grade_a_kg: number;
  grade_b_kg: number;
  rejected_kg: number;
  reject_reason: string;
  sale_price_per_kg_bdt: number;
  revenue_bdt: number;
  marketable_pct: number;
  buyer_channel: string;
  notes: string;
  created_at: string;
}

export interface HydroObservationAlertView {
  id: number;
  system_id: number;
  system_name: string | null;
  reservoir_id: number | null;
  cycle_id: number | null;
  category: HydroAlertCategory;
  severity: HydroAlertSeverity;
  status: HydroAlertStatus;
  title: string;
  details: string;
  action_taken: string;
  is_auto_generated: boolean;
  detected_at: string;
  resolved_at: string | null;
  created_at: string;
}

export interface HydroCostEntryView {
  id: number;
  system_id: number;
  cycle_id: number | null;
  category: HydroCostCategory;
  amount_bdt: number;
  quantity: number | null;
  unit: string;
  notes: string;
  incurred_at: string;
  created_at: string;
}

export interface HydroCycleProfitability {
  cycle_id: number;
  crop_id: string;
  crop_name_en: string;
  crop_name_bn: string;
  system_name: string;
  plant_count: number;
  channel_or_bed_count: number;
  allocated_area_sqm: number;
  total_yield_kg: number;
  marketable_yield_kg: number;
  rejected_kg: number;
  reject_rate_pct: number;
  total_revenue_bdt: number;
  cost_by_category_bdt: Record<string, number>;
  total_cost_bdt: number;
  net_profit_bdt: number;
  roi_pct: number;
  break_even_price_per_kg_bdt: number | null;
  cost_per_plant_bdt: number;
  profit_per_plant_bdt: number;
  cost_per_channel_or_bed_bdt: number;
  profit_per_channel_or_bed_bdt: number;
  cost_per_sqm_bdt: number;
  profit_per_sqm_bdt: number;
  profit_per_cycle_bdt: number;
  yield_per_sqm_kg: number;
  yield_per_plant_kg: number;
}
