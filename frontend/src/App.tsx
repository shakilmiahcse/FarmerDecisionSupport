import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Beaker,
  BookOpen,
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
  Moon,
  ShieldCheck,
  Sprout,
  Sun,
  TrendingDown,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './services/api';
import { formatBDT, tText } from './i18n/translations';
import { CurrencyProvider } from './i18n/CurrencyContext';
import { useBodyScrollLock } from './hooks/useBodyScrollLock';
import { showConfirmDialog, showErrorAlert, showSuccessToast } from './utils/sweetAlert';
import { PublicHomePage } from './components/PublicHomePage';
import { FarmerStoryPage } from './components/FarmerStoryPage';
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
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('agripulse_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('agripulse_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const [authView, setAuthView] = useState<'none' | 'login' | 'register'>('none');
  const [page, setPage] = useState<WorkspacePage>('overview');
  const [showPublicSite, setShowPublicSite] = useState(false);
  const [publicPage, setPublicPage] = useState<'home' | 'story'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#farmer-story' ? 'story' : 'home',
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openPublicPage = (target: 'home' | 'story', sectionId?: string) => {
    setPublicPage(target);
    if (typeof window !== 'undefined') {
      if (target === 'story') {
        window.history.replaceState(null, '', '#farmer-story');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (sectionId) {
        window.history.replaceState(null, '', `#${sectionId}`);
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        window.history.replaceState(null, '', '#public-home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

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
  const [apiError, setApiError] = useState<string | null>(null);
  const activeFollowup =
    activeFollowups.find((item) => item.id === selectedActiveCropId) ??
    activeFollowups[0] ??
    null;

  useBodyScrollLock(mobileMenuOpen);

  const showToast = (msg: string) => {
    showSuccessToast(msg);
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
    const confirmed = await showConfirmDialog({
      title: lang === 'bn' ? 'ফসলের ফলো-আপ বন্ধ করবেন?' : 'Archive crop follow-up?',
      text:
        lang === 'bn'
          ? 'ফলো-আপ বন্ধ করলে বরাদ্দ জমি আবার অবশিষ্ট হিসেবে ফেরত আসবে এবং যুক্ত সেন্সর নিষ্ক্রিয় হবে।'
          : 'Archiving returns its allocated area to your available balance and deactivates linked sensors.',
      confirmText: lang === 'bn' ? 'হ্যাঁ, আর্কাইভ করুন' : 'Yes, archive',
      cancelText: lang === 'bn' ? 'বাতিল' : 'Cancel',
      danger: true,
    });
    if (!confirmed) return;
    setFollowupBusy(true);
    try {
      await api.archiveActiveCrop(activeCropId);
      const remaining = activeFollowups.filter((item) => item.id !== activeCropId);
      setActiveFollowups(remaining);
      setSelectedActiveCropId(remaining[0]?.id ?? null);
      await loadPersonalizedDashboard(simulateRain, travelOverride);
      showToast(lang === 'bn' ? 'ফসল আর্কাইভ হয়েছে ও জমি মুক্ত হয়েছে।' : 'Crop archived and land returned.');
    } catch (err) {
      void showErrorAlert(
        lang === 'bn' ? 'আর্কাইভ ব্যর্থ' : 'Archive failed',
        err instanceof Error ? err.message : 'Could not archive crop.',
      );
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
        theme={theme}
        autoSeason={autoSeason}
        onToggleLang={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
        onToggleTheme={toggleTheme}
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
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-950/90">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => openPublicPage('home')}
              aria-label={lang === 'bn' ? 'AgriPulse DSS হোমে যান' : 'Go to AgriPulse DSS home'}
              className="flex items-center gap-2.5 rounded-lg text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs dark:bg-emerald-600">
                <Sprout className="h-5 w-5" />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                  AgriPulse <span className="font-semibold text-emerald-700 dark:text-emerald-400">DSS</span>
                </span>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <button
                type="button"
                onClick={() => openPublicPage('story')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition cursor-pointer ${
                  publicPage === 'story'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
                    : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'কৃষকের গল্প' : 'Farmer Story'}
              </button>
              <button
                type="button"
                onClick={() => openPublicPage('home', 'capabilities')}
                className="hover:text-emerald-700 dark:hover:text-emerald-400 transition cursor-pointer"
              >
                {lang === 'bn' ? 'সুবিধাসমূহ' : 'Capabilities'}
              </button>
              <button
                type="button"
                onClick={() => openPublicPage('home', 'architecture')}
                className="hover:text-emerald-700 dark:hover:text-emerald-400 transition cursor-pointer"
              >
                {lang === 'bn' ? 'আর্কিটেকচার ও ML' : 'Architecture & ML'}
              </button>
              <button
                type="button"
                onClick={() => setModelCardOpen(true)}
                className="hover:text-emerald-700 dark:hover:text-emerald-400 transition cursor-pointer"
              >
                {lang === 'bn' ? 'মডেল কার্ড' : 'Model Card'}
              </button>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? (lang === 'bn' ? 'লাইট মোড' : 'Light mode') : (lang === 'bn' ? 'ডার্ক মোড' : 'Dark mode')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-slate-600" />
                )}
                <span className="hidden sm:inline">
                  {theme === 'dark' ? (lang === 'bn' ? 'লাইট' : 'Light') : (lang === 'bn' ? 'ডার্ক' : 'Dark')}
                </span>
              </button>

              <button
                onClick={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
                aria-label={lang === 'bn' ? 'Switch language to English' : 'বাংলায় ভাষা পরিবর্তন'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer sm:px-3 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Globe className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
              </button>

              {!user && (
                <>
                  <button
                    onClick={() => setAuthView('login')}
                    aria-label={lang === 'bn' ? 'লগইন' : 'Sign in'}
                    className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer sm:px-3 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span className="hidden min-[380px]:inline">{lang === 'bn' ? 'লগইন' : 'Sign In'}</span>
                  </button>

                  <button
                    onClick={() => setAuthView('register')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition cursor-pointer sm:px-4 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{lang === 'bn' ? 'শুরু করুন' : 'Get Started'}</span>
                  </button>
                </>
              )}
              {user && (
                <button
                  type="button"
                  onClick={() => setShowPublicSite(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-500"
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
          ) : publicPage === 'story' ? (
            <FarmerStoryPage
              lang={lang}
              isAuthenticated={Boolean(user)}
              demoLoading={demoLoading}
              onBackHome={() => openPublicPage('home')}
              onOpenRegister={() => setAuthView('register')}
              onOpenLogin={() => setAuthView('login')}
              onDemoLogin={handleDemoLogin}
              onOpenDashboard={() => setShowPublicSite(false)}
            />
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
              onOpenStory={() => openPublicPage('story')}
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
          onOpenStory={() => openPublicPage('story')}
          onOpenHome={() => openPublicPage('home')}
        />
        {!user && <PublicMobileNav
          lang={lang}
          activePage={publicPage}
          onOpenHome={() => openPublicPage('home')}
          onOpenStory={() => openPublicPage('story')}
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
  const navGroups: Array<{
    labelBn: string;
    labelEn: string;
    items: Array<{ id: WorkspacePage; icon: React.FC<{ className?: string }>; bn: string; en: string; badge?: string }>;
  }> = [
    {
      labelBn: 'সারসংক্ষেপ',
      labelEn: 'Overview',
      items: [
        { id: 'overview', icon: LayoutDashboard, bn: 'আজকের ওভারভিউ', en: "Today's Overview" },
      ],
    },
    {
      labelBn: 'উৎপাদন ও সেন্সর',
      labelEn: 'Production & Sensors',
      items: [
        { id: 'followup', icon: Sprout, bn: 'মাটির ফসল ও পরিচর্যা', en: 'Soil Crops & Care' },
        { id: 'hydroponics', icon: Beaker, bn: 'হাইড্রোপনিক খামার', en: 'Hydroponics Lab', badge: 'NEW' },
        { id: 'sensors', icon: Droplets, bn: 'মাটির IoT সেন্সর', en: 'Soil Sensors' },
      ],
    },
    {
      labelBn: 'বিশ্লেষণ ও বাজার',
      labelEn: 'Intelligence & Market',
      items: [
        { id: 'advisor', icon: BrainCircuit, bn: 'ফসল পরামর্শ (ML)', en: 'Crop Advisor (ML)' },
        { id: 'weather', icon: CloudRain, bn: 'আবহাওয়া ও সেচ', en: 'Weather & Irrigation' },
        { id: 'market', icon: TrendingDown, bn: 'বাজার ঝুঁকি রাডার', en: 'Market Risk Radar' },
        { id: 'economics', icon: BarChart3, bn: 'খরচ ও লাভ ল্যাব', en: 'Cost & Profit Lab' },
      ],
    },
    {
      labelBn: 'জমি ও খামার ব্যবস্থাপনা',
      labelEn: 'Land & Farm Setup',
      items: [
        { id: 'farm', icon: ClipboardList, bn: 'জমি কনফিগার ও খামার লগ', en: 'Land Config & Logs' },
      ],
    },
  ];
  const navItems = navGroups.flatMap((g) => g.items);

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
    <div className="min-h-screen flex bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Unified Light/Dark SaaS Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-white text-slate-800 shrink-0 border-r border-slate-200/90 overflow-hidden transition-colors dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0 space-y-3">
          <button
            type="button"
            onClick={() => setPage('overview')}
            aria-label={lang === 'bn' ? 'ড্যাশবোর্ডে যান' : 'Go to dashboard'}
            className="flex items-center gap-2.5 rounded-xl text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs dark:bg-emerald-600">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">AgriPulse DSS</div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'ফার্ম অপারেশন প্যানেল' : 'Farm Control Panel'}
              </div>
            </div>
          </button>

          {/* Clickable Location / Travel Card */}
          <button
            onClick={() => setTravelModalOpen(true)}
            className={`w-full rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
              isTravelMode
                ? 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100/70 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                {isTravelMode ? (
                  <Compass className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                ) : (
                  <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                )}
                {isTravelMode
                  ? lang === 'bn' ? 'ভ্রমণ মোড' : 'Travel GPS'
                  : lang === 'bn' ? 'হোম খামার' : 'Home Farm'}
              </span>
              <span className="text-emerald-700 dark:text-emerald-400">{lang === 'bn' ? 'বদলান' : 'Switch'}</span>
            </div>
            <div className="mt-1 text-xs font-bold truncate text-slate-900 dark:text-white">
              {locationCtx?.active_location_name ?? farmProfile?.location_name ?? 'Bogura'}
            </div>
            {autoSeason && (
              <div className="mt-1 flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <CalendarCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">{tText(autoSeason.label, lang)}</span>
              </div>
            )}
          </button>
        </div>

        {/* Grouped Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.labelEn} className="space-y-1">
              <div className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                {lang === 'bn' ? group.labelBn : group.labelEn}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setPage(item.id)}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200/80 shadow-2xs dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`} />
                      <span className="truncate">{lang === 'bn' ? item.bn : item.en}</span>
                    </span>
                    {item.badge && (
                      <span className="rounded-md bg-teal-100 px-1.5 py-0.5 text-[9px] font-extrabold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Clean Sidebar Footer */}
        <div className="shrink-0 p-3.5 border-t border-slate-200/80 bg-slate-50/70 space-y-2.5 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.full_name}</div>
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {lang === 'bn' ? 'সাশ্রয়: ' : 'Saved: '}
                {formatBDT(totalSavedBdt, lang, activeCurrency.code, activeCurrency.per_bdt)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              {lang === 'bn' ? 'সেটিংস' : 'Edit'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setModelCardOpen(true)}
              className="rounded-xl border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              ML Card
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950 cursor-pointer"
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
          <div className="w-72 bg-white text-slate-900 p-5 flex flex-col justify-between shadow-2xl border-r border-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-800">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setPage('overview');
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white cursor-pointer"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white dark:bg-emerald-600">
                    <Sprout className="h-4 w-4" />
                  </span>
                  AgriPulse DSS
                </button>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={lang === 'bn' ? 'মেনু বন্ধ করুন' : 'Close menu'}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-4">
                {navGroups.map((group) => (
                  <div key={group.labelEn} className="space-y-1">
                    <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {lang === 'bn' ? group.labelBn : group.labelEn}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setPage(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer ${
                            page === item.id
                              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{lang === 'bn' ? item.bn : item.en}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>
            <button
              onClick={handleLogout}
              className="mt-4 w-full rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
            >
              {lang === 'bn' ? 'লগআউট' : 'Sign Out'}
            </button>
          </div>
          <div className="flex-1 bg-slate-950/40 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Minimal Workspace Topbar */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur px-4 sm:px-8 py-3 flex items-center justify-between gap-3 transition-colors dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
              aria-label="Menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                {navItems.find((n) => n.id === page)?.[lang] ?? 'AgriPulse'}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {farmProfile?.farm_name} · {locationCtx?.active_location_name ?? farmProfile?.location_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? (lang === 'bn' ? 'লাইট মোড' : 'Light mode') : (lang === 'bn' ? 'ডার্ক মোড' : 'Dark mode')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-slate-600" />
              )}
              <span className="hidden sm:inline">
                {theme === 'dark' ? (lang === 'bn' ? 'লাইট' : 'Light') : (lang === 'bn' ? 'ডার্ক' : 'Dark')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowPublicSite(true)}
              aria-label={lang === 'bn' ? 'পাবলিক সাইট দেখুন' : 'Open public site'}
              title={lang === 'bn' ? 'পাবলিক সাইট' : 'Public site'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Home className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'পাবলিক সাইট' : 'Public site'}</span>
            </button>
            <button
              onClick={() => setTravelModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                isTravelMode
                  ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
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

        {/* Error Notice */}
        {apiError && (
          <div className="mx-4 sm:mx-8 mt-4 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
            {apiError}
          </div>
        )}

        {/* Spacious, Uncluttered Page Canvas */}
        <main className="workspace-canvas mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-8 xl:px-10 py-6">
          {/* PAGE 1: CLEAN TODAY'S OVERVIEW */}
          {page === 'overview' && (
            <div className="space-y-6 fade-up">
              {/* Clean Welcome & Action Bar */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {lang === 'bn' ? `স্বাগতম, ${user.full_name}` : `Welcome back, ${user.full_name}`}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                    {insight
                      ? tText(insight.personalized_headline, lang)
                      : lang === 'bn'
                      ? 'আপনার খামারের তথ্য বিশ্লেষণ হচ্ছে...'
                      : 'Analyzing your farm telemetry...'}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    onClick={() => setPage('farm')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    <MapPin className="h-4 w-4 text-emerald-700" />
                    {lang === 'bn' ? 'জমি কনফিগার' : 'Configure Land'}
                  </button>
                  <button
                    onClick={() => setPage('hydroponics')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition cursor-pointer"
                  >
                    <Beaker className="h-4 w-4" />
                    {lang === 'bn' ? 'হাইড্রোপনিক ল্যাব' : 'Hydroponics Lab'}
                  </button>
                  <button
                    onClick={handleSaveIrrigationDecision}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition cursor-pointer"
                  >
                    <BookmarkCheck className="h-4 w-4" />
                    {lang === 'bn' ? 'আজকের সিদ্ধান্ত সেভ করুন' : "Save Today's Decision"}
                  </button>
                </div>
              </div>

              {/* 4 Clean KPI Cards (Zero Overflow, High Scannability) */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      {weatherData?.soil_moisture_source === 'sensor'
                        ? lang === 'bn' ? 'লাইভ সেন্সর আর্দ্রতা' : 'Live Sensor Moisture'
                        : lang === 'bn' ? 'মাটির রস সূচক' : 'Soil Moisture Index'}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                      <Droplets className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="font-mono-num text-2xl font-extrabold text-slate-900">
                      {weatherData ? `${weatherData.current_soil_moisture_pct}%` : '—'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {weatherData ? `${weatherData.rain_next_24h_mm} mm / 24h` : 'Syncing'}
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all"
                      style={{ width: `${Math.min(100, weatherData?.current_soil_moisture_pct ?? 0)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      {lang === 'bn' ? 'সেরা ফসল স্কোর' : 'Top Crop Score'}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <Sprout className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="font-mono-num text-2xl font-extrabold text-slate-900">
                      {advisorData ? `${Math.round(advisorData.top_recommendation.decision_score)}/100` : '—'}
                    </span>
                    <span className="max-w-28 truncate rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      {advisorData ? tText(advisorData.top_recommendation.name, lang) : 'Syncing'}
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-emerald-50">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${Math.min(100, advisorData?.top_recommendation.decision_score ?? 0)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      {lang === 'bn' ? 'সম্ভাব্য নিট লাভ' : 'Projected Net Profit'}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                      <Wallet className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 font-mono-num text-2xl font-extrabold text-slate-900">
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
                  </div>
                  <div className="mt-2 truncate text-xs font-medium text-slate-500">
                    {economicsData
                      ? `${tText(economicsData.crop_name, lang)} · ${economicsData.best_strategy.toUpperCase()}`
                      : lang === 'bn' ? 'হিসাব হচ্ছে...' : 'Calculating...'}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      {lang === 'bn' ? 'মোট সঞ্চিত ব্যয়' : 'Estimated Savings'}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 font-mono-num text-2xl font-extrabold text-slate-900">
                    {formatBDT(totalSavedBdt, lang, activeCurrency.code, activeCurrency.per_bdt)}
                  </div>
                  <div className="mt-2 text-xs font-medium text-slate-500">
                    {lang === 'bn'
                      ? `${decisionLogs.length}টি সংরক্ষিত সিদ্ধান্ত`
                      : `${decisionLogs.length} logged decisions`}
                  </div>
                </div>
              </div>

              {/* 2 Actionable Priority Cards */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                        <Sprout className="h-3.5 w-3.5" />
                        {lang === 'bn' ? 'চলমান ফসল ফলো-আপ' : 'Active Crop Follow-Up'}
                      </span>
                      {activeFollowup && (
                        <span className="font-mono-num text-xs font-bold text-slate-500">
                          {lang === 'bn' ? `দিন ${activeFollowup.days_elapsed} / ${activeFollowup.total_duration_days}` : `Day ${activeFollowup.days_elapsed} / ${activeFollowup.total_duration_days}`}
                        </span>
                      )}
                    </div>
                    {activeFollowup ? (
                      <>
                        <h3 className="text-lg font-bold text-slate-900">
                          {tText(activeFollowup.crop_name, lang)} ·{' '}
                          <span className="text-emerald-700">{tText(activeFollowup.current_stage_name, lang)}</span>
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {tText(activeFollowup.weather_followup, lang)}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-600">
                        {lang === 'bn'
                          ? 'এখনো কোনো মাটির ফসল চালু নেই। ফসল পরামর্শ থেকে নতুন ফসল শুরু করুন।'
                          : 'No active soil crop tracked yet. Start one from Crop Advisor.'}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setPage(activeFollowup ? 'followup' : 'advisor')}
                    className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition cursor-pointer"
                  >
                    {activeFollowup
                      ? lang === 'bn' ? 'পরিচর্যা চেকলিস্ট খুলুন' : 'Open Care Checklist'
                      : lang === 'bn' ? 'ফসল নির্বাচন করুন' : 'Choose a Crop'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                        <CloudRain className="h-3.5 w-3.5" />
                        {lang === 'bn' ? 'আজকের সেচ সিদ্ধান্ত (>৮০% নীতি)' : 'Irrigation Verdict (>80% Rule)'}
                      </span>
                      {weatherData && (
                        <span className="font-mono-num text-xs font-semibold text-slate-500">
                          {weatherData.current_temp_c}°C · {weatherData.current_soil_moisture_pct}%
                        </span>
                      )}
                    </div>
                    {weatherData && (
                      <>
                        <h3 className="text-lg font-bold text-slate-900">
                          {tText(weatherData.irrigation.headline, lang)}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {tText(weatherData.irrigation.explanation, lang)}
                        </p>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => setPage('weather')}
                    className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
                  >
                    {lang === 'bn' ? '৭২ ঘণ্টার পূর্বাভাস ও স্প্রে উইন্ডো' : 'Inspect 72h Forecast & Spray Window'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick Access Row: Hydroponics + Budget + Storage */}
              <div className="grid gap-4 md:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setPage('hydroponics')}
                  className="rounded-2xl border border-teal-200/90 bg-gradient-to-br from-teal-50 to-white p-5 text-left transition hover:border-teal-300 hover:shadow-sm cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
                      <Beaker className="h-4 w-4" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-teal-700" />
                  </div>
                  <div className="mt-3 text-sm font-extrabold text-slate-900">
                    {lang === 'bn' ? 'হাইড্রোপনিক ও পানির মান' : 'Hydroponics & Water Quality'}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {lang === 'bn'
                      ? 'NFT/DWC ট্যাংক, pH/EC/DO সেন্সর, নিউট্রিয়েন্ট রেসিপি ও প্রতি গাছে লাভ পরিচালনা করুন।'
                      : 'Manage NFT/DWC tanks, pH/EC/DO sensors, nutrient recipes, and profit per plant.'}
                  </p>
                </button>

                {insight && (
                  <>
                    <div
                      className={`rounded-2xl border p-5 text-xs space-y-2.5 ${
                        insight.budget_status === 'WITHIN_BUDGET'
                          ? 'border-slate-200/90 bg-white text-slate-800'
                          : 'border-rose-200 bg-rose-50/70 text-rose-950'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm">
                        {insight.budget_status === 'WITHIN_BUDGET' ? (
                          <Wallet className="h-4 w-4 text-emerald-700 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                        )}
                        {lang === 'bn' ? 'বাজেট সামঞ্জস্য' : 'Seasonal Budget'}
                      </div>
                      <p className="leading-relaxed text-slate-600">
                        {tText(insight.budget_message, lang)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 text-xs space-y-2.5 text-slate-800">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                        {lang === 'bn' ? 'সংরক্ষণ ও বাজার কৌশল' : 'Storage & Market Tip'}
                      </div>
                      <p className="leading-relaxed text-slate-600">
                        {tText(insight.storage_advice, lang)}
                      </p>
                    </div>
                  </>
                )}
              </div>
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
            onOpenLandConfig={() => setPage('farm')}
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
