import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Beaker,
  BookmarkCheck,
  BrainCircuit,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CloudRain,
  Compass,
  Droplets,
  Globe,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  Sprout,
  TrendingDown,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './services/api';
import { formatBDT, tText } from './i18n/translations';
import { CurrencyProvider } from './i18n/CurrencyContext';
import Swal from 'sweetalert2';
import { PublicHomePage } from './components/PublicHomePage';
import { PublicFooter } from './components/PublicFooter';
import { PublicMobileNav } from './components/PublicMobileNav';
import { AuthPage } from './components/AuthPage';
import { FarmOnboardingModal } from './components/FarmOnboardingModal';
import { TravelLocationModal } from './components/TravelLocationModal';
import { ActiveCropFollowUpPanel } from './components/ActiveCropFollowUpPanel';
import { CropAllocationModal, type CropAllocationPayload } from './components/CropAllocationModal';
import { MyFarmAndLogsPanel } from './components/MyFarmAndLogsPanel';
import { SmartIrrigationPanel } from './components/SmartIrrigationPanel';
import { CropAdvisorPanel } from './components/CropAdvisorPanel';
import { MarketOversupplyPanel } from './components/MarketOversupplyPanel';
import { CostProfitSimulator } from './components/CostProfitSimulator';
import { ModelCardDrawer } from './components/ModelCardDrawer';
import { SoilSensorPanel } from './components/SoilSensorPanel';
import { HydroponicsPanel } from './components/HydroponicsPanel';
import type { SelectedLocation } from './components/SmartLocationPicker';
import type {
  ActiveCropFollowUp,
  AreaUnit,
  AuthResponse,
  AutoSeasonInfo,
  CareTaskItem,
  CatalogMetaResponse,
  CropAdvisorResponse,
  DecisionLogItem,
  EconomicsResponse,
  FarmProfileResponse,
  FertilizerStrategy,
  Lang,
  MarketRadarResponse,
  ModelCardResponse,
  PersonalizedInsight,
  PublicOverviewResponse,
  TravelLocationContext,
  TravelOverrideInputs,
  UserPublic,
  WeatherAdvisoryResponse,
} from './types/api';

type WorkspacePage =
  | 'overview'
  | 'followup'
  | 'hydroponics'
  | 'advisor'
  | 'weather'
  | 'sensors'
  | 'market'
  | 'economics'
  | 'farm';

export default function App() {
  const [lang, setLang] = useState<Lang>('bn');
  const [authView, setAuthView] = useState<'none' | 'login' | 'register'>('none');
  const [page, setPage] = useState<WorkspacePage>('overview');
  const [showPublicSite, setShowPublicSite] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [modelCardOpen, setModelCardOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [travelModalOpen, setTravelModalOpen] = useState(false);
  const [cropAllocationOpen, setCropAllocationOpen] = useState(false);
  const [allocationCropId, setAllocationCropId] = useState<string | null>(null);
  const [allocationEditing, setAllocationEditing] = useState<ActiveCropFollowUp | null>(null);

  // Auth & Persistent User State
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<UserPublic | null>(null);
  const [farmProfile, setFarmProfile] = useState<FarmProfileResponse | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  // Public Home Location & Data
  const [publicLoc, setPublicLoc] = useState<SelectedLocation>({
    name: 'Bogura, Bangladesh',
    lat: 24.8465,
    lon: 89.3773,
    region_id: 'bogura',
  });
  const [publicOverview, setPublicOverview] = useState<PublicOverviewResponse | null>(null);

  // Travel / Different Location Override (separate temporary inputs without overwriting Home Farm!)
  const [travelOverride, setTravelOverride] = useState<TravelOverrideInputs | null>(null);
  const [locationCtx, setLocationCtx] = useState<TravelLocationContext | null>(null);
  const [autoSeason, setAutoSeason] = useState<AutoSeasonInfo | null>(null);

  // Interactive What-If State (seeded from saved SQLite profile or Travel Override)
  const [regionId, setRegionId] = useState('bogura');
  const [soilType, setSoilType] = useState('sandy_loam');
  const [soilN, setSoilN] = useState(68);
  const [soilP, setSoilP] = useState(44);
  const [soilK, setSoilK] = useState(50);
  const [soilPh, setSoilPh] = useState(6.2);
  const [landArea, setLandArea] = useState(3);
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('bigha');
  const [laborWage, setLaborWage] = useState(650);
  const [fertStrategy, setFertStrategy] = useState<FertilizerStrategy>('hybrid');
  const [selectedCropId, setSelectedCropId] = useState('tomato');
  const [simulateRain, setSimulateRain] = useState(true);
  const [irrigationsSaved, setIrrigationsSaved] = useState(1);
  const [customPrice, setCustomPrice] = useState<number | null>(null);

  // Backend Data States
  const [catalog, setCatalog] = useState<CatalogMetaResponse | null>(null);
  const [modelCard, setModelCard] = useState<ModelCardResponse | null>(null);
  const [insight, setInsight] = useState<PersonalizedInsight | null>(null);
  const [activeFollowups, setActiveFollowups] = useState<ActiveCropFollowUp[]>([]);
  const [selectedActiveCropId, setSelectedActiveCropId] = useState<number | null>(null);
  const [decisionLogs, setDecisionLogs] = useState<DecisionLogItem[]>([]);
  const [totalSavedBdt, setTotalSavedBdt] = useState(0);

  const [weatherData, setWeatherData] = useState<WeatherAdvisoryResponse | null>(null);
  const [advisorData, setAdvisorData] = useState<CropAdvisorResponse | null>(null);
  const [marketData, setMarketData] = useState<MarketRadarResponse | null>(null);
  const [economicsData, setEconomicsData] = useState<EconomicsResponse | null>(null);
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [followupBusy, setFollowupBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const activeFollowup =
    activeFollowups.find((item) => item.id === selectedActiveCropId) ??
    activeFollowups[0] ??
    null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    void Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: msg,
      showConfirmButton: false,
      timer: 2800,
      timerProgressBar: true,
    });
    setTimeout(() => setToastMsg(null), 3200);
  };

  const syncProfileIntoWorkspace = useCallback(
    (p: FarmProfileResponse, travel: TravelOverrideInputs | null) => {
      setFarmProfile(p);
      setRegionId(p.region_id);
      setSoilType(travel?.soil_type ?? p.soil_type);
      setSoilN(p.soil_n);
      setSoilP(p.soil_p);
      setSoilK(p.soil_k);
      setSoilPh(p.soil_ph);
      setLandArea(travel?.land_area ?? p.land_area);
      setAreaUnit(p.area_unit);
      setLaborWage(travel?.labor_wage ?? p.labor_wage_bdt);
      setFertStrategy(p.fertilizer_strategy);
      setSelectedCropId(p.current_crop_id);
      setCustomPrice(null);
    },
    []
  );

  const loadPersonalizedDashboard = useCallback(
    async (simRain: boolean, travel: TravelOverrideInputs | null = null) => {
      setLoadingMap((m) => ({ ...m, dashboard: true }));
      try {
        const dash = await api.getPersonalizedDashboard(simRain, travel);
        setUser(dash.user);
        syncProfileIntoWorkspace(dash.farm_profile, travel);
        setAutoSeason(dash.auto_season);
        setLocationCtx(dash.location_context);
        const followups = dash.active_crop_followups ?? (dash.active_crop_followup ? [dash.active_crop_followup] : []);
        setActiveFollowups(followups);
        setSelectedActiveCropId((current) =>
          current && followups.some((item) => item.id === current)
            ? current
            : followups[0]?.id ?? null,
        );
        setInsight(dash.insight);
        setWeatherData(dash.weather);
        setAdvisorData(dash.crop_advisor);
        setMarketData(dash.market_radar);
        setEconomicsData(dash.economics);
        setDecisionLogs(dash.decision_logs);
        setTotalSavedBdt(dash.total_estimated_savings_bdt);
        setRegionId(dash.weather.region_id);
        setApiError(null);
        if (!dash.farm_profile.onboarding_completed) {
          setOnboardingOpen(true);
        }
      } catch (err) {
        setApiError(err instanceof Error ? err.message : 'Failed to load workspace');
      } finally {
        setLoadingMap((m) => ({ ...m, dashboard: false }));
      }
    },
    [syncProfileIntoWorkspace]
  );
  const isAuthenticated = Boolean(user);

  // Initial load: catalog, model card, auto-season, and session restore (runs ONCE on mount)
  const bootstrappedRef = useRef(false);
  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    api
      .getCatalog()
      .then(setCatalog)
      .catch((err) => setApiError(err.message));

    api
      .getModelCard()
      .then(setModelCard)
      .catch(() => {});

    api
      .getAutoSeason()
      .then(setAutoSeason)
      .catch(() => {});

    const existingToken = getStoredToken();
    if (existingToken) {
      api
        .getMe()
        .then((me) => {
          setUser(me.user);
          if (me.user.preferred_lang === 'en' || me.user.preferred_lang === 'bn') {
            setLang(me.user.preferred_lang);
          }
          syncProfileIntoWorkspace(me.farm_profile, null);
          return loadPersonalizedDashboard(true, null);
        })
        .catch(() => {
          setStoredToken(null);
          setUser(null);
        })
        .finally(() => setAuthChecking(false));
    } else {
      setAuthChecking(false);
    }
  }, [loadPersonalizedDashboard, syncProfileIntoWorkspace]);

  // Public overview fetch
  useEffect(() => {
    if (user && !showPublicSite) return;
    api
      .getPublicOverview({ lat: publicLoc.lat, lon: publicLoc.lon, region_id: publicLoc.region_id })
      .then((res) => {
        setPublicOverview(res);
        setAutoSeason(res.auto_season);
      })
      .catch(() => {});
  }, [user, showPublicSite, publicLoc]);

  useEffect(() => {
    if (!isAuthenticated || page !== 'sensors') return;
    const refreshDecision = () => {
      void loadPersonalizedDashboard(simulateRain, travelOverride);
    };
    refreshDecision();
    const timer = window.setInterval(refreshDecision, 60_000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, page, loadPersonalizedDashboard, simulateRain, travelOverride]);

  // Reactive what-if updates on dedicated sub-pages
  useEffect(() => {
    if (!user || !autoSeason) return;
    const effLat = travelOverride?.lat ?? farmProfile?.home_lat;
    const effLon = travelOverride?.lon ?? farmProfile?.home_lon;
    api
      .getWeatherAdvisory({
        region_id: regionId,
        crop_id: selectedCropId,
        land_area: landArea,
        area_unit: areaUnit,
        simulate_rain: simulateRain,
        lat: effLat,
        lon: effLon,
      })
      .then(setWeatherData)
      .catch(() => {});
  }, [user, autoSeason, regionId, selectedCropId, landArea, areaUnit, simulateRain, travelOverride, farmProfile]);

  useEffect(() => {
    if (!user || !autoSeason) return;
    const timer = setTimeout(() => {
      api
        .getCropAdvisor({
          region_id: regionId,
          season: autoSeason.season,
          soil_type: soilType,
          soil_n: soilN,
          soil_p: soilP,
          soil_k: soilK,
          soil_ph: soilPh,
          land_area: landArea,
          area_unit: areaUnit,
          labor_wage_bdt: laborWage,
          fertilizer_strategy: fertStrategy,
        })
        .then(setAdvisorData)
        .catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [user, autoSeason, regionId, soilType, soilN, soilP, soilK, soilPh, landArea, areaUnit, laborWage, fertStrategy]);

  useEffect(() => {
    if (!user || !autoSeason) return;
    const timer = setTimeout(() => {
      api
        .getEconomics({
          crop_id: selectedCropId,
          region_id: regionId,
          soil_type: soilType,
          soil_n: soilN,
          soil_p: soilP,
          soil_k: soilK,
          soil_ph: soilPh,
          land_area: landArea,
          area_unit: areaUnit,
          labor_wage_bdt: laborWage,
          custom_expected_price_bdt_kg: customPrice,
          irrigations_saved_by_weather: irrigationsSaved,
        })
        .then(setEconomicsData)
        .catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [user, autoSeason, selectedCropId, regionId, soilType, soilN, soilP, soilK, soilPh, landArea, areaUnit, laborWage, customPrice, irrigationsSaved]);

  const handleAuthSuccess = async (auth: AuthResponse) => {
    setStoredToken(auth.access_token);
    setAuthView('none');
    setUser(auth.user);
    setTravelOverride(null);
    setPage('overview');
    if (auth.user.preferred_lang === 'en' || auth.user.preferred_lang === 'bn') {
      setLang(auth.user.preferred_lang);
    }
    syncProfileIntoWorkspace(auth.farm_profile, null);
    if (!auth.farm_profile.onboarding_completed) {
      setOnboardingOpen(true);
    }
    await loadPersonalizedDashboard(simulateRain, null);
  };

  const handleDemoLogin = async (identifier: string) => {
    setDemoLoading(true);
    try {
      const res = await api.login({ identifier, password: 'demo1234' });
      await handleAuthSuccess(res);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setFarmProfile(null);
    setTravelOverride(null);
    setLocationCtx(null);
    setActiveFollowups([]);
    setSelectedActiveCropId(null);
    setInsight(null);
    setDecisionLogs([]);
    setTotalSavedBdt(0);
    setOnboardingOpen(false);
    setAuthView('none');
    setPage('overview');
  };

  const handleProfileSaved = async (updated: FarmProfileResponse) => {
    setOnboardingOpen(false);
    setTravelOverride(null);
    syncProfileIntoWorkspace(updated, null);
    await loadPersonalizedDashboard(simulateRain, null);
    showToast(lang === 'bn' ? 'আমার খামার প্রোফাইল সেভ হয়েছে!' : 'Farm profile saved to SQLite!');
  };

  const handleApplyTravelMode = async (override: TravelOverrideInputs) => {
    setTravelOverride(override);
    await loadPersonalizedDashboard(simulateRain, override);
    showToast(
      lang === 'bn'
        ? `ভ্রমণ মোড চালু: ${override.location_name}`
        : `Travel Mode active: ${override.location_name}`
    );
  };

  const handleReturnHomeLocation = async () => {
    setTravelOverride(null);
    await loadPersonalizedDashboard(simulateRain, null);
    showToast(lang === 'bn' ? 'হোম খামারের লোকেশনে ফিরে এসেছেন' : 'Returned to Home Farm location');
  };

  const handleUpdateHomeLocation = async (loc: SelectedLocation) => {
    if (!farmProfile) return;
    const updated = await api.updateFarmProfile({
      ...farmProfile,
      location_name: loc.name,
      home_lat: loc.lat,
      home_lon: loc.lon,
      region_id: loc.region_id,
    });
    setTravelOverride(null);
    syncProfileIntoWorkspace(updated, null);
    await loadPersonalizedDashboard(simulateRain, null);
    showToast(lang === 'bn' ? 'হোম খামারের লোকেশন আপডেট হয়েছে!' : 'Home farm location updated!');
  };

  const handleStartGrowingCrop = (cropId: string) => {
    setAllocationCropId(cropId);
    setAllocationEditing(null);
    setCropAllocationOpen(true);
  };

  const handleSaveCropAllocation = async (payload: CropAllocationPayload) => {
    setFollowupBusy(true);
    try {
      const fup = allocationEditing
        ? await api.updateCropAllocation(allocationEditing.id, {
            section_name: payload.section_name,
            allocated_area: payload.allocated_area,
            area_unit: payload.area_unit,
            terrain_type: payload.terrain_type,
            flooded_start_month: payload.flooded_start_month,
            flooded_end_month: payload.flooded_end_month,
          })
        : await api.startActiveCrop(payload);
      setActiveFollowups((current) =>
        allocationEditing
          ? current.map((item) => item.id === fup.id ? fup : item)
          : [fup, ...current],
      );
      setSelectedActiveCropId(fup.id);
      setSelectedCropId(fup.crop_id);
      setPage('followup');
      setCropAllocationOpen(false);
      setAllocationEditing(null);
      await loadPersonalizedDashboard(simulateRain, travelOverride);
      setSelectedActiveCropId(fup.id);
      showToast(
        lang === 'bn'
          ? allocationEditing
            ? `${fup.crop_name.bn} ফসলের জমি বরাদ্দ আপডেট হয়েছে।`
            : `${fup.crop_name.bn} চাষ শুরু ও ফলো-আপ চালু হয়েছে!`
          : allocationEditing
            ? `Updated land allocation for ${fup.crop_name.en}.`
            : `Started growing ${fup.crop_name.en} — Follow-up tracker active!`
      );
    } finally {
      setFollowupBusy(false);
    }
  };

  const handleToggleCareTask = async (activeCropId: number, task: CareTaskItem) => {
    setFollowupBusy(true);
    try {
      const updated = await api.toggleCareTask({
        active_crop_id: activeCropId,
        task_id: task.task_id,
        completed: !task.completed,
        title_en: task.title.en,
        title_bn: task.title.bn,
        impact_bdt: task.impact_bdt,
      });
      setActiveFollowups((current) => current.map((item) => item.id === updated.id ? updated : item));
      const me = await api.getMe();
      setDecisionLogs(me.decision_logs);
      setTotalSavedBdt(me.total_estimated_savings_bdt);
    } finally {
      setFollowupBusy(false);
    }
  };

  const handleAdvanceCropDays = async (activeCropId: number) => {
    setFollowupBusy(true);
    try {
      const updated = await api.advanceCropDays(activeCropId, 15);
      setActiveFollowups((current) => current.map((item) => item.id === updated.id ? updated : item));
    } finally {
      setFollowupBusy(false);
    }
  };

  const handleArchiveCrop = async (activeCropId: number) => {
    const confirmed = window.confirm(
      lang === 'bn'
        ? 'এই ফসলের ফলো-আপ বন্ধ করে জমি অবশিষ্ট হিসেবে ফেরত দেবেন? যুক্ত সেন্সরও নিষ্ক্রিয় হবে।'
        : 'Archive this crop follow-up, return its area to the available balance, and deactivate its linked sensors?',
    );
    if (!confirmed) return;
    setFollowupBusy(true);
    try {
      await api.archiveActiveCrop(activeCropId);
      const remaining = activeFollowups.filter((item) => item.id !== activeCropId);
      setActiveFollowups(remaining);
      setSelectedActiveCropId(remaining[0]?.id ?? null);
      await loadPersonalizedDashboard(simulateRain, travelOverride);
    } finally {
      setFollowupBusy(false);
    }
  };

  const handleSaveIrrigationDecision = async () => {
    if (!weatherData) return;
    const saved = await api.saveDecisionLog({
      decision_type: 'irrigation',
      crop_id: selectedCropId,
      title_en: weatherData.irrigation.headline.en,
      title_bn: weatherData.irrigation.headline.bn,
      notes: `${locationCtx?.active_location_name ?? ''} (${landArea} ${areaUnit})`,
      estimated_impact_bdt: weatherData.irrigation.estimated_savings_bdt,
    });
    setDecisionLogs((prev) => [saved, ...prev]);
    setTotalSavedBdt((prev) => prev + saved.estimated_impact_bdt);
    showToast(lang === 'bn' ? 'সিদ্ধান্ত লগে সেভ হয়েছে!' : 'Decision saved to farm log!');
  };

  const handleSelectSoilType = (newSoil: string) => {
    setSoilType(newSoil);
    const defaults = catalog?.soil_defaults?.[newSoil];
    if (defaults) {
      setSoilN(defaults.n);
      setSoilP(defaults.p);
      setSoilK(defaults.k);
      setSoilPh(defaults.ph);
    }
  };

  // =========================================================================
  // VIEW 1: DEDICATED FULL-SCREEN INTERNATIONAL AUTH PAGE (Before Login)
  // =========================================================================
  if (!user && authView !== 'none') {
    return (
      <AuthPage
        initialMode={authView}
        lang={lang}
        autoSeason={autoSeason}
        onToggleLang={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
        onBackHome={() => setAuthView('none')}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  // =========================================================================
  // VIEW 2: EDITORIAL PUBLIC HOME PAGE (Before Login)
  // =========================================================================
  if (!user || showPublicSite) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-zinc-900">
        <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-[#F7F6F2]/95 backdrop-blur">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
            <a
              href="#public-home"
              aria-label={lang === 'bn' ? 'AgriPulse DSS হোমে যান' : 'Go to AgriPulse DSS home'}
              className="flex items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B4332] text-white">
                <Sprout className="h-4 w-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-zinc-900">
                AgriPulse <span className="hidden font-normal text-zinc-500 min-[420px]:inline">DSS</span>
              </span>
            </a>

            <div className="flex items-center gap-1 sm:gap-2.5">
              <button
                onClick={() => setModelCardOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-stone-200/60 transition cursor-pointer"
              >
                {lang === 'bn' ? 'ML মেট্রিক' : 'Model Card'}
              </button>

              <button
                onClick={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
                aria-label={lang === 'bn' ? 'Switch language to English' : 'বাংলায় ভাষা পরিবর্তন'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:border-zinc-500 transition cursor-pointer sm:px-3 sm:text-xs"
              >
                <Globe className="h-3.5 w-3.5 text-[#1B4332]" />
                <span className="sm:hidden">{lang === 'bn' ? 'EN' : 'BN'}</span>
                <span className="hidden sm:inline">{lang === 'bn' ? 'English' : 'বাংলা'}</span>
              </button>

              {!user && (
                <>
                  <button
                    onClick={() => setAuthView('login')}
                    aria-label={lang === 'bn' ? 'লগইন' : 'Sign in'}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-zinc-800 hover:bg-stone-200/60 transition cursor-pointer sm:px-3 sm:text-xs"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span className="hidden min-[380px]:inline">{lang === 'bn' ? 'লগইন' : 'Sign In'}</span>
                  </button>

                  <button
                    onClick={() => setAuthView('register')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-[#143326] transition cursor-pointer sm:px-3.5 sm:text-xs"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span className="min-[420px]:hidden">{lang === 'bn' ? 'শুরু' : 'Start'}</span>
                    <span className="hidden min-[420px]:inline">{lang === 'bn' ? 'শুরু করুন' : 'Get Started'}</span>
                  </button>
                </>
              )}
              {user && (
                <button
                  type="button"
                  onClick={() => setShowPublicSite(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:border-zinc-500 transition cursor-pointer"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard'}
                </button>
              )}
            </div>
          </div>
        </header>

        <main id="public-home" className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6">
          {authChecking ? (
            <div className="py-24 text-center text-sm text-slate-400">
              {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading AgriPulse DSS...'}
            </div>
          ) : (
            <PublicHomePage
              lang={lang}
              isAuthenticated={Boolean(user)}
              overview={publicOverview}
              publicLoc={publicLoc}
              onChangePublicLoc={setPublicLoc}
              onOpenLogin={() => setAuthView('login')}
              onOpenRegister={() => setAuthView('register')}
              onDemoLogin={handleDemoLogin}
              onOpenDashboard={() => setShowPublicSite(false)}
              onOpenModelCard={() => setModelCardOpen(true)}
              demoLoading={demoLoading}
            />
          )}
        </main>

        <PublicFooter
          lang={lang}
          isAuthenticated={Boolean(user)}
          onOpenLogin={() => setAuthView('login')}
          onOpenRegister={() => setAuthView('register')}
          onOpenDashboard={() => setShowPublicSite(false)}
          onOpenModelCard={() => setModelCardOpen(true)}
        />
        {!user && <PublicMobileNav
          lang={lang}
          onOpenLogin={() => setAuthView('login')}
          onOpenRegister={() => setAuthView('register')}
          onOpenModelCard={() => setModelCardOpen(true)}
        />}

        <ModelCardDrawer
          open={modelCardOpen}
          onClose={() => setModelCardOpen(false)}
          modelCard={modelCard}
          lang={lang}
        />
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: PERSONALIZED FARMER WORKSPACE (Distinct Sidebar Multi-Page App)
  // =========================================================================
  const navItems: Array<{ id: WorkspacePage; icon: React.FC<{ className?: string }>; bn: string; en: string }> = [
    { id: 'overview', icon: LayoutDashboard, bn: 'আজকের ওভারভিউ', en: "Today's Overview" },
    { id: 'followup', icon: Sprout, bn: 'আমার ফসল ও পরিচর্যা', en: 'Active Crop Follow-Up' },
    { id: 'hydroponics', icon: Beaker, bn: 'হাইড্রোপনিক খামার', en: 'Hydroponics' },
    { id: 'advisor', icon: BrainCircuit, bn: 'নতুন ফসল পরামর্শ', en: 'Crop Advisor (ML)' },
    { id: 'weather', icon: CloudRain, bn: 'আবহাওয়া ও সেচ', en: 'Weather & Irrigation' },
    { id: 'sensors', icon: Droplets, bn: 'মাটির সেন্সর', en: 'Soil Sensors' },
    { id: 'market', icon: TrendingDown, bn: 'বাজার ঝুঁকি রাডার', en: 'Market Crash Radar' },
    { id: 'economics', icon: BarChart3, bn: 'খরচ ও লাভ ল্যাব', en: 'Cost & Profit Lab' },
    { id: 'farm', icon: ClipboardList, bn: 'আমার খামার ও লগ', en: 'My Farm & Logs' },
  ];

  const isTravelMode = Boolean(locationCtx?.is_travel_mode);
  const activeLocationName = locationCtx?.is_travel_mode
    ? locationCtx.active_location_name
    : farmProfile?.location_name;
  const countryName = activeLocationName?.split(',').pop()?.trim();
  const activeCurrency = (countryName ? catalog?.currencies[countryName] : undefined)
    ?? catalog?.regions.find((region) => region.id === regionId)?.currency
    ?? { code: 'BDT', symbol: '৳', per_bdt: 1 };

  return (
    <CurrencyProvider code={activeCurrency.code} perBdt={activeCurrency.per_bdt}>
    <div className="min-h-screen flex bg-[#F7F6F2] text-zinc-900">
      {/* Left Precision-Ag Sidebar (Sticky Full-Viewport Height — Bottom Profile/Logout Always Fixed) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-[#12241C] text-stone-100 shrink-0 border-r border-white/10 overflow-hidden">
        <div className="p-5 border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setPage('overview')}
            aria-label={lang === 'bn' ? 'ড্যাশবোর্ডে যান' : 'Go to dashboard'}
            title={lang === 'bn' ? 'ড্যাশবোর্ডে যান' : 'Go to dashboard'}
            className="flex items-center gap-2.5 rounded-lg text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9F0EC] text-[#12241C]">
              <Sprout className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">AgriPulse DSS</div>
              <div className="text-[10px] font-medium text-stone-400 uppercase tracking-wider">
                {lang === 'bn' ? 'পার্সোনালাইজড ওয়ার্কস্পেস' : 'Farm Operations'}
              </div>
            </div>
          </button>

          {/* Clickable Location / Travel Pill */}
          <button
            onClick={() => setTravelModalOpen(true)}
            className={`mt-4 w-full rounded-lg border px-3 py-2.5 text-left transition cursor-pointer ${
              isTravelMode
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                : 'border-white/12 bg-white/5 text-stone-200 hover:bg-white/10'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide">
              <span className="inline-flex items-center gap-1">
                {isTravelMode ? (
                  <Compass className="h-3 w-3 text-amber-300" />
                ) : (
                  <MapPin className="h-3 w-3 text-emerald-400" />
                )}
                {isTravelMode
                  ? lang === 'bn'
                    ? 'ভ্রমণ মোড চালু'
                    : 'Travel Mode'
                  : lang === 'bn'
                  ? 'খামারের লোকেশন'
                  : 'Home Farm GPS'}
              </span>
              <span className="underline opacity-75">{lang === 'bn' ? 'বদলান' : 'Change'}</span>
            </div>
            <div className="mt-1 text-xs font-semibold truncate text-white">
              {locationCtx?.active_location_name ?? farmProfile?.location_name ?? 'Bogura'}
            </div>
          </button>

          {/* Auto-Detected Season Pill */}
          {autoSeason && (
            <div className="mt-2.5 flex items-center gap-1.5 border-l-2 border-emerald-400/70 pl-2.5 py-0.5 text-[11px] text-stone-300">
              <CalendarCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{tText(autoSeason.label, lang)}</span>
            </div>
          )}
        </div>

        {/* Navigation Links (Internally Scrollable if Needed) */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-white/12 text-white border-l-2 border-emerald-400'
                    : 'text-stone-300 hover:bg-white/5 hover:text-white border-l-2 border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : 'text-stone-400'}`} />
                <span>{lang === 'bn' ? item.bn : item.en}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Always Pinned to Bottom of Viewport */}
        <div className="shrink-0 p-4 border-t border-white/10 bg-[#12241C] space-y-2.5">
          <div className="rounded-xl bg-white/5 px-3 py-2 text-xs">
            <div className="font-bold text-white truncate">{user.full_name}</div>
            <div className="text-[11px] text-emerald-300/90 font-semibold">
              {lang === 'bn' ? 'মোট সাশ্রয়: ' : 'Saved: '}
              {formatBDT(totalSavedBdt, lang, activeCurrency.code, activeCurrency.per_bdt)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setModelCardOpen(true)}
              className="rounded-xl border border-white/15 bg-white/5 py-2 text-[11px] font-bold text-emerald-100 hover:bg-white/10 cursor-pointer"
            >
              ML Card
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 py-2 text-[11px] font-bold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'লগআউট' : 'Sign Out'}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-[#08221A] text-white p-5 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setPage('overview');
                    setMobileMenuOpen(false);
                  }}
                  className="font-extrabold cursor-pointer"
                >
                  AgriPulse DSS
                </button>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-emerald-200 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setPage(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
                        page === item.id ? 'bg-emerald-400 text-emerald-950' : 'text-emerald-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{lang === 'bn' ? item.bn : item.en}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              onClick={handleLogout}
              className="w-full rounded-xl bg-white/10 py-2.5 text-xs font-bold text-rose-200 cursor-pointer"
            >
              {lang === 'bn' ? 'লগআউট' : 'Sign Out'}
            </button>
          </div>
          <div className="flex-1 bg-slate-950/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Minimal Workspace Topbar */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 cursor-pointer"
              aria-label="Menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                {navItems.find((n) => n.id === page)?.[lang] ?? 'AgriPulse'}
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                {farmProfile?.farm_name} · {locationCtx?.active_location_name ?? farmProfile?.location_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPublicSite(true)}
              aria-label={lang === 'bn' ? 'পাবলিক সাইট দেখুন' : 'Open public site'}
              title={lang === 'bn' ? 'পাবলিক সাইট' : 'Public site'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Home className="h-3.5 w-3.5 text-emerald-700" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'পাবলিক সাইট' : 'Public site'}</span>
            </button>
            <button
              onClick={() => setTravelModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                isTravelMode
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-700" />
              <span className="hidden sm:inline">
                {isTravelMode
                  ? lang === 'bn'
                    ? 'ভ্রমণ লোকেশন'
                    : 'Travel GPS'
                  : lang === 'bn'
                  ? 'লোকেশন / GPS'
                  : 'Location / GPS'}
              </span>
            </button>

            <button
              onClick={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-700" />
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
          </div>
        </header>

        {/* Travel Mode Active Strip (When user is inspecting an away location!) */}
        {isTravelMode && locationCtx && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-semibold">
              <Compass className="h-4 w-4 text-amber-700 shrink-0" />
              <span>
                {lang === 'bn'
                  ? `ভ্রমণ মোড: আপনি এখন ${locationCtx.active_location_name} (হোম খামার ${locationCtx.home_location_name} থেকে ~${locationCtx.distance_from_home_km} কিমি দূরে) অনুযায়ী আলাদা পরামর্শ দেখছেন।`
                  : `Travel Mode Active: Viewing tailored advice for ${locationCtx.active_location_name} (~${locationCtx.distance_from_home_km} km from ${locationCtx.home_location_name}).`}
              </span>
            </div>
            <button
              onClick={handleReturnHomeLocation}
              className="rounded-lg bg-amber-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-800 cursor-pointer"
            >
              {lang === 'bn' ? 'হোম খামারে ফিরুন' : 'Return to Home Farm'}
            </button>
          </div>
        )}

        {/* Toast & Error */}
        {toastMsg && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-2xl bg-emerald-900 px-4 py-2.5 text-xs font-bold text-white flex items-center gap-2 shadow-md">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            {toastMsg}
          </div>
        )}
        {apiError && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
            {apiError}
          </div>
        )}

        {/* Spacious, Uncluttered Page Canvas */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-8 xl:px-10 py-6">
          {/* PAGE 1: CLEAN TODAY'S OVERVIEW (Restrained Enterprise Operations Digest) */}
          {page === 'overview' && (
            <div className="space-y-6">
              {/* Personalized Greeting & #1 Takeaway */}
              <div className="rounded-xl bg-white border border-stone-200 p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
                    {lang === 'bn' ? `স্বাগতম, ${user.full_name}` : `FIELD BRIEF · ${user.full_name}`}
                  </div>
                  <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-zinc-900 leading-snug">
                    {insight
                      ? tText(insight.personalized_headline, lang)
                      : lang === 'bn'
                      ? 'আপনার খামারের ডাটা বিশ্লেষণ হচ্ছে...'
                      : 'Analyzing your plot data...'}
                  </h2>
                </div>
                <button
                  onClick={handleSaveIrrigationDecision}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] shrink-0 cursor-pointer"
                >
                  <BookmarkCheck className="h-4 w-4" />
                  {lang === 'bn' ? 'আজকের সিদ্ধান্ত সেভ করুন' : "Save Today's Decision"}
                </button>
              </div>

              {/* Operations analytics: live farm, weather, market and financial signals */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                      {weatherData?.soil_moisture_source === 'sensor'
                        ? lang === 'bn' ? 'লাইভ সেন্সর · মাটির রস' : 'LIVE SENSOR · SOIL MOISTURE'
                        : lang === 'bn' ? 'মাটির রস সূচক' : 'Soil Moisture Index'}
                    </span>
                    <Droplets className="h-4 w-4 text-sky-600" />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <span className="font-mono-num text-2xl font-bold text-zinc-900">
                      {weatherData ? `${weatherData.current_soil_moisture_pct}%` : '—'}
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-500">
                      {weatherData ? `${weatherData.rain_next_24h_mm} mm / 24h` : 'SYNCING'}
                    </span>
                  </div>
                  {weatherData?.soil_moisture_source === 'sensor' && (
                    <p className="mt-1 text-[10px] font-medium text-emerald-700">
                      {lang === 'bn'
                        ? `${weatherData.soil_sensor_readings_used ?? 0}টি ক্যালিব্রেটেড সেন্সর · সবচেয়ে শুকনো জোন`
                        : `${weatherData.soil_sensor_readings_used ?? 0} calibrated sensor(s) · driest zone`}
                    </p>
                  )}
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-500"
                      style={{ width: `${weatherData?.current_soil_moisture_pct ?? 0}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                      {lang === 'bn' ? 'সেরা ফসল স্কোর' : 'Top Crop Score'}
                    </span>
                    <Sprout className="h-4 w-4 text-emerald-700" />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <span className="font-mono-num text-2xl font-bold text-zinc-900">
                      {advisorData ? `${Math.round(advisorData.top_recommendation.decision_score)}` : '—'}
                    </span>
                    <span className="max-w-24 truncate text-[10px] font-semibold text-emerald-700">
                      {advisorData ? tText(advisorData.top_recommendation.name, lang) : 'SYNCING'}
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-emerald-50">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${advisorData?.top_recommendation.decision_score ?? 0}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                      {lang === 'bn' ? 'প্রজেক্টেড লাভ' : 'Projected Profit'}
                    </span>
                    <Wallet className="h-4 w-4 text-[#A17C37]" />
                  </div>
                  <div className="mt-3">
                    <span className="font-mono-num text-2xl font-bold text-zinc-900">
                      {economicsData
                        ? formatBDT(
                            economicsData.strategies.find((strategy) => strategy.recommended)?.net_profit_bdt
                              ?? economicsData.strategies[0]?.net_profit_bdt
                              ?? 0,
                            lang,
                            activeCurrency.code,
                            activeCurrency.per_bdt
                          )
                        : '—'}
                    </span>
                  </div>
                  <div className="mt-3 text-[10px] font-semibold text-zinc-500">
                    {economicsData
                      ? tText(economicsData.summary_advice, lang)
                      : lang === 'bn'
                      ? 'খরচ ও লাভ গণনা হচ্ছে'
                      : 'Calculating cost and profit'}
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                      {lang === 'bn' ? 'সঞ্চিত ব্যয়' : 'Estimated Savings'}
                    </span>
                    <ShieldCheck className="h-4 w-4 text-violet-700" />
                  </div>
                  <div className="mt-3">
                    <span className="font-mono-num text-2xl font-bold text-zinc-900">
                      {formatBDT(totalSavedBdt, lang, activeCurrency.code, activeCurrency.per_bdt)}
                    </span>
                  </div>
                  <div className="mt-3 text-[10px] font-semibold text-zinc-500">
                    {lang === 'bn'
                      ? `${decisionLogs.length}টি সংরক্ষিত সিদ্ধান্ত`
                      : `${decisionLogs.length} saved decisions`}
                  </div>
                </div>
              </div>

              {/* 2 Focused Digest Cards — Crisp Hairlines, Zero Clutter */}
              <div className="grid gap-5 md:grid-cols-2">
                {/* Digest 1: Active Crop Follow-Up */}
                <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
                        <Sprout className="h-3.5 w-3.5" />
                        {lang === 'bn' ? 'চলমান ফসলের ফলো-আপ' : 'ACTIVE CROP FOLLOW-UP'}
                      </span>
                      {activeFollowup && (
                        <span className="font-mono-num text-xs font-semibold text-zinc-500">
                          {lang === 'bn' ? `দিন ${activeFollowup.days_elapsed}` : `Day ${activeFollowup.days_elapsed}`}
                        </span>
                      )}
                    </div>

                    {activeFollowup ? (
                      <>
                        <h3 className="text-base font-bold text-zinc-900">
                          {tText(activeFollowup.crop_name, lang)} —{' '}
                          <span className="text-[#1B4332]">
                            {tText(activeFollowup.current_stage_name, lang)}
                          </span>
                        </h3>
                        <p className="text-xs text-zinc-600 leading-relaxed">
                          {tText(activeFollowup.weather_followup, lang)}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-zinc-600">
                        {lang === 'bn'
                          ? 'এখনও কোনো ফসল শুরু করেননি। “নতুন ফসল পরামর্শ” থেকে একটি ফসল শুরু করুন।'
                          : 'No active crop started yet. Pick one from Crop Advisor to unlock care follow-ups.'}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => setPage(activeFollowup ? 'followup' : 'advisor')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                  >
                    {activeFollowup
                      ? lang === 'bn'
                        ? 'সম্পূর্ণ পরিচর্যা চেকলিস্ট খুলুন'
                        : 'Open Full Care Checklist'
                      : lang === 'bn'
                      ? 'ফসল নির্বাচন করুন'
                      : 'Choose a Crop'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Digest 2: Today's Weather & Irrigation Verdict */}
                <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                        <CloudRain className="h-3.5 w-3.5" />
                        {lang === 'bn' ? 'আজকের সেচ সিদ্ধান্ত (>৮০% নীতি)' : "IRRIGATION VERDICT (>80% RULE)"}
                      </span>
                      {weatherData && (
                        <span className="font-mono-num text-xs font-semibold text-zinc-500">
                          {lang === 'bn'
                            ? `${weatherData.current_temp_c}°C পূর্বাভাস · মাটির সূচক ${weatherData.current_soil_moisture_pct}%`
                            : `${weatherData.current_temp_c}°C forecast · moisture index ${weatherData.current_soil_moisture_pct}%`}
                        </span>
                      )}
                    </div>
                    {weatherData && (
                      <>
                        <h3 className="text-base font-bold text-zinc-900">
                          {tText(weatherData.irrigation.headline, lang)}
                        </h3>
                        <p className="text-xs text-zinc-600 leading-relaxed">
                          {tText(weatherData.irrigation.explanation, lang)}
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    onClick={() => setPage('weather')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 hover:underline cursor-pointer"
                  >
                    {lang === 'bn' ? '৭২ ঘণ্টার চার্ট ও স্প্রে সময় দেখুন' : 'Inspect 72h Forecast & Spray Window'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Personalized Budget & Storage Pair */}
              {insight && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div
                    className={`rounded-xl border p-4 text-xs flex items-start gap-3 ${
                      insight.budget_status === 'WITHIN_BUDGET'
                        ? 'border-stone-200 bg-white text-zinc-800'
                        : 'border-rose-200 bg-[#FDF8F6] text-rose-950'
                    }`}
                  >
                    {insight.budget_status === 'WITHIN_BUDGET' ? (
                      <Wallet className="h-4 w-4 text-[#1B4332] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-[#B91C1C] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-bold">
                        {lang === 'bn' ? 'বাজেট সামঞ্জস্য' : 'Budget Status'}
                      </div>
                      <p className="mt-0.5 leading-relaxed text-zinc-600">
                        {tText(insight.budget_message, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-white p-4 text-xs flex items-start gap-3 text-zinc-800">
                    <ShieldCheck className="h-4 w-4 text-[#1B4332] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">
                        {lang === 'bn' ? 'সংরক্ষণ ও বাজার কৌশল' : 'Storage & Market Tip'}
                      </div>
                      <p className="mt-0.5 leading-relaxed text-zinc-600">
                        {tText(insight.storage_advice, lang)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PAGE 2: ACTIVE CROP FOLLOW-UP */}
          {page === 'followup' && (
            <ActiveCropFollowUpPanel
              followups={activeFollowups}
              followup={activeFollowup}
              lang={lang}
              busy={followupBusy}
              onSelectCrop={setSelectedActiveCropId}
              onToggleTask={handleToggleCareTask}
              onAdvanceDays={handleAdvanceCropDays}
              onEditAllocation={(followup) => {
                setAllocationEditing(followup);
                setAllocationCropId(followup.crop_id);
                setCropAllocationOpen(true);
              }}
              onArchiveCrop={handleArchiveCrop}
              onGoToAdvisor={() => setPage('advisor')}
            />
          )}

          {/* PAGE 2B: HYDROPONIC FARMING OPERATIONS */}
          {page === 'hydroponics' && (
            <HydroponicsPanel
              lang={lang}
              crops={catalog?.crops ?? []}
            />
          )}

          {/* PAGE 3: ML CROP ADVISOR (Clean List + Detail Modal + Start Growing) */}
          {page === 'advisor' && (
            <CropAdvisorPanel
              data={advisorData}
              autoSeason={autoSeason}
              activeCropId={activeFollowup?.crop_id}
              loading={Boolean(loadingMap.dashboard)}
              startingCrop={followupBusy}
              lang={lang}
              inputs={{
                soilType,
                soilN,
                soilP,
                soilK,
                soilPh,
                landArea,
                areaUnit,
                laborWage,
                fertStrategy,
              }}
              onChangeInputs={(patch) => {
                if (patch.soilN !== undefined) setSoilN(patch.soilN);
                if (patch.soilP !== undefined) setSoilP(patch.soilP);
                if (patch.soilK !== undefined) setSoilK(patch.soilK);
                if (patch.soilPh !== undefined) setSoilPh(patch.soilPh);
                if (patch.landArea !== undefined) setLandArea(patch.landArea);
                if (patch.areaUnit !== undefined) setAreaUnit(patch.areaUnit);
                if (patch.laborWage !== undefined) setLaborWage(patch.laborWage);
                if (patch.fertStrategy !== undefined) setFertStrategy(patch.fertStrategy);
              }}
              onSelectSoilType={handleSelectSoilType}
              onStartGrowing={handleStartGrowingCrop}
              onOpenEconomics={(cid) => {
                setSelectedCropId(cid);
                setCustomPrice(null);
                setPage('economics');
              }}
            />
          )}

          {/* PAGE 4: WEATHER & SMART IRRIGATION */}
          {page === 'weather' && (
            <SmartIrrigationPanel
              data={weatherData}
              loading={Boolean(loadingMap.dashboard)}
              lang={lang}
              simulateRain={simulateRain}
              onToggleSimulateRain={() => setSimulateRain((v) => !v)}
            />
          )}

          {/* PAGE 5: MARKET CRASH RADAR */}
          {page === 'market' && (
            <MarketOversupplyPanel
              data={marketData}
              loading={Boolean(loadingMap.dashboard)}
              lang={lang}
              onSimulateAlternative={(cid) => {
                setSelectedCropId(cid);
                setCustomPrice(null);
                setPage('economics');
              }}
            />
          )}

          {page === 'sensors' && (
            <SoilSensorPanel
              lang={lang}
              isTravelMode={isTravelMode}
              defaultLocationName={farmProfile?.location_name ?? ''}
              activeCropPlans={activeFollowups}
              readingsUsedInAdvice={
                weatherData?.soil_moisture_source === 'sensor'
                  ? weatherData.soil_sensor_readings_used ?? 0
                  : 0
              }
              onRefreshDecision={() => loadPersonalizedDashboard(simulateRain, travelOverride)}
            />
          )}

          <CropAllocationModal
            open={cropAllocationOpen}
            cropId={allocationCropId}
            editing={allocationEditing}
            crops={catalog?.crops ?? []}
            lang={lang}
            saving={followupBusy}
            onClose={() => {
              if (!followupBusy) {
                setCropAllocationOpen(false);
                setAllocationEditing(null);
              }
            }}
            onSubmit={handleSaveCropAllocation}
          />

          {/* PAGE 6: COST & PROFIT LAB */}
          {page === 'economics' && (
            <CostProfitSimulator
              data={economicsData}
              loading={Boolean(loadingMap.dashboard)}
              lang={lang}
              crops={catalog?.crops ?? []}
              selectedCropId={selectedCropId}
              laborWage={laborWage}
              landArea={landArea}
              areaUnit={areaUnit}
              irrigationsSaved={irrigationsSaved}
              customPrice={customPrice}
              onChangeCrop={setSelectedCropId}
              onChangeLaborWage={setLaborWage}
              onChangeLandArea={setLandArea}
              onChangeAreaUnit={setAreaUnit}
              onChangeIrrigationsSaved={setIrrigationsSaved}
              onChangeCustomPrice={setCustomPrice}
            />
          )}

          {/* PAGE 8: MY FARM & COMPLETE ACTIVITY LOG */}
          {page === 'farm' && farmProfile && (
            <MyFarmAndLogsPanel
              lang={lang}
              user={user}
              profile={farmProfile}
              logs={decisionLogs}
              totalSavedBdt={totalSavedBdt}
              onEditProfile={() => setOnboardingOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {farmProfile && (
        <>
          <FarmOnboardingModal
            open={onboardingOpen}
            canDismiss={farmProfile.onboarding_completed}
            lang={lang}
            catalog={catalog}
            autoSeason={autoSeason}
            initialProfile={farmProfile}
            onClose={() => setOnboardingOpen(false)}
            onSaved={handleProfileSaved}
          />

          <TravelLocationModal
            open={travelModalOpen}
            lang={lang}
            homeProfile={farmProfile}
            activeTravel={travelOverride}
            onClose={() => setTravelModalOpen(false)}
            onApplyTravelMode={handleApplyTravelMode}
            onReturnHome={handleReturnHomeLocation}
            onUpdateHomeLocation={handleUpdateHomeLocation}
          />
        </>
      )}

      <ModelCardDrawer
        open={modelCardOpen}
        onClose={() => setModelCardOpen(false)}
        modelCard={modelCard}
        lang={lang}
      />
    </div>
    </CurrencyProvider>
  );
}
