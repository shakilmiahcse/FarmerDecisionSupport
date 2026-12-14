import type {
  ActiveCropFollowUp,
  AreaUnit,
  AuthResponse,
  AutoSeasonInfo,
  BighaStandard,
  CatalogMetaResponse,
  CropAdvisorResponse,
  DecisionLogItem,
  EconomicsResponse,
  FarmPlot,
  FarmProfileData,
  FarmProfileResponse,
  FertilizerStrategy,
  HydroAlertCategory,
  HydroAlertSeverity,
  HydroAlertStatus,
  HydroCostCategory,
  HydroCostEntryView,
  HydroCropCycleView,
  HydroCycleProfitability,
  HydroCycleStatus,
  HydroEventType,
  HydroGrowthStage,
  HydroHarvestView,
  HydroObservationAlertView,
  HydroReadingPage,
  HydroReadingView,
  HydroRecipeView,
  HydroReservoirEventView,
  HydroReservoirView,
  HydroSensorCreated,
  HydroSensorView,
  HydroSystemType,
  HydroSystemView,
  LocationSearchResult,
  MarketRadarResponse,
  MeResponse,
  ModelCardResponse,
  PersonalizedDashboardResponse,
  ProductionMethod,
  PublicOverviewResponse,
  ReverseGeocodeResponse,
  SoilSensorCreated,
  SoilSensorView,
  SeasonType,
  TravelOverrideInputs,
  WeatherAdvisoryResponse,
} from '../types/api';
import type { CropAllocationPayload } from '../components/CropAllocationModal';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';
const TOKEN_KEY = 'agripulse_token';

export function getApiBaseUrl(): string {
  return API_BASE || window.location.origin;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function requestJson<T>(url: string, options?: RequestInit, useAuth = false): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };

  if (useAuth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (Array.isArray(errBody?.detail)) {
        detail = errBody.detail
          .map((d: { loc?: string[]; msg?: string }) => {
            const field = d.loc?.slice(-1)[0];
            return field ? `${field}: ${d.msg}` : d.msg;
          })
          .filter(Boolean)
          .join(' • ');
      } else if (errBody?.detail) {
        detail = String(errBody.detail);
      }
    } catch {
      const text = await res.text();
      if (text) detail = text;
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getCatalog: () => requestJson<CatalogMetaResponse>('/api/v1/meta/catalog'),

  getModelCard: () => requestJson<ModelCardResponse>('/api/v1/ml/model-card'),

  // Location & Auto-Season Intelligence
  searchLocations: (q: string) =>
    requestJson<{ results: LocationSearchResult[] }>(
      `/api/v1/location/search?q=${encodeURIComponent(q)}`
    ),

  reverseGeocode: (lat: number, lon: number) =>
    requestJson<ReverseGeocodeResponse>(`/api/v1/location/reverse?lat=${lat}&lon=${lon}`),

  getAutoSeason: (lat = 24.8465, lon = 89.3773) =>
    requestJson<AutoSeasonInfo>(`/api/v1/location/season?lat=${lat}&lon=${lon}`),

  getPublicOverview: (params: { region_id?: string; lat?: number; lon?: number }) => {
    const qs = new URLSearchParams();
    if (params.region_id) qs.set('region_id', params.region_id);
    if (params.lat !== undefined && params.lon !== undefined) {
      qs.set('lat', String(params.lat));
      qs.set('lon', String(params.lon));
    }
    return requestJson<PublicOverviewResponse>(`/api/v1/public/overview?${qs.toString()}`);
  },

  // Authentication
  register: (body: {
    full_name: string;
    identifier: string;
    password: string;
    preferred_lang: 'bn' | 'en';
  }) =>
    requestJson<AuthResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { identifier: string; password: string }) =>
    requestJson<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMe: () => requestJson<MeResponse>('/api/v1/auth/me', undefined, true),

  triggerTestLiveNotification: () =>
    requestJson<{ delivered_connections: number; alert: Record<string, unknown> }>(
      '/api/v1/notifications/test-push',
      { method: 'POST' },
      true,
    ),

  getFarmPlots: () => requestJson<FarmPlot[]>('/api/v1/plots', undefined, true),

  createFarmPlot: (body: {
    name: string;
    area: number;
    area_unit: AreaUnit;
    bigha_standard?: BighaStandard;
    custom_bigha_sqm?: number | null;
    production_method?: ProductionMethod;
    location_name: string;
    sections?: Array<{
      name: string;
      area: number;
      terrain_type: 'high' | 'plain' | 'low' | 'haor';
      soil_type: string;
    }>;
  }) =>
    requestJson<FarmPlot>(
      '/api/v1/plots',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  updateFarmPlotSections: (
    plotId: number,
    sections: Array<{
      name: string;
      area: number;
      terrain_type: 'high' | 'plain' | 'low' | 'haor';
      soil_type: string;
    }>,
  ) =>
    requestJson<FarmPlot>(
      `/api/v1/plots/${plotId}/sections`,
      { method: 'PUT', body: JSON.stringify({ sections }) },
      true
    ),

  setDefaultFarmPlot: (plotId: number) =>
    requestJson<FarmPlot>(`/api/v1/plots/${plotId}/default`, { method: 'PUT' }, true),

  getSoilSensors: () =>
    requestJson<SoilSensorView[]>('/api/v1/sensors', undefined, true),

  createSoilSensor: (body: {
    active_crop_id: number;
    name: string;
    zone_name: string;
    depth_cm: number | null;
    dry_reference_pct: number | null;
    wet_reference_pct: number | null;
  }) =>
    requestJson<SoilSensorCreated>(
      '/api/v1/sensors',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  calibrateSoilSensor: (
    sensorId: number,
    body: { dry_reference_pct: number; wet_reference_pct: number }
  ) =>
    requestJson<SoilSensorView>(
      `/api/v1/sensors/${sensorId}/calibration`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),

  deactivateSoilSensor: (sensorId: number) =>
    requestJson<SoilSensorView>(`/api/v1/sensors/${sensorId}`, { method: 'DELETE' }, true),

  // Personalized Farmer Profile, Active Crop Follow-Up & Travel Mode
  updateFarmProfile: (body: FarmProfileData) =>
    requestJson<FarmProfileResponse>(
      '/api/v1/profile/farm',
      {
        method: 'PUT',
        body: JSON.stringify(body),
      },
      true
    ),

  getPersonalizedDashboard: (simulateRain: boolean, travel?: TravelOverrideInputs | null) => {
    const qs = new URLSearchParams({ simulate_rain: String(simulateRain) });
    if (travel) {
      qs.set('override_lat', String(travel.lat));
      qs.set('override_lon', String(travel.lon));
      qs.set('override_location_name', travel.location_name);
      if (travel.soil_type) qs.set('override_soil_type', travel.soil_type);
      if (travel.land_area) qs.set('override_land_area', String(travel.land_area));
      if (travel.labor_wage) qs.set('override_labor_wage', String(travel.labor_wage));
    }
    return requestJson<PersonalizedDashboardResponse>(
      `/api/v1/profile/dashboard?${qs.toString()}`,
      undefined,
      true
    );
  },

  startActiveCrop: (body: CropAllocationPayload) =>
    requestJson<ActiveCropFollowUp>(
      '/api/v1/profile/active-crop/start',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  toggleCareTask: (body: {
    active_crop_id: number;
    task_id: string;
    completed: boolean;
    title_en: string;
    title_bn: string;
    impact_bdt: number;
  }) =>
    requestJson<ActiveCropFollowUp>(
      '/api/v1/profile/active-crop/task',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  advanceCropDays: (active_crop_id: number, add_days = 15) =>
    requestJson<ActiveCropFollowUp>(
      '/api/v1/profile/active-crop/advance-days',
      { method: 'POST', body: JSON.stringify({ active_crop_id, add_days }) },
      true
    ),

  updateCropAllocation: (
    activeCropId: number,
    body: Omit<CropAllocationPayload, 'crop_id' | 'plot_id' | 'sowing_date'>
  ) =>
    requestJson<ActiveCropFollowUp>(
      `/api/v1/profile/active-crop/${activeCropId}/allocation`,
      { method: 'PUT', body: JSON.stringify(body) },
      true
    ),

  archiveActiveCrop: (activeCropId: number) =>
    requestJson<{ archived: boolean }>(
      `/api/v1/profile/active-crop/${activeCropId}`,
      { method: 'DELETE' },
      true
    ),

  saveDecisionLog: (body: {
    decision_type: string;
    crop_id?: string | null;
    title_en: string;
    title_bn: string;
    notes: string;
    estimated_impact_bdt: number;
  }) =>
    requestJson<DecisionLogItem>(
      '/api/v1/profile/decisions',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      true
    ),

  // Interactive Decision Endpoints
  getWeatherAdvisory: (params: {
    region_id: string;
    crop_id: string;
    land_area: number;
    area_unit: AreaUnit;
    simulate_rain?: boolean;
    lat?: number;
    lon?: number;
  }) => {
    const qs = new URLSearchParams({
      region_id: params.region_id,
      crop_id: params.crop_id,
      land_area: String(params.land_area),
      area_unit: params.area_unit,
      simulate_rain: String(Boolean(params.simulate_rain)),
    });
    if (params.lat !== undefined && params.lon !== undefined) {
      qs.set('lat', String(params.lat));
      qs.set('lon', String(params.lon));
    }
    return requestJson<WeatherAdvisoryResponse>(
      `/api/v1/weather/advisory?${qs.toString()}`,
      undefined,
      true
    );
  },

  getCropAdvisor: (body: {
    region_id: string;
    season: SeasonType;
    soil_type: string;
    soil_n: number;
    soil_p: number;
    soil_k: number;
    soil_ph: number;
    land_area: number;
    area_unit: AreaUnit;
    labor_wage_bdt: number;
    fertilizer_strategy: FertilizerStrategy;
  }) =>
    requestJson<CropAdvisorResponse>('/api/v1/decisions/crop-advisor', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getMarketRadar: (region_id: string, season: SeasonType) => {
    const qs = new URLSearchParams({ region_id, season });
    return requestJson<MarketRadarResponse>(`/api/v1/market/oversupply?${qs.toString()}`);
  },

  getEconomics: (body: {
    crop_id: string;
    region_id: string;
    soil_type: string;
    soil_n: number;
    soil_p: number;
    soil_k: number;
    soil_ph: number;
    land_area: number;
    area_unit: AreaUnit;
    labor_wage_bdt: number;
    custom_expected_price_bdt_kg?: number | null;
    irrigations_saved_by_weather: number;
  }) =>
    requestJson<EconomicsResponse>('/api/v1/decisions/economics', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // ---------- Hydroponics API ----------

  getHydroSystems: () =>
    requestJson<HydroSystemView[]>('/api/v1/hydroponics/systems', undefined, true),

  createHydroSystem: (body: {
    plot_id?: number | null;
    production_method?: 'hydroponic' | 'protected_substrate' | 'aquaponic' | 'aeroponic';
    name: string;
    system_type: HydroSystemType;
    grow_zone: string;
    channel_count: number;
    bed_count: number;
    plant_site_capacity: number;
    growing_area_sqm: number;
    notes?: string;
  }) =>
    requestJson<HydroSystemView>(
      '/api/v1/hydroponics/systems',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  createHydroReservoir: (body: {
    system_id: number;
    name: string;
    capacity_liters: number;
    current_volume_liters?: number | null;
    target_ph_min: number;
    target_ph_max: number;
    target_ec_min_ms_cm: number;
    target_ec_max_ms_cm: number;
    target_do_min_mg_l: number;
    target_water_temp_min_c: number;
    target_water_temp_max_c: number;
    aeration_type?: string;
    chiller_installed?: boolean;
  }) =>
    requestJson<HydroReservoirView>(
      '/api/v1/hydroponics/reservoirs',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  getHydroRecipes: () =>
    requestJson<HydroRecipeView[]>('/api/v1/hydroponics/recipes', undefined, true),

  createHydroRecipe: (body: {
    recipe_code: string;
    name: string;
    crop_id?: string | null;
    growth_stage: 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'all_stages';
    target_ph_min: number;
    target_ph_max: number;
    target_ec_min_ms_cm: number;
    target_ec_max_ms_cm: number;
    part_a_ml_per_100l: number;
    part_b_ml_per_100l: number;
    micro_ml_per_100l: number;
    notes?: string;
  }) =>
    requestJson<HydroRecipeView>(
      '/api/v1/hydroponics/recipes',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  getHydroReservoirEvents: (params?: { reservoir_id?: number; cycle_id?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.reservoir_id) qs.set('reservoir_id', String(params.reservoir_id));
    if (params?.cycle_id) qs.set('cycle_id', String(params.cycle_id));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<HydroReservoirEventView[]>(`/api/v1/hydroponics/reservoir-events${suffix}`, undefined, true);
  },

  createHydroReservoirEvent: (body: {
    reservoir_id: number;
    cycle_id?: number | null;
    recipe_id?: number | null;
    event_type: HydroEventType;
    volume_liters?: number | null;
    part_a_ml?: number;
    part_b_ml?: number;
    micro_ml?: number;
    ph_adjuster_ml?: number;
    ph_before?: number | null;
    ph_after?: number | null;
    ec_before_ms_cm?: number | null;
    ec_after_ms_cm?: number | null;
    notes?: string;
  }) =>
    requestJson<HydroReservoirEventView>(
      '/api/v1/hydroponics/reservoir-events',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  getHydroCycles: (params?: { system_id?: number; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.system_id) qs.set('system_id', String(params.system_id));
    if (params?.status) qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<HydroCropCycleView[]>(`/api/v1/hydroponics/cycles${suffix}`, undefined, true);
  },

  createHydroCycle: (body: {
    system_id: number;
    reservoir_id?: number | null;
    recipe_id?: number | null;
    crop_id: string;
    variety?: string;
    seedling_batch_code?: string;
    seeding_date?: string | null;
    transplant_date: string;
    expected_harvest_date?: string | null;
    plant_count: number;
    channel_or_bed_count: number;
    allocated_area_sqm: number;
    spacing_cm?: number | null;
    growth_stage?: HydroGrowthStage;
    notes?: string;
  }) =>
    requestJson<HydroCropCycleView>(
      '/api/v1/hydroponics/cycles',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  updateHydroCycle: (
    cycleId: number,
    body: {
      growth_stage?: HydroGrowthStage;
      status?: HydroCycleStatus;
      recipe_id?: number;
      reservoir_id?: number;
      notes?: string;
    }
  ) =>
    requestJson<HydroCropCycleView>(
      `/api/v1/hydroponics/cycles/${cycleId}`,
      { method: 'PATCH', body: JSON.stringify(body) },
      true
    ),

  getHydroCycleProfitability: (cycleId: number) =>
    requestJson<HydroCycleProfitability>(
      `/api/v1/hydroponics/cycles/${cycleId}/profitability`,
      undefined,
      true
    ),

  getHydroSensors: (systemId?: number) => {
    const suffix = systemId ? `?system_id=${systemId}` : '';
    return requestJson<HydroSensorView[]>(`/api/v1/hydroponics/sensors${suffix}`, undefined, true);
  },

  createHydroSensor: (body: {
    system_id: number;
    reservoir_id?: number | null;
    name: string;
    sensor_kind: string;
    freshness_window_minutes?: number;
  }) =>
    requestJson<HydroSensorCreated>(
      '/api/v1/hydroponics/sensors',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  getHydroReadings: (params?: { system_id?: number; reservoir_id?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.system_id) qs.set('system_id', String(params.system_id));
    if (params?.reservoir_id) qs.set('reservoir_id', String(params.reservoir_id));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<HydroReadingPage>(`/api/v1/hydroponics/readings${suffix}`, undefined, true);
  },

  recordHydroReading: (body: {
    system_id: number;
    reservoir_id?: number | null;
    sensor_id?: number | null;
    cycle_id?: number | null;
    source?: 'manual' | 'iot_device' | 'gateway' | 'lab_meter';
    ph?: number | null;
    ec_ms_cm?: number | null;
    dissolved_oxygen_mg_l?: number | null;
    water_temp_c?: number | null;
    root_zone_temp_c?: number | null;
    water_level_pct?: number | null;
    quality_status?: 'valid' | 'suspect' | 'out_of_range' | 'uncalibrated';
  }) =>
    requestJson<HydroReadingView>(
      '/api/v1/hydroponics/readings',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  getHydroHarvests: (cycleId?: number) => {
    const suffix = cycleId ? `?cycle_id=${cycleId}` : '';
    return requestJson<HydroHarvestView[]>(`/api/v1/hydroponics/harvests${suffix}`, undefined, true);
  },

  createHydroHarvest: (body: {
    cycle_id: number;
    batch_code?: string;
    total_yield_kg: number;
    marketable_yield_kg: number;
    grade_a_kg?: number;
    grade_b_kg?: number;
    rejected_kg?: number;
    reject_reason?: string;
    sale_price_per_kg_bdt: number;
    buyer_channel?: string;
    notes?: string;
  }) =>
    requestJson<HydroHarvestView>(
      '/api/v1/hydroponics/harvests',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  getHydroAlerts: (params?: { system_id?: number; status?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.system_id) qs.set('system_id', String(params.system_id));
    if (params?.status) qs.set('status', params.status);
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<HydroObservationAlertView[]>(`/api/v1/hydroponics/alerts${suffix}`, undefined, true);
  },

  createHydroAlert: (body: {
    system_id: number;
    reservoir_id?: number | null;
    cycle_id?: number | null;
    category: HydroAlertCategory;
    severity: HydroAlertSeverity;
    title: string;
    details?: string;
    action_taken?: string;
  }) =>
    requestJson<HydroObservationAlertView>(
      '/api/v1/hydroponics/alerts',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),

  updateHydroAlertStatus: (alertId: number, body: { status: HydroAlertStatus; action_taken?: string }) =>
    requestJson<HydroObservationAlertView>(
      `/api/v1/hydroponics/alerts/${alertId}`,
      { method: 'PATCH', body: JSON.stringify(body) },
      true
    ),

  getHydroCosts: (params?: { system_id?: number; cycle_id?: number }) => {
    const qs = new URLSearchParams();
    if (params?.system_id) qs.set('system_id', String(params.system_id));
    if (params?.cycle_id) qs.set('cycle_id', String(params.cycle_id));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<HydroCostEntryView[]>(`/api/v1/hydroponics/costs${suffix}`, undefined, true);
  },

  createHydroCost: (body: {
    system_id: number;
    cycle_id?: number | null;
    category: HydroCostCategory;
    amount_bdt: number;
    quantity?: number | null;
    unit?: string;
    notes?: string;
  }) =>
    requestJson<HydroCostEntryView>(
      '/api/v1/hydroponics/costs',
      { method: 'POST', body: JSON.stringify(body) },
      true
    ),
};
