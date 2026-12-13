import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Beaker,
  BookOpen,
  Calendar,
  CheckCircle2,
  CloudRain,
  Cpu,
  Database,
  Droplets,
  FlaskConical,
  Globe,
  Layers,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sprout,
  Thermometer,
  TrendingDown,
  Wifi,
} from 'lucide-react';
import { tText } from '../i18n/translations';
import { SmartLocationPicker } from './SmartLocationPicker';
import type { Lang, PublicOverviewResponse } from '../types/api';

interface Props {
  lang: Lang;
  isAuthenticated: boolean;
  overview: PublicOverviewResponse | null;
  publicLoc: { name: string; lat: number; lon: number; region_id: string };
  onChangePublicLoc: (loc: { name: string; lat: number; lon: number; region_id: string }) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onDemoLogin: (identifier: string) => void;
  onOpenDashboard: () => void;
  onOpenModelCard: () => void;
  onOpenStory: () => void;
  demoLoading: boolean;
}

const formatCoordinate = (value: number, pos: string, neg: string) =>
  `${Math.abs(value).toFixed(2)}°${value < 0 ? neg : pos}`;

const formatR2 = (value: number | undefined, digits = 3) =>
  typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '—';

/**
 * Refined, modern-editorial traditional Bengali agricultural vector animation.
 * Combines rotating Bengali Alpana halo, morning sun, swaying golden paddy stalks,
 * layered green fields, gentle river/irrigation flow, and gliding birds.
 * Automatically adapts to both Light and Dark themes.
 */
const HeritageFarmBanner: React.FC<{ lang: Lang; liveConnected?: boolean }> = ({
  lang,
  liveConnected,
}) => (
  <div
    className="relative h-44 w-full overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-emerald-50 via-teal-50/60 to-amber-50/40 dark:border-slate-800 dark:from-slate-900 dark:via-emerald-950/70 dark:to-slate-900 sm:h-48"
    role="img"
    aria-label={
      lang === 'bn'
        ? 'বাংলার সোনালী ধানের ক্ষেত, আলপনা সূর্য ও প্রবাহমান সেচের ঐতিহ্যবাহী অ্যানিমেটেড চিত্র'
        : 'Animated traditional Bengal golden paddy field with alpana sun and irrigation contour'
    }
  >
    <svg viewBox="0 0 560 190" className="h-full w-full" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="herSkyLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d1fae5" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#ecfdf5" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#fef3c7" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="herHillBack" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#059669" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="herFieldMain" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#047857" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="herFieldFront" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#065f46" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#0f766e" stopOpacity="0.88" />
        </linearGradient>
      </defs>

      <rect width="560" height="190" fill="url(#herSkyLight)" className="dark:opacity-25" />

      {/* Rotating Traditional Bengali Alpana Ring around Morning Sun */}
      <g className="heritage-alpana" fill="none" stroke="#d97706" strokeOpacity="0.38" strokeWidth="1.2">
        <circle cx="445" cy="52" r="36" strokeDasharray="2 5" />
        <circle cx="445" cy="52" r="28" strokeDasharray="1 5" />
        <g transform="translate(445 52)">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M0-38 C4-31 4-27 0-23 C-4-27 -4-31 0-38 Z" transform={`rotate(${deg})`} />
          ))}
        </g>
      </g>
      <circle className="heritage-sun" cx="445" cy="52" r="17" fill="#f59e0b" fillOpacity="0.82" />
      <circle cx="445" cy="52" r="24" fill="#fbbf24" fillOpacity="0.18" />

      {/* Soft Drifting Clouds */}
      <g className="heritage-cloud-1" fill="#ffffff" fillOpacity="0.75">
        <circle cx="96" cy="48" r="11" />
        <circle cx="111" cy="43" r="15" />
        <circle cx="127" cy="48" r="10" />
        <rect x="90" y="48" width="43" height="10" rx="5" />
      </g>
      <g className="heritage-cloud-2" fill="#ffffff" fillOpacity="0.5">
        <circle cx="268" cy="36" r="8" />
        <circle cx="280" cy="32" r="11" />
        <circle cx="293" cy="37" r="8" />
        <rect x="263" y="37" width="35" height="8" rx="4" />
      </g>

      {/* Gliding Bengal Birds */}
      <g className="heritage-bird" fill="none" stroke="#047857" strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round">
        <path d="M188 64 c6-7 13-7 18 0 m0 0 c6-6 12-6 17 0" />
        <path d="M230 52 c4-5 9-5 13 0 m0 0 c4-4 8-4 12 0" strokeOpacity="0.4" />
      </g>

      {/* Layered Terraced Bengal Agricultural Fields */}
      <path d="M0 120 C95 94 185 110 275 124 C370 138 465 104 560 96 V190 H0 Z" fill="url(#herHillBack)" />
      <path d="M0 138 C120 116 215 138 320 148 C415 156 490 128 560 118 V190 H0 Z" fill="url(#herFieldMain)" />
      <path d="M0 162 C140 144 250 166 370 168 C450 170 510 154 560 148 V190 H0 Z" fill="url(#herFieldFront)" />

      {/* Animated Flowing Irrigation / River Water Shimmer */}
      <path
        className="heritage-water"
        d="M12 175 C115 167 215 182 325 176 C425 171 495 164 550 168"
        fill="none"
        stroke="#a7f3d0"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        className="heritage-water"
        d="M40 183 C150 176 260 187 380 182 C460 179 515 174 555 177"
        fill="none"
        stroke="#7dd3fc"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Minimalist Farmer in Mathal (মাথাল) Inspecting Crop */}
      <g transform="translate(274 96)" opacity="0.92">
        <ellipse cx="14" cy="60" rx="22" ry="4" fill="#022c22" opacity="0.22" />
        {/* Traditional Mathal Hat */}
        <path d="M-2 15 C6 2 22 2 30 15 C20 19 8 19 -2 15 Z" fill="#f5d08a" stroke="#b45309" strokeWidth="1" />
        <circle cx="14" cy="20" r="5.5" fill="#9a5b32" />
        <path d="M6 27 C10 23 18 23 22 27 L24 46 L4 46 Z" fill="#fef3c7" />
        <path d="M8 46 L6 59 M20 46 L22 59" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M22 31 L34 40" stroke="#9a5b32" strokeWidth="3" strokeLinecap="round" />
        {/* Growing Sprout Next to Farmer */}
        <path d="M40 58 V41" stroke="#dcfce7" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M40 46 C33 43 31 38 33 34 C38 35 41 40 40 46 Z" fill="#86efac" />
        <path d="M40 48 C47 45 50 40 48 36 C43 37 40 42 40 48 Z" fill="#4ade80" />
      </g>

      {/* Swaying Golden Paddy Stalks (সোনালী ধানের শীষ) — Left Foreground */}
      <g className="heritage-stalk" fill="#fbbf24" stroke="#b45309" strokeWidth="1.1" strokeLinecap="round">
        <path d="M42 190 C38 164 42 142 56 118" fill="none" stroke="#86efac" strokeWidth="2.4" />
        <ellipse cx="48" cy="128" rx="2.6" ry="5" transform="rotate(-28 48 128)" />
        <ellipse cx="56" cy="119" rx="2.6" ry="5" transform="rotate(6 56 119)" />
        <ellipse cx="63" cy="124" rx="2.6" ry="5" transform="rotate(34 63 124)" />
        <ellipse cx="43" cy="142" rx="2.5" ry="4.8" transform="rotate(-42 43 142)" />
        <ellipse cx="54" cy="136" rx="2.5" ry="4.8" transform="rotate(18 54 136)" />
      </g>
      <g className="heritage-stalk heritage-stalk-delay" fill="#fcd34d" stroke="#b45309" strokeWidth="1.1" strokeLinecap="round">
        <path d="M74 190 C70 170 76 152 88 134" fill="none" stroke="#6ee7b7" strokeWidth="2" />
        <ellipse cx="81" cy="142" rx="2.3" ry="4.4" transform="rotate(-25 81 142)" />
        <ellipse cx="89" cy="134" rx="2.3" ry="4.4" transform="rotate(10 89 134)" />
        <ellipse cx="95" cy="140" rx="2.3" ry="4.4" transform="rotate(35 95 140)" />
      </g>

      {/* Swaying Golden Paddy Stalks — Right Foreground */}
      <g className="heritage-stalk heritage-stalk-delay" fill="#fbbf24" stroke="#b45309" strokeWidth="1.1" strokeLinecap="round">
        <path d="M518 190 C522 164 518 142 504 118" fill="none" stroke="#86efac" strokeWidth="2.4" />
        <ellipse cx="512" cy="128" rx="2.6" ry="5" transform="rotate(28 512 128)" />
        <ellipse cx="504" cy="119" rx="2.6" ry="5" transform="rotate(-6 504 119)" />
        <ellipse cx="497" cy="124" rx="2.6" ry="5" transform="rotate(-34 497 124)" />
        <ellipse cx="517" cy="142" rx="2.5" ry="4.8" transform="rotate(42 517 142)" />
        <ellipse cx="506" cy="136" rx="2.5" ry="4.8" transform="rotate(-18 506 136)" />
      </g>
      <g className="heritage-stalk" fill="#fcd34d" stroke="#b45309" strokeWidth="1.1" strokeLinecap="round">
        <path d="M486 190 C490 170 484 152 472 134" fill="none" stroke="#6ee7b7" strokeWidth="2" />
        <ellipse cx="479" cy="142" rx="2.3" ry="4.4" transform="rotate(25 479 142)" />
        <ellipse cx="471" cy="134" rx="2.3" ry="4.4" transform="rotate(-10 471 134)" />
        <ellipse cx="465" cy="140" rx="2.3" ry="4.4" transform="rotate(-35 465 140)" />
      </g>
    </svg>

    {/* Subtle floating status pill inside heritage header */}
    <div className="absolute left-3.5 top-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-white/88 px-2.5 py-1 text-[11px] font-bold text-emerald-900 shadow-2xs backdrop-blur-sm dark:border-emerald-700/60 dark:bg-slate-900/85 dark:text-emerald-200">
      <Leaf className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
      {lang === 'bn' ? 'বাংলার কৃষি ও স্মার্ট ডেটা' : 'Heritage Farming · Smart Data'}
    </div>

    <div className="absolute right-3.5 top-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/88 px-2.5 py-1 text-[10px] font-bold text-slate-700 shadow-2xs backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200">
      <span className={`h-1.5 w-1.5 rounded-full ${liveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
      {liveConnected
        ? lang === 'bn' ? 'লাইভ Open-Meteo' : 'LIVE OPEN-METEO'
        : lang === 'bn' ? 'স্থানীয় মডেল' : 'LOCAL MODEL'}
    </div>
  </div>
);

export const PublicHomePage: React.FC<Props> = ({
  lang,
  isAuthenticated,
  overview,
  publicLoc,
  onChangePublicLoc,
  onOpenLogin,
  onOpenRegister,
  onDemoLogin,
  onOpenDashboard,
  onOpenModelCard,
  onOpenStory,
  demoLoading,
}) => {
  const [showLocPicker, setShowLocPicker] = useState(false);

  const quickLocations = [
    { name: 'Bogura, Bangladesh', lat: 24.8465, lon: 89.3773, region_id: 'bogura', label: lang === 'bn' ? 'বগুড়া (BD)' : 'Bogura, BD' },
    { name: 'Ames, Iowa, USA', lat: 42.0308, lon: -93.6319, region_id: 'iowa_usa', label: lang === 'bn' ? 'আইওয়া (USA)' : 'Iowa, USA' },
    { name: 'Wageningen, Netherlands', lat: 51.9692, lon: 5.6654, region_id: 'wageningen_nl', label: lang === 'bn' ? 'নেদারল্যান্ডস (EU)' : 'Netherlands' },
  ];

  return (
    <div className="pb-20">
      {/* ===================================================================== */}
      {/* 1. FULL-WIDTH MODERN SAAS HERO + HERITAGE FIELD ANIMATION             */}
      {/* ===================================================================== */}
      <section className="relative w-full overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-emerald-50/35 to-white transition-colors dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
        <div className="saas-grid-bg pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-emerald-400/14 blur-3xl dark:bg-emerald-500/12"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 left-1/4 h-96 w-96 rounded-full bg-amber-300/14 blur-3xl dark:bg-teal-500/10"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Clear Value Proposition & Instant Demo CTAs */}
          <div className="fade-up space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {lang === 'bn' ? 'মাটি + হাইড্রোপনিক প্রিসিশন কৃষি প্ল্যাটফর্ম' : 'Soil + Hydroponics Precision AgriTech'}
              </span>
              {overview && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  {tText(overview.auto_season.label, lang)}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl sm:leading-[1.12]">
              {lang === 'bn' ? (
                <>
                  স্মার্ট ডেটায় আধুনিক চাষাবাদ—
                  <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-600 bg-clip-text text-transparent dark:from-emerald-400 dark:via-teal-300 dark:to-amber-300">
                    মাটি ও হাইড্রোপনিক এক প্ল্যাটফর্মে
                  </span>
                </>
              ) : (
                <>
                  Intelligent farm operations for{' '}
                  <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 bg-clip-text text-transparent dark:from-emerald-400 dark:via-teal-300 dark:to-sky-300">
                    soil &amp; hydroponic
                  </span>{' '}
                  growers.
                </>
              )}
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {lang === 'bn'
                ? 'AgriPulse DSS লাইভ আবহাওয়া, IoT সেন্সর, মেশিন লার্নিং ফসল ও বাজার-ঝুঁকি পূর্বাভাস এবং হাইড্রোপনিক পানির গুণমান (pH/EC/DO) বিশ্লেষণ করে কৃষকের অপ্রয়োজনীয় খরচ ও লোকসান কমাতে সাহায্য করে।'
                : 'AgriPulse DSS unifies live Open-Meteo weather telemetry, calibrated IoT field probes, ML yield & Cobweb market-crash modeling, and full hydroponic water-quality & unit-profitability tracking in one cohesive workspace.'}
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated ? (
                <button
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-700/20 transition hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
                >
                  {lang === 'bn' ? 'ড্যাশবোর্ড খুলুন' : 'Open Workspace'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <>
                  <button
                    disabled={demoLoading}
                    onClick={() => onDemoLogin('rahim@farm.bd')}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-700/20 transition hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
                  >
                    {demoLoading
                      ? lang === 'bn' ? 'ডেমো চালু হচ্ছে...' : 'Launching Demo...'
                      : lang === 'bn' ? '১-ক্লিক লাইভ ডেমো দেখুন' : 'Launch 1-Click Live Demo'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={onOpenRegister}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {lang === 'bn' ? 'নতুন খামার তৈরি করুন' : 'Create Farm Account'}
                  </button>
                  <button
                    onClick={onOpenLogin}
                    className="px-2 py-2 text-sm font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer"
                  >
                    {lang === 'bn' ? 'লগইন' : 'Sign in'}
                  </button>
                </>
              )}
            </div>

            {/* Clean Metrics Strip */}
            <div className="grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-5 dark:border-slate-800">
              <div>
                <div className="font-mono-num text-xl font-extrabold text-slate-900 dark:text-white">
                  {overview?.crops_supported ?? 100}+
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? 'সমর্থিত ফসল' : 'Crops Modeled'}
                </div>
              </div>
              <div>
                <div className="font-mono-num text-xl font-extrabold text-slate-900 dark:text-white">
                  {lang === 'bn' ? '২ পদ্ধতি' : 'Soil + Hydro'}
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? 'মাটি ও হাইড্রোপনিক' : 'Production Modes'}
                </div>
              </div>
              <div>
                <div className="font-mono-num text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {overview ? `R² ${formatR2(overview.yield_model_r2, 2)}` : 'ML Ready'}
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? 'সিনথেটিক বেঞ্চমার্ক' : 'Synthetic Benchmark'}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Unified Theme-Matched Live Telemetry + Heritage Banner Card */}
          <div className="fade-up lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/70 shadow-lg shadow-slate-200/50 transition-colors dark:border-slate-700/80 dark:bg-slate-950 dark:shadow-black/30">
              {/* Animated Traditional Bengali Agricultural Heritage Vector Header */}
              <HeritageFarmBanner lang={lang} liveConnected={overview?.live_api_connected} />

              {/* Region Quick Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-1.5">
                  {quickLocations.map((loc) => {
                    const active = publicLoc.region_id === loc.region_id;
                    return (
                      <button
                        key={loc.region_id}
                        type="button"
                        onClick={() => onChangePublicLoc({ name: loc.name, lat: loc.lat, lon: loc.lon, region_id: loc.region_id })}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          active
                            ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {loc.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setShowLocPicker((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  {lang === 'bn' ? 'কাস্টম GPS' : 'Custom GPS'}
                </button>
              </div>

              {showLocPicker && (
                <div className="border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <SmartLocationPicker
                    lang={lang}
                    value={publicLoc}
                    onSelect={(loc) => {
                      onChangePublicLoc(loc);
                      setShowLocPicker(false);
                    }}
                  />
                </div>
              )}

              {/* Live Telemetry Cards (Cohesive Light in Light Mode, Cohesive Dark in Dark Mode) */}
              <div className="p-4 sm:p-5 space-y-3.5">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <Thermometer className="h-3.5 w-3.5 text-amber-500" />
                      {lang === 'bn' ? 'তাপমাত্রা' : 'Temp'}
                    </div>
                    <div className="mt-1 font-mono-num text-lg font-extrabold text-slate-900 dark:text-white">
                      {overview ? `${overview.live_temp_c}°C` : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <Droplets className="h-3.5 w-3.5 text-sky-500" />
                      {lang === 'bn' ? 'মাটির রস' : 'Soil Index'}
                    </div>
                    <div className="mt-1 font-mono-num text-lg font-extrabold text-slate-900 dark:text-white">
                      {overview ? `${overview.live_soil_moisture_pct}%` : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                      {lang === 'bn' ? 'ঝুঁকিপূর্ণ' : 'Crowded'}
                    </div>
                    <div className="mt-1 font-mono-num text-lg font-extrabold text-rose-600 dark:text-rose-400">
                      {overview ? `${overview.high_risk_crop_count}/${overview.crops_supported}` : '—'}
                    </div>
                  </div>
                </div>

                {/* Live Weather Decision */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 dark:border-emerald-800/60 dark:bg-emerald-950/50">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    <span className="inline-flex items-center gap-1.5">
                      <CloudRain className="h-3.5 w-3.5" />
                      {lang === 'bn' ? 'লাইভ সেচ সিদ্ধান্ত (>৮০% বৃষ্টি নীতি)' : 'LIVE IRRIGATION VERDICT (>80% RULE)'}
                    </span>
                    <span className="font-mono-num text-emerald-700/80 dark:text-emerald-400/80">
                      {formatCoordinate(publicLoc.lat, 'N', 'S')}, {formatCoordinate(publicLoc.lon, 'E', 'W')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold leading-relaxed text-emerald-950 dark:text-emerald-100">
                    {overview ? tText(overview.public_weather_tip, lang) : lang === 'bn' ? 'ডেটা লোড হচ্ছে...' : 'Syncing live weather telemetry...'}
                  </p>
                </div>

                {/* Market Risk vs Safe Option */}
                {overview && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 dark:border-rose-900/60 dark:bg-rose-950/40">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        {lang === 'bn' ? 'অতি-চাষ সতর্কতা (Cobweb)' : 'Oversupply Risk'}
                      </div>
                      <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                        {tText(overview.top_market_warning, lang)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-teal-200/80 bg-teal-50/70 p-3 dark:border-teal-900/60 dark:bg-teal-950/40">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                        {lang === 'bn' ? 'নিরাপদ বিকল্প ইঙ্গিত' : 'Safer Margin Signal'}
                      </div>
                      <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                        {tText(overview.top_safe_crop_teaser, lang)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Hydroponics Module Preview Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-[11px] dark:border-sky-900/60 dark:bg-sky-950/40">
                  <span className="inline-flex items-center gap-1.5 font-bold text-sky-900 dark:text-sky-200">
                    <Beaker className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    {lang === 'bn' ? 'হাইড্রোপনিক মডিউল সক্রিয়' : 'Hydroponics Telemetry Ready'}
                  </span>
                  <span className="font-mono-num text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                    NFT · DWC · pH / EC / DO · {lang === 'bn' ? 'প্রতি গাছে লাভ' : 'Profit/Plant'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-20 px-4 pt-14 sm:space-y-24 sm:px-6 sm:pt-16">
      {/* ===================================================================== */}
      {/* 1B. POSITIVE NATURAL BANGLADESHI AGRICULTURE PHOTO SHOWCASE           */}
      {/* ===================================================================== */}
      <section aria-label={lang === 'bn' ? 'প্রাকৃতিক কৃষি গ্যালারি' : 'Natural agriculture gallery'} className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              {lang === 'bn' ? 'সবুজ বাংলার কৃষি ও সম্ভাবনা' : 'LIVING FIELDS · POSITIVE FARMING'}
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {lang === 'bn'
                ? 'মাটির সুবাস থেকে আধুনিক গ্রিনহাউস—প্রতিটি ফসলে সমৃদ্ধির হাসি'
                : 'From sunrise paddy fields to sunlit hydroponic greenhouses'}
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {lang === 'bn'
              ? 'কৃষকের প্রতিদিনের পরিশ্রমকে সহজ ও লাভজনক করতে প্রকৃতি, ঐতিহ্য এবং ডেটা-বিজ্ঞানের সমন্বয়।'
              : 'Blending agricultural heritage with clear data science so every season starts with confidence.'}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              src: '/images/farm-sunrise-paddy.jpg',
              alt: lang === 'bn' ? 'ভোরের আলোয় বাংলাদেশের সবুজ ধানক্ষেত ও কৃষক' : 'Golden sunrise over lush green paddy fields in Bangladesh with a smiling farmer',
              tag: lang === 'bn' ? 'সোনালি ধানক্ষেত' : 'Golden Paddy Fields',
              title: lang === 'bn' ? 'সঠিক সময়ে সেচ, সতেজ ফসল' : 'Timely Irrigation, Thriving Crops',
              caption: lang === 'bn'
                ? 'আবহাওয়া ও মাটির রস বুঝে সেচ দিলে জ্বালানি ও শ্রম বাঁচে—প্রতিটি শীষ হয় পুষ্ট ও সমৃদ্ধ।'
                : 'Weather-aware irrigation saves pump fuel and labor while keeping root zones healthy all season.',
            },
            {
              src: '/images/farm-vegetables-harvest.jpg',
              alt: lang === 'bn' ? 'তাজা টমেটো ও শীতকালীন সবজির ঝুড়ি হাতে হাসিমুখে কৃষক' : 'Smiling Bangladeshi farmer holding a basket of fresh winter tomatoes and vegetables',
              tag: lang === 'bn' ? 'সমৃদ্ধ ফলন ও ন্যায্য দাম' : 'Abundant Harvest',
              title: lang === 'bn' ? 'পরিকল্পিত চাষে নিশ্চিত লাভ' : 'Confident Harvest, Fair Return',
              caption: lang === 'bn'
                ? 'বাজারের অতিরিক্ত জোগান আগেই জেনে ফসল বাছাই করলে কৃষকের ঘামের সঠিক মূল্য নিশ্চিত হয়।'
                : 'Spotting oversupply early helps farmers pick high-demand crops and protect seasonal income.',
            },
            {
              src: '/images/farm-hydroponic-greenhouse.jpg',
              alt: lang === 'bn' ? 'রোদেলা আধুনিক হাইড্রোপনিক গ্রিনহাউসে সতেজ লেটুস চাষ' : 'Sunlit modern hydroponic greenhouse growing lush green lettuce in NFT channels',
              tag: lang === 'bn' ? 'আধুনিক হাইড্রোপনিক' : 'Modern Hydroponics',
              title: lang === 'bn' ? 'অল্প জায়গায় বছরব্যাপী সবুজ চাষ' : 'Year-Round Clean Growing',
              caption: lang === 'bn'
                ? 'পানির pH ও EC নিয়ন্ত্রণে রেখে মাটি ছাড়াই কম জায়গায় নিরাপদ ও উচ্চমূল্যের সবজি উৎপাদন।'
                : 'Controlled pH, EC, and nutrient recipes unlock clean, water-efficient harvests year-round.',
            },
          ].map((item) => (
            <figure
              key={item.src}
              className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:shadow-black/30"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-emerald-50 dark:bg-slate-800">
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/55 via-slate-950/15 to-transparent" />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-bold text-emerald-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-emerald-300">
                  <Sprout className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  {item.tag}
                </span>
              </div>
              <figcaption className="p-4 sm:p-5 space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{item.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        {/* =================================================================== */}
        {/* FARMER STORY TEASER CARD (DIRECT ENTRY TO VISUAL STORY PAGE)        */}
        {/* =================================================================== */}
        <div className="overflow-hidden rounded-3xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/60 shadow-xs dark:border-emerald-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/35">
          <div className="grid items-center gap-6 p-5 sm:p-8 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5">
              <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-800">
                <img
                  src="/images/story-3-market-choice.jpg"
                  alt={lang === 'bn' ? 'সরিষা ও সবজি ক্ষেতের পাশে স্মার্টফোনে পরামর্শ দেখছেন কৃষক রহিম চাচা' : 'Smiling Bangladeshi farmer checking crop advice beside mustard and vegetable fields'}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/60 to-transparent" />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-bold text-emerald-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-emerald-300">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {lang === 'bn' ? '৬ অধ্যায়ের ছবির গল্প · ৩ মিনিট' : '6-Chapter Visual Story · 3 min'}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {lang === 'bn' ? 'গল্পে গল্পে বুঝুন কেন AgriPulse DSS জরুরি' : 'WHY FARMERS LOVE AGRIPULSE DSS'}
              </div>

              <h3 className="font-display text-2xl font-extrabold leading-snug text-slate-900 dark:text-white sm:text-3xl">
                {lang === 'bn'
                  ? 'রহিম চাচার এক মৌসুম: যেভাবে সঠিক তথ্য বাঁচালো খরচ ও বাড়ালো লাভ'
                  : 'Rahim Chacha’s Season: How One Smart Season Protected His Harvest'}
              </h3>

              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {lang === 'bn'
                  ? 'কঠিন প্রযুক্তিগত ব্যাখ্যা নয়—ছবি আর গল্পে দেখুন কীভাবে বগুড়ার এক কৃষক হুজুগে চাষের দাম-পতন এড়ালেন, বৃষ্টির আগে পাম্প বন্ধ রেখে ২,৮০০+ টাকা বাঁচালেন এবং বাড়ির পাশে আধুনিক হাইড্রোপনিক শুরু করলেন।'
                  : 'See through six natural-photo chapters how a Bogura farmer avoided a potato market crash, saved ৳2,800+ on a single pre-rain irrigation hold, and expanded into backyard hydroponics.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenStory}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-700/20 hover:bg-emerald-800 transition cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <BookOpen className="h-4 w-4" />
                  {lang === 'bn' ? 'সম্পূর্ণ ছবির গল্পটি পড়ুন' : 'Read the Full Visual Story'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'মাটি চাষ · স্মার্ট সেচ · বাজার রাডার · হাইড্রোপনিক'
                    : 'Soil Plots · Smart Irrigation · Market Radar · Hydroponics'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. CAPABILITIES BENTO GRID (SOIL + HYDROPONICS + ML + ECONOMICS)      */}
      {/* ===================================================================== */}
      <section id="capabilities" className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
            {lang === 'bn' ? 'কেন AgriPulse DSS' : 'PLATFORM CAPABILITIES'}
          </div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {lang === 'bn'
              ? 'প্রচলিত মাটি-চাষ ও আধুনিক হাইড্রোপনিক—উভয়ের জন্য নির্ভুল সিদ্ধান্ত সহায়ক'
              : 'Engineered for both open-field soil farms and controlled hydroponics'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {lang === 'bn'
              ? 'প্রতিটি মডিউল আলাদা ডেটা মডেল ও বৈজ্ঞানিক নিয়ম মেনে কাজ করে—কোনো ডেটা জোর করে অন্য ফিল্ডে বসানো হয়নি।'
              : 'Every production method has its own domain schema, validation rules, sensor telemetry, and profitability math.'}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {[
            {
              icon: CloudRain,
              badge: lang === 'bn' ? 'সেচ ও IoT প্রোব' : 'Irrigation & IoT',
              accent: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
              title: lang === 'bn' ? '৮০%+ বৃষ্টি নীতি ও ক্যালিব্রেটেড মাটির সেন্সর' : '>80% Pre-Rain Hold & Calibrated Soil Probes',
              desc: lang === 'bn'
                ? '৭২ ঘণ্টার Open-Meteo পূর্বাভাস ও API-key সুরক্ষিত IoT মাটির আর্দ্রতা সেন্সর মিলিয়ে শুধুমাত্র নিশ্চিত বৃষ্টির আগেই সেচ বিরতি দেয়।'
                : 'Combines 72-hour Open-Meteo forecasts with API-key authenticated soil sensors, dry/wet calibration, and freshness tracking to stop wasted pumping.',
            },
            {
              icon: FlaskConical,
              badge: lang === 'bn' ? 'নতুন · হাইড্রোপনিক' : 'NEW · Hydroponics',
              accent: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
              title: lang === 'bn' ? 'NFT, DWC ও সাবস্ট্রেট সিস্টেম ও পানির মান' : 'NFT, DWC & Substrate Water-Solution Operations',
              desc: lang === 'bn'
                ? 'পানির pH, EC, Dissolved Oxygen ও তাপমাত্রা মনিটরিং, স্বয়ংক্রিয় alert, সংস্করণযুক্ত নিউট্রিয়েন্ট রেসিপি, ডোজিং লগ এবং প্রতি গাছ/চ্যানেল/বর্গমিটারে লাভ।'
                : 'Track grow zones, reservoirs, pH/EC/DO/root-temp telemetry with automatic threshold alerts, versioned nutrient recipes, harvest grades, and unit economics.',
            },
            {
              icon: TrendingDown,
              badge: lang === 'bn' ? 'ML ও বাজার ঝুঁকি' : 'ML & Cobweb Economics',
              accent: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
              title: lang === 'bn' ? 'হুজুগে চাষের দাম পতন আগেই শনাক্ত করুন' : 'Crop Suitability ML & Market Crash Radar',
              desc: lang === 'bn'
                ? 'Random Forest মডেল ১০০+ ফসলের উপযুক্ততা ও ফলন-সীমা অনুমান করে এবং Cobweb মডেল অতিরিক্ত চাষের বাজার-ঝুঁকি আগেভাগে দেখায়।'
                : 'Random Forest suitability & yield-interval models paired with Cobweb oversupply risk scoring to flag crowded crops before planting.',
            },
            {
              icon: BarChart3,
              badge: lang === 'bn' ? 'আঞ্চলিক একক ও ROI' : 'Economics & Units',
              accent: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
              title: lang === 'bn' ? 'জৈব বনাম রাসায়নিক ROI ও আঞ্চলিক বিঘা প্রিসেট' : 'Labor-Adjusted ROI & Regional Bigha Precision',
              desc: lang === 'bn'
                ? 'এলাকার লেবার মজুরি অনুযায়ী জৈব, রাসায়নিক ও সমন্বিত সারের তুলনা—এবং অঞ্চলভেদে বিঘা (৩৩ শতাংশ বা কাস্টম m²), শতাংশ, একর ও বর্গমিটারের নির্ভুল হিসাব।'
                : 'Compare organic, hybrid, and chemical strategies at local wage rates with configurable regional Bigha (33 decimal, legacy, or custom m²), decimal, acre, and m².',
            },
          ].map(({ icon: Icon, badge, accent, title, desc }) => (
            <article
              key={title}
              className="group rounded-2xl border border-slate-200/90 bg-white p-6 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:shadow-black/30"
            >
              <div className="flex items-center justify-between gap-3">
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${accent}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${accent}`}>
                  {badge}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. CLEAN 3-STEP WORKFLOW                                              */}
      {/* ===================================================================== */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              {lang === 'bn' ? 'সহজ ৩ ধাপ' : 'SIMPLE WORKFLOW'}
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              {lang === 'bn' ? 'খামার সেটআপ থেকে প্রতিদিনের সিদ্ধান্ত—সব এক জায়গায়' : 'From setup to daily harvest decisions in 3 steps'}
            </h2>
          </div>
          <button
            onClick={isAuthenticated ? onOpenDashboard : onOpenRegister}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
          >
            {isAuthenticated
              ? lang === 'bn' ? 'ড্যাশবোর্ডে যান' : 'Go to Workspace'
              : lang === 'bn' ? 'ফ্রি অ্যাকাউন্ট খুলুন' : 'Get started free'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: '01',
              icon: Layers,
              title: lang === 'bn' ? 'খামার বা হাইড্রোপনিক সিস্টেম সেটআপ' : 'Configure Plot or Hydro System',
              body: lang === 'bn'
                ? 'GPS লোকেশন, জমির অংশ ও আঞ্চলিক বিঘার মাপ অথবা NFT/DWC হাইড্রোপনিক সিস্টেম ও রিজার্ভার ট্যাংক যুক্ত করুন।'
                : 'Add your GPS location, field sections, and regional bigha preset—or create NFT/DWC hydroponic systems and reservoirs.',
            },
            {
              step: '02',
              icon: Activity,
              title: lang === 'bn' ? 'লাইভ সেন্সর ও আবহাওয়া পর্যবেক্ষণ' : 'Monitor Live Sensors & Forecast',
              body: lang === 'bn'
                ? 'মাটির আর্দ্রতা প্রোব বা পানির pH/EC/DO রিডিং যুক্ত হলে স্বয়ংক্রিয়ভাবে সেচ সিদ্ধান্ত ও জরুরি সতর্কতা তৈরি হয়।'
                : 'Connect IoT soil probes or log hydroponic pH/EC/DO readings for real-time irrigation verdicts and automatic threshold alerts.',
            },
            {
              step: '03',
              icon: CheckCircle2,
              title: lang === 'bn' ? 'ফলন ও ইউনিট লাভ বিশ্লেষণ' : 'Track Harvest & Unit Profit',
              body: lang === 'bn'
                ? 'ধাপে ধাপে পরিচর্যা চেকলিস্ট, হার্ভেস্ট গ্রেডিং এবং প্রতি গাছ, চ্যানেল ও বর্গমিটারে প্রকৃত লাভ হিসাব করুন।'
                : 'Follow stage care checklists, record graded harvest batches, and review exact profit per plant, channel, m², and crop cycle.',
            },
          ].map(({ step, icon: Icon, title, body }) => (
            <div key={step} className="rounded-2xl border border-slate-200/90 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-xs font-bold text-slate-400 dark:text-slate-500">STEP {step}</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. THEME-COHESIVE ARCHITECTURE & ML ENGINEERING SHOWCASE              */}
      {/* ===================================================================== */}
      <section
        id="architecture"
        className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-10"
      >
        <div className="saas-grid-bg pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        {/* Subtle decorative swaying golden paddy silhouette in corner */}
        <svg
          viewBox="0 0 180 140"
          className="pointer-events-none absolute -bottom-2 right-2 h-32 w-40 opacity-20 dark:opacity-15"
          aria-hidden="true"
        >
          <g className="heritage-stalk" fill="#d97706" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round">
            <path d="M120 140 C115 105 120 75 138 40" fill="none" strokeWidth="2.5" />
            <ellipse cx="128" cy="54" rx="4" ry="8" transform="rotate(-25 128 54)" />
            <ellipse cx="140" cy="42" rx="4" ry="8" transform="rotate(8 140 42)" />
            <ellipse cx="150" cy="50" rx="4" ry="8" transform="rotate(35 150 50)" />
            <ellipse cx="122" cy="74" rx="3.8" ry="7.5" transform="rotate(-38 122 74)" />
          </g>
        </svg>

        <div className="relative space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Cpu className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'সিস্টেম আর্কিটেকচার ও ইঞ্জিনিয়ারিং মান' : 'ENGINEERING ARCHITECTURE & ML BENCHMARKS'}
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {lang === 'bn'
                  ? 'প্রোডাকশন-মানের ফুল-স্ট্যাক আর্কিটেকচার, ডেটা ইন্টিগ্রিটি ও স্বচ্ছ ML মেট্রিক'
                  : 'Built with strict data integrity, versioned migrations, and transparent ML'}
              </h2>
            </div>

            <button
              onClick={onOpenModelCard}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              {lang === 'bn' ? 'সম্পূর্ণ ML মডেল কার্ড দেখুন' : 'Inspect Full Model Card'}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          {/* Architecture Cards */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Database,
                title: 'SQLite WAL + Migrations',
                detail: lang === 'bn' ? 'Versioned schema, FK ও DB ownership triggers' : 'Versioned v1–v4 migrations, real FKs & ownership triggers',
              },
              {
                icon: ShieldCheck,
                title: 'FastAPI + Pydantic v2',
                detail: lang === 'bn' ? 'কঠোর ভ্যালিডেশন, UTC সময় ও pagination' : 'Strict validation, UTC ISO-8601 policy & paginated APIs',
              },
              {
                icon: Wifi,
                title: 'IoT Telemetry Engine',
                detail: lang === 'bn' ? 'API-Key auth, calibration ও auto-alert' : 'Scoped API keys, calibration metadata & auto-threshold alerts',
              },
              {
                icon: Globe,
                title: 'React 19 + TypeScript',
                detail: lang === 'bn' ? 'দ্বিভাষিক (বাংলা/EN) ও লাইট/ডার্ক থিম' : 'Bilingual BN/EN workspace with unified Light/Dark theme',
              },
            ].map(({ icon: Icon, title, detail }) => (
              <div key={title} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <Icon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <div className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">{title}</div>
                <div className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{detail}</div>
              </div>
            ))}
          </div>

          {/* Synthetic ML Metrics & Multi-Region Demo Launchers */}
          <div className="grid gap-4 border-t border-slate-200/80 pt-6 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Yield Regressor (RF)</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                R² {formatR2(overview?.yield_model_r2)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'সিনথেটিক টেস্ট হোল্ডআউট' : 'Synthetic holdout benchmark'}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Cobweb Price Model</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                R² {formatR2(overview?.market_model_r2)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'সিনথেটিক বাজার-চাপ মডেল' : 'Synthetic supply-pressure model'}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Suitability Classifier</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {overview?.crop_model_top3_accuracy ? `${(overview.crop_model_top3_accuracy * 100).toFixed(1)}%` : '—'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? `টপ-৩ নির্ভুলতা · ${overview?.crops_supported ?? 100}+ ফসল` : `Top-3 accuracy · ${overview?.crops_supported ?? 100}+ crops`}
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/50">
              <div>
                <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  {lang === 'bn' ? 'আন্তর্জাতিক ডেমো অ্যাকাউন্ট' : 'Instant Demo Workspaces'}
                </div>
                <div className="mt-1 font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                  {overview?.regions_supported ?? 10} {lang === 'bn' ? 'অঞ্চল' : 'Agro-Zones'}
                </div>
              </div>
              {!isAuthenticated && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    disabled={demoLoading}
                    onClick={() => onDemoLogin('rahim@farm.bd')}
                    className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
                  >
                    Bogura (BD)
                  </button>
                  <button
                    disabled={demoLoading}
                    onClick={() => onDemoLogin('alex@agripulse.io')}
                    className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Iowa (USA)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
};
