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
  Sprout,
  Thermometer,
  TrendingDown,
  Wifi,
} from './Icons';
import { tText } from '../i18n/translations';
import { SmartLocationPicker } from './SmartLocationPicker';
import { Reveal } from './Reveal';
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
  onOpenDocs: () => void;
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
  onOpenDocs,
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
                <Leaf className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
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
                ? 'লাইভ আবহাওয়া, IoT সেন্সর, বাজার-ঝুঁকি ও হাইড্রোপনিক পানির মান—সব এক চোখে দেখে কম খরচে নিরাপদ ফলন।'
                : 'Live weather, IoT probes, market-crash radar, and hydroponics telemetry—visualized simply to cut waste and protect profit.'}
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

      {/* ===================================================================== */}
      {/* 2. OPEN CANVAS — NATURAL BANGLADESHI AGRICULTURE PHOTO SHOWCASE       */}
      {/* ===================================================================== */}
      <Reveal>
      <section aria-label={lang === 'bn' ? 'প্রাকৃতিক কৃষি গ্যালারি' : 'Natural agriculture gallery'} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              {lang === 'bn' ? 'মাঠের প্রকৃতি ও আধুনিক কৃষি' : 'LIVING FIELDS · POSITIVE FARMING'}
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {lang === 'bn'
                ? 'সবুজ ধানক্ষেত থেকে রোদেলা হাইড্রোপনিক—প্রতিটি মৌসুমে হাসি'
                : 'From golden paddy fields to sunlit hydroponic bays'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenDocs}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'বিস্তারিত গাইড পড়ুন' : 'Read Full Docs'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              src: '/images/farm-sunrise-paddy.jpg',
              alt: lang === 'bn' ? 'ভোরের আলোয় বাংলাদেশের সবুজ ধানক্ষেত ও কৃষক' : 'Golden sunrise over lush green paddy fields in Bangladesh with a smiling farmer',
              tag: lang === 'bn' ? '>৮০% বৃষ্টি নীতি' : '>80% Rain Rule',
              title: lang === 'bn' ? 'সঠিক সময়ে সেচ, সতেজ ফসল' : 'Timely Irrigation',
              caption: lang === 'bn' ? 'বৃষ্টির আগে পাম্প বন্ধ রেখে জ্বালানি ও শ্রম সাশ্রয়।' : 'Skip wasteful pumping right before rain arrives.',
            },
            {
              src: '/images/farm-vegetables-harvest.jpg',
              alt: lang === 'bn' ? 'তাজা টমেটো ও শীতকালীন সবজির ঝুড়ি হাতে হাসিমুখে কৃষক' : 'Smiling Bangladeshi farmer holding a basket of fresh winter tomatoes and vegetables',
              tag: lang === 'bn' ? '১০৪+ ফসল · বাজার রাডার' : '104+ Crops · Market Radar',
              title: lang === 'bn' ? 'হুজুগে চাষ নয়, নিশ্চিত লাভ' : 'Avoid Market Crashes',
              caption: lang === 'bn' ? 'অতিরিক্ত চাষের ঝুঁকি আগেই জেনে লাভজনক ফসল বাছাই।' : 'Spot oversupply early and protect harvest prices.',
            },
            {
              src: '/images/farm-hydroponic-greenhouse.jpg',
              alt: lang === 'bn' ? 'রোদেলা আধুনিক হাইড্রোপনিক গ্রিনহাউসে সতেজ লেটুস চাষ' : 'Sunlit modern hydroponic greenhouse growing lush green lettuce in NFT channels',
              tag: lang === 'bn' ? 'NFT · DWC · pH/EC' : 'NFT · DWC · pH/EC',
              title: lang === 'bn' ? 'অল্প জায়গায় বছরব্যাপী সবুজ চাষ' : 'Year-Round Hydroponics',
              caption: lang === 'bn' ? 'পানির মান ও প্রতি গাছের লাভ এক ড্যাশবোর্ডে।' : 'Track water telemetry and exact profit per plant.',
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
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent" />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-bold text-emerald-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-emerald-300">
                  <Sprout className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  {item.tag}
                </span>
              </div>
              <figcaption className="p-4 space-y-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">{item.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      </Reveal>

      {/* ===================================================================== */}
      {/* 3. FULL-WIDTH TINTED BAND — VISUAL FARMER STORY SPOTLIGHT             */}
      {/* ===================================================================== */}
      <section className="relative w-full overflow-hidden border-y border-emerald-200/70 bg-gradient-to-r from-emerald-50/85 via-amber-50/45 to-teal-50/75 transition-colors dark:border-slate-800 dark:from-slate-900 dark:via-emerald-950/30 dark:to-slate-900">
        <div className="saas-grid-bg pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
        <Reveal className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Dual Scenic Photo Collage */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-12 gap-3 items-end">
                <div className="col-span-8 group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-md dark:border-slate-800 dark:bg-slate-800">
                  <img
                    src="/images/story-3-market-choice.jpg"
                    alt={lang === 'bn' ? 'সরিষা ও সবজি ক্ষেতের পাশে স্মার্টফোনে পরামর্শ দেখছেন কৃষক রহিম চাচা' : 'Smiling Bangladeshi farmer checking crop advice beside mustard and vegetable fields'}
                    loading="lazy"
                    className="aspect-[16/11] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-2.5 py-1 text-[10px] font-bold text-emerald-900 shadow-xs dark:bg-slate-900/90 dark:text-emerald-300">
                    <BookOpen className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {lang === 'bn' ? '৬ অধ্যায়ের ছবির গল্প' : '6-Chapter Story'}
                  </span>
                </div>
                <div className="col-span-4 space-y-3">
                  <div className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-800">
                    <img
                      src="/images/story-4-rain-relief.jpg"
                      alt={lang === 'bn' ? 'বৃষ্টির দিনে ক্ষেতের পাশে স্বস্তির হাসি' : 'Smiling farmer watching rain water his crops'}
                      loading="lazy"
                      className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-white/95 px-3 py-2 text-center shadow-2xs dark:border-emerald-900/70 dark:bg-slate-900">
                    <div className="font-mono-num text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                      {lang === 'bn' ? '৳২,৮০০+' : '৳2,800+'}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {lang === 'bn' ? 'এক সেচে সাশ্রয়' : 'Saved / Hold'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                <BookOpen className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {lang === 'bn' ? 'গল্পে গল্পে বুঝুন কেন AgriPulse জরুরি' : 'VISUAL FARMER STORY'}
              </div>

              <h2 className="font-display text-2xl font-extrabold leading-snug text-slate-900 dark:text-white sm:text-3xl">
                {lang === 'bn'
                  ? 'রহিম চাচার এক মৌসুম: ছবিতে দেখুন কীভাবে ডেটা বাঁচালো খরচ ও বাড়ালো লাভ'
                  : 'Rahim Chacha’s Season: See How Timely Data Protected His Harvest'}
              </h2>

              <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                {[
                  lang === 'bn' ? 'হুজুগে চাষ এড়ানো' : 'Avoid Market Gluts',
                  lang === 'bn' ? 'বৃষ্টির আগে সেচ বিরতি' : 'Pre-Rain Hold',
                  lang === 'bn' ? 'বাড়ির পাশে হাইড্রোপনিক' : 'Backyard Hydroponics',
                ].map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-white/90 px-2.5 py-1 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {chip}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenStory}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-700/20 hover:bg-emerald-800 transition cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  <BookOpen className="h-4 w-4" />
                  {lang === 'bn' ? 'সম্পূর্ণ ছবির গল্পটি পড়ুন' : 'Read the Visual Story'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===================================================================== */}
      {/* 4. OPEN CANVAS — GRAPHICS-FIRST CAPABILITIES BENTO GRID               */}
      {/* ===================================================================== */}
      <Reveal>
      <section id="capabilities" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              {lang === 'bn' ? 'স্মার্ট মডিউলসমূহ' : 'VISUAL CAPABILITIES'}
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {lang === 'bn'
                ? 'মাটি ও হাইড্রোপনিক—প্রতিটি সিদ্ধান্তে ভিজ্যুয়াল স্পষ্টতা'
                : 'Visual precision for soil farms & controlled hydroponics'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenDocs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {lang === 'bn' ? 'বিস্তারিত ডকুমেন্টেশন' : 'Technical Docs'}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* Card 1: Irrigation & IoT Mini Visual */}
          <article className="group rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-700 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                  <CloudRain className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'স্মার্ট সেচ ও IoT সেন্সর' : 'Smart Irrigation & Soil Probes'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? '>৮০% নিশ্চিত বৃষ্টির আগেই স্বয়ংক্রিয় সেচ বিরতি।' : 'Auto pre-rain holds above 80% rain probability.'}
                  </p>
                </div>
              </div>
            </div>
            {/* Mini Visual Rain & Moisture Meter */}
            <div className="rounded-xl border border-sky-200/70 bg-sky-50/50 p-3.5 space-y-2.5 dark:border-sky-900/60 dark:bg-sky-950/30">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-sky-900 dark:text-sky-200">{lang === 'bn' ? 'আগামী ২৪ ঘণ্টা বৃষ্টি' : '24h Rain Probability'}</span>
                <span className="font-mono-num text-sky-700 dark:text-sky-300">88% → {lang === 'bn' ? 'সেচ বিরতি' : 'HOLD'}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white dark:bg-slate-900">
                <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-sky-500 to-emerald-500" />
              </div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <span>0%</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">{lang === 'bn' ? '৮০% থ্রেশহোল্ড' : '80% Hold Line'}</span>
                <span>100%</span>
              </div>
            </div>
          </article>

          {/* Card 2: Hydroponics Live Range Pills Visual */}
          <article className="group rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                  <FlaskConical className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'হাইড্রোপনিক ও পানির মান' : 'Hydroponics & Water Quality'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'NFT/DWC ট্যাংক, অটো-অ্যালার্ট ও প্রতি গাছে লাভ।' : 'NFT/DWC tanks, auto-alerts & unit profit.'}
                  </p>
                </div>
              </div>
            </div>
            {/* Mini Visual Hydro Telemetry Chips */}
            <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-teal-200/70 bg-teal-50/50 p-3 dark:border-teal-900/60 dark:bg-teal-950/30">
              {[
                { label: 'pH', val: '5.9', ok: '5.5–6.2' },
                { label: 'EC', val: '1.4', ok: 'mS/cm' },
                { label: 'DO', val: '7.5', ok: 'mg/L' },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-teal-200/60 bg-white px-2.5 py-2 text-center dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-[10px] font-bold text-slate-400">{m.label}</div>
                  <div className="font-mono-num text-base font-extrabold text-teal-700 dark:text-teal-300">{m.val}</div>
                  <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">{m.ok}</div>
                </div>
              ))}
            </div>
          </article>

          {/* Card 3: Market Radar Mini Trend Graphic */}
          <article className="group rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-700 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <TrendingDown className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'ML ফসল ও বাজার ঝুঁকি রাডার' : 'ML Advisor & Market Crash Radar'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'হুজুগে চাষের দাম-পতন আগেই চিহ্নিত করুন।' : 'Flag crowded crops before buying seeds.'}
                  </p>
                </div>
              </div>
            </div>
            {/* Mini Visual Price vs Safe Crop Bars */}
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 dark:border-amber-900/60 dark:bg-amber-950/25">
              <div className="rounded-lg border border-rose-200 bg-white px-3 py-2 dark:border-rose-900/60 dark:bg-slate-900">
                <div className="text-[10px] font-bold text-rose-700 dark:text-rose-400">{lang === 'bn' ? 'ঝুঁকিপূর্ণ (অতিরিক্ত চাষ)' : 'High Glut Risk'}</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">{lang === 'bn' ? 'আলু' : 'Potato'}</span>
                  <span className="font-mono-num text-xs font-bold text-rose-600 dark:text-rose-400">-42%</span>
                </div>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 dark:border-emerald-900/60 dark:bg-slate-900">
                <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">{lang === 'bn' ? 'নিরাপদ বিকল্প' : 'Safer Alternative'}</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">{lang === 'bn' ? 'সরিষা-১৪' : 'Mustard-14'}</span>
                  <span className="font-mono-num text-xs font-bold text-emerald-700 dark:text-emerald-400">91/100</span>
                </div>
              </div>
            </div>
          </article>

          {/* Card 4: Regional Bigha & ROI Comparison Bars */}
          <article className="group rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <BarChart3 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'আঞ্চলিক বিঘা ও জৈব বনাম রাসায়নিক ROI' : 'Regional Bigha & Labor ROI'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? '৩৩ শতাংশ বিঘা, সেকশন ম্যাপ ও লেবার-ভিত্তিক লাভ।' : '33-decimal Bigha presets & wage-adjusted profit.'}
                  </p>
                </div>
              </div>
            </div>
            {/* Mini Visual Unit & Strategy Comparison */}
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 space-y-2 dark:border-emerald-900/60 dark:bg-emerald-950/25">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-700 dark:text-slate-200">{lang === 'bn' ? 'সমন্বিত / জৈব কৌশল' : 'Integrated / Organic'}</span>
                <span className="font-mono-num text-emerald-700 dark:text-emerald-400">+24% ROI</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
                <span className="rounded-md bg-white py-1 text-slate-700 border border-emerald-200/60 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800">
                  {lang === 'bn' ? '৩৩ শতাংশ বিঘা' : '33 Dec Bigha'}
                </span>
                <span className="rounded-md bg-white py-1 text-slate-700 border border-emerald-200/60 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800">
                  {lang === 'bn' ? 'নিচু/মাঝারি ভাগ' : 'Plot Sections'}
                </span>
                <span className="rounded-md bg-white py-1 text-slate-700 border border-emerald-200/60 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800">
                  {lang === 'bn' ? 'বর্গমিটার / একর' : 'm² · Acre'}
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
      </Reveal>

      {/* ===================================================================== */}
      {/* 5. FULL-WIDTH SCENIC BAND — PHOTO-TOPPED 3-STEP WORKFLOW              */}
      {/* ===================================================================== */}
      <section className="w-full border-y border-slate-200/80 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900">
        <Reveal className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                {lang === 'bn' ? 'সহজ ৩ ধাপ' : 'SIMPLE 3-STEP FLOW'}
              </div>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {lang === 'bn' ? 'জমি সেটআপ থেকে ঘরে ফসল তোলা—সব এক দৃষ্টিতে' : 'From field setup to profitable harvest in 3 visual steps'}
              </h2>
            </div>
            <button
              onClick={isAuthenticated ? onOpenDashboard : onOpenRegister}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
            >
              {isAuthenticated
                ? lang === 'bn' ? 'ড্যাশবোর্ডে যান' : 'Go to Workspace'
                : lang === 'bn' ? 'ফ্রি শুরু করুন' : 'Get started free'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                step: '01',
                img: '/images/step-1-land-mapping.jpg',
                icon: Layers,
                title: lang === 'bn' ? 'জমি বা হাইড্রোপনিক সাজান' : 'Map Plots or Hydro Bays',
                body: lang === 'bn' ? 'একবার সেকশন ও বিঘার মাপ দিন—ধরন অটো মনে রাখবে।' : 'Set sections & regional units once—auto-inherited.',
              },
              {
                step: '02',
                img: '/images/step-2-iot-sensor-field.jpg',
                icon: Activity,
                title: lang === 'bn' ? 'আবহাওয়া ও সেন্সর দেখুন' : 'Watch Live Rain & Probes',
                body: lang === 'bn' ? 'বৃষ্টি ও মাটির রস দেখে সময়মতো সেচ ও অ্যালার্ট পান।' : 'Real-time rain holds and pH/EC/DO alerts.',
              },
              {
                step: '03',
                img: '/images/step-3-harvest-profit.jpg',
                icon: CheckCircle2,
                title: lang === 'bn' ? 'ফলন ও প্রকৃত লাভ হিসাব' : 'Track Harvest & Profit',
                body: lang === 'bn' ? 'গ্রেডিং, সাশ্রয় ও প্রতি গাছে/বিঘায় নিট লাভ দেখুন।' : 'Graded yields and unit profit in one ledger.',
              },
            ].map(({ step, img, icon: Icon, title, body }) => (
              <div key={step} className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/70 transition hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-emerald-700">
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={img}
                    alt={title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-lg bg-white/92 px-2.5 py-1 font-mono-num text-[11px] font-extrabold text-emerald-800 shadow-xs dark:bg-slate-900/90 dark:text-emerald-300">
                    STEP {step}
                  </span>
                </div>
                <div className="p-5 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ===================================================================== */}
      {/* 6. OPEN CANVAS — COMPACT ENGINEERING & ML BENCHMARK STRIP             */}
      {/* ===================================================================== */}
      <Reveal>
      <section id="architecture" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="saas-grid-bg pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
          <div className="relative space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <Cpu className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'আর্কিটেকচার ও স্বচ্ছ ML মেট্রিক' : 'ARCHITECTURE & ML BENCHMARKS'}
                </div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                  {lang === 'bn'
                    ? 'প্রোডাকশন-মানের ব্যাকএন্ড, SQLite WAL ও সিনথেটিক ML বেঞ্চমার্ক'
                    : 'Production-grade stack, SQLite WAL integrity & transparent ML'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenDocs}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'ডকুমেন্টেশন পড়ুন' : 'Read Docs'}
                </button>
                <button
                  type="button"
                  onClick={onOpenModelCard}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  {lang === 'bn' ? 'ML মডেল কার্ড' : 'Model Card'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Compact Tech Pills + ML Benchmarks */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Yield Regressor (RF)</span>
                  <Database className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="mt-1.5 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                  R² {formatR2(overview?.yield_model_r2)}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? 'সিনথেটিক হোল্ডআউট' : 'Synthetic holdout'}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Cobweb Price Model</span>
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="mt-1.5 font-mono-num text-2xl font-extrabold text-slate-900 dark:text-white">
                  R² {formatR2(overview?.market_model_r2)}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? 'বাজার-চাপ সিনারিও' : 'Supply-pressure model'}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>IoT + SQLite WAL</span>
                  <Wifi className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="mt-1.5 font-mono-num text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  v1–v4
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? 'FK · Triggers · 24 Tests' : 'FKs · Triggers · 24 Tests'}
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/50">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                      {lang === 'bn' ? 'লাইভ ডেমো অঞ্চল' : 'Instant Demo Zones'}
                    </div>
                    <div className="mt-0.5 font-mono-num text-xl font-extrabold text-slate-900 dark:text-white">
                      {overview?.regions_supported ?? 10} {lang === 'bn' ? 'অঞ্চল' : 'Regions'}
                    </div>
                  </div>
                  <Globe className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                </div>
                {!isAuthenticated && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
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
        </div>
      </section>
      </Reveal>
    </div>
  );
};
