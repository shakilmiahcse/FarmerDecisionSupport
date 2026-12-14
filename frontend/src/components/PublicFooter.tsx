import React from 'react';
import {
  ArrowRight,
  Beaker,
  BookOpen,
  CloudRain,
  ExternalLink,
  Globe,
  ShieldCheck,
  Sprout,
  TrendingDown,
} from './Icons';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  isAuthenticated: boolean;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenDashboard: () => void;
  onOpenModelCard: () => void;
  onOpenStory: () => void;
  onOpenDocs: () => void;
  onOpenHome: () => void;
}

export const PublicFooter: React.FC<Props> = ({
  lang,
  isAuthenticated,
  onOpenLogin,
  onOpenRegister,
  onOpenDashboard,
  onOpenModelCard,
  onOpenStory,
  onOpenDocs,
  onOpenHome,
}) => (
  <footer className="border-t border-slate-200/90 bg-gradient-to-b from-slate-50 via-white to-emerald-50/35 text-slate-600 transition-colors dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950/20 dark:text-slate-400">
    {/* Smart Pre-Footer CTA Band */}
    <div className="relative overflow-hidden border-b border-emerald-200/70 bg-gradient-to-r from-emerald-50/90 via-teal-50/45 to-amber-50/55 dark:border-slate-800 dark:from-slate-900 dark:via-emerald-950/35 dark:to-slate-900">
      <div className="saas-grid-bg pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <svg
        viewBox="0 0 180 120"
        className="pointer-events-none absolute -bottom-2 right-6 h-24 w-36 opacity-20 dark:opacity-15"
        aria-hidden="true"
      >
        <g className="heritage-stalk" fill="#d97706" stroke="#10b981" strokeWidth="1.5" strokeLinecap="round">
          <path d="M120 120 C115 90 120 65 138 30" fill="none" strokeWidth="2.4" />
          <ellipse cx="128" cy="44" rx="4" ry="8" transform="rotate(-25 128 44)" />
          <ellipse cx="140" cy="34" rx="4" ry="8" transform="rotate(8 140 34)" />
          <ellipse cx="150" cy="42" rx="4" ry="8" transform="rotate(35 150 42)" />
        </g>
      </svg>

      <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 py-8 sm:px-6 lg:flex-row lg:items-center">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <Sprout className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'স্মার্ট কৃষি · নিরাপদ ভবিষ্যৎ' : 'START SMARTER THIS SEASON'}
          </div>
          <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
            {lang === 'bn'
              ? 'অনুমান নয়—তথ্য ও প্রকৃতির সমন্বয়ে আপনার খামার গড়ে তুলুন'
              : 'Ready to bring weather, soil & hydroponics clarity to your farm?'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              {lang === 'bn' ? 'ড্যাশবোর্ড খুলুন' : 'Open Dashboard'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenRegister}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              {lang === 'bn' ? 'ফ্রি খামার শুরু করুন' : 'Create Free Account'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenStory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            {lang === 'bn' ? 'কৃষকের গল্প' : 'Farmer Story'}
          </button>
          <button
            type="button"
            onClick={onOpenDocs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            {lang === 'bn' ? 'ডকুমেন্টেশন' : 'Docs'}
          </button>
        </div>
      </div>
    </div>

    {/* Main 4-Column Smart Footer Body */}
    <div className="public-footer-content mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="grid gap-10 border-b border-slate-200/80 pb-10 dark:border-slate-800 md:grid-cols-12">
        {/* Column 1: Brand + Live Architecture Status */}
        <div className="space-y-4 md:col-span-5">
          <button type="button" onClick={onOpenHome} className="inline-flex items-center gap-2.5 text-left cursor-pointer">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm dark:bg-emerald-600">
              <Sprout className="h-5 w-5" />
            </span>
            <div>
              <strong className="block text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                AgriPulse <span className="text-emerald-700 dark:text-emerald-400">DSS</span>
              </strong>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'প্রিসিশন কৃষি ও হাইড্রোপনিক প্ল্যাটফর্ম' : 'Precision Agronomy & Hydroponics Platform'}
              </span>
            </div>
          </button>

          <p className="max-w-sm text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
            {lang === 'bn'
              ? 'মাটি ও হাইড্রোপনিক খামারের জন্য লাইভ আবহাওয়া, IoT সেন্সর, ML বিশ্লেষণ ও ইউনিট লাভ ট্র্যাকিং।'
              : 'Evidence-led decision support for open-field soil farms and controlled-environment hydroponics.'}
          </p>

          <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200/80 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Open-Meteo</span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>SQLite WAL</span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>FastAPI + Local ML</span>
          </div>
        </div>

        {/* Column 2: Explore */}
        <nav className="space-y-3 md:col-span-2" aria-label="Platform links">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
            {lang === 'bn' ? 'প্ল্যাটফর্ম' : 'Platform'}
          </h3>
          <div className="flex flex-col items-start gap-2.5 text-xs font-semibold sm:text-sm">
            <button type="button" onClick={onOpenHome} className="text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 transition cursor-pointer">
              {lang === 'bn' ? 'হোম' : 'Home'}
            </button>
            <button type="button" onClick={onOpenStory} className="text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 transition cursor-pointer">
              {lang === 'bn' ? 'কৃষকের গল্প' : 'Farmer Story'}
            </button>
            <button type="button" onClick={onOpenDocs} className="text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 transition cursor-pointer">
              {lang === 'bn' ? 'ডকুমেন্টেশন' : 'Docs & Guide'}
            </button>
            <button type="button" onClick={onOpenModelCard} className="text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 transition cursor-pointer">
              {lang === 'bn' ? 'ML মডেল কার্ড' : 'ML Model Card'}
            </button>
          </div>
        </nav>

        {/* Column 3: Core Modules */}
        <div className="space-y-3 md:col-span-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
            {lang === 'bn' ? 'মূল সমাধান' : 'Solutions'}
          </h3>
          <ul className="space-y-2.5 text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
            <li className="flex items-center gap-2">
              <CloudRain className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
              {lang === 'bn' ? 'স্মার্ট সেচ (>৮০% নীতি) ও IoT' : 'Smart Irrigation (>80%) & IoT'}
            </li>
            <li className="flex items-center gap-2">
              <Beaker className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              {lang === 'bn' ? 'হাইড্রোপনিক (NFT/DWC) ও লাভ' : 'Hydroponics (NFT/DWC) & ROI'}
            </li>
            <li className="flex items-center gap-2">
              <TrendingDown className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              {lang === 'bn' ? 'বাজার ঝুঁকি ও ফসল পরামর্শ' : 'Market Radar & Crop Advisor'}
            </li>
            <li className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              {lang === 'bn' ? 'আঞ্চলিক বিঘা ও দ্বিভাষিক UI' : 'Regional Bigha & Bilingual UI'}
            </li>
          </ul>
        </div>

        {/* Column 4: Access & Developers */}
        <div className="space-y-3 md:col-span-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
            {lang === 'bn' ? 'অ্যাক্সেস' : 'Access'}
          </h3>
          <div className="flex flex-col items-start gap-2.5 text-xs font-semibold sm:text-sm">
            {isAuthenticated ? (
              <button type="button" onClick={onOpenDashboard} className="inline-flex items-center gap-1.5 text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer">
                {lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard'}
                <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <>
                <button type="button" onClick={onOpenRegister} className="inline-flex items-center gap-1.5 text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer">
                  {lang === 'bn' ? 'নতুন অ্যাকাউন্ট' : 'Get Started'}
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button type="button" onClick={onOpenLogin} className="inline-flex items-center gap-1.5 text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer">
                  {lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
                  <ArrowRight className="h-3 w-3" />
                </button>
              </>
            )}
            <a
              href="http://127.0.0.1:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400"
            >
              Swagger API
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Transparency Strip */}
      <div className="flex flex-col gap-3 pt-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">© {new Date().getFullYear()} AgriPulse DSS</span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono-num text-[10px] font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
            v2.0 · Soil + Hydro
          </span>
        </div>
        <span className="inline-flex items-start gap-1.5 sm:max-w-[62%] sm:text-right">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {lang === 'bn'
            ? 'পরামর্শ সিদ্ধান্তে সহায়ক, নিশ্চয়তা নয়। বাজারদর ও সিনথেটিক ML অনুমান স্থানীয় অবস্থার সাথে যাচাই করুন।'
            : 'Guidance supports farm decisions, not guarantees. Always verify modeled prices and agronomic advice locally.'}
        </span>
      </div>
    </div>
  </footer>
);
