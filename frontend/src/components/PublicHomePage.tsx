import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  CloudRain,
  Droplets,
  Gauge,
  Leaf,
  MapPin,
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
  demoLoading: boolean;
}

const formatCoordinate = (value: number, positiveHemisphere: string, negativeHemisphere: string) =>
  `${Math.abs(value).toFixed(3)}°${value < 0 ? negativeHemisphere : positiveHemisphere}`;

const formatR2 = (value: number | undefined, digits = 4) =>
  typeof value === 'number' && Number.isFinite(value) ? `R² ${value.toFixed(digits)}` : '—';

const FarmFieldIllustration: React.FC<{ lang: Lang }> = ({ lang }) => (
  <div
    className="farm-illustration relative h-[300px] overflow-hidden rounded-t-xl bg-[#EAF3E4] sm:h-[360px] lg:h-[420px]"
    role="img"
    aria-label={lang === 'bn' ? 'ধানের ক্ষেত ও স্থানীয় কৃষকের ঐতিহ্যবাহী চিত্র' : 'Traditional farmer in a green rice field'}
  >
    <svg viewBox="0 0 520 240" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDF1ED" />
          <stop offset="100%" stopColor="#F7F4E8" />
        </linearGradient>
        <linearGradient id="field" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#88A84A" />
          <stop offset="100%" stopColor="#315C35" />
        </linearGradient>
        <linearGradient id="farmerCloth" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F4D9A1" />
          <stop offset="100%" stopColor="#C99A55" />
        </linearGradient>
      </defs>

      <rect width="520" height="240" fill="url(#sky)" />
      <g className="farm-alpana" fill="none" stroke="#FFFDF4" strokeWidth="1.4" opacity=".72">
        <circle cx="425" cy="48" r="37" strokeDasharray="1 5" />
        <circle cx="425" cy="48" r="31" strokeDasharray="1 7" />
        <g transform="translate(425 48)">
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" />
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" transform="rotate(45)" />
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" transform="rotate(90)" />
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" transform="rotate(135)" />
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" transform="rotate(180)" />
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" transform="rotate(225)" />
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" transform="rotate(270)" />
          <path d="M0-39C5-31 5-27 0-22C-5-27-5-31 0-39Z" transform="rotate(315)" />
        </g>
      </g>
      <circle className="farm-sun" cx="425" cy="48" r="25" fill="#F2C66D" />
      <g className="farm-sun-rays" stroke="#E8B84D" strokeWidth="2" strokeLinecap="round">
        <path d="M425 12v-7M425 91v-7M389 48h-8M469 48h-8M400 23l-6-6M450 73l6 6M450 23l6-6M400 73l-6 6" />
      </g>
      <g className="farm-cloud farm-cloud-one" fill="#FFFFFF" opacity=".86">
        <circle cx="82" cy="48" r="12" /><circle cx="98" cy="44" r="17" /><circle cx="116" cy="49" r="11" />
        <rect x="76" y="49" width="47" height="11" rx="5" />
      </g>
      <g className="farm-cloud farm-cloud-two" fill="#FFFFFF" opacity=".72">
        <circle cx="260" cy="42" r="8" /><circle cx="274" cy="38" r="12" /><circle cx="289" cy="43" r="8" />
        <rect x="255" y="43" width="39" height="8" rx="4" />
      </g>

      <path d="M0 145C82 113 150 127 215 146C299 171 385 133 520 118V240H0Z" fill="#A8B96E" />
      <path d="M0 169C112 143 181 168 258 180C340 193 421 157 520 145V240H0Z" fill="url(#field)" />
      <path d="M0 208C119 184 213 215 310 219C391 222 453 198 520 188V240H0Z" fill="#C1C982" opacity=".92" />

      <g className="farm-water-glimmer" fill="none" stroke="#F3F4D8" strokeWidth="1.5" strokeLinecap="round" opacity=".5">
        <path d="M-30 226h75m18 0h46m30 0h68m23 0h64m25 0h82m18 0h61" />
        <path d="M-12 234h42m24 0h66m22 0h50m29 0h70m19 0h62m22 0h49" />
      </g>

      <g className="farm-crops" stroke="#E6EDAD" strokeWidth="3" strokeLinecap="round">
        <path d="M35 212l-5-26M35 201l-13-9M35 202l10-12M82 220l-4-31M82 205l-13-10M82 206l11-13M134 218l-3-27M134 205l-12-8M134 205l9-11M178 224l-5-29M178 211l-12-9M178 210l10-12M466 202l-3-27M466 190l-11-8M466 190l9-10M425 213l-4-29M425 199l-12-9M425 200l10-11" />
      </g>

      <g className="farm-rice-stalk farm-rice-left" fill="#D9B65E" stroke="#9D843D" strokeWidth="1.5" strokeLinecap="round">
        <path d="M46 239c-3-19 0-34 12-50" fill="none" stroke="#6F8B4A" strokeWidth="2.5" />
        <path d="M57 196l-7-8m10 3 2-10m1 11 8-7m-17 16-9-5m13 1 4-9" />
        <ellipse cx="50" cy="188" rx="2.4" ry="4" transform="rotate(-35 50 188)" />
        <ellipse cx="62" cy="180" rx="2.4" ry="4" transform="rotate(8 62 180)" />
        <ellipse cx="69" cy="184" rx="2.4" ry="4" transform="rotate(45 69 184)" />
        <ellipse cx="45" cy="204" rx="2.4" ry="4" transform="rotate(-58 45 204)" />
        <ellipse cx="60" cy="192" rx="2.4" ry="4" transform="rotate(20 60 192)" />
      </g>
      <g className="farm-rice-stalk farm-rice-right" fill="#D9B65E" stroke="#9D843D" strokeWidth="1.5" strokeLinecap="round">
        <path d="M489 239c3-20 1-35-11-51" fill="none" stroke="#6F8B4A" strokeWidth="2.5" />
        <path d="M479 195l7-8m-10 3-2-10m-1 11-8-7m17 16 9-5m-13 1-4-9" />
        <ellipse cx="486" cy="187" rx="2.4" ry="4" transform="rotate(35 486 187)" />
        <ellipse cx="474" cy="179" rx="2.4" ry="4" transform="rotate(-8 474 179)" />
        <ellipse cx="467" cy="183" rx="2.4" ry="4" transform="rotate(-45 467 183)" />
        <ellipse cx="491" cy="203" rx="2.4" ry="4" transform="rotate(58 491 203)" />
        <ellipse cx="476" cy="191" rx="2.4" ry="4" transform="rotate(-20 476 191)" />
      </g>

      <g className="farm-farmer">
        <ellipse cx="317" cy="222" rx="43" ry="7" fill="#1F3D28" opacity=".18" />
        <path d="M303 146c10-10 27-8 34 5l-6 52h-35z" fill="url(#farmerCloth)" />
        <path d="M302 151l-12 46M334 153l17 40" stroke="#B8864F" strokeWidth="8" strokeLinecap="round" />
        <circle cx="320" cy="132" r="15" fill="#A66B45" />
        <path d="M308 128c4-12 21-15 31-5l-1 8c-11-5-20-4-30 2z" fill="#202E25" />
        <path d="M285 124c12-21 53-23 70 0-20 9-50 9-70 0z" fill="#D8C58E" />
        <path d="M286 124c20 5 48 5 69 0" fill="none" stroke="#A98D55" strokeWidth="4" />
        <path d="M300 202l-8 25M331 202l9 24" stroke="#4D3A2C" strokeWidth="9" strokeLinecap="round" />
        <path d="M286 247h14M337 247h15" stroke="#2F3028" strokeWidth="6" strokeLinecap="round" />
        <path d="M351 193l24 34" stroke="#6B4D32" strokeWidth="5" strokeLinecap="round" />
        <path d="M371 226l18-10" stroke="#C69A49" strokeWidth="3" strokeLinecap="round" />
      </g>

      <g className="farm-sprout" transform="translate(215 155)">
        <path d="M0 42V20" stroke="#315C35" strokeWidth="5" strokeLinecap="round" />
        <path d="M0 26C-14 21-20 11-17 2C-4 3 3 12 0 26ZM1 31C14 25 23 16 21 6C8 7 1 16 1 31Z" fill="#567D43" />
      </g>
      <g className="farm-bird" fill="none" stroke="#59645A" strokeWidth="2" strokeLinecap="round">
        <path d="M161 69c8-9 16-9 23 0M184 69c7-8 14-8 21 0" />
      </g>
      <g className="farm-firefly farm-firefly-one" fill="#F4CF70">
        <circle cx="226" cy="130" r="2" /><circle cx="226" cy="130" r="5" opacity=".22" />
      </g>
      <g className="farm-firefly farm-firefly-two" fill="#F4CF70">
        <circle cx="385" cy="158" r="1.7" /><circle cx="385" cy="158" r="4.5" opacity=".2" />
      </g>
    </svg>

    <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/85 px-3 py-1.5 text-[11px] font-bold text-[#315C35] shadow-sm backdrop-blur-sm">
      <Leaf className="h-3.5 w-3.5" />
      {lang === 'bn' ? 'স্থানীয় কৃষির প্রেক্ষিত' : 'Local field perspective'}
    </div>
  </div>
);

const IrrigationVector: React.FC = () => (
  <svg viewBox="0 0 180 140" className="h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="irrigation-field" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#DCE9C8" />
        <stop offset="100%" stopColor="#A8C18B" />
      </linearGradient>
    </defs>
    <circle className="irrigation-sun" cx="139" cy="27" r="13" fill="#E8C36E" />
    <g className="irrigation-cloud" fill="#FFFFFF" stroke="#D9E5D8" strokeWidth="1.5">
      <path d="M30 43c-8 0-13-5-13-11s5-11 12-11c3-8 10-12 18-10 7 1 11 6 13 12 7-1 13 4 13 10s-5 10-12 10H30Z" />
    </g>
    <g className="irrigation-rain" fill="none" stroke="#6D9FB1" strokeWidth="2.5" strokeLinecap="round">
      <path d="m31 51-3 7m18-7-3 7m18-7-3 7" />
    </g>
    <path d="M8 82c35-13 67-10 94 0s47 8 70-2v55H8Z" fill="url(#irrigation-field)" />
    <g className="irrigation-field-lines" fill="none" stroke="#78975F" strokeWidth="2" strokeLinecap="round">
      <path d="M17 101c26-10 52-9 77 0m-68 16c28-9 52-8 75 1m5-18c21 7 41 8 61 2m-53 20c19 6 36 7 53 2" />
    </g>
    <path className="irrigation-water-line" d="M13 131c30-5 49-4 74 1m19-1c20-4 38-4 58 0" fill="none" stroke="#79AEB2" strokeWidth="2" strokeLinecap="round" />
    <g className="irrigation-sprout" fill="none" stroke="#4F7744" strokeWidth="2.5" strokeLinecap="round">
      <path d="M137 109V82m0 12c-10-2-15-8-14-15 9 0 15 5 14 15Zm1-3c9-2 14-8 13-15-9 0-14 5-13 15Z" />
      <path d="M155 120V98m0 10c-7-1-11-6-10-11 6 0 10 4 10 11Zm1-2c7-1 10-6 10-11-7 0-10 4-10 11Z" />
    </g>
    <circle className="irrigation-signal" cx="151" cy="75" r="4" fill="#6F9255" />
  </svg>
);

const MarketVector: React.FC = () => (
  <svg viewBox="0 0 180 140" className="h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path d="M12 20h156v104H12z" fill="#F8F7F1" stroke="#E4E2D8" strokeWidth="1.5" />
    <path d="M26 42h127M26 67h127M26 92h127" stroke="#E8E6DE" strokeWidth="1" strokeDasharray="3 5" />
    <path className="market-chart-line" d="M27 48c22-3 28 8 47 7s28-19 45-16 20 18 35 23" fill="none" stroke="#C88956" strokeWidth="3" strokeLinecap="round" />
    <circle className="market-chart-point" cx="154" cy="62" r="4.5" fill="#C88956" />
    <path d="M22 112c24-13 47-8 71 0 24 8 43 7 66-1v13H22Z" fill="#DCE8CE" />
    <g className="market-stalk" fill="none" stroke="#577B49" strokeWidth="2.5" strokeLinecap="round">
      <path d="M71 113c2-20 1-34-8-47m8 25c-12-5-16-12-14-20 9 2 14 8 14 20Zm1-7c11-6 14-13 11-21-9 3-13 9-11 21Z" />
      <path d="M102 113c-1-18 2-31 11-43m-10 25c-11-6-14-13-11-20 8 3 12 9 11 20Zm1-7c10-5 14-12 12-19-9 2-13 8-12 19Z" />
    </g>
    <path d="M28 117h124" stroke="#9BB085" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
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
  demoLoading,
}) => {
  const [showLocPicker, setShowLocPicker] = useState(false);
  const onPrimaryAction = isAuthenticated ? onOpenDashboard : onOpenRegister;

  return (
    <div className="space-y-14 py-8 sm:space-y-20 sm:py-14">
      {/* Asymmetric Editorial Split Hero — Authentic Precision-Ag Brand Presence */}
      <section className="hero-enter grid gap-10 lg:grid-cols-12 lg:items-stretch">
        {/* Left Column: Grounded Value Proposition */}
        <div className="lg:col-span-6 space-y-6 pt-1 lg:flex lg:h-full lg:flex-col">
          <div className="hero-eyebrow-enter flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
            <span>{lang === 'bn' ? 'প্রিসিশন অ্যাগ্রোনমি ও মার্কেট ইন্টেলিজেন্স' : 'PRECISION AGRONOMY · MARKET RISK DSS'}</span>
            {overview && (
              <>
                <span className="text-stone-300">/</span>
                <span className="inline-flex items-center gap-1 text-zinc-600 normal-case tracking-normal font-medium">
                  <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
                  {tText(overview.auto_season.label, lang)}
                </span>
              </>
            )}
          </div>

          <h1 className="hero-headline-enter font-editorial text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-900 leading-[1.14]">
            {lang === 'bn'
              ? <>মাটি, আবহাওয়া ও বাজারের <span className="hero-title-accent">বাস্তব ডাটায় চাষের সিদ্ধান্ত</span> — অনুমানে নয়।</>
              : <>Field-level agronomy and harvest-price <span className="hero-title-accent">intelligence</span> built to stop preventable farm losses.</>}
          </h1>

          <p className="hero-copy-enter max-w-xl text-[15px] sm:text-base text-zinc-600 leading-relaxed">
            {lang === 'bn'
              ? 'বৃষ্টি আসার আগে অপ্রয়োজনীয় সেচ এড়ানো, হুজুগে চাষের কারণে ফসল উঠার সময় দাম পড়ে যাওয়ার ঝুঁকি বোঝা এবং এলাকার লেবার মজুরি ও সার খরচ হিসাব করে প্রতিটি জমির জন্য আলাদা ফলো-আপ পরামর্শ।'
              : 'Farmers rarely lose money from lack of effort—they lose it to mistimed irrigation, crowded seasonal planting, and unmodeled labor and input costs. AgriPulse DSS turns local soil profiles, live Open-Meteo telemetry, and Cobweb price models into clear plot decisions.'}
          </p>

          <div className="hero-actions flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={onPrimaryAction}
              className="hero-primary-action inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white hover:bg-[#143326] transition cursor-pointer"
            >
              {isAuthenticated
                ? lang === 'bn' ? 'ড্যাশবোর্ডে ফিরুন' : 'Back to dashboard'
                : lang === 'bn' ? 'আপনার খামার সেটআপ করুন' : 'Set Up Your Farm Profile'}
              <ArrowRight className="h-4 w-4" />
            </button>

            {!isAuthenticated && <button
              disabled={demoLoading}
              onClick={() => onDemoLogin('rahim@farm.bd')}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:border-zinc-400 hover:bg-stone-50 transition cursor-pointer disabled:opacity-60"
            >
              {lang === 'bn' ? 'লাইভ ডেমো (বগুড়া খামার)' : 'Open Live Bogura Demo'}
              <ArrowUpRight className="h-4 w-4 text-zinc-500" />
            </button>}

            {!isAuthenticated && <button
              onClick={onOpenLogin}
              className="px-2 py-2 text-sm font-semibold text-zinc-600 hover:text-zinc-900 underline underline-offset-4 cursor-pointer"
            >
              {lang === 'bn' ? 'লগইন করুন' : 'Sign in'}
            </button>}
          </div>

          <div className="hero-proof-enter pt-4 border-t border-stone-200/90 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-500">
            <span>{lang === 'bn' ? 'অটো-ডিটেক্টেড মৌসুম' : 'Auto-Detected Season'}</span>
            <span>{lang === 'bn' ? '৮০%+ বৃষ্টিতে সেচ বিরতি' : '>80% Rain Hold Rule'}</span>
            <span>{lang === 'bn' ? 'রোপণ থেকে হার্ভেস্ট ফলো-আপ' : 'Lifecycle Care Tracking'}</span>
          </div>

          <div className="hero-live-strip hero-live-enter relative overflow-hidden rounded-xl border border-[#D9E3D4] bg-[#FBFCF8]">
            <div className="live-signal-grid absolute inset-0 opacity-40" aria-hidden="true" />
            <div className="relative grid gap-4 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="flex min-w-0 items-start gap-3">
                <span className="live-pulse relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E6EFE2] text-[#1B4332]">
                  <Activity className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#58705C]">
                    {lang === 'bn' ? 'সক্রিয় সিদ্ধান্ত ইঞ্জিন' : 'Active decision engine'}
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </div>
                  <p className="mt-1 text-sm font-bold text-zinc-900">
                    {lang === 'bn'
                      ? 'আবহাওয়া, মাটি ও বাজার সংকেত মূল্যায়ন হচ্ছে'
                      : 'Evaluating weather, soil and market signals'}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                    {lang === 'bn'
                      ? 'আবহাওয়ার লাইভ ডেটা না পেলে স্থানীয় আবহাওয়ার আনুমানিক মান ব্যবহৃত হয়'
                      : 'Weather advice uses live telemetry when available; otherwise it falls back to local climatology'}
                  </p>
                </div>
              </div>

              <div
                className="flex items-center gap-2 border-t border-[#D9E3D4] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0"
                title={overview?.weather_data_source}
              >
                <Wifi className="h-3.5 w-3.5 text-[#6C806D]" />
                <div>
                  <div className="font-mono-num text-[11px] font-bold text-zinc-800">
                    {overview?.live_api_connected
                      ? lang === 'bn' ? 'পূর্বাভাস সংযুক্ত' : 'FORECAST CONNECTED'
                      : lang === 'bn' ? 'স্থানীয় অনুমান' : 'LOCAL ESTIMATE'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-zinc-500">
                    {overview?.live_api_connected
                      ? 'Open-Meteo forecast'
                      : lang === 'bn' ? 'স্থানীয় আবহাওয়ার গড়' : 'Local climatology'}
                  </div>
                </div>
              </div>

              <div className="hero-proof-enter grid gap-px overflow-hidden rounded-xl border border-stone-200 bg-stone-200 sm:grid-cols-3">
                <div className="bg-white px-4 py-3.5">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                    <Thermometer className="h-3.5 w-3.5 text-amber-700" />
                    {lang === 'bn' ? 'নিকটতম পূর্বাভাস' : 'Nearest forecast'}
                  </div>
                  <div className="mt-2 font-mono-num text-lg font-bold text-zinc-900">
                    {overview ? `${overview.live_temp_c}°C` : '—'}
                  </div>
                </div>
                <div className="bg-white px-4 py-3.5">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                    <Droplets className="h-3.5 w-3.5 text-sky-700" />
                    {lang === 'bn' ? 'মাটির রস সূচক*' : 'Soil moisture index*'}
                  </div>
                  <div
                    className="mt-2 font-mono-num text-lg font-bold text-zinc-900"
                    title={lang === 'bn'
                      ? '৩–৯ সেমি মাটির স্তরের মডেলভিত্তিক সূচক; মাটি-নির্দিষ্ট ল্যাব পরিমাপ নয়।'
                      : 'Modeled index for the 3–9 cm layer; not a soil-specific lab measurement.'}
                  >
                    {overview ? `${overview.live_soil_moisture_pct}%` : '—'}
                  </div>
                </div>
                <div className="bg-white px-4 py-3.5">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                    <Gauge className="h-3.5 w-3.5 text-emerald-700" />
                    {lang === 'bn' ? 'ফসল কভারেজ' : 'Crop coverage'}
                  </div>
                  <div className="mt-2 font-mono-num text-lg font-bold text-zinc-900">
                    {overview ? `${overview.crops_supported}+` : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Authentic Field Dispatch Ledger Card */}
        <div className="hero-visual-shell lg:col-span-6">
          <div className="hero-visual-card h-full rounded-xl border border-stone-200 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
            <FarmFieldIllustration lang={lang} />
            {/* Dispatch Header */}
            <div className="border-b border-stone-200 bg-[#FAF9F6] px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                  {lang === 'bn' ? 'পাবলিক ফিল্ড বুলেটিন' : 'PUBLIC FIELD DISPATCH'}
                </div>
                <div className="mt-0.5 text-sm font-bold text-zinc-900 truncate flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#1B4332] shrink-0" />
                  {publicLoc.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLocPicker((v) => !v)}
                className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:border-zinc-500 transition shrink-0 cursor-pointer"
              >
                {lang === 'bn' ? 'লোকেশন / GPS' : 'Change GPS'}
              </button>
            </div>

            {showLocPicker && (
              <div className="border-b border-stone-200 bg-stone-50 px-5 py-4">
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

            {overview ? (
              <div className="divide-y divide-stone-200/80">
                {/* Live Telemetry Numbers */}
                <div className="grid grid-cols-3 divide-x divide-stone-200/80">
                  <div className="p-4">
                    <div className="text-[11px] text-zinc-500 flex items-center gap-1">
                      <Thermometer className="h-3 w-3 text-zinc-400" />
                      {lang === 'bn' ? 'তাপমাত্রা' : 'Temp'}
                    </div>
                    <div className="mt-1 font-mono-num text-xl font-semibold text-zinc-900">
                      {overview.live_temp_c}°C
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-zinc-500 flex items-center gap-1">
                      <Droplets className="h-3 w-3 text-zinc-400" />
                      {lang === 'bn' ? 'মাটির রস সূচক' : 'Moisture index'}
                    </div>
                    <div className="mt-1 font-mono-num text-xl font-semibold text-zinc-900">
                      {overview.live_soil_moisture_pct}%
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-[11px] text-zinc-500">
                      {lang === 'bn' ? 'ঝুঁকিপূর্ণ ফসল' : 'Crowded'}
                    </div>
                    <div className="mt-1 font-mono-num text-xl font-semibold text-[#B91C1C]">
                      {overview.high_risk_crop_count}/{overview.crops_supported}
                    </div>
                  </div>
                </div>

                {/* Weather Signal Row */}
                <div className="px-5 py-3.5 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {lang === 'bn' ? 'আবহাওয়া ও সেচ সংকেত' : 'Irrigation Telemetry'}
                  </div>
                  <p className="text-xs font-medium text-zinc-800 leading-relaxed">
                    {tText(overview.public_weather_tip, lang)}
                  </p>
                </div>

                {/* Market Warning Row */}
                <div className="px-5 py-3.5 space-y-1 bg-[#FDF8F6]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#B91C1C]">
                    {lang === 'bn' ? 'বাজার অতি-চাষ সতর্কতা' : 'Cobweb Oversupply Alert'}
                  </div>
                  <p className="text-xs text-zinc-700 leading-relaxed">
                    {tText(overview.top_market_warning, lang)}
                  </p>
                </div>

                {/* Safe Opportunity Row */}
                <div className="px-5 py-3.5 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#1B4332]">
                    {lang === 'bn' ? 'নিরাপদ বিকল্প ইঙ্গিত' : 'Under-Planted Margin Signal'}
                  </div>
                  <p className="text-xs text-zinc-700 leading-relaxed">
                    {tText(overview.top_safe_crop_teaser, lang)}
                  </p>
                </div>

                {/* Coordinates & Status Footer */}
                <div className="px-5 py-2.5 bg-[#FAF9F6] flex items-center justify-between text-[11px] text-zinc-500 font-mono-num">
                  <span>
                    {formatCoordinate(publicLoc.lat, 'N', 'S')}, {formatCoordinate(publicLoc.lon, 'E', 'W')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-sans">
                    <span className={`h-1.5 w-1.5 rounded-full ${overview.live_api_connected ? 'bg-emerald-600' : 'bg-amber-500'}`} />
                    {overview.currency_code} · {overview.live_api_connected
                      ? lang === 'bn' ? 'আবহাওয়া পূর্বাভাস' : 'Weather forecast'
                      : lang === 'bn' ? 'আবহাওয়া আনুমানিক' : 'Weather estimated'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-zinc-400">
                {lang === 'bn' ? 'লাইভ ফিল্ড বুলেটিন লোড হচ্ছে...' : 'Loading live field telemetry...'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Executive trust strip */}
      <section className="home-reveal home-reveal-1 premium-trust-strip grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-stone-200 bg-stone-200 md:grid-cols-4" aria-label="Platform capabilities">
        {[
          {
            icon: Gauge,
            value: lang === 'bn' ? '৭২ ঘণ্টা' : '72 hours',
            label: lang === 'bn' ? 'আবহাওয়া পূর্বাভাস' : 'Weather forecast',
          },
          {
            icon: Sprout,
            value: lang === 'bn'
              ? `${overview?.crops_supported ?? 100}+ ফসল`
              : `${overview?.crops_supported ?? 100}+ crops`,
            label: lang === 'bn' ? 'চাষ উপযুক্ততা' : 'Crop suitability',
          },
          {
            icon: BarChart3,
            value: overview ? formatR2(overview.yield_model_r2, 2) : 'R² —',
            label: lang === 'bn' ? 'সিনথেটিক টেস্ট বেঞ্চমার্ক' : 'Synthetic test benchmark',
          },
          {
            icon: CheckCircle2,
            value: lang === 'bn' ? 'স্থানীয় ডেটা' : 'Local insights',
            label: lang === 'bn' ? 'জমির সিদ্ধান্ত' : 'Plot-level decisions',
          },
        ].map(({ icon: Icon, value, label }) => (
          <div key={value} className="bg-[#FAF9F6] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDE4D8] bg-white text-[#1B4332]">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <div className="font-mono-num text-sm font-bold text-zinc-900">{value}</div>
                <div className="mt-0.5 text-[11px] text-zinc-500">{label}</div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Two Concrete Domain Problems We Solve — Grounded Field Math */}
      <section className="home-reveal home-reveal-2 grid gap-5 pt-4 lg:grid-cols-2 lg:gap-8">
        <article className="home-story-card home-feature-panel">
          <div className="home-feature-copy space-y-3">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold text-zinc-500">
              <span className="font-mono-num">01 / HYDROLOGY & IRRIGATION</span>
              <CloudRain className="home-story-icon h-4 w-4 text-zinc-700" />
            </div>
            <h2 className="font-editorial text-2xl font-semibold text-zinc-900">
              {lang === 'bn'
                ? 'বৃষ্টির সম্ভাবনা ৮০%-এর বেশি হলেই কেবল সেচ বিরতি'
                : 'Disciplined >80% pre-rain hold — never gambling with crop stress'}
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              {lang === 'bn'
                ? 'অনিশ্চিত ৫০–৭০% বৃষ্টির পূর্বাভাসে সেচ বন্ধ রাখলে ফসল শুকিয়ে ক্ষতি হতে পারে। আমাদের সিস্টেম ৭২ ঘণ্টার Open-Meteo পূর্বাভাস ও মাটির রস বিশ্লেষণ করে কেবল ৮০%-এর বেশি নিশ্চিত বৃষ্টি থাকলে সেচ বন্ধের পরামর্শ দেয়—এতে জ্বালানি, লেবার ও সার অপচয় দুটোই কমে।'
                : 'Holding water on an uncertain 55% forecast risks wilting. Our FAO-56 water balance restricts irrigation holds to >80% rainfall confidence; use the soil-moisture index as an estimate and verify field conditions.'}
            </p>
          </div>
          <div className="home-feature-illustration irrigation-illustration">
            <IrrigationVector />
          </div>
        </article>

        <article className="home-story-card home-feature-panel home-feature-panel-market">
          <div className="home-feature-copy space-y-3">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold text-zinc-500">
              <span className="font-mono-num">02 / AGRICULTURAL ECONOMICS</span>
              <TrendingDown className="home-story-icon h-4 w-4 text-[#1B4332]" />
            </div>
            <h2 className="font-editorial text-2xl font-semibold text-zinc-900">
              {lang === 'bn'
                ? 'আজকের চড়া দামের ফাঁদ এড়িয়ে হার্ভেস্টের প্রকৃত লাভ হিসাব'
                : 'Avoiding the Cobweb trap before a single seed enters the ground'}
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              {lang === 'bn'
                ? 'Cobweb মডেল অনুমিত আবাদ-চাপ, সংরক্ষণ ও দামের স্থিতিস্থাপকতা ধরে হার্ভেস্ট দামের সম্ভাব্য দৃশ্যপট দেখায়। ক্যাটালগের ইনপুটগুলো উদাহরণমূলক—লাইভ বাজারদর বা মাপা আবাদ নয়; চাষের আগে স্থানীয় বাজারতথ্য যাচাই করুন।'
                : 'The Cobweb model explores how assumed planting pressure, storage, and price elasticity could affect harvest prices. Its catalog inputs are illustrative—not live quotes or measured acreage—so compare its scenarios with local market data before planting.'}
            </p>
          </div>
          <div className="home-feature-illustration market-illustration">
            <MarketVector />
          </div>
        </article>
      </section>

      {/* Decision workflow */}
      <section className="home-reveal home-reveal-3 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
              {lang === 'bn' ? 'আলাদা জমির পরিকল্পনা' : 'From field profile to action'}
            </div>
            <h2 className="mt-1 font-editorial text-3xl font-semibold text-zinc-900">
              {lang === 'bn' ? 'এক নজরে খামার পরিচালনার চক্র' : 'A complete farm decision cycle'}
            </h2>
          </div>
          <button
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#1B4332] hover:underline cursor-pointer"
          >
            {isAuthenticated
              ? lang === 'bn' ? 'ড্যাশবোর্ডে ফিরুন' : 'Return to dashboard'
              : lang === 'bn' ? 'নিজের জমি সেটআপ করুন' : 'Create your field profile'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              number: '01',
              icon: MapPin,
              title: lang === 'bn' ? 'জমির প্রোফাইল' : 'Map the plot',
              text: lang === 'bn'
                ? 'লোকেশন, জমির পরিমাণ, মাটি ও বাজেট এক জায়গায় সংরক্ষণ করুন।'
                : 'Capture location, plot size, soil baseline and operating budget.',
            },
            {
              number: '02',
              icon: Gauge,
              title: lang === 'bn' ? 'স্মার্ট বিশ্লেষণ' : 'Model every risk',
              text: lang === 'bn'
                ? 'আবহাওয়া, ফলন, বাজার ও লেবার খরচ একসঙ্গে মূল্যায়ন করুন।'
                : 'Combine weather, yield, market and labor economics in one view.',
            },
            {
              number: '03',
              icon: CheckCircle2,
              title: lang === 'bn' ? 'কাজের সিদ্ধান্ত' : 'Act with confidence',
              text: lang === 'bn'
                ? 'চাষ, সেচ, সেচ বন্ধ ও হার্ভেস্টের নির্দিষ্ট পদক্ষেপ পান।'
                : 'Receive clear planting, irrigation and harvest follow-up actions.',
            },
          ].map(({ number, icon: Icon, title, text }) => (
            <article key={number} className="workflow-card group relative rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-[11px] font-bold text-stone-400">{number}</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EDF3E8] text-[#1B4332] transition-transform duration-300 group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-zinc-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Quiet Enterprise Engineering Benchmarks Bar (Recruiter-Focused) */}
      <section className="home-reveal home-reveal-4 rounded-xl border border-stone-200 bg-white">
        <div className="px-6 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              {lang === 'bn' ? 'সিস্টেম আর্কিটেকচার ও সিনথেটিক ML বেঞ্চমার্ক' : 'SYSTEM ARCHITECTURE & SYNTHETIC ML BENCHMARKS'}
            </div>
            <div className="text-sm font-bold text-zinc-900 mt-0.5">
              FastAPI · Scikit-Learn Ensemble · Open-Meteo Telemetry · SQLite Persistent Profiles
            </div>
          </div>
          <button
            onClick={onOpenModelCard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:border-zinc-500 transition cursor-pointer"
          >
            {lang === 'bn' ? 'মডেল কার্ড ও মেট্রিক দেখুন' : 'Inspect Model Card'}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-stone-200">
          <div className="benchmark-metric p-5">
            <div className="text-[11px] text-zinc-500">Yield Regressor (RF)</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900">
              {formatR2(overview?.yield_model_r2)}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500">
              {lang === 'bn' ? 'সিনথেটিক টেস্ট ডেটা · মাঠে যাচাই নয়' : 'Synthetic holdout · not field-validated'}
            </div>
          </div>
          <div className="benchmark-metric p-5">
            <div className="text-[11px] text-zinc-500">Cobweb Price Model</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900">
              {formatR2(overview?.market_model_r2)}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500">
              {lang === 'bn' ? 'সিনথেটিক টেস্ট ডেটা · বাজার পূর্বাভাস নয়' : 'Synthetic holdout · not market validation'}
            </div>
          </div>
          <div className="benchmark-metric p-5">
            <div className="text-[11px] text-zinc-500">Suitability Classifier</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900">
              {overview?.crop_model_top3_accuracy
                ? `${(overview.crop_model_top3_accuracy * 100).toFixed(1)}%`
                : '—'}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500">
              {lang === 'bn' ? 'সিনথেটিক টপ-৩ পরীক্ষা · ' : 'Synthetic top-3 test · '}
              {overview?.crops_supported ?? 100}+ {lang === 'bn' ? 'ফসল' : 'crops'}
            </div>
          </div>
          <div className="benchmark-metric p-5">
            <div className="text-[11px] text-zinc-500">Global Demo Access</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#1B4332]">
              {overview?.regions_supported ?? 10} Zones
            </div>
            {!isAuthenticated && <button
              disabled={demoLoading}
              onClick={() => onDemoLogin('alex@agripulse.io')}
              className="mt-0.5 text-[11px] font-semibold text-[#1B4332] hover:underline cursor-pointer"
            >
              {lang === 'bn' ? 'আইওয়া (USA) ডেমো খুলুন →' : 'Try Iowa, USA plot →'}
            </button>}
          </div>
        </div>
      </section>

      <section className="home-reveal home-reveal-5 relative overflow-hidden rounded-2xl bg-[#173F2C] px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="cta-pattern pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#BCD2B8]">
              {lang === 'bn' ? 'আজই শুরু করুন' : 'Start with one field'}
            </div>
            <h2 className="mt-2 font-editorial text-2xl font-semibold sm:text-3xl">
              {lang === 'bn'
                ? 'প্রতি সিদ্ধান্তকে ডেটা-ভিত্তিক ও প্রত্যেক জরুরি কাজকে সময়োপযোগী করুন'
                : 'Turn every farm decision into an evidence-backed action'}
            </h2>
          </div>
          <button
            onClick={onPrimaryAction}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#173F2C] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#F4F7F0] cursor-pointer"
          >
            {isAuthenticated
              ? lang === 'bn' ? 'ড্যাশবোর্ডে ফিরুন' : 'Return to dashboard'
              : lang === 'bn' ? 'খামার তৈরি করুন' : 'Build your farm profile'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
