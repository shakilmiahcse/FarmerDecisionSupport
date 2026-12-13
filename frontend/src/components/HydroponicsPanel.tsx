import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Beaker,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Droplets,
  FlaskConical,
  Layers,
  Plus,
  RefreshCw,
  Sprout,
  Thermometer,
  Waves,
} from 'lucide-react';
import { api } from '../services/api';
import { formatBDT } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import type {
  CropMeta,
  HydroAlertCategory,
  HydroAlertSeverity,
  HydroCostCategory,
  HydroCostEntryView,
  HydroCropCycleView,
  HydroCycleProfitability,
  HydroEventType,
  HydroGrowthStage,
  HydroHarvestView,
  HydroObservationAlertView,
  HydroReadingView,
  HydroRecipeView,
  HydroReservoirEventView,
  HydroSensorCreated,
  HydroSensorView,
  HydroSystemType,
  HydroSystemView,
  Lang,
} from '../types/api';

interface Props {
  lang: Lang;
  crops: CropMeta[];
}

type HydroTab = 'systems' | 'cycles' | 'telemetry' | 'nutrients' | 'harvest_alerts' | 'profitability';

const SYSTEM_TYPE_LABELS: Record<HydroSystemType, { en: string; bn: string }> = {
  nft: { en: 'NFT (Nutrient Film Channel)', bn: 'এনএফটি (নিউট্রিয়েন্ট ফিল্ম চ্যানেল)' },
  dwc: { en: 'DWC (Deep Water Culture)', bn: 'ডিডব্লিউসি (ডিপ ওয়াটার কালচার)' },
  substrate: { en: 'Substrate / Cocopeat Dutch Bucket', bn: 'সাবস্ট্রেট / কোকোপিট ডাচ বাকেট' },
  drip: { en: 'Drip Fertigation', bn: 'ড্রিপ ফার্টিগেশন' },
  ebb_flow: { en: 'Ebb & Flow', bn: 'এব অ্যান্ড ফ্লো' },
  kratky: { en: 'Kratky Passive', bn: 'ক্র্যাটকি প্যাসিভ' },
  aeroponic: { en: 'Aeroponic Tower / Mist', bn: 'অ্যারোপনিক মিস্ট' },
  other: { en: 'Other Soilless', bn: 'অন্যান্য হাইড্রোপনিক' },
};

const GROWTH_STAGE_LABELS: Record<HydroGrowthStage, { en: string; bn: string }> = {
  seedling: { en: 'Seedling', bn: 'চারা' },
  vegetative: { en: 'Vegetative', bn: 'বৃদ্ধি ধাপ' },
  flowering: { en: 'Flowering', bn: 'ফুল ধরা' },
  fruiting: { en: 'Fruiting', bn: 'ফল ধারণ' },
  harvest: { en: 'Harvesting', bn: 'সংগ্রহ পর্যায়' },
  completed: { en: 'Completed', bn: 'সম্পন্ন' },
  terminated: { en: 'Terminated', bn: 'বন্ধ' },
};

const COST_CAT_LABELS: Record<HydroCostCategory, { en: string; bn: string }> = {
  water: { en: 'Water', bn: 'পানি' },
  nutrient: { en: 'Nutrients (A/B/Micro)', bn: 'নিউট্রিয়েন্ট সার' },
  electricity: { en: 'Electricity (Pumps/Lights)', bn: 'বিদ্যুৎ (পাম্প/লাইট)' },
  labor: { en: 'Labor', bn: 'শ্রম / মজুরি' },
  packaging: { en: 'Packaging', bn: 'প্যাকেজিং' },
  seedling: { en: 'Seedlings / Plugs', bn: 'চারা / কোকো-প্লাগ' },
  equipment: { en: 'Equipment / Depreciation', bn: 'যন্ত্রপাতি ও অবচয়' },
  sanitation: { en: 'Sanitation', bn: 'জীবাণুমুক্তকরণ' },
  other: { en: 'Other', bn: 'অন্যান্য' },
};

const ALERT_CAT_LABELS: Record<HydroAlertCategory, { en: string; bn: string }> = {
  pump_failure: { en: 'Pump Failure', bn: 'পাম্প বিকল' },
  power_outage: { en: 'Power Outage', bn: 'বিদ্যুৎ বিচ্ছিন্ন' },
  leak: { en: 'Pipe / Tank Leak', bn: 'পাইপ / ট্যাংক লিক' },
  sanitation: { en: 'Sanitation / Biofilm', bn: 'স্যানিটেশন / জীবাণু' },
  pest: { en: 'Pest Observation', bn: 'পোকামাকড় পর্যবেক্ষণ' },
  disease: { en: 'Disease Symptom', bn: 'রোগের লক্ষণ' },
  root_rot: { en: 'Root Rot (Pythium)', bn: 'শিকড় পচা' },
  algae: { en: 'Algae Buildup', bn: 'শ্যাওলা জমা' },
  ph_drift: { en: 'pH Drift', bn: 'pH বিচ্যুতি' },
  ec_drift: { en: 'EC Drift', bn: 'EC বিচ্যুতি' },
  low_do: { en: 'Low Dissolved Oxygen', bn: 'দ্রবীভূত অক্সিজেন কম' },
  high_water_temp: { en: 'Water Temp Alert', bn: 'পানির তাপমাত্রা সতর্কতা' },
  sensor_offline: { en: 'Sensor Offline', bn: 'সেন্সর অফলাইন' },
  other: { en: 'Other', bn: 'অন্যান্য' },
};

export const HydroponicsPanel: React.FC<Props> = ({ lang, crops }) => {
  const currency = useCurrency();
  const [tab, setTab] = useState<HydroTab>('systems');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [systems, setSystems] = useState<HydroSystemView[]>([]);
  const [cycles, setCycles] = useState<HydroCropCycleView[]>([]);
  const [recipes, setRecipes] = useState<HydroRecipeView[]>([]);
  const [sensors, setSensors] = useState<HydroSensorView[]>([]);
  const [readings, setReadings] = useState<HydroReadingView[]>([]);
  const [events, setEvents] = useState<HydroReservoirEventView[]>([]);
  const [harvests, setHarvests] = useState<HydroHarvestView[]>([]);
  const [alerts, setAlerts] = useState<HydroObservationAlertView[]>([]);
  const [costs, setCosts] = useState<HydroCostEntryView[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState<number | null>(null);
  const [profitability, setProfitability] = useState<HydroCycleProfitability | null>(null);
  const [createdSensorKey, setCreatedSensorKey] = useState<HydroSensorCreated | null>(null);

  // Forms
  const [sysForm, setSysForm] = useState({
    name: '',
    system_type: 'nft' as HydroSystemType,
    grow_zone: 'Greenhouse Zone A',
    channel_count: '12',
    bed_count: '0',
    plant_site_capacity: '240',
    growing_area_sqm: '36',
    notes: '',
  });
  const [resForm, setResForm] = useState({
    system_id: '',
    name: 'Main Reservoir T1',
    capacity_liters: '500',
    current_volume_liters: '450',
    target_ph_min: '5.5',
    target_ph_max: '6.3',
    target_ec_min_ms_cm: '1.2',
    target_ec_max_ms_cm: '2.0',
    target_do_min_mg_l: '6.0',
    target_water_temp_min_c: '18',
    target_water_temp_max_c: '24',
    chiller_installed: false,
  });
  const [cycleForm, setCycleForm] = useState({
    system_id: '',
    reservoir_id: '',
    recipe_id: '',
    crop_id: 'lettuce',
    variety: 'Butterhead Green',
    seedling_batch_code: 'SB-01',
    transplant_date: new Date().toISOString().slice(0, 10),
    plant_count: '120',
    channel_or_bed_count: '6',
    allocated_area_sqm: '18',
    spacing_cm: '20',
    growth_stage: 'seedling' as HydroGrowthStage,
    notes: '',
  });
  const [readingForm, setReadingForm] = useState({
    system_id: '',
    reservoir_id: '',
    cycle_id: '',
    ph: '5.9',
    ec_ms_cm: '1.5',
    dissolved_oxygen_mg_l: '7.2',
    water_temp_c: '21.5',
    root_zone_temp_c: '21.0',
    water_level_pct: '88',
  });
  const [sensorForm, setSensorForm] = useState({
    system_id: '',
    reservoir_id: '',
    name: 'Tank-1 pH/EC/DO Probe',
    sensor_kind: 'multiparameter',
  });
  const [recipeForm, setRecipeForm] = useState({
    recipe_code: 'LEAFY-STD',
    name: 'Leafy Greens Standard A+B',
    crop_id: 'lettuce',
    growth_stage: 'vegetative' as 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'all_stages',
    target_ph_min: '5.5',
    target_ph_max: '6.2',
    target_ec_min_ms_cm: '1.0',
    target_ec_max_ms_cm: '1.6',
    part_a_ml_per_100l: '250',
    part_b_ml_per_100l: '250',
    micro_ml_per_100l: '50',
    notes: '',
  });
  const [eventForm, setEventForm] = useState({
    reservoir_id: '',
    cycle_id: '',
    recipe_id: '',
    event_type: 'dosing' as HydroEventType,
    volume_liters: '100',
    part_a_ml: '250',
    part_b_ml: '250',
    micro_ml: '50',
    ph_before: '6.6',
    ph_after: '5.9',
    ec_before_ms_cm: '0.9',
    ec_after_ms_cm: '1.5',
    notes: '',
  });
  const [harvestForm, setHarvestForm] = useState({
    cycle_id: '',
    total_yield_kg: '28',
    marketable_yield_kg: '25.5',
    grade_a_kg: '20',
    grade_b_kg: '5.5',
    rejected_kg: '2.5',
    reject_reason: 'Tip burn on outer leaves',
    sale_price_per_kg_bdt: '260',
    buyer_channel: 'Supermarket / Direct',
  });
  const [alertForm, setAlertForm] = useState({
    system_id: '',
    reservoir_id: '',
    cycle_id: '',
    category: 'pump_failure' as HydroAlertCategory,
    severity: 'high' as HydroAlertSeverity,
    title: '',
    details: '',
  });
  const [costForm, setCostForm] = useState({
    system_id: '',
    cycle_id: '',
    category: 'nutrient' as HydroCostCategory,
    amount_bdt: '1200',
    quantity: '5',
    unit: 'L',
    notes: '',
  });

  const allReservoirs = useMemo(
    () => systems.flatMap((s) => s.reservoirs.map((r) => ({ ...r, system_name: s.name }))),
    [systems],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sysData, cycData, recData, senData, rdgData, evData, harvData, alData, costData] =
        await Promise.all([
          api.getHydroSystems(),
          api.getHydroCycles(),
          api.getHydroRecipes(),
          api.getHydroSensors(),
          api.getHydroReadings({ limit: 30 }),
          api.getHydroReservoirEvents({ limit: 30 }),
          api.getHydroHarvests(),
          api.getHydroAlerts({ limit: 40 }),
          api.getHydroCosts(),
        ]);
      setSystems(sysData);
      setCycles(cycData);
      setRecipes(recData);
      setSensors(senData);
      setReadings(rdgData.items);
      setEvents(evData);
      setHarvests(harvData);
      setAlerts(alData);
      setCosts(costData);

      if (sysData.length > 0) {
        const firstSys = String(sysData[0].id);
        const firstRes = sysData[0].reservoirs[0] ? String(sysData[0].reservoirs[0].id) : '';
        setResForm((f) => (f.system_id ? f : { ...f, system_id: firstSys }));
        setCycleForm((f) => (f.system_id ? f : { ...f, system_id: firstSys, reservoir_id: firstRes }));
        setReadingForm((f) => (f.system_id ? f : { ...f, system_id: firstSys, reservoir_id: firstRes }));
        setSensorForm((f) => (f.system_id ? f : { ...f, system_id: firstSys, reservoir_id: firstRes }));
        setAlertForm((f) => (f.system_id ? f : { ...f, system_id: firstSys, reservoir_id: firstRes }));
        setCostForm((f) => (f.system_id ? f : { ...f, system_id: firstSys }));
        if (firstRes) {
          setEventForm((f) => (f.reservoir_id ? f : { ...f, reservoir_id: firstRes }));
        }
      }
      if (cycData.length > 0) {
        const firstCyc = cycData[0].id;
        setSelectedCycleId((cur) => cur ?? firstCyc);
        setHarvestForm((f) => (f.cycle_id ? f : { ...f, cycle_id: String(firstCyc) }));
        setCostForm((f) => (f.cycle_id ? f : { ...f, cycle_id: String(firstCyc) }));
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load hydroponic data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedCycleId) {
      setProfitability(null);
      return;
    }
    api
      .getHydroCycleProfitability(selectedCycleId)
      .then(setProfitability)
      .catch(() => setProfitability(null));
  }, [selectedCycleId, harvests.length, costs.length]);

  const runAction = async (fn: () => Promise<void>, successMsg: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(successMsg);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      setBusy(false);
    }
  };

  const hydroCropOptions = useMemo(() => {
    const preferred = ['lettuce', 'spinach', 'kale', 'swiss_chard', 'tomato', 'cucumber', 'bell_pepper', 'strawberry', 'chili', 'broccoli'];
    const sorted = [...crops].sort((a, b) => {
      const ia = preferred.indexOf(a.id);
      const ib = preferred.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name_en.localeCompare(b.name_en);
    });
    return sorted;
  }, [crops]);

  const openAlertsCount = alerts.filter((a) => a.status !== 'resolved').length;
  const totalPlantSites = systems.reduce((acc, s) => acc + s.plant_site_capacity, 0);
  const usedPlantSites = systems.reduce((acc, s) => acc + s.used_plant_sites, 0);

  const tabs: Array<{ id: HydroTab; bn: string; en: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'systems', bn: 'সিস্টেম ও ট্যাংক', en: 'Systems & Tanks', icon: Layers },
    { id: 'cycles', bn: 'ক্রপ সাইকেল', en: 'Crop Cycles', icon: Sprout },
    { id: 'telemetry', bn: 'পানির মান ও সেন্সর', en: 'Water Quality & Sensors', icon: Waves },
    { id: 'nutrients', bn: 'নিউট্রিয়েন্ট ও ডোজিং', en: 'Recipes & Dosing', icon: FlaskConical },
    { id: 'harvest_alerts', bn: 'ফলন ও জরুরি সতর্কতা', en: 'Harvest & Alerts', icon: AlertTriangle },
    { id: 'profitability', bn: 'খরচ ও লাভ বিশ্লেষণ', en: 'Unit Profitability', icon: DollarSign },
  ];

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Banner */}
      <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-[#0F2E24] via-[#153E30] to-[#1B4D3E] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
              <Beaker className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'মাটিবিহীন (Production-Method-Aware) হাইড্রোপনিক মডিউল' : 'SOILLESS HYDROPONIC OPERATIONS'}
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
              {lang === 'bn' ? 'হাইড্রোপনিক খামার ও পানির গুণমান ব্যবস্থাপনা' : 'Hydroponics & Water-Solution DSS'}
            </h2>
            <p className="mt-1 text-xs text-emerald-100/80 max-w-2xl">
              {lang === 'bn'
                ? 'মাটির NPK বা আর্দ্রতা ছাড়াই NFT, DWC ও সাবস্ট্রেট সিস্টেম, পানির pH/EC/DO/তাপমাত্রা, নিউট্রিয়েন্ট রেসিপি, রোগ/পাম্প অ্যালার্ট এবং প্রতি গাছ/চ্যানেল/বর্গমিটারে লাভ ট্র্যাক করুন।'
                : 'Manage NFT, DWC, and substrate systems separately from soil NPK—tracking water pH/EC/DO/temperature, versioned nutrient recipes, pump/pest alerts, harvests, and unit economics.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-3.5">
            <div className="text-[11px] text-emerald-200/80">{lang === 'bn' ? 'সিস্টেম ও ট্যাংক' : 'Systems & Tanks'}</div>
            <div className="mt-1 text-xl font-extrabold">
              {systems.length} <span className="text-xs font-medium text-emerald-200">/ {allReservoirs.length} {lang === 'bn' ? 'ট্যাংক' : 'tanks'}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5">
            <div className="text-[11px] text-emerald-200/80">{lang === 'bn' ? 'সক্রিয় সাইকেল / গাছ' : 'Active Cycles / Plants'}</div>
            <div className="mt-1 text-xl font-extrabold">
              {cycles.filter((c) => c.status === 'active').length}{' '}
              <span className="text-xs font-medium text-emerald-200">({usedPlantSites}/{totalPlantSites})</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5">
            <div className="text-[11px] text-emerald-200/80">{lang === 'bn' ? 'নিউট্রিয়েন্ট রেসিপি' : 'Recipe Versions'}</div>
            <div className="mt-1 text-xl font-extrabold">{recipes.length}</div>
          </div>
          <div className={`rounded-2xl p-3.5 ${openAlertsCount > 0 ? 'bg-amber-500/25 border border-amber-300/40' : 'bg-white/10'}`}>
            <div className="text-[11px] text-emerald-100/90">{lang === 'bn' ? 'চলমান সতর্কতা' : 'Open Alerts'}</div>
            <div className="mt-1 text-xl font-extrabold">{openAlertsCount}</div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#1B4332] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {lang === 'bn' ? item.bn : item.en}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      {/* TAB 1: SYSTEMS & RESERVOIRS */}
      {tab === 'systems' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-emerald-700" />
              {lang === 'bn' ? 'নতুন হাইড্রোপনিক সিস্টেম যোগ করুন' : 'Create Hydroponic System'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={sysForm.name}
                onChange={(e) => setSysForm({ ...sysForm, name: e.target.value })}
                placeholder={lang === 'bn' ? 'সিস্টেমের নাম (যেমন: গ্রিনহাউস NFT-১)' : 'System Name (e.g. Greenhouse NFT-1)'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <select
                value={sysForm.system_type}
                onChange={(e) => setSysForm({ ...sysForm, system_type: e.target.value as HydroSystemType })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {(Object.keys(SYSTEM_TYPE_LABELS) as HydroSystemType[]).map((k) => (
                  <option key={k} value={k}>
                    {lang === 'bn' ? SYSTEM_TYPE_LABELS[k].bn : SYSTEM_TYPE_LABELS[k].en}
                  </option>
                ))}
              </select>
              <input
                value={sysForm.grow_zone}
                onChange={(e) => setSysForm({ ...sysForm, grow_zone: e.target.value })}
                placeholder={lang === 'bn' ? 'গ্রো জোন (যেমন: শেডহাউস-ক)' : 'Grow Zone'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                value={sysForm.growing_area_sqm}
                onChange={(e) => setSysForm({ ...sysForm, growing_area_sqm: e.target.value })}
                placeholder={lang === 'bn' ? 'আয়তন (বর্গমিটার)' : 'Growing Area (m²)'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                value={sysForm.channel_count}
                onChange={(e) => setSysForm({ ...sysForm, channel_count: e.target.value })}
                placeholder={lang === 'bn' ? 'চ্যানেল সংখ্যা' : 'Channel Count'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                value={sysForm.plant_site_capacity}
                onChange={(e) => setSysForm({ ...sysForm, plant_site_capacity: e.target.value })}
                placeholder={lang === 'bn' ? 'মোট গাছ ধারণক্ষমতা' : 'Plant Site Capacity'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
            </div>
            <button
              type="button"
              disabled={busy || !sysForm.name.trim()}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroSystem({
                    name: sysForm.name,
                    system_type: sysForm.system_type,
                    grow_zone: sysForm.grow_zone,
                    channel_count: Number(sysForm.channel_count) || 0,
                    bed_count: Number(sysForm.bed_count) || 0,
                    plant_site_capacity: Number(sysForm.plant_site_capacity) || 100,
                    growing_area_sqm: Number(sysForm.growing_area_sqm) || 20,
                    notes: sysForm.notes,
                  });
                  setSysForm((f) => ({ ...f, name: '' }));
                }, lang === 'bn' ? 'হাইড্রোপনিক সিস্টেম তৈরি হয়েছে!' : 'Hydroponic system created!')
              }
              className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white hover:bg-[#143326] disabled:opacity-50 cursor-pointer"
            >
              {lang === 'bn' ? 'সিস্টেম সংরক্ষণ করুন' : 'Save Hydroponic System'}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Droplets className="h-4 w-4 text-sky-700" />
              {lang === 'bn' ? 'রিজার্ভার / নিউট্রিয়েন্ট ট্যাংক যুক্ত করুন' : 'Add Reservoir / Nutrient Tank'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={resForm.system_id}
                onChange={(e) => setResForm({ ...resForm, system_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'সিস্টেম নির্বাচন করুন' : 'Select System'}</option>
                {systems.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <input
                value={resForm.name}
                onChange={(e) => setResForm({ ...resForm, name: e.target.value })}
                placeholder={lang === 'bn' ? 'ট্যাংকের নাম' : 'Reservoir Name'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                value={resForm.capacity_liters}
                onChange={(e) => setResForm({ ...resForm, capacity_liters: e.target.value })}
                placeholder={lang === 'bn' ? 'ধারণক্ষমতা (লিটার)' : 'Capacity (Liters)'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={resForm.target_ph_min}
                  onChange={(e) => setResForm({ ...resForm, target_ph_min: e.target.value })}
                  placeholder="pH min"
                  className="w-1/2 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
                />
                <input
                  type="number"
                  step="0.1"
                  value={resForm.target_ph_max}
                  onChange={(e) => setResForm({ ...resForm, target_ph_max: e.target.value })}
                  placeholder="pH max"
                  className="w-1/2 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={resForm.target_ec_min_ms_cm}
                  onChange={(e) => setResForm({ ...resForm, target_ec_min_ms_cm: e.target.value })}
                  placeholder="EC min (mS/cm)"
                  className="w-1/2 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
                />
                <input
                  type="number"
                  step="0.1"
                  value={resForm.target_ec_max_ms_cm}
                  onChange={(e) => setResForm({ ...resForm, target_ec_max_ms_cm: e.target.value })}
                  placeholder="EC max (mS/cm)"
                  className="w-1/2 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
                />
              </div>
              <input
                type="number"
                step="0.1"
                value={resForm.target_do_min_mg_l}
                onChange={(e) => setResForm({ ...resForm, target_do_min_mg_l: e.target.value })}
                placeholder={lang === 'bn' ? 'সর্বনিম্ন DO (mg/L)' : 'Min DO (mg/L)'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
            </div>
            <button
              type="button"
              disabled={busy || !resForm.system_id || !resForm.name.trim()}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroReservoir({
                    system_id: Number(resForm.system_id),
                    name: resForm.name,
                    capacity_liters: Number(resForm.capacity_liters) || 500,
                    current_volume_liters: Number(resForm.current_volume_liters) || null,
                    target_ph_min: Number(resForm.target_ph_min),
                    target_ph_max: Number(resForm.target_ph_max),
                    target_ec_min_ms_cm: Number(resForm.target_ec_min_ms_cm),
                    target_ec_max_ms_cm: Number(resForm.target_ec_max_ms_cm),
                    target_do_min_mg_l: Number(resForm.target_do_min_mg_l),
                    target_water_temp_min_c: Number(resForm.target_water_temp_min_c),
                    target_water_temp_max_c: Number(resForm.target_water_temp_max_c),
                    chiller_installed: resForm.chiller_installed,
                  });
                }, lang === 'bn' ? 'রিজার্ভার ট্যাংক যুক্ত হয়েছে!' : 'Reservoir tank added!')
              }
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-50 cursor-pointer"
            >
              {lang === 'bn' ? 'ট্যাংক সংরক্ষণ করুন' : 'Save Reservoir'}
            </button>
          </div>

          {/* Systems List */}
          <div className="lg:col-span-2 grid gap-4 md:grid-cols-2">
            {systems.length === 0 ? (
              <div className="md:col-span-2 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                {lang === 'bn'
                  ? 'এখনো কোনো হাইড্রোপনিক সিস্টেম যোগ করা হয়নি। উপরের ফর্ম থেকে আপনার প্রথম NFT/DWC/সাবস্ট্রেট সিস্টেম তৈরি করুন।'
                  : 'No hydroponic systems yet. Create your first NFT, DWC, or substrate system above.'}
              </div>
            ) : (
              systems.map((sys) => (
                <div key={sys.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                        {lang === 'bn' ? SYSTEM_TYPE_LABELS[sys.system_type].bn : SYSTEM_TYPE_LABELS[sys.system_type].en}
                      </span>
                      <h4 className="mt-1 text-base font-extrabold text-slate-900">{sys.name}</h4>
                      <p className="text-[11px] text-slate-500">{sys.grow_zone}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                      {sys.utilization_pct}% {lang === 'bn' ? 'ব্যবহৃত' : 'used'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-500">{lang === 'bn' ? 'গাছ ধারণক্ষমতা' : 'Plant Sites'}</div>
                      <div className="font-bold text-slate-900">{sys.used_plant_sites}/{sys.plant_site_capacity}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-500">{lang === 'bn' ? 'চ্যানেল / বেড' : 'Ch / Beds'}</div>
                      <div className="font-bold text-slate-900">{sys.channel_count} / {sys.bed_count}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-500">{lang === 'bn' ? 'আয়তন' : 'Area'}</div>
                      <div className="font-bold text-slate-900">{sys.growing_area_sqm} m²</div>
                    </div>
                  </div>
                  {sys.reservoirs.length > 0 && (
                    <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                      <div className="text-[11px] font-bold text-slate-600">{lang === 'bn' ? 'সংযুক্ত ট্যাংক:' : 'Reservoirs:'}</div>
                      {sys.reservoirs.map((res) => (
                        <div key={res.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50/70 px-3 py-2 text-[11px]">
                          <span className="font-bold text-sky-950">{res.name} ({res.capacity_liters}L)</span>
                          <span className="text-sky-800">
                            pH {res.latest_ph ?? '—'} ({res.target_ph_min}–{res.target_ph_max}) · EC {res.latest_ec_ms_cm ?? '—'} mS/cm · DO {res.latest_do_mg_l ?? '—'} mg/L
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CROP CYCLES */}
      {tab === 'cycles' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              {lang === 'bn' ? 'নতুন হাইড্রোপনিক ক্রপ সাইকেল শুরু করুন' : 'Start Hydroponic Crop Cycle'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <select
                value={cycleForm.system_id}
                onChange={(e) => setCycleForm({ ...cycleForm, system_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'সিস্টেম' : 'System'}</option>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select
                value={cycleForm.reservoir_id}
                onChange={(e) => setCycleForm({ ...cycleForm, reservoir_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'ট্যাংক (ঐচ্ছিক)' : 'Reservoir (Optional)'}</option>
                {allReservoirs
                  .filter((r) => !cycleForm.system_id || String(r.system_id) === cycleForm.system_id)
                  .map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <select
                value={cycleForm.crop_id}
                onChange={(e) => setCycleForm({ ...cycleForm, crop_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {hydroCropOptions.map((c) => (
                  <option key={c.id} value={c.id}>{lang === 'bn' ? `${c.name_bn} (${c.name_en})` : c.name_en}</option>
                ))}
              </select>
              <input
                value={cycleForm.variety}
                onChange={(e) => setCycleForm({ ...cycleForm, variety: e.target.value })}
                placeholder={lang === 'bn' ? 'জাত / ভ্যারাইটি' : 'Variety'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                value={cycleForm.seedling_batch_code}
                onChange={(e) => setCycleForm({ ...cycleForm, seedling_batch_code: e.target.value })}
                placeholder={lang === 'bn' ? 'চারা ব্যাচ কোড' : 'Seedling Batch'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="date"
                value={cycleForm.transplant_date}
                onChange={(e) => setCycleForm({ ...cycleForm, transplant_date: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                value={cycleForm.plant_count}
                onChange={(e) => setCycleForm({ ...cycleForm, plant_count: e.target.value })}
                placeholder={lang === 'bn' ? 'গাছের সংখ্যা' : 'Plant Count'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                value={cycleForm.channel_or_bed_count}
                onChange={(e) => setCycleForm({ ...cycleForm, channel_or_bed_count: e.target.value })}
                placeholder={lang === 'bn' ? 'চ্যানেল/বেড সংখ্যা' : 'Channels / Beds'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                step="0.5"
                value={cycleForm.allocated_area_sqm}
                onChange={(e) => setCycleForm({ ...cycleForm, allocated_area_sqm: e.target.value })}
                placeholder={lang === 'bn' ? 'বরাদ্দ এলাকা (m²)' : 'Area (m²)'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <input
                type="number"
                value={cycleForm.spacing_cm}
                onChange={(e) => setCycleForm({ ...cycleForm, spacing_cm: e.target.value })}
                placeholder={lang === 'bn' ? 'দূরত্ব (cm)' : 'Spacing (cm)'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
              <select
                value={cycleForm.recipe_id}
                onChange={(e) => setCycleForm({ ...cycleForm, recipe_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'রেসিপি (ঐচ্ছিক)' : 'Recipe (Optional)'}</option>
                {recipes.map((r) => <option key={r.id} value={r.id}>{r.name} v{r.version}</option>)}
              </select>
            </div>
            <button
              type="button"
              disabled={busy || !cycleForm.system_id}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroCycle({
                    system_id: Number(cycleForm.system_id),
                    reservoir_id: cycleForm.reservoir_id ? Number(cycleForm.reservoir_id) : null,
                    recipe_id: cycleForm.recipe_id ? Number(cycleForm.recipe_id) : null,
                    crop_id: cycleForm.crop_id,
                    variety: cycleForm.variety,
                    seedling_batch_code: cycleForm.seedling_batch_code,
                    transplant_date: cycleForm.transplant_date,
                    plant_count: Number(cycleForm.plant_count) || 50,
                    channel_or_bed_count: Number(cycleForm.channel_or_bed_count) || 1,
                    allocated_area_sqm: Number(cycleForm.allocated_area_sqm) || 10,
                    spacing_cm: cycleForm.spacing_cm ? Number(cycleForm.spacing_cm) : null,
                    growth_stage: cycleForm.growth_stage,
                    notes: cycleForm.notes,
                  });
                }, lang === 'bn' ? 'হাইড্রোপনিক ক্রপ সাইকেল চালু হয়েছে!' : 'Hydroponic crop cycle started!')
              }
              className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white hover:bg-[#143326] disabled:opacity-50 cursor-pointer"
            >
              {lang === 'bn' ? 'সাইকেল শুরু করুন' : 'Start Crop Cycle'}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {cycles.map((cyc) => (
              <div key={cyc.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {lang === 'bn' ? cyc.crop_name_bn : cyc.crop_name_en}{' '}
                      {cyc.variety && <span className="font-semibold text-slate-500">· {cyc.variety}</span>}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {cyc.system_name} · {lang === 'bn' ? 'ব্যাচ' : 'Batch'} {cyc.seedling_batch_code || '—'} ·{' '}
                      {lang === 'bn' ? 'রোপণ' : 'Transplant'} {cyc.transplant_date} ({cyc.days_since_transplant}d)
                    </div>
                  </div>
                  <select
                    value={cyc.growth_stage}
                    onChange={(e) =>
                      void runAction(async () => {
                        await api.updateHydroCycle(cyc.id, {
                          growth_stage: e.target.value as HydroGrowthStage,
                        });
                      }, lang === 'bn' ? 'বৃদ্ধির ধাপ আপডেট হয়েছে' : 'Growth stage updated')
                    }
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-900"
                  >
                    {(Object.keys(GROWTH_STAGE_LABELS) as HydroGrowthStage[]).map((st) => (
                      <option key={st} value={st}>
                        {lang === 'bn' ? GROWTH_STAGE_LABELS[st].bn : GROWTH_STAGE_LABELS[st].en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[10px] text-slate-500">{lang === 'bn' ? 'গাছ / চ্যানেল' : 'Plants / Ch'}</div>
                    <div className="font-bold">{cyc.plant_count} / {cyc.channel_or_bed_count}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[10px] text-slate-500">{lang === 'bn' ? 'ফলন (বিক্রিযোগ্য)' : 'Marketable'}</div>
                    <div className="font-bold">{cyc.total_marketable_kg} kg</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[10px] text-slate-500">{lang === 'bn' ? 'আয় / খরচ' : 'Rev / Cost'}</div>
                    <div className="font-bold">
                      {formatBDT(cyc.total_revenue_bdt, lang, currency.code, currency.perBdt)} / {formatBDT(cyc.total_cost_bdt, lang, currency.code, currency.perBdt)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: WATER QUALITY & SENSORS */}
      {tab === 'telemetry' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Thermometer className="h-4 w-4 text-emerald-700" />
              {lang === 'bn' ? 'পানির গুণমান রিডিং (pH / EC / DO / তাপমাত্রা)' : 'Log Water Quality Reading'}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={readingForm.system_id}
                onChange={(e) => setReadingForm({ ...readingForm, system_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'সিস্টেম' : 'System'}</option>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select
                value={readingForm.reservoir_id}
                onChange={(e) => setReadingForm({ ...readingForm, reservoir_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'ট্যাংক' : 'Reservoir'}</option>
                {allReservoirs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input type="number" step="0.1" value={readingForm.ph} onChange={(e) => setReadingForm({ ...readingForm, ph: e.target.value })} placeholder="pH (e.g. 5.9)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={readingForm.ec_ms_cm} onChange={(e) => setReadingForm({ ...readingForm, ec_ms_cm: e.target.value })} placeholder="EC (mS/cm)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={readingForm.dissolved_oxygen_mg_l} onChange={(e) => setReadingForm({ ...readingForm, dissolved_oxygen_mg_l: e.target.value })} placeholder="DO (mg/L)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={readingForm.water_temp_c} onChange={(e) => setReadingForm({ ...readingForm, water_temp_c: e.target.value })} placeholder="Water Temp (°C)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={readingForm.root_zone_temp_c} onChange={(e) => setReadingForm({ ...readingForm, root_zone_temp_c: e.target.value })} placeholder="Root-Zone Temp (°C)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="1" value={readingForm.water_level_pct} onChange={(e) => setReadingForm({ ...readingForm, water_level_pct: e.target.value })} placeholder="Water Level (%)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
            </div>
            <button
              type="button"
              disabled={busy || !readingForm.system_id}
              onClick={() =>
                void runAction(async () => {
                  const res = await api.recordHydroReading({
                    system_id: Number(readingForm.system_id),
                    reservoir_id: readingForm.reservoir_id ? Number(readingForm.reservoir_id) : null,
                    source: 'manual',
                    ph: readingForm.ph ? Number(readingForm.ph) : null,
                    ec_ms_cm: readingForm.ec_ms_cm ? Number(readingForm.ec_ms_cm) : null,
                    dissolved_oxygen_mg_l: readingForm.dissolved_oxygen_mg_l ? Number(readingForm.dissolved_oxygen_mg_l) : null,
                    water_temp_c: readingForm.water_temp_c ? Number(readingForm.water_temp_c) : null,
                    root_zone_temp_c: readingForm.root_zone_temp_c ? Number(readingForm.root_zone_temp_c) : null,
                    water_level_pct: readingForm.water_level_pct ? Number(readingForm.water_level_pct) : null,
                  });
                  if (res.triggered_alerts.length > 0) {
                    setNotice(
                      lang === 'bn'
                        ? `রিডিং সংরক্ষিত হয়েছে — ${res.triggered_alerts.length}টি স্বয়ংক্রিয় সতর্কতা তৈরি হয়েছে!`
                        : `Reading saved — ${res.triggered_alerts.length} threshold alert(s) triggered!`,
                    );
                  }
                }, lang === 'bn' ? 'পানির গুণমান রিডিং সংরক্ষিত হয়েছে!' : 'Water quality reading recorded!')
              }
              className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white hover:bg-[#143326] disabled:opacity-50 cursor-pointer"
            >
              {lang === 'bn' ? 'রিডিং সংরক্ষণ ও যাচাই করুন' : 'Record & Evaluate Reading'}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Activity className="h-4 w-4 text-sky-700" />
              {lang === 'bn' ? 'IoT হাইড্রোপনিক সেন্সর যুক্ত করুন' : 'Register Hydroponic IoT Sensor'}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={sensorForm.system_id}
                onChange={(e) => setSensorForm({ ...sensorForm, system_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'সিস্টেম' : 'System'}</option>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select
                value={sensorForm.reservoir_id}
                onChange={(e) => setSensorForm({ ...sensorForm, reservoir_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="">{lang === 'bn' ? 'ট্যাংক' : 'Reservoir'}</option>
                {allReservoirs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <input
                value={sensorForm.name}
                onChange={(e) => setSensorForm({ ...sensorForm, name: e.target.value })}
                placeholder={lang === 'bn' ? 'সেন্সরের নাম' : 'Sensor Name'}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold sm:col-span-2"
              />
            </div>
            <button
              type="button"
              disabled={busy || !sensorForm.system_id || !sensorForm.name.trim()}
              onClick={() =>
                void runAction(async () => {
                  const created = await api.createHydroSensor({
                    system_id: Number(sensorForm.system_id),
                    reservoir_id: sensorForm.reservoir_id ? Number(sensorForm.reservoir_id) : null,
                    name: sensorForm.name,
                    sensor_kind: sensorForm.sensor_kind,
                  });
                  setCreatedSensorKey(created);
                }, lang === 'bn' ? 'হাইড্রোপনিক সেন্সর তৈরি হয়েছে!' : 'Hydroponic sensor registered!')
              }
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-50 cursor-pointer"
            >
              {lang === 'bn' ? 'সেন্সর ও API Key তৈরি করুন' : 'Create Sensor & API Key'}
            </button>

            {createdSensorKey && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] space-y-1">
                <div className="font-bold text-amber-900">
                  {lang === 'bn' ? 'নতুন IoT ক্রেডেনশিয়াল (একবারই দেখা যাবে):' : 'New IoT Credentials (shown once):'}
                </div>
                <div className="font-mono break-all">UID: {createdSensorKey.device_uid}</div>
                <div className="font-mono break-all">X-Sensor-Key: {createdSensorKey.api_key}</div>
                <div className="font-mono text-[10px] text-amber-800">
                  POST /api/v1/iot/hydro-sensors/{createdSensorKey.device_uid}/readings
                </div>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-100">
              {sensors.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-800">{s.name}</div>
                    <div className="text-[10px] text-slate-500">{s.system_name} · {s.reservoir_name ?? '—'}</div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      s.connection_status === 'fresh'
                        ? 'bg-emerald-100 text-emerald-800'
                        : s.connection_status === 'stale'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {s.connection_status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500 mb-3">
              {lang === 'bn' ? 'সাম্প্রতিক পানির মানের ইতিহাস' : 'Recent Water Quality Readings'}
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                    <th className="py-2 pr-3">{lang === 'bn' ? 'সময় (UTC)' : 'Time'}</th>
                    <th className="py-2 pr-3">pH</th>
                    <th className="py-2 pr-3">EC (mS/cm)</th>
                    <th className="py-2 pr-3">DO (mg/L)</th>
                    <th className="py-2 pr-3">{lang === 'bn' ? 'পানি / শিকড় °C' : 'Water / Root °C'}</th>
                    <th className="py-2 pr-3">{lang === 'bn' ? 'উৎস / মান' : 'Source / Quality'}</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-mono text-[11px]">{new Date(r.measured_at).toLocaleString()}</td>
                      <td className="py-2 pr-3 font-bold">{r.ph ?? '—'}</td>
                      <td className="py-2 pr-3 font-bold">{r.ec_ms_cm ?? '—'}</td>
                      <td className="py-2 pr-3">{r.dissolved_oxygen_mg_l ?? '—'}</td>
                      <td className="py-2 pr-3">{r.water_temp_c ?? '—'} / {r.root_zone_temp_c ?? '—'}</td>
                      <td className="py-2 pr-3">{r.source} · {r.quality_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NUTRIENT RECIPES & DOSING/REFILL */}
      {tab === 'nutrients' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              {lang === 'bn' ? 'নিউট্রিয়েন্ট রেসিপি (স্বয়ংক্রিয় সংস্করণ / Versioned)' : 'Create Versioned Nutrient Recipe'}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input value={recipeForm.recipe_code} onChange={(e) => setRecipeForm({ ...recipeForm, recipe_code: e.target.value })} placeholder="Recipe Code (e.g. LEAFY-STD)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input value={recipeForm.name} onChange={(e) => setRecipeForm({ ...recipeForm, name: e.target.value })} placeholder={lang === 'bn' ? 'রেসিপির নাম' : 'Recipe Name'} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" value={recipeForm.part_a_ml_per_100l} onChange={(e) => setRecipeForm({ ...recipeForm, part_a_ml_per_100l: e.target.value })} placeholder="Part A (mL/100L)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" value={recipeForm.part_b_ml_per_100l} onChange={(e) => setRecipeForm({ ...recipeForm, part_b_ml_per_100l: e.target.value })} placeholder="Part B (mL/100L)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" value={recipeForm.micro_ml_per_100l} onChange={(e) => setRecipeForm({ ...recipeForm, micro_ml_per_100l: e.target.value })} placeholder="Micro (mL/100L)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <div className="flex gap-2">
                <input type="number" step="0.1" value={recipeForm.target_ec_min_ms_cm} onChange={(e) => setRecipeForm({ ...recipeForm, target_ec_min_ms_cm: e.target.value })} placeholder="EC min" className="w-1/2 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold" />
                <input type="number" step="0.1" value={recipeForm.target_ec_max_ms_cm} onChange={(e) => setRecipeForm({ ...recipeForm, target_ec_max_ms_cm: e.target.value })} placeholder="EC max" className="w-1/2 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold" />
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroRecipe({
                    recipe_code: recipeForm.recipe_code,
                    name: recipeForm.name,
                    crop_id: recipeForm.crop_id,
                    growth_stage: recipeForm.growth_stage,
                    target_ph_min: Number(recipeForm.target_ph_min),
                    target_ph_max: Number(recipeForm.target_ph_max),
                    target_ec_min_ms_cm: Number(recipeForm.target_ec_min_ms_cm),
                    target_ec_max_ms_cm: Number(recipeForm.target_ec_max_ms_cm),
                    part_a_ml_per_100l: Number(recipeForm.part_a_ml_per_100l),
                    part_b_ml_per_100l: Number(recipeForm.part_b_ml_per_100l),
                    micro_ml_per_100l: Number(recipeForm.micro_ml_per_100l),
                    notes: recipeForm.notes,
                  });
                }, lang === 'bn' ? 'রেসিপির নতুন সংস্করণ সংরক্ষিত হয়েছে!' : 'Nutrient recipe version saved!')
              }
              className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'রেসিপি সংস্করণ সংরক্ষণ' : 'Save Recipe Version'}
            </button>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              {recipes.map((r) => (
                <div key={r.id} className="rounded-xl bg-slate-50 px-3 py-2 text-xs flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{r.name} <span className="text-emerald-700">({r.recipe_code} v{r.version})</span></div>
                    <div className="text-[11px] text-slate-500">A {r.part_a_ml_per_100l} / B {r.part_b_ml_per_100l} / Micro {r.micro_ml_per_100l} mL per 100L · EC {r.target_ec_min_ms_cm}–{r.target_ec_max_ms_cm}</div>
                  </div>
                  {r.is_active && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">Active</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              {lang === 'bn' ? 'ডোজিং ও ট্যাংক রিফিল/পরিবর্তন লগ' : 'Log Nutrient Dosing / Tank Refill'}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select value={eventForm.reservoir_id} onChange={(e) => setEventForm({ ...eventForm, reservoir_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                <option value="">{lang === 'bn' ? 'ট্যাংক' : 'Reservoir'}</option>
                {allReservoirs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <select value={eventForm.event_type} onChange={(e) => setEventForm({ ...eventForm, event_type: e.target.value as HydroEventType })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                <option value="dosing">Dosing</option>
                <option value="top_up">Top Up</option>
                <option value="full_refill">Full Refill</option>
                <option value="water_change">Water Change</option>
                <option value="ph_adjust">pH Adjust</option>
                <option value="flush">Flush</option>
                <option value="sanitation">Sanitation</option>
              </select>
              <input type="number" value={eventForm.volume_liters} onChange={(e) => setEventForm({ ...eventForm, volume_liters: e.target.value })} placeholder="Volume (L)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" value={eventForm.part_a_ml} onChange={(e) => setEventForm({ ...eventForm, part_a_ml: e.target.value })} placeholder="Part A (mL)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" value={eventForm.part_b_ml} onChange={(e) => setEventForm({ ...eventForm, part_b_ml: e.target.value })} placeholder="Part B (mL)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={eventForm.ec_after_ms_cm} onChange={(e) => setEventForm({ ...eventForm, ec_after_ms_cm: e.target.value })} placeholder="EC After (mS/cm)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
            </div>
            <button
              type="button"
              disabled={busy || !eventForm.reservoir_id}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroReservoirEvent({
                    reservoir_id: Number(eventForm.reservoir_id),
                    cycle_id: eventForm.cycle_id ? Number(eventForm.cycle_id) : null,
                    recipe_id: eventForm.recipe_id ? Number(eventForm.recipe_id) : null,
                    event_type: eventForm.event_type,
                    volume_liters: eventForm.volume_liters ? Number(eventForm.volume_liters) : null,
                    part_a_ml: Number(eventForm.part_a_ml) || 0,
                    part_b_ml: Number(eventForm.part_b_ml) || 0,
                    micro_ml: Number(eventForm.micro_ml) || 0,
                    ph_before: eventForm.ph_before ? Number(eventForm.ph_before) : null,
                    ph_after: eventForm.ph_after ? Number(eventForm.ph_after) : null,
                    ec_before_ms_cm: eventForm.ec_before_ms_cm ? Number(eventForm.ec_before_ms_cm) : null,
                    ec_after_ms_cm: eventForm.ec_after_ms_cm ? Number(eventForm.ec_after_ms_cm) : null,
                    notes: eventForm.notes,
                  });
                }, lang === 'bn' ? 'ডোজিং / রিফিল লগ সংরক্ষিত হয়েছে!' : 'Reservoir event logged!')
              }
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'ইভেন্ট সংরক্ষণ' : 'Save Event'}
            </button>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              {events.map((ev) => (
                <div key={ev.id} className="rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <div className="font-bold text-slate-800">{ev.event_type} · {ev.reservoir_name}</div>
                  <div className="text-[11px] text-slate-500">
                    Vol {ev.volume_liters ?? 0}L · A {ev.part_a_ml}mL / B {ev.part_b_ml}mL · EC {ev.ec_before_ms_cm ?? '—'}→{ev.ec_after_ms_cm ?? '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HARVEST BATCHES & OBSERVATIONS/ALERTS */}
      {tab === 'harvest_alerts' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-emerald-700" />
              {lang === 'bn' ? 'হার্ভেস্ট ব্যাচ (বিক্রিযোগ্য / গ্রেড / রিজেক্ট)' : 'Record Harvest Batch'}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select value={harvestForm.cycle_id} onChange={(e) => setHarvestForm({ ...harvestForm, cycle_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold sm:col-span-2">
                <option value="">{lang === 'bn' ? 'ক্রপ সাইকেল নির্বাচন করুন' : 'Select Crop Cycle'}</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>{lang === 'bn' ? c.crop_name_bn : c.crop_name_en} ({c.system_name})</option>)}
              </select>
              <input type="number" step="0.1" value={harvestForm.total_yield_kg} onChange={(e) => setHarvestForm({ ...harvestForm, total_yield_kg: e.target.value })} placeholder="Total Yield (kg)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={harvestForm.marketable_yield_kg} onChange={(e) => setHarvestForm({ ...harvestForm, marketable_yield_kg: e.target.value })} placeholder="Marketable (kg)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={harvestForm.grade_a_kg} onChange={(e) => setHarvestForm({ ...harvestForm, grade_a_kg: e.target.value })} placeholder="Grade A (kg)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" step="0.1" value={harvestForm.rejected_kg} onChange={(e) => setHarvestForm({ ...harvestForm, rejected_kg: e.target.value })} placeholder="Rejected (kg)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input type="number" value={harvestForm.sale_price_per_kg_bdt} onChange={(e) => setHarvestForm({ ...harvestForm, sale_price_per_kg_bdt: e.target.value })} placeholder="Sale Price (BDT/kg)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input value={harvestForm.reject_reason} onChange={(e) => setHarvestForm({ ...harvestForm, reject_reason: e.target.value })} placeholder={lang === 'bn' ? 'রিজেক্টের কারণ' : 'Reject Reason'} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
            </div>
            <button
              type="button"
              disabled={busy || !harvestForm.cycle_id}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroHarvest({
                    cycle_id: Number(harvestForm.cycle_id),
                    total_yield_kg: Number(harvestForm.total_yield_kg),
                    marketable_yield_kg: Number(harvestForm.marketable_yield_kg),
                    grade_a_kg: Number(harvestForm.grade_a_kg) || 0,
                    grade_b_kg: Number(harvestForm.grade_b_kg) || 0,
                    rejected_kg: Number(harvestForm.rejected_kg) || 0,
                    reject_reason: harvestForm.reject_reason,
                    sale_price_per_kg_bdt: Number(harvestForm.sale_price_per_kg_bdt) || 0,
                    buyer_channel: harvestForm.buyer_channel,
                  });
                }, lang === 'bn' ? 'হার্ভেস্ট ব্যাচ সংরক্ষিত হয়েছে!' : 'Harvest batch recorded!')
              }
              className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'হার্ভেস্ট সংরক্ষণ' : 'Save Harvest Batch'}
            </button>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              {harvests.map((h) => (
                <div key={h.id} className="rounded-xl bg-emerald-50/60 px-3 py-2 text-xs">
                  <div className="font-bold text-slate-900">
                    {h.batch_code} · {h.marketable_yield_kg} kg {lang === 'bn' ? 'বিক্রিযোগ্য' : 'marketable'} ({h.marketable_pct}%) · {formatBDT(h.revenue_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Grade A {h.grade_a_kg}kg · Grade B {h.grade_b_kg}kg · Reject {h.rejected_kg}kg {h.reject_reason ? `(${h.reject_reason})` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              {lang === 'bn' ? 'রোগ/পোকা, পাম্প/বিদ্যুৎ/লিক ও স্যানিটেশন অ্যালার্ট' : 'Pest, Disease & Emergency Alerts'}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <select value={alertForm.system_id} onChange={(e) => setAlertForm({ ...alertForm, system_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                <option value="">{lang === 'bn' ? 'সিস্টেম' : 'System'}</option>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={alertForm.category} onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value as HydroAlertCategory })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                {(Object.keys(ALERT_CAT_LABELS) as HydroAlertCategory[]).map((c) => (
                  <option key={c} value={c}>{lang === 'bn' ? ALERT_CAT_LABELS[c].bn : ALERT_CAT_LABELS[c].en}</option>
                ))}
              </select>
              <select value={alertForm.severity} onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value as HydroAlertSeverity })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <input value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} placeholder={lang === 'bn' ? 'ঘটনা বা লক্ষণের শিরোনাম' : 'Incident / Observation Title'} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
            </div>
            <button
              type="button"
              disabled={busy || !alertForm.system_id || !alertForm.title.trim()}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroAlert({
                    system_id: Number(alertForm.system_id),
                    category: alertForm.category,
                    severity: alertForm.severity,
                    title: alertForm.title,
                    details: alertForm.details,
                  });
                  setAlertForm((f) => ({ ...f, title: '', details: '' }));
                }, lang === 'bn' ? 'পর্যবেক্ষণ / জরুরি অ্যালার্ট যুক্ত হয়েছে!' : 'Alert logged!')
              }
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'সতর্কতা লগ করুন' : 'Log Alert / Observation'}
            </button>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              {alerts.map((al) => (
                <div key={al.id} className={`rounded-xl border px-3 py-2 text-xs flex items-start justify-between gap-2 ${al.status === 'resolved' ? 'border-slate-200 bg-slate-50 opacity-70' : 'border-amber-200 bg-amber-50/70'}`}>
                  <div>
                    <div className="font-bold text-slate-900">
                      [{al.severity.toUpperCase()}] {al.title}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {lang === 'bn' ? ALERT_CAT_LABELS[al.category].bn : ALERT_CAT_LABELS[al.category].en} · {al.system_name} {al.is_auto_generated ? '· Auto' : ''}
                    </div>
                  </div>
                  {al.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(async () => {
                          await api.updateHydroAlertStatus(al.id, { status: 'resolved', action_taken: 'Resolved via dashboard' });
                        }, lang === 'bn' ? 'অ্যালার্ট সমাধান হিসেবে চিহ্নিত হয়েছে' : 'Alert marked resolved')
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {lang === 'bn' ? 'সমাধান' : 'Resolve'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: COSTS & UNIT PROFITABILITY */}
      {tab === 'profitability' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              {lang === 'bn' ? 'খরচ যুক্ত করুন (পানি, নিউট্রিয়েন্ট, বিদ্যুৎ, শ্রম, প্যাকেজিং, যন্ত্রপাতি)' : 'Log Hydroponic Cost Entry'}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              <select value={costForm.system_id} onChange={(e) => setCostForm({ ...costForm, system_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                <option value="">{lang === 'bn' ? 'সিস্টেম' : 'System'}</option>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={costForm.cycle_id} onChange={(e) => setCostForm({ ...costForm, cycle_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                <option value="">{lang === 'bn' ? 'সাইকেল' : 'Cycle'}</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>{lang === 'bn' ? c.crop_name_bn : c.crop_name_en} #{c.id}</option>)}
              </select>
              <select value={costForm.category} onChange={(e) => setCostForm({ ...costForm, category: e.target.value as HydroCostCategory })} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                {(Object.keys(COST_CAT_LABELS) as HydroCostCategory[]).map((cat) => (
                  <option key={cat} value={cat}>{lang === 'bn' ? COST_CAT_LABELS[cat].bn : COST_CAT_LABELS[cat].en}</option>
                ))}
              </select>
              <input type="number" value={costForm.amount_bdt} onChange={(e) => setCostForm({ ...costForm, amount_bdt: e.target.value })} placeholder="Amount (BDT)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <input value={costForm.notes} onChange={(e) => setCostForm({ ...costForm, notes: e.target.value })} placeholder={lang === 'bn' ? 'নোট' : 'Notes'} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
              <button
                type="button"
                disabled={busy || !costForm.system_id}
                onClick={() =>
                  void runAction(async () => {
                    await api.createHydroCost({
                      system_id: Number(costForm.system_id),
                      cycle_id: costForm.cycle_id ? Number(costForm.cycle_id) : null,
                      category: costForm.category,
                      amount_bdt: Number(costForm.amount_bdt) || 0,
                      quantity: costForm.quantity ? Number(costForm.quantity) : null,
                      unit: costForm.unit,
                      notes: costForm.notes,
                    });
                  }, lang === 'bn' ? 'খরচ সংরক্ষিত হয়েছে!' : 'Cost entry saved!')
                }
                className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {lang === 'bn' ? 'খরচ যোগ করুন' : 'Add Cost'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                {lang === 'bn' ? 'ইউনিট ইকোনমিক্স ও লাভ বিশ্লেষণ' : 'Cycle Unit Economics & Profitability'}
              </h3>
              <select
                value={selectedCycleId ?? ''}
                onChange={(e) => setSelectedCycleId(e.target.value ? Number(e.target.value) : null)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
              >
                <option value="">{lang === 'bn' ? 'সাইকেল নির্বাচন করুন' : 'Select Cycle'}</option>
                {cycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} · {lang === 'bn' ? c.crop_name_bn : c.crop_name_en} ({c.system_name})
                  </option>
                ))}
              </select>
            </div>

            {profitability ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
                    <div className="text-[11px] font-semibold text-emerald-800">{lang === 'bn' ? 'প্রতি সাইকেলে নিট লাভ' : 'Profit / Crop Cycle'}</div>
                    <div className="mt-1 text-lg font-extrabold text-emerald-950">
                      {formatBDT(profitability.profit_per_cycle_bdt, lang, currency.code, currency.perBdt)}
                    </div>
                    <div className="text-[11px] text-emerald-700">ROI {profitability.roi_pct}%</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-[11px] font-semibold text-slate-600">{lang === 'bn' ? 'প্রতি গাছে লাভ' : 'Profit / Plant'}</div>
                    <div className="mt-1 text-lg font-extrabold text-slate-900">
                      {formatBDT(profitability.profit_per_plant_bdt, lang, currency.code, currency.perBdt)}
                    </div>
                    <div className="text-[11px] text-slate-500">{profitability.plant_count} {lang === 'bn' ? 'গাছ' : 'plants'}</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-[11px] font-semibold text-slate-600">{lang === 'bn' ? 'প্রতি চ্যানেল/বেডে লাভ' : 'Profit / Channel-Bed'}</div>
                    <div className="mt-1 text-lg font-extrabold text-slate-900">
                      {formatBDT(profitability.profit_per_channel_or_bed_bdt, lang, currency.code, currency.perBdt)}
                    </div>
                    <div className="text-[11px] text-slate-500">{profitability.channel_or_bed_count} {lang === 'bn' ? 'চ্যানেল/বেড' : 'units'}</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-[11px] font-semibold text-slate-600">{lang === 'bn' ? 'প্রতি বর্গমিটারে লাভ' : 'Profit / m²'}</div>
                    <div className="mt-1 text-lg font-extrabold text-slate-900">
                      {formatBDT(profitability.profit_per_sqm_bdt, lang, currency.code, currency.perBdt)}
                    </div>
                    <div className="text-[11px] text-slate-500">{profitability.allocated_area_sqm} m² · {profitability.yield_per_sqm_kg} kg/m²</div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">{lang === 'bn' ? 'মোট আয়:' : 'Total Revenue:'}</span>{' '}
                    <span className="font-bold">{formatBDT(profitability.total_revenue_bdt, lang, currency.code, currency.perBdt)}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">{lang === 'bn' ? 'মোট খরচ:' : 'Total Cost:'}</span>{' '}
                    <span className="font-bold">{formatBDT(profitability.total_cost_bdt, lang, currency.code, currency.perBdt)}</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">{lang === 'bn' ? 'ব্রেক-ইভেন মূল্য:' : 'Break-Even Price:'}</span>{' '}
                    <span className="font-bold">
                      {profitability.break_even_price_per_kg_bdt !== null
                        ? `${formatBDT(profitability.break_even_price_per_kg_bdt, lang, currency.code, currency.perBdt)}/kg`
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'লাভ বিশ্লেষণ দেখতে একটি ক্রপ সাইকেল নির্বাচন করুন।'
                  : 'Select a crop cycle to inspect profitability per plant, channel/bed, m², and cycle.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
