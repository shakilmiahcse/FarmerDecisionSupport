import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CloudRain,
  Droplets,
  MapPin,
  Thermometer,
  TrendingDown,
} from 'lucide-react';
import { tText } from '../i18n/translations';
import { SmartLocationPicker } from './SmartLocationPicker';
import type { Lang, PublicOverviewResponse } from '../types/api';

interface Props {
  lang: Lang;
  overview: PublicOverviewResponse | null;
  publicLoc: { name: string; lat: number; lon: number; region_id: string };
  onChangePublicLoc: (loc: { name: string; lat: number; lon: number; region_id: string }) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onDemoLogin: (identifier: string) => void;
  onOpenModelCard: () => void;
  demoLoading: boolean;
}

export const PublicHomePage: React.FC<Props> = ({
  lang,
  overview,
  publicLoc,
  onChangePublicLoc,
  onOpenLogin,
  onOpenRegister,
  onDemoLogin,
  onOpenModelCard,
  demoLoading,
}) => {
  const [showLocPicker, setShowLocPicker] = useState(false);

  return (
    <div className="space-y-20 py-10 sm:py-14">
      {/* Asymmetric Editorial Split Hero — Authentic Precision-Ag Brand Presence */}
      <section className="grid gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Grounded Value Proposition */}
        <div className="lg:col-span-7 space-y-6 pt-1">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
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

          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-900 leading-[1.14]">
            {lang === 'bn'
              ? 'মাটি, আবহাওয়া ও বাজারের বাস্তব ডাটায় চাষের সিদ্ধান্ত — অনুমানে নয়।'
              : 'Field-level agronomy and harvest-price intelligence built to stop preventable farm losses.'}
          </h1>

          <p className="max-w-xl text-[15px] sm:text-base text-zinc-600 leading-relaxed">
            {lang === 'bn'
              ? 'বৃষ্টি আসার আগে অপ্রয়োজনীয় সেচ এড়ানো, হুজুগে চাষের কারণে ফসল উঠার সময় দাম পড়ে যাওয়ার ঝুঁকি বোঝা এবং এলাকার লেবার মজুরি ও সার খরচ হিসাব করে প্রতিটি জমির জন্য আলাদা ফলো-আপ পরামর্শ।'
              : 'Farmers rarely lose money from lack of effort—they lose it to mistimed irrigation, crowded seasonal planting, and unmodeled labor and input costs. AgriPulse DSS turns local soil profiles, live Open-Meteo telemetry, and Cobweb price models into clear plot decisions.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={onOpenRegister}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white hover:bg-[#143326] transition cursor-pointer"
            >
              {lang === 'bn' ? 'আপনার খামার সেটআপ করুন' : 'Set Up Your Farm Profile'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              disabled={demoLoading}
              onClick={() => onDemoLogin('rahim@farm.bd')}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:border-zinc-400 hover:bg-stone-50 transition cursor-pointer disabled:opacity-60"
            >
              {lang === 'bn' ? 'লাইভ ডেমো (বগুড়া খামার)' : 'Open Live Bogura Demo'}
              <ArrowUpRight className="h-4 w-4 text-zinc-500" />
            </button>

            <button
              onClick={onOpenLogin}
              className="px-2 py-2 text-sm font-semibold text-zinc-600 hover:text-zinc-900 underline underline-offset-4 cursor-pointer"
            >
              {lang === 'bn' ? 'লগইন করুন' : 'Sign in'}
            </button>
          </div>

          <div className="pt-4 border-t border-stone-200/90 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-500">
            <span>{lang === 'bn' ? 'অটো-ডিটেক্টেড মৌসুম' : 'Auto-Detected Season'}</span>
            <span>{lang === 'bn' ? '৮০%+ বৃষ্টিতে সেচ বিরতি' : '>80% Rain Hold Rule'}</span>
            <span>{lang === 'bn' ? 'রোপণ থেকে হার্ভেস্ট ফলো-আপ' : 'Lifecycle Care Tracking'}</span>
          </div>
        </div>

        {/* Right Column: Authentic Field Dispatch Ledger Card */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-stone-200 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden">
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
                      {lang === 'bn' ? 'মাটির রস' : 'Soil Moist'}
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
                    {publicLoc.lat.toFixed(3)}°N, {publicLoc.lon.toFixed(3)}°E
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-sans">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                    Open-Meteo Live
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

      {/* Two Concrete Domain Problems We Solve — Grounded Field Math */}
      <section className="grid gap-8 md:grid-cols-2 pt-4">
        <div className="border-t-2 border-zinc-900 pt-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span className="font-mono-num">01 / HYDROLOGY & IRRIGATION</span>
            <CloudRain className="h-4 w-4 text-zinc-700" />
          </div>
          <h2 className="font-editorial text-2xl font-semibold text-zinc-900">
            {lang === 'bn'
              ? 'বৃষ্টির সম্ভাবনা ৮০%-এর বেশি হলেই কেবল সেচ বিরতি'
              : 'Disciplined >80% pre-rain hold — never gambling with crop stress'}
          </h2>
          <p className="text-sm text-zinc-600 leading-relaxed">
            {lang === 'bn'
              ? 'অনিশ্চিত ৫০–৭০% বৃষ্টির পূর্বাভাসে সেচ বন্ধ রাখলে ফসল শুকিয়ে ক্ষতি হতে পারে। আমাদের সিস্টেম ৭২ ঘণ্টার Open-Meteo পূর্বাভাস ও মাটির রস বিশ্লেষণ করে কেবল ৮০%-এর বেশি নিশ্চিত বৃষ্টি থাকলে সেচ বন্ধের পরামর্শ দেয়—এতে জ্বালানি, লেবার ও সার অপচয় দুটোই কমে।'
              : 'Holding water on an uncertain 55% forecast risks wilting. Our FAO-56 water balance strictly restricts irrigation holds to >80% rainfall confidence, protecting both fuel/labor budgets and root-zone moisture.'}
          </p>
        </div>

        <div className="border-t-2 border-[#1B4332] pt-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span className="font-mono-num">02 / AGRICULTURAL ECONOMICS</span>
            <TrendingDown className="h-4 w-4 text-[#1B4332]" />
          </div>
          <h2 className="font-editorial text-2xl font-semibold text-zinc-900">
            {lang === 'bn'
              ? 'আজকের চড়া দামের ফাঁদ এড়িয়ে হার্ভেস্টের প্রকৃত লাভ হিসাব'
              : 'Avoiding the Cobweb trap before a single seed enters the ground'}
          </h2>
          <p className="text-sm text-zinc-600 leading-relaxed">
            {lang === 'bn'
              ? 'বাজারে কোনো ফসলের দাম বেশি থাকলে এলাকার বেশিরভাগ কৃষক একই ফসল লাগান, ফলে ফসল উঠার সময় দাম ধসে যায়। আমাদের Cobweb ML মডেল আঞ্চলিক আবাদ বৃদ্ধি, কোল্ড স্টোরেজ ও চাহিদা স্থিতিস্থাপকতা বিশ্লেষণ করে নিরাপদ বিকল্প ও ধাপে ধাপে পরিচর্যা ফলো-আপ দেয়।'
              : 'When spot prices spike, regional sowing surges +30–40% and collapses farmgate returns at harvest. Our local HistGBDT Cobweb model forecasts harvest prices, compares organic vs. chemical ROI against local labor wages, and tracks the active crop through harvest.'}
          </p>
        </div>
      </section>

      {/* Quiet Enterprise Engineering Benchmarks Bar (Recruiter-Focused) */}
      <section className="rounded-xl border border-stone-200 bg-white">
        <div className="px-6 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              {lang === 'bn' ? 'সিস্টেম আর্কিটেকচার ও লোকাল ML বেঞ্চমার্ক' : 'SYSTEM ARCHITECTURE & LOCAL ML BENCHMARKS'}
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
          <div className="p-5">
            <div className="text-[11px] text-zinc-500">Yield Regressor (RF)</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900">
              R² {overview?.yield_model_r2 ?? 0.9826}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500">15–85% quantile intervals</div>
          </div>
          <div className="p-5">
            <div className="text-[11px] text-zinc-500">Cobweb Price Model</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900">R² 0.9268</div>
            <div className="mt-0.5 text-[11px] text-zinc-500">HistGradientBoosting</div>
          </div>
          <div className="p-5">
            <div className="text-[11px] text-zinc-500">Suitability Classifier</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-zinc-900">90.4%</div>
            <div className="mt-0.5 text-[11px] text-zinc-500">Top-3 accuracy (12 crops)</div>
          </div>
          <div className="p-5">
            <div className="text-[11px] text-zinc-500">Global Demo Access</div>
            <div className="mt-1 font-mono-num text-2xl font-semibold text-[#1B4332]">
              {overview?.regions_supported ?? 10} Zones
            </div>
            <button
              disabled={demoLoading}
              onClick={() => onDemoLogin('alex@agripulse.io')}
              className="mt-0.5 text-[11px] font-semibold text-[#1B4332] hover:underline cursor-pointer"
            >
              {lang === 'bn' ? 'আইওয়া (USA) ডেমো খুলুন →' : 'Try Iowa, USA plot →'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
