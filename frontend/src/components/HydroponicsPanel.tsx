import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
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
  X,
} from './Icons';
import { api } from '../services/api';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { showErrorAlert, showSuccessToast } from '../utils/sweetAlert';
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
type ActiveModal =
  | null
  | 'system'
  | 'reservoir'
  | 'cycle'
  | 'reading'
  | 'sensor'
  | 'recipe'
  | 'event'
  | 'harvest'
  | 'alert'
  | 'cost';

const SYSTEM_TYPE_LABELS: Record<HydroSystemType, { en: string; bn: string }> = {
  nft: { en: 'NFT (Nutrient Film Channel)', bn: 'এনএফটি (নিউট্রিয়েন্ট ফিল্ম চ্যানেল)' },
  dwc: { en: 'DWC (Deep Water Culture)', bn: 'ডিডব্লিউসি (ডিপ ওয়াটার কালচার)' },
  substrate: { en: 'Substrate / Cocopeat Bucket', bn: 'সাবস্ট্রেট / কোকোপিট ডাচ বাকেট' },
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
  electricity: { en: 'Electricity', bn: 'বিদ্যুৎ (পাম্প/লাইট)' },
  labor: { en: 'Labor', bn: 'শ্রম / মজুরি' },
  packaging: { en: 'Packaging', bn: 'প্যাকেজিং' },
  seedling: { en: 'Seedlings / Plugs', bn: 'চারা / কোকো-প্লাগ' },
  equipment: { en: 'Equipment / Depr.', bn: 'যন্ত্রপাতি ও অবচয়' },
  sanitation: { en: 'Sanitation', bn: 'স্যানিটেশন' },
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

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 outline-none transition focus:border-emerald-600 focus:bg-white';

const Field: React.FC<{ label: string; children: React.ReactNode; span2?: boolean }> = ({
  label,
  children,
  span2,
}) => (
  <label className={`block space-y-1 ${span2 ? 'sm:col-span-2' : ''}`}>
    <span className="block text-[11px] font-bold text-slate-600">{label}</span>
    {children}
  </label>
);

const ModalDialog: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, children }) => {
  useBodyScrollLock(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="shrink-0 flex items-start justify-between gap-3 border-b border-slate-200/80 bg-white px-5 py-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
};

export const HydroponicsPanel: React.FC<Props> = ({ lang, crops }) => {
  const currency = useCurrency();
  const [tab, setTab] = useState<HydroTab>('systems');
  const [modal, setModal] = useState<ActiveModal>(null);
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

  // Clean form states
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
    event_type: 'dosing' as HydroEventType,
    volume_liters: '100',
    part_a_ml: '250',
    part_b_ml: '250',
    micro_ml: '50',
    ph_before: '6.5',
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
    reject_reason: 'Outer leaf tip burn',
    sale_price_per_kg_bdt: '280',
    buyer_channel: 'Supermarket / Direct',
  });
  const [alertForm, setAlertForm] = useState({
    system_id: '',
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
        setAlertForm((f) => (f.system_id ? f : { ...f, system_id: firstSys }));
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

  const runAction = async (fn: () => Promise<void>, successMsg: string, closeModal = true) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      if (closeModal) setModal(null);
      setNotice(successMsg);
      showSuccessToast(successMsg);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Operation failed';
      setError(msg);
      void showErrorAlert(lang === 'bn' ? 'কাজটি সম্পন্ন হয়নি' : 'Action failed', msg);
    } finally {
      setBusy(false);
    }
  };

  // 1-Click Starter Setup so farmers & recruiters can test immediately
  const handleQuickStarterSetup = () =>
    void runAction(async () => {
      const sys = await api.createHydroSystem({
        name: lang === 'bn' ? 'গ্রিনহাউস NFT বে-১' : 'Greenhouse NFT Bay 1',
        system_type: 'nft',
        grow_zone: lang === 'bn' ? 'পলিহাউস উত্তর' : 'Polyhouse North',
        channel_count: 12,
        bed_count: 0,
        plant_site_capacity: 240,
        growing_area_sqm: 36,
        notes: 'Starter recirculating NFT gully setup',
      });
      const res = await api.createHydroReservoir({
        system_id: sys.id,
        name: 'Main Tank A',
        capacity_liters: 500,
        current_volume_liters: 440,
        target_ph_min: 5.5,
        target_ph_max: 6.2,
        target_ec_min_ms_cm: 1.0,
        target_ec_max_ms_cm: 1.8,
        target_do_min_mg_l: 6.0,
        target_water_temp_min_c: 18,
        target_water_temp_max_c: 24,
        chiller_installed: true,
      });
      const rec = await api.createHydroRecipe({
        recipe_code: 'LETTUCE-AB',
        name: 'Butterhead Lettuce Standard A+B',
        crop_id: 'lettuce',
        growth_stage: 'vegetative',
        target_ph_min: 5.5,
        target_ph_max: 6.2,
        target_ec_min_ms_cm: 1.1,
        target_ec_max_ms_cm: 1.6,
        part_a_ml_per_100l: 220,
        part_b_ml_per_100l: 220,
        micro_ml_per_100l: 45,
      });
      const cyc = await api.createHydroCycle({
        system_id: sys.id,
        reservoir_id: res.id,
        recipe_id: rec.id,
        crop_id: 'lettuce',
        variety: 'Butterhead Green',
        seedling_batch_code: 'SB-101',
        transplant_date: new Date().toISOString().slice(0, 10),
        plant_count: 120,
        channel_or_bed_count: 6,
        allocated_area_sqm: 18,
        spacing_cm: 20,
        growth_stage: 'vegetative',
      });
      await api.recordHydroReading({
        system_id: sys.id,
        reservoir_id: res.id,
        cycle_id: cyc.id,
        source: 'manual',
        ph: 5.9,
        ec_ms_cm: 1.4,
        dissolved_oxygen_mg_l: 7.4,
        water_temp_c: 21.2,
        root_zone_temp_c: 20.8,
        water_level_pct: 88,
      });
    }, lang === 'bn' ? 'স্যাম্পল NFT লেটুস সেটআপ তৈরি হয়ে গেছে!' : 'Sample NFT Lettuce setup created!');

  const hydroCropOptions = useMemo(() => {
    const preferred = ['lettuce', 'spinach', 'kale', 'swiss_chard', 'tomato', 'cucumber', 'bell_pepper', 'strawberry', 'chili', 'broccoli'];
    return [...crops].sort((a, b) => {
      const ia = preferred.indexOf(a.id);
      const ib = preferred.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name_en.localeCompare(b.name_en);
    });
  }, [crops]);

  const openAlertsCount = alerts.filter((a) => a.status !== 'resolved').length;
  const totalPlantSites = systems.reduce((acc, s) => acc + s.plant_site_capacity, 0);
  const usedPlantSites = systems.reduce((acc, s) => acc + s.used_plant_sites, 0);

  const tabs: Array<{ id: HydroTab; bn: string; en: string; icon: React.FC<{ className?: string }>; count?: number }> = [
    { id: 'systems', bn: 'সিস্টেম ও ট্যাংক', en: 'Systems & Tanks', icon: Layers, count: systems.length },
    { id: 'cycles', bn: 'ক্রপ সাইকেল', en: 'Crop Cycles', icon: Sprout, count: cycles.length },
    { id: 'telemetry', bn: 'পানির মান ও সেন্সর', en: 'Water & Sensors', icon: Waves, count: readings.length },
    { id: 'nutrients', bn: 'রেসিপি ও ডোজিং', en: 'Recipes & Dosing', icon: FlaskConical, count: recipes.length },
    { id: 'harvest_alerts', bn: 'ফলন ও সতর্কতা', en: 'Harvest & Alerts', icon: AlertTriangle, count: openAlertsCount },
    { id: 'profitability', bn: 'লাভ বিশ্লেষণ', en: 'Unit Profit', icon: DollarSign },
  ];

  const isInRange = (val: number | null, min: number, max: number) =>
    val === null ? null : val >= min && val <= max;

  return (
    <div className="space-y-6 fade-up">
      {/* Clean Top Summary Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 border border-teal-200">
              <Beaker className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'মাটিবিহীন হাইড্রোপনিক অপারেশন' : 'SOILLESS HYDROPONICS LAB'}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {lang === 'bn' ? 'হাইড্রোপনিক খামার ও পানির গুণমান কন্ট্রোল' : 'Hydroponic Systems & Water Quality'}
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl">
              {lang === 'bn'
                ? 'NFT, DWC ও সাবস্ট্রেট সিস্টেম, পানির pH/EC/DO, নিউট্রিয়েন্ট ডোজিং এবং প্রতি গাছ/চ্যানেল/বর্গমিটারে লাভ এক জায়গায় পরিচালনা করুন।'
                : 'Manage NFT, DWC & substrate bays, monitor pH/EC/DO with auto-alerts, track dosing, and analyze profit per plant, channel, and m².'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModal('system')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'নতুন সিস্টেম' : 'New System'}
            </button>
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* 4 Clean KPI Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">{lang === 'bn' ? 'সিস্টেম / ট্যাংক' : 'Systems / Tanks'}</div>
            <div className="mt-1 font-mono-num text-xl font-extrabold text-slate-900">
              {systems.length} <span className="text-xs font-semibold text-slate-500">/ {allReservoirs.length}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">{lang === 'bn' ? 'সক্রিয় সাইকেল / গাছ' : 'Active Cycles / Sites'}</div>
            <div className="mt-1 font-mono-num text-xl font-extrabold text-slate-900">
              {cycles.filter((c) => c.status === 'active').length}{' '}
              <span className="text-xs font-semibold text-emerald-700">({usedPlantSites}/{totalPlantSites})</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">{lang === 'bn' ? 'নিউট্রিয়েন্ট রেসিপি' : 'Recipe Versions'}</div>
            <div className="mt-1 font-mono-num text-xl font-extrabold text-slate-900">{recipes.length}</div>
          </div>
          <div className={`rounded-xl border p-3.5 ${openAlertsCount > 0 ? 'border-amber-300 bg-amber-50' : 'border-slate-200/80 bg-slate-50/70'}`}>
            <div className="text-[11px] font-semibold text-slate-600">{lang === 'bn' ? 'চলমান সতর্কতা' : 'Open Alerts'}</div>
            <div className={`mt-1 font-mono-num text-xl font-extrabold ${openAlertsCount > 0 ? 'text-amber-800' : 'text-slate-900'}`}>
              {openAlertsCount}
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Clean Tab Bar */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs">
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
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? item.bn : item.en}</span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono-num ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700 cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} className="text-emerald-600 hover:text-emerald-800 cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* GUIDED EMPTY STATE FOR FIRST-TIME USERS */}
      {!loading && systems.length === 0 && (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <FlaskConical className="h-6 w-6" />
          </div>
          <div className="mx-auto max-w-lg space-y-1.5">
            <h3 className="text-lg font-extrabold text-slate-900">
              {lang === 'bn' ? 'আপনার প্রথম হাইড্রোপনিক সিস্টেম শুরু করুন' : 'Set up your first hydroponic unit'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {lang === 'bn'
                ? 'মাত্র ৩ ধাপে শুরু করুন: (১) NFT/DWC সিস্টেম তৈরি করুন, (২) রিজার্ভার ট্যাংক যুক্ত করুন, (৩) ক্রপ সাইকেল ও পানির মান ট্র্যাক করুন। অথবা ১-ক্লিকে স্যাম্পল লেটুস সেটআপ লোড করে টেস্ট করুন।'
                : 'Start in 3 simple steps: create an NFT/DWC system, attach a reservoir tank, and start tracking water quality & unit profit—or load a realistic starter NFT Lettuce setup with 1 click.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleQuickStarterSetup}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              <Sprout className="h-4 w-4" />
              {lang === 'bn' ? '১-ক্লিক স্যাম্পল NFT লেটুস সেটআপ' : '1-Click Starter NFT Lettuce Setup'}
            </button>
            <button
              type="button"
              onClick={() => setModal('system')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {lang === 'bn' ? 'নিজে সিস্টেম তৈরি করুন' : 'Create Custom System'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: SYSTEMS & RESERVOIRS */}
      {tab === 'systems' && systems.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              {lang === 'bn' ? 'আপনার হাইড্রোপনিক সিস্টেম ও রিজার্ভার ট্যাংক' : 'Active Systems & Reservoirs'}
            </h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => setModal('reservoir')} className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 cursor-pointer">
                <Droplets className="h-3.5 w-3.5" />
                {lang === 'bn' ? '+ ট্যাংক যোগ করুন' : '+ Add Reservoir'}
              </button>
              <button type="button" onClick={() => setModal('system')} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer">
                <Plus className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'সিস্টেম যোগ' : 'Add System'}
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {systems.map((sys) => (
              <div key={sys.id} className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-4 shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-lg bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                      {lang === 'bn' ? SYSTEM_TYPE_LABELS[sys.system_type].bn : SYSTEM_TYPE_LABELS[sys.system_type].en}
                    </span>
                    <h4 className="mt-1.5 text-base font-extrabold text-slate-900">{sys.name}</h4>
                    <p className="text-xs text-slate-500">{sys.grow_zone}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-num text-sm font-extrabold text-emerald-700">{sys.utilization_pct}%</span>
                    <div className="text-[10px] text-slate-500">{lang === 'bn' ? 'ব্যবহৃত' : 'capacity'}</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-500">{lang === 'bn' ? 'গাছ ধারণক্ষমতা' : 'Plant Sites'}</div>
                    <div className="mt-0.5 font-mono-num font-bold text-slate-900">{sys.used_plant_sites} / {sys.plant_site_capacity}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-500">{lang === 'bn' ? 'চ্যানেল / বেড' : 'Channels / Beds'}</div>
                    <div className="mt-0.5 font-mono-num font-bold text-slate-900">{sys.channel_count} / {sys.bed_count}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-500">{lang === 'bn' ? 'আয়তন' : 'Grow Area'}</div>
                    <div className="mt-0.5 font-mono-num font-bold text-slate-900">{sys.growing_area_sqm} m²</div>
                  </div>
                </div>

                {sys.reservoirs.length > 0 ? (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="text-[11px] font-bold text-slate-500">{lang === 'bn' ? 'সংযুক্ত রিজার্ভার ট্যাংক' : 'Linked Reservoirs'}</div>
                    {sys.reservoirs.map((res) => {
                      const phOk = isInRange(res.latest_ph, res.target_ph_min, res.target_ph_max);
                      const ecOk = isInRange(res.latest_ec_ms_cm, res.target_ec_min_ms_cm, res.target_ec_max_ms_cm);
                      const doOk = res.latest_do_mg_l === null ? null : res.latest_do_mg_l >= res.target_do_min_mg_l;
                      return (
                        <div key={res.id} className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900">{res.name}</span>
                            <span className="font-mono-num text-[11px] text-slate-500">
                              {res.current_volume_liters ?? '—'} / {res.capacity_liters} L
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-num">
                            <span className={`rounded-lg px-2 py-0.5 font-bold ${phOk === false ? 'bg-rose-100 text-rose-800' : phOk === true ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-600'}`}>
                              pH {res.latest_ph ?? '—'} ({res.target_ph_min}–{res.target_ph_max})
                            </span>
                            <span className={`rounded-lg px-2 py-0.5 font-bold ${ecOk === false ? 'bg-rose-100 text-rose-800' : ecOk === true ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-600'}`}>
                              EC {res.latest_ec_ms_cm ?? '—'} ({res.target_ec_min_ms_cm}–{res.target_ec_max_ms_cm})
                            </span>
                            <span className={`rounded-lg px-2 py-0.5 font-bold ${doOk === false ? 'bg-rose-100 text-rose-800' : doOk === true ? 'bg-sky-100 text-sky-800' : 'bg-white border border-slate-200 text-slate-600'}`}>
                              DO {res.latest_do_mg_l ?? '—'} mg/L
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setResForm((f) => ({ ...f, system_id: String(sys.id) }));
                      setModal('reservoir');
                    }}
                    className="w-full rounded-xl border border-dashed border-sky-300 bg-sky-50/50 py-2 text-xs font-bold text-sky-700 hover:bg-sky-50 cursor-pointer"
                  >
                    + {lang === 'bn' ? 'এই সিস্টেমে রিজার্ভার ট্যাংক যোগ করুন' : 'Attach Reservoir Tank'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: CROP CYCLES */}
      {tab === 'cycles' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">{lang === 'bn' ? 'হাইড্রোপনিক ক্রপ সাইকেল' : 'Hydroponic Crop Cycles'}</h3>
            <button type="button" onClick={() => setModal('cycle')} disabled={systems.length === 0} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer">
              <Plus className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'নতুন ক্রপ সাইকেল' : 'Start Crop Cycle'}
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {cycles.map((cyc) => (
              <div key={cyc.id} className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-3 shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-extrabold text-slate-900">
                      {lang === 'bn' ? cyc.crop_name_bn : cyc.crop_name_en}{' '}
                      {cyc.variety && <span className="text-xs font-semibold text-slate-500">· {cyc.variety}</span>}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {cyc.system_name} · {lang === 'bn' ? 'ব্যাচ' : 'Batch'} {cyc.seedling_batch_code || '—'} · {cyc.transplant_date} ({cyc.days_since_transplant}d)
                    </div>
                  </div>
                  <select
                    value={cyc.growth_stage}
                    onChange={(e) =>
                      void runAction(async () => {
                        await api.updateHydroCycle(cyc.id, { growth_stage: e.target.value as HydroGrowthStage });
                      }, lang === 'bn' ? 'বৃদ্ধির ধাপ আপডেট হয়েছে' : 'Growth stage updated', false)
                    }
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-900 cursor-pointer"
                  >
                    {(Object.keys(GROWTH_STAGE_LABELS) as HydroGrowthStage[]).map((st) => (
                      <option key={st} value={st}>{lang === 'bn' ? GROWTH_STAGE_LABELS[st].bn : GROWTH_STAGE_LABELS[st].en}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500">{lang === 'bn' ? 'গাছ / চ্যানেল' : 'Plants / Units'}</div>
                    <div className="mt-0.5 font-mono-num font-bold text-slate-900">{cyc.plant_count} / {cyc.channel_or_bed_count}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500">{lang === 'bn' ? 'বিক্রিযোগ্য ফলন' : 'Marketable'}</div>
                    <div className="mt-0.5 font-mono-num font-bold text-slate-900">{cyc.total_marketable_kg} kg</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500">{lang === 'bn' ? 'আয় / খরচ' : 'Rev / Cost'}</div>
                    <div className="mt-0.5 font-mono-num font-bold text-slate-900">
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
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">{lang === 'bn' ? 'পানির মান ও IoT সেন্সর টেলিমেট্রি' : 'Water Quality Telemetry & IoT Probes'}</h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => setModal('sensor')} disabled={systems.length === 0} className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-50 cursor-pointer">
                <Activity className="h-3.5 w-3.5" />
                {lang === 'bn' ? '+ IoT সেন্সর' : '+ Register IoT Sensor'}
              </button>
              <button type="button" onClick={() => setModal('reading')} disabled={systems.length === 0} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer">
                <Thermometer className="h-3.5 w-3.5" />
                {lang === 'bn' ? '+ পানির রিডিং লগ' : '+ Log Water Reading'}
              </button>
            </div>
          </div>

          {createdSensorKey && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <strong className="text-amber-900">{lang === 'bn' ? 'নতুন IoT ক্রেডেনশিয়াল (সংরক্ষণ করে রাখুন):' : 'New IoT Sensor Credentials (shown once):'}</strong>
                <button onClick={() => setCreatedSensorKey(null)} className="text-amber-700 cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
              <div className="font-mono-num break-all">Endpoint: POST /api/v1/iot/hydro-sensors/{createdSensorKey.device_uid}/readings</div>
              <div className="font-mono-num break-all">Header X-Sensor-Key: {createdSensorKey.api_key}</div>
            </div>
          )}

          {sensors.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sensors.map((s) => (
                <div key={s.id} className="rounded-2xl border border-slate-200/90 bg-white p-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">{s.name}</div>
                    <div className="text-[11px] text-slate-500">{s.system_name} · {s.reservoir_name ?? '—'}</div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${s.connection_status === 'fresh' ? 'bg-emerald-100 text-emerald-800' : s.connection_status === 'stale' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                    {s.connection_status}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500">
                  <th className="py-2.5 pr-4">{lang === 'bn' ? 'সময়' : 'Timestamp'}</th>
                  <th className="py-2.5 pr-4">pH</th>
                  <th className="py-2.5 pr-4">EC (mS/cm)</th>
                  <th className="py-2.5 pr-4">DO (mg/L)</th>
                  <th className="py-2.5 pr-4">{lang === 'bn' ? 'পানি / শিকড় °C' : 'Water / Root °C'}</th>
                  <th className="py-2.5 pr-4">{lang === 'bn' ? 'উৎস / মান' : 'Source / Quality'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {readings.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono-num text-[11px] text-slate-600">{new Date(r.measured_at).toLocaleString()}</td>
                    <td className="py-2.5 pr-4 font-mono-num font-bold text-slate-900">{r.ph ?? '—'}</td>
                    <td className="py-2.5 pr-4 font-mono-num font-bold text-slate-900">{r.ec_ms_cm ?? '—'}</td>
                    <td className="py-2.5 pr-4 font-mono-num">{r.dissolved_oxygen_mg_l ?? '—'}</td>
                    <td className="py-2.5 pr-4 font-mono-num">{r.water_temp_c ?? '—'} / {r.root_zone_temp_c ?? '—'}</td>
                    <td className="py-2.5 pr-4"><span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{r.source} · {r.quality_status}</span></td>
                  </tr>
                ))}
                {readings.length === 0 && (
                  <tr><td colSpan={6} className="py-6 text-center text-slate-400">{lang === 'bn' ? 'এখনো কোনো পানির রিডিং লগ করা হয়নি।' : 'No water quality readings logged yet.'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: NUTRIENT RECIPES & DOSING/REFILL */}
      {tab === 'nutrients' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">{lang === 'bn' ? 'নিউট্রিয়েন্ট রেসিপি (সংস্করণযুক্ত)' : 'Versioned Nutrient Recipes'}</h3>
              <button type="button" onClick={() => setModal('recipe')} className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer">
                <Plus className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'রেসিপি যোগ' : 'New Version'}
              </button>
            </div>
            <div className="space-y-2.5">
              {recipes.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{r.name} <span className="font-mono-num text-emerald-700">({r.recipe_code} v{r.version})</span></div>
                    <div className="mt-0.5 text-[11px] text-slate-500 font-mono-num">
                      A {r.part_a_ml_per_100l} / B {r.part_b_ml_per_100l} / Micro {r.micro_ml_per_100l} mL per 100L · EC {r.target_ec_min_ms_cm}–{r.target_ec_max_ms_cm}
                    </div>
                  </div>
                  {r.is_active && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">Active</span>}
                </div>
              ))}
              {recipes.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">{lang === 'bn' ? 'কোনো রেসিপি নেই।' : 'No recipes saved yet.'}</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">{lang === 'bn' ? 'ডোজিং ও ট্যাংক রিফিল ইতিহাস' : 'Dosing & Refill History'}</h3>
              <button type="button" onClick={() => setModal('event')} disabled={allReservoirs.length === 0} className="inline-flex items-center gap-1 rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-50 cursor-pointer">
                <Plus className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'ডোজিং/রিফিল লগ' : 'Log Event'}
              </button>
            </div>
            <div className="space-y-2.5">
              {events.map((ev) => (
                <div key={ev.id} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 capitalize">{ev.event_type.replace('_', ' ')} · {ev.reservoir_name}</span>
                    <span className="font-mono-num text-[10px] text-slate-400">{new Date(ev.performed_at).toLocaleDateString()}</span>
                  </div>
                  <div className="mt-1 font-mono-num text-[11px] text-slate-600">
                    Vol {ev.volume_liters ?? 0}L · A {ev.part_a_ml}mL / B {ev.part_b_ml}mL · EC {ev.ec_before_ms_cm ?? '—'} → {ev.ec_after_ms_cm ?? '—'}
                  </div>
                </div>
              ))}
              {events.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">{lang === 'bn' ? 'কোনো ডোজিং বা রিফিল লগ নেই।' : 'No reservoir events logged yet.'}</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HARVEST & ALERTS */}
      {tab === 'harvest_alerts' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-emerald-700" />
                {lang === 'bn' ? 'হার্ভেস্ট ব্যাচ (গ্রেড ও রিজেক্ট)' : 'Harvest Batches'}
              </h3>
              <button type="button" onClick={() => setModal('harvest')} disabled={cycles.length === 0} className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer">
                <Plus className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'হার্ভেস্ট যোগ' : 'Record Harvest'}
              </button>
            </div>
            <div className="space-y-2.5">
              {harvests.map((h) => (
                <div key={h.id} className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{h.batch_code} · {h.marketable_yield_kg} kg ({h.marketable_pct}%)</span>
                    <span className="font-mono-num text-emerald-800">{formatBDT(h.revenue_bdt, lang, currency.code, currency.perBdt)}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    Grade A {h.grade_a_kg}kg · Grade B {h.grade_b_kg}kg · Reject {h.rejected_kg}kg {h.reject_reason ? `(${h.reject_reason})` : ''}
                  </div>
                </div>
              ))}
              {harvests.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">{lang === 'bn' ? 'এখনো কোনো হার্ভেস্ট ব্যাচ নেই।' : 'No harvest batches recorded yet.'}</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                {lang === 'bn' ? 'রোগ/পোকা ও জরুরি সতর্কতা' : 'Incidents & Emergency Alerts'}
              </h3>
              <button type="button" onClick={() => setModal('alert')} disabled={systems.length === 0} className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer">
                <Plus className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'সতর্কতা লগ' : 'Log Incident'}
              </button>
            </div>
            <div className="space-y-2.5">
              {alerts.map((al) => (
                <div key={al.id} className={`rounded-xl border p-3.5 text-xs flex items-start justify-between gap-2 ${al.status === 'resolved' ? 'border-slate-200 bg-slate-50 opacity-70' : 'border-amber-200 bg-amber-50/70'}`}>
                  <div>
                    <div className="font-bold text-slate-900">[{al.severity.toUpperCase()}] {al.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-600">
                      {lang === 'bn' ? ALERT_CAT_LABELS[al.category].bn : ALERT_CAT_LABELS[al.category].en} · {al.system_name} {al.is_auto_generated ? '· Auto' : ''}
                    </div>
                  </div>
                  {al.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(async () => {
                          await api.updateHydroAlertStatus(al.id, { status: 'resolved', action_taken: 'Resolved via dashboard' });
                        }, lang === 'bn' ? 'অ্যালার্ট সমাধান হয়েছে' : 'Alert resolved', false)
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {lang === 'bn' ? 'সমাধান' : 'Resolve'}
                    </button>
                  )}
                </div>
              ))}
              {alerts.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">{lang === 'bn' ? 'কোনো চলমান সতর্কতা নেই।' : 'All clear—no alerts logged.'}</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: COSTS & UNIT PROFITABILITY */}
      {tab === 'profitability' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                {lang === 'bn' ? 'ইউনিট ইকোনমিক্স ও লাভ বিশ্লেষণ' : 'Cycle Unit Economics & Profitability'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn' ? 'প্রতি গাছ, প্রতি চ্যানেল/বেড, প্রতি বর্গমিটার ও প্রতি সাইকেলে লাভের হিসাব' : 'Profit breakdown per plant, per channel/bed, per m², and per crop cycle'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedCycleId ?? ''}
                onChange={(e) => setSelectedCycleId(e.target.value ? Number(e.target.value) : null)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
              >
                <option value="">{lang === 'bn' ? 'সাইকেল নির্বাচন করুন' : 'Select Cycle'}</option>
                {cycles.map((c) => (
                  <option key={c.id} value={c.id}>#{c.id} · {lang === 'bn' ? c.crop_name_bn : c.crop_name_en} ({c.system_name})</option>
                ))}
              </select>
              <button type="button" onClick={() => setModal('cost')} disabled={systems.length === 0} className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer">
                <Plus className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'খরচ যোগ' : 'Add Cost'}
              </button>
            </div>
          </div>

          {profitability ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <div className="text-[11px] font-semibold text-emerald-800">{lang === 'bn' ? 'প্রতি সাইকেলে নিট লাভ' : 'Profit / Crop Cycle'}</div>
                  <div className="mt-1 font-mono-num text-xl font-extrabold text-emerald-950">
                    {formatBDT(profitability.profit_per_cycle_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-emerald-700">ROI {profitability.roi_pct}%</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="text-[11px] font-semibold text-slate-600">{lang === 'bn' ? 'প্রতি গাছে লাভ' : 'Profit / Plant'}</div>
                  <div className="mt-1 font-mono-num text-xl font-extrabold text-slate-900">
                    {formatBDT(profitability.profit_per_plant_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{profitability.plant_count} {lang === 'bn' ? 'গাছ' : 'plants'}</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="text-[11px] font-semibold text-slate-600">{lang === 'bn' ? 'প্রতি চ্যানেল/বেডে লাভ' : 'Profit / Channel-Bed'}</div>
                  <div className="mt-1 font-mono-num text-xl font-extrabold text-slate-900">
                    {formatBDT(profitability.profit_per_channel_or_bed_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{profitability.channel_or_bed_count} {lang === 'bn' ? 'ইউনিট' : 'units'}</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="text-[11px] font-semibold text-slate-600">{lang === 'bn' ? 'প্রতি বর্গমিটারে লাভ' : 'Profit / m²'}</div>
                  <div className="mt-1 font-mono-num text-xl font-extrabold text-slate-900">
                    {formatBDT(profitability.profit_per_sqm_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{profitability.allocated_area_sqm} m² · {profitability.yield_per_sqm_kg} kg/m²</div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
                  <span className="text-slate-500">{lang === 'bn' ? 'মোট আয়:' : 'Total Revenue:'}</span>{' '}
                  <strong className="font-mono-num text-slate-900">{formatBDT(profitability.total_revenue_bdt, lang, currency.code, currency.perBdt)}</strong>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
                  <span className="text-slate-500">{lang === 'bn' ? 'মোট খরচ:' : 'Total Cost:'}</span>{' '}
                  <strong className="font-mono-num text-slate-900">{formatBDT(profitability.total_cost_bdt, lang, currency.code, currency.perBdt)}</strong>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
                  <span className="text-slate-500">{lang === 'bn' ? 'ব্রেক-ইভেন মূল্য:' : 'Break-Even:'}</span>{' '}
                  <strong className="font-mono-num text-slate-900">
                    {profitability.break_even_price_per_kg_bdt !== null
                      ? `${formatBDT(profitability.break_even_price_per_kg_bdt, lang, currency.code, currency.perBdt)}/kg`
                      : '—'}
                  </strong>
                </div>
              </div>

              {Object.keys(profitability.cost_by_category_bdt).length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <div className="text-xs font-bold text-slate-700">{lang === 'bn' ? 'খাতভিত্তিক খরচ বিভাজন' : 'Cost Breakdown by Category'}</div>
                  {Object.entries(profitability.cost_by_category_bdt).map(([cat, amt]) => {
                    const pct = profitability.total_cost_bdt > 0 ? Math.round((amt / profitability.total_cost_bdt) * 100) : 0;
                    const lbl = COST_CAT_LABELS[cat as HydroCostCategory];
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-700">{lbl ? (lang === 'bn' ? lbl.bn : lbl.en) : cat}</span>
                          <span className="font-mono-num font-bold text-slate-900">
                            {formatBDT(amt, lang, currency.code, currency.perBdt)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-6 text-center">
              {lang === 'bn' ? 'লাভ বিশ্লেষণ দেখতে একটি ক্রপ সাইকেল নির্বাচন করুন।' : 'Select a crop cycle to inspect profitability.'}
            </p>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* FOCUSED LABELED MODALS                                                */}
      {/* ===================================================================== */}

      {modal === 'system' && (
        <ModalDialog
          title={lang === 'bn' ? 'নতুন হাইড্রোপনিক সিস্টেম তৈরি করুন' : 'Create Hydroponic System'}
          subtitle={lang === 'bn' ? 'NFT, DWC বা সাবস্ট্রেট সিস্টেমের ধারণক্ষমতা ও আয়তন দিন' : 'Define system type, grow zone, channels/beds, and site capacity'}
          onClose={() => setModal(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'সিস্টেমের নাম' : 'System Name'} span2>
              <input name="hydro_system_name" value={sysForm.name} onChange={(e) => setSysForm({ ...sysForm, name: e.target.value })} placeholder="e.g. Greenhouse NFT Bay 1" className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'সিস্টেমের ধরন' : 'System Type'}>
              <select name="hydro_system_type" value={sysForm.system_type} onChange={(e) => setSysForm({ ...sysForm, system_type: e.target.value as HydroSystemType })} className={inputCls}>
                {(Object.keys(SYSTEM_TYPE_LABELS) as HydroSystemType[]).map((k) => (
                  <option key={k} value={k}>{lang === 'bn' ? SYSTEM_TYPE_LABELS[k].bn : SYSTEM_TYPE_LABELS[k].en}</option>
                ))}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'গ্রো জোন' : 'Grow Zone'}>
              <input name="hydro_grow_zone" value={sysForm.grow_zone} onChange={(e) => setSysForm({ ...sysForm, grow_zone: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'চ্যানেল সংখ্যা' : 'Channel Count'}>
              <input name="hydro_channel_count" type="number" value={sysForm.channel_count} onChange={(e) => setSysForm({ ...sysForm, channel_count: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'বেড সংখ্যা' : 'Bed Count'}>
              <input name="hydro_bed_count" type="number" value={sysForm.bed_count} onChange={(e) => setSysForm({ ...sysForm, bed_count: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'মোট গাছ ধারণক্ষমতা' : 'Plant Site Capacity'}>
              <input name="hydro_plant_capacity" type="number" value={sysForm.plant_site_capacity} onChange={(e) => setSysForm({ ...sysForm, plant_site_capacity: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'চাষের আয়তন (বর্গমিটার / m²)' : 'Growing Area (m²)'}>
              <input name="hydro_area_sqm" type="number" value={sysForm.growing_area_sqm} onChange={(e) => setSysForm({ ...sysForm, growing_area_sqm: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
                }, lang === 'bn' ? 'সিস্টেম তৈরি হয়েছে!' : 'System created!')
              }
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Create System'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'reservoir' && (
        <ModalDialog
          title={lang === 'bn' ? 'রিজার্ভার / নিউট্রিয়েন্ট ট্যাংক যোগ করুন' : 'Add Reservoir Tank'}
          subtitle={lang === 'bn' ? 'টার্গেট pH, EC, DO ও পানির তাপমাত্রা সীমা নির্ধারণ করুন (এর বাইরে গেলে স্বয়ংক্রিয় alert হবে)' : 'Set target pH, EC, DO and temperature ranges for automatic alerts'}
          onClose={() => setModal(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'হাইড্রোপনিক সিস্টেম' : 'System'}>
              <select value={resForm.system_id} onChange={(e) => setResForm({ ...resForm, system_id: e.target.value })} className={inputCls}>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'ট্যাংকের নাম' : 'Reservoir Name'}>
              <input value={resForm.name} onChange={(e) => setResForm({ ...resForm, name: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'মোট ধারণক্ষমতা (লিটার)' : 'Capacity (Liters)'}>
              <input type="number" value={resForm.capacity_liters} onChange={(e) => setResForm({ ...resForm, capacity_liters: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'বর্তমান পানির পরিমাণ (লিটার)' : 'Current Volume (Liters)'}>
              <input type="number" value={resForm.current_volume_liters} onChange={(e) => setResForm({ ...resForm, current_volume_liters: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Target pH (Min)">
              <input type="number" step="0.1" value={resForm.target_ph_min} onChange={(e) => setResForm({ ...resForm, target_ph_min: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Target pH (Max)">
              <input type="number" step="0.1" value={resForm.target_ph_max} onChange={(e) => setResForm({ ...resForm, target_ph_max: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Target EC Min (mS/cm)">
              <input type="number" step="0.1" value={resForm.target_ec_min_ms_cm} onChange={(e) => setResForm({ ...resForm, target_ec_min_ms_cm: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Target EC Max (mS/cm)">
              <input type="number" step="0.1" value={resForm.target_ec_max_ms_cm} onChange={(e) => setResForm({ ...resForm, target_ec_max_ms_cm: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Min Dissolved Oxygen (mg/L)">
              <input type="number" step="0.1" value={resForm.target_do_min_mg_l} onChange={(e) => setResForm({ ...resForm, target_do_min_mg_l: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'সর্বোচ্চ পানির তাপমাত্রা (°C)' : 'Max Water Temp (°C)'}>
              <input type="number" step="0.5" value={resForm.target_water_temp_max_c} onChange={(e) => setResForm({ ...resForm, target_water_temp_max_c: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
            <button
              type="button"
              disabled={busy || !resForm.system_id}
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
                }, lang === 'bn' ? 'ট্যাংক যুক্ত হয়েছে!' : 'Reservoir added!')
              }
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 cursor-pointer"
            >
              {lang === 'bn' ? 'ট্যাংক সংরক্ষণ' : 'Save Reservoir'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'cycle' && (
        <ModalDialog title={lang === 'bn' ? 'নতুন ক্রপ সাইকেল শুরু করুন' : 'Start Hydroponic Crop Cycle'} onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'সিস্টেম' : 'System'}>
              <select value={cycleForm.system_id} onChange={(e) => setCycleForm({ ...cycleForm, system_id: e.target.value })} className={inputCls}>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'ট্যাংক' : 'Reservoir'}>
              <select value={cycleForm.reservoir_id} onChange={(e) => setCycleForm({ ...cycleForm, reservoir_id: e.target.value })} className={inputCls}>
                <option value="">{lang === 'bn' ? 'ঐচ্ছিক' : 'Optional'}</option>
                {allReservoirs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'ফসল' : 'Crop'}>
              <select value={cycleForm.crop_id} onChange={(e) => setCycleForm({ ...cycleForm, crop_id: e.target.value })} className={inputCls}>
                {hydroCropOptions.map((c) => <option key={c.id} value={c.id}>{lang === 'bn' ? `${c.name_bn} (${c.name_en})` : c.name_en}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'জাত / ভ্যারাইটি' : 'Variety'}>
              <input value={cycleForm.variety} onChange={(e) => setCycleForm({ ...cycleForm, variety: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'চারা ব্যাচ কোড' : 'Seedling Batch Code'}>
              <input value={cycleForm.seedling_batch_code} onChange={(e) => setCycleForm({ ...cycleForm, seedling_batch_code: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'রোপণ তারিখ (Transplant Date)' : 'Transplant Date'}>
              <input type="date" value={cycleForm.transplant_date} onChange={(e) => setCycleForm({ ...cycleForm, transplant_date: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'গাছের সংখ্যা' : 'Plant Count'}>
              <input type="number" value={cycleForm.plant_count} onChange={(e) => setCycleForm({ ...cycleForm, plant_count: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'চ্যানেল / বেড সংখ্যা' : 'Channels / Beds'}>
              <input type="number" value={cycleForm.channel_or_bed_count} onChange={(e) => setCycleForm({ ...cycleForm, channel_or_bed_count: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'বরাদ্দ এলাকা (m²)' : 'Allocated Area (m²)'}>
              <input type="number" step="0.5" value={cycleForm.allocated_area_sqm} onChange={(e) => setCycleForm({ ...cycleForm, allocated_area_sqm: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'গাছের দূরত্ব (cm)' : 'Plant Spacing (cm)'}>
              <input type="number" value={cycleForm.spacing_cm} onChange={(e) => setCycleForm({ ...cycleForm, spacing_cm: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
                }, lang === 'bn' ? 'ক্রপ সাইকেল চালু হয়েছে!' : 'Crop cycle started!')
              }
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
            >
              {lang === 'bn' ? 'সাইকেল শুরু করুন' : 'Start Cycle'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'reading' && (
        <ModalDialog
          title={lang === 'bn' ? 'পানির গুণমান রিডিং লগ করুন' : 'Log Water Quality Reading'}
          subtitle={lang === 'bn' ? 'ট্যাংকের টার্গেট সীমার বাইরে গেলে স্বয়ংক্রিয় সতর্কতা তৈরি হবে' : 'Readings outside reservoir target ranges automatically trigger alerts'}
          onClose={() => setModal(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'সিস্টেম' : 'System'}>
              <select value={readingForm.system_id} onChange={(e) => setReadingForm({ ...readingForm, system_id: e.target.value })} className={inputCls}>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'রিজার্ভার ট্যাংক' : 'Reservoir Tank'}>
              <select value={readingForm.reservoir_id} onChange={(e) => setReadingForm({ ...readingForm, reservoir_id: e.target.value })} className={inputCls}>
                <option value="">{lang === 'bn' ? 'ঐচ্ছিক' : 'Optional'}</option>
                {allReservoirs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label="Water pH (0–14)">
              <input type="number" step="0.1" value={readingForm.ph} onChange={(e) => setReadingForm({ ...readingForm, ph: e.target.value })} className={inputCls} />
            </Field>
            <Field label="EC (mS/cm)">
              <input type="number" step="0.1" value={readingForm.ec_ms_cm} onChange={(e) => setReadingForm({ ...readingForm, ec_ms_cm: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Dissolved Oxygen (mg/L)">
              <input type="number" step="0.1" value={readingForm.dissolved_oxygen_mg_l} onChange={(e) => setReadingForm({ ...readingForm, dissolved_oxygen_mg_l: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'পানির তাপমাত্রা (°C)' : 'Water Temp (°C)'}>
              <input type="number" step="0.1" value={readingForm.water_temp_c} onChange={(e) => setReadingForm({ ...readingForm, water_temp_c: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'শিকড় অঞ্চলের তাপমাত্রা (°C)' : 'Root-Zone Temp (°C)'}>
              <input type="number" step="0.1" value={readingForm.root_zone_temp_c} onChange={(e) => setReadingForm({ ...readingForm, root_zone_temp_c: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'পানির লেভেল (%)' : 'Water Level (%)'}>
              <input type="number" step="1" value={readingForm.water_level_pct} onChange={(e) => setReadingForm({ ...readingForm, water_level_pct: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
                        ? `রিডিং সেভ হয়েছে — ${res.triggered_alerts.length}টি স্বয়ংক্রিয় সতর্কতা তৈরি হয়েছে!`
                        : `Reading saved — ${res.triggered_alerts.length} automatic alert(s) triggered!`,
                    );
                  }
                }, lang === 'bn' ? 'রিডিং সংরক্ষিত হয়েছে!' : 'Reading recorded!')
              }
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
            >
              {lang === 'bn' ? 'রিডিং সংরক্ষণ' : 'Save Reading'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'sensor' && (
        <ModalDialog title={lang === 'bn' ? 'IoT হাইড্রোপনিক সেন্সর রেজিস্টার করুন' : 'Register Hydroponic IoT Sensor'} onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'সিস্টেম' : 'System'}>
              <select value={sensorForm.system_id} onChange={(e) => setSensorForm({ ...sensorForm, system_id: e.target.value })} className={inputCls}>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'রিজার্ভার ট্যাংক' : 'Reservoir'}>
              <select value={sensorForm.reservoir_id} onChange={(e) => setSensorForm({ ...sensorForm, reservoir_id: e.target.value })} className={inputCls}>
                <option value="">{lang === 'bn' ? 'ঐচ্ছিক' : 'Optional'}</option>
                {allReservoirs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'সেন্সরের নাম' : 'Sensor Name'} span2>
              <input value={sensorForm.name} onChange={(e) => setSensorForm({ ...sensorForm, name: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
                }, lang === 'bn' ? 'IoT সেন্সর তৈরি হয়েছে!' : 'IoT sensor registered!')
              }
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'API Key তৈরি করুন' : 'Create Sensor & API Key'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'recipe' && (
        <ModalDialog
          title={lang === 'bn' ? 'নিউট্রিয়েন্ট রেসিপি (সংস্করণযুক্ত)' : 'Create Versioned Nutrient Recipe'}
          subtitle={lang === 'bn' ? 'একই Recipe Code দিলে স্বয়ংক্রিয়ভাবে নতুন সংস্করণ (v2, v3...) তৈরি হবে' : 'Reusing a Recipe Code automatically creates the next version (v2, v3...)'}
          onClose={() => setModal(null)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Recipe Code">
              <input value={recipeForm.recipe_code} onChange={(e) => setRecipeForm({ ...recipeForm, recipe_code: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'রেসিপির নাম' : 'Recipe Name'}>
              <input value={recipeForm.name} onChange={(e) => setRecipeForm({ ...recipeForm, name: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Part A (mL / 100L)">
              <input type="number" value={recipeForm.part_a_ml_per_100l} onChange={(e) => setRecipeForm({ ...recipeForm, part_a_ml_per_100l: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Part B (mL / 100L)">
              <input type="number" value={recipeForm.part_b_ml_per_100l} onChange={(e) => setRecipeForm({ ...recipeForm, part_b_ml_per_100l: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Micro (mL / 100L)">
              <input type="number" value={recipeForm.micro_ml_per_100l} onChange={(e) => setRecipeForm({ ...recipeForm, micro_ml_per_100l: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Target EC Max (mS/cm)">
              <input type="number" step="0.1" value={recipeForm.target_ec_max_ms_cm} onChange={(e) => setRecipeForm({ ...recipeForm, target_ec_max_ms_cm: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
                }, lang === 'bn' ? 'রেসিপি সংস্করণ সংরক্ষিত হয়েছে!' : 'Recipe version saved!')
              }
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Recipe'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'event' && (
        <ModalDialog title={lang === 'bn' ? 'ডোজিং বা ট্যাংক রিফিল লগ করুন' : 'Log Dosing / Tank Refill Event'} onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'ট্যাংক' : 'Reservoir'}>
              <select value={eventForm.reservoir_id} onChange={(e) => setEventForm({ ...eventForm, reservoir_id: e.target.value })} className={inputCls}>
                {allReservoirs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'ইভেন্টের ধরন' : 'Event Type'}>
              <select value={eventForm.event_type} onChange={(e) => setEventForm({ ...eventForm, event_type: e.target.value as HydroEventType })} className={inputCls}>
                <option value="dosing">Dosing</option>
                <option value="top_up">Top Up</option>
                <option value="full_refill">Full Refill</option>
                <option value="water_change">Water Change</option>
                <option value="ph_adjust">pH Adjust</option>
                <option value="flush">Flush</option>
                <option value="sanitation">Sanitation</option>
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'পানির পরিমাণ (লিটার)' : 'Volume (Liters)'}>
              <input type="number" value={eventForm.volume_liters} onChange={(e) => setEventForm({ ...eventForm, volume_liters: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Part A (mL)">
              <input type="number" value={eventForm.part_a_ml} onChange={(e) => setEventForm({ ...eventForm, part_a_ml: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Part B (mL)">
              <input type="number" value={eventForm.part_b_ml} onChange={(e) => setEventForm({ ...eventForm, part_b_ml: e.target.value })} className={inputCls} />
            </Field>
            <Field label="EC After (mS/cm)">
              <input type="number" step="0.1" value={eventForm.ec_after_ms_cm} onChange={(e) => setEventForm({ ...eventForm, ec_after_ms_cm: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
            <button
              type="button"
              disabled={busy || !eventForm.reservoir_id}
              onClick={() =>
                void runAction(async () => {
                  await api.createHydroReservoirEvent({
                    reservoir_id: Number(eventForm.reservoir_id),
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
                }, lang === 'bn' ? 'ট্যাংক ইভেন্ট লগ হয়েছে!' : 'Reservoir event logged!')
              }
              className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Event'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'harvest' && (
        <ModalDialog title={lang === 'bn' ? 'হার্ভেস্ট ব্যাচ রেকর্ড করুন' : 'Record Harvest Batch'} onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'ক্রপ সাইকেল' : 'Crop Cycle'} span2>
              <select value={harvestForm.cycle_id} onChange={(e) => setHarvestForm({ ...harvestForm, cycle_id: e.target.value })} className={inputCls}>
                {cycles.map((c) => <option key={c.id} value={c.id}>#{c.id} · {lang === 'bn' ? c.crop_name_bn : c.crop_name_en} ({c.system_name})</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'মোট ফলন (কেজি)' : 'Total Yield (kg)'}>
              <input type="number" step="0.1" value={harvestForm.total_yield_kg} onChange={(e) => setHarvestForm({ ...harvestForm, total_yield_kg: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'বিক্রিযোগ্য ফলন (কেজি)' : 'Marketable Yield (kg)'}>
              <input type="number" step="0.1" value={harvestForm.marketable_yield_kg} onChange={(e) => setHarvestForm({ ...harvestForm, marketable_yield_kg: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Grade A (kg)">
              <input type="number" step="0.1" value={harvestForm.grade_a_kg} onChange={(e) => setHarvestForm({ ...harvestForm, grade_a_kg: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'রিজেক্ট / নষ্ট (কেজি)' : 'Rejected (kg)'}>
              <input type="number" step="0.1" value={harvestForm.rejected_kg} onChange={(e) => setHarvestForm({ ...harvestForm, rejected_kg: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'বিক্রয়মূল্য (টাকা/কেজি)' : 'Sale Price (BDT/kg)'}>
              <input type="number" value={harvestForm.sale_price_per_kg_bdt} onChange={(e) => setHarvestForm({ ...harvestForm, sale_price_per_kg_bdt: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'রিজেক্টের কারণ' : 'Reject Reason'}>
              <input value={harvestForm.reject_reason} onChange={(e) => setHarvestForm({ ...harvestForm, reject_reason: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Harvest'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'alert' && (
        <ModalDialog title={lang === 'bn' ? 'রোগ/পোকা বা জরুরি ঘটনা লগ করুন' : 'Log Observation or Emergency Alert'} onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'সিস্টেম' : 'System'}>
              <select value={alertForm.system_id} onChange={(e) => setAlertForm({ ...alertForm, system_id: e.target.value })} className={inputCls}>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'ঘটনার ধরন' : 'Category'}>
              <select value={alertForm.category} onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value as HydroAlertCategory })} className={inputCls}>
                {(Object.keys(ALERT_CAT_LABELS) as HydroAlertCategory[]).map((c) => (
                  <option key={c} value={c}>{lang === 'bn' ? ALERT_CAT_LABELS[c].bn : ALERT_CAT_LABELS[c].en}</option>
                ))}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'গুরুত্ব (Severity)' : 'Severity'}>
              <select value={alertForm.severity} onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value as HydroAlertSeverity })} className={inputCls}>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'শিরোনাম' : 'Title'}>
              <input value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} placeholder="e.g. Pump tripped / Aphid spotted" className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
                }, lang === 'bn' ? 'সতর্কতা যুক্ত হয়েছে!' : 'Alert logged!')
              }
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'লগ করুন' : 'Log Alert'}
            </button>
          </div>
        </ModalDialog>
      )}

      {modal === 'cost' && (
        <ModalDialog title={lang === 'bn' ? 'খরচ যুক্ত করুন' : 'Add Hydroponic Cost Entry'} onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={lang === 'bn' ? 'সিস্টেম' : 'System'}>
              <select value={costForm.system_id} onChange={(e) => setCostForm({ ...costForm, system_id: e.target.value })} className={inputCls}>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'ক্রপ সাইকেল' : 'Crop Cycle'}>
              <select value={costForm.cycle_id} onChange={(e) => setCostForm({ ...costForm, cycle_id: e.target.value })} className={inputCls}>
                <option value="">{lang === 'bn' ? 'সিস্টেম-স্তরের খরচ' : 'System-level'}</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>#{c.id} · {lang === 'bn' ? c.crop_name_bn : c.crop_name_en}</option>)}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'খরচের খাত' : 'Cost Category'}>
              <select value={costForm.category} onChange={(e) => setCostForm({ ...costForm, category: e.target.value as HydroCostCategory })} className={inputCls}>
                {(Object.keys(COST_CAT_LABELS) as HydroCostCategory[]).map((cat) => (
                  <option key={cat} value={cat}>{lang === 'bn' ? COST_CAT_LABELS[cat].bn : COST_CAT_LABELS[cat].en}</option>
                ))}
              </select>
            </Field>
            <Field label={lang === 'bn' ? 'পরিমাণ (টাকা / BDT)' : 'Amount (BDT)'}>
              <input type="number" value={costForm.amount_bdt} onChange={(e) => setCostForm({ ...costForm, amount_bdt: e.target.value })} className={inputCls} />
            </Field>
            <Field label={lang === 'bn' ? 'নোট (ঐচ্ছিক)' : 'Notes'} span2>
              <input value={costForm.notes} onChange={(e) => setCostForm({ ...costForm, notes: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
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
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {lang === 'bn' ? 'খরচ সংরক্ষণ' : 'Save Cost'}
            </button>
          </div>
        </ModalDialog>
      )}
    </div>
  );
};
