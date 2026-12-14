import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Beaker,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  CloudRain,
  Database,
  ExternalLink,
  Layers,
  ShieldCheck,
  Sprout,
  Wifi,
} from './Icons';
import { Reveal } from './Reveal';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  isAuthenticated: boolean;
  onBackHome: () => void;
  onOpenStory: () => void;
  onOpenModelCard: () => void;
  onOpenRegister: () => void;
  onOpenDashboard: () => void;
}

interface DocSection {
  id: string;
  icon: React.FC<{ className?: string }>;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  bulletsBn: string[];
  bulletsEn: string[];
}

const DOC_SECTIONS: DocSection[] = [
  {
    id: 'doc-quickstart',
    icon: Sprout,
    titleBn: '১. দ্রুত শুরু করার গাইড',
    titleEn: '1. Quick Start Guide',
    summaryBn: 'মাত্র ২ মিনিটে খামার অ্যাকাউন্ট তৈরি করে আপনার জমি বা হাইড্রোপনিক সিস্টেমের জন্য প্রতিদিনকার সিদ্ধান্ত পান।',
    summaryEn: 'Set up your farm workspace in two minutes to unlock tailored irrigation, crop planning, and hydroponics tracking.',
    bulletsBn: [
      'হোম পেজের ১-ক্লিক লাইভ ডেমো দিয়ে পাসওয়ার্ড ছাড়াই বগুড়া (বাংলাদেশ) বা আইওয়া (USA) খামার ঘুরে দেখুন।',
      'নিজের খামার খুললে GPS লোকেশন, মাটির ধরন, বাজেট ও আঞ্চলিক বিঘার মাপ একবার সংরক্ষণ করুন।',
      'প্রতিদিন সকালে ‘আজকের কাজ’ পাতায় গিয়ে সেচ সিদ্ধান্ত ও ফসলের পরিচর্যা চেকলিস্ট দেখুন।',
    ],
    bulletsEn: [
      'Use 1-Click Live Demo (Bogura, BD or Iowa, USA) to inspect the live workspace without creating credentials.',
      'Save your GPS location, soil texture, budget, and regional land unit once during onboarding.',
      'Check Today’s Overview daily for the instant irrigation verdict and stage-by-stage care tasks.',
    ],
  },
  {
    id: 'doc-land-units',
    icon: Layers,
    titleBn: '২. জমি, সেকশন ও আঞ্চলিক বিঘার হিসাব',
    titleEn: '2. Plots, Field Sections & Regional Bigha Units',
    summaryBn: 'বাংলাদেশের বিভিন্ন জেলায় বিঘার মাপ আলাদা—তাই AgriPulse অঞ্চলভেদে সঠিক রূপান্তর নীতি ব্যবহার করে।',
    summaryEn: 'Because Bigha sizes vary regionally, AgriPulse models explicit presets and never forces an ambiguous global constant.',
    bulletsBn: [
      'নতুন খামারের ডিফল্ট: বাংলাদেশের প্রচলিত ৩৩ শতাংশ বিঘা (১,৩৩৫.৪৬ বর্গমিটার)। পাশাপাশি ৩৩.০৬ শতাংশ, ৫০ শতাংশ, ২০ কাঠা বা কাস্টম বর্গমিটার বেছে নেওয়া যায়।',
      '‘আমার জমি ও হিসাব’ পাতা থেকে একাধিক প্লট ও প্রতিটি প্লটের নিচু, মাঝারি, উঁচু বা হাওর অংশ আলাদাভাবে কনফিগার করা যায়।',
      'একবার সেকশন কনফিগার করলে নতুন ফসল বরাদ্দের সময় জমির ধরন ও মাটির তথ্য স্বয়ংক্রিয়ভাবে যুক্ত হয়—দ্বিতীয়বার দিতে হয় না।',
    ],
    bulletsEn: [
      'New farms default to standard 33-decimal Bigha (1,335.46 m²), with presets for legacy 33.06 decimal, 50 decimal, 20 katha, or custom m².',
      'Configure multiple plots and named field sections (high, plain, low, haor) directly under Land Config & Logs.',
      'Allocating a crop to a section automatically inherits its configured terrain and soil metadata.',
    ],
  },
  {
    id: 'doc-irrigation-iot',
    icon: CloudRain,
    titleBn: '৩. স্মার্ট সেচ (>৮০% নীতি) ও IoT মাটির সেন্সর',
    titleEn: '3. Smart Irrigation (>80% Rule) & Soil IoT Probes',
    summaryBn: 'শুধুমাত্র নিশ্চিত বৃষ্টির আগেই সেচ বিরতি দেওয়া হয়—যাতে ফসল শুকিয়ে না যায় আবার জ্বালানিও না অপচয় হয়।',
    summaryEn: 'Pre-rain holds only activate above an 80% rainfall probability threshold, fused with fresh calibrated soil probe telemetry.',
    bulletsBn: [
      '৭২ ঘণ্টার Open-Meteo পূর্বাভাস থেকে বৃষ্টি, বাতাস, তাপমাত্রা, ET₀ এবং স্প্রে-উইন্ডো বিশ্লেষণ করা হয়।',
      'প্রতিটি সক্রিয় ফসলের জন্য আলাদা API-key (X-Sensor-Key) সুরক্ষিত HTTPS মাটির আর্দ্রতা প্রোব যুক্ত করা যায়।',
      'শুষ্ক ও আর্দ্র মাটির ক্যালিব্রেশন সেট করলে ০–১০০ সূচকে মান রূপান্তর হয়; ৩০ মিনিটের পুরোনো রিডিং স্বয়ংক্রিয়ভাবে stale হিসেবে চিহ্নিত হয়।',
    ],
    bulletsEn: [
      'Pulls 72-hour Open-Meteo forecasts for rain probability, wind speed, ET₀, spray windows, and pest-weather alerts.',
      'Register crop-scoped soil probes with one-time hashed X-Sensor-Key credentials for HTTPS JSON ingestion.',
      'Dry/field-capacity calibration maps raw device readings to a 0–100 index; readings older than 30 minutes are flagged stale.',
    ],
  },
  {
    id: 'doc-hydroponics',
    icon: Beaker,
    titleBn: '৪. হাইড্রোপনিক খামার ও ইউনিট লাভ বিশ্লেষণ',
    titleEn: '4. Hydroponics Operations & Unit Economics',
    summaryBn: 'হাইড্রোপনিক চাষের জন্য সম্পূর্ণ আলাদা ডেটা মডেল—মাটির NPK বা আর্দ্রতা ফিল্ডে জোর করে বসানো হয়নি।',
    summaryEn: 'A dedicated production-method-aware schema built specifically for NFT, DWC, substrate, and controlled-environment bays.',
    bulletsBn: [
      'NFT, DWC, সাবস্ট্রেট, অ্যারোপনিক ও অ্যাকুয়াপনিক সিস্টেম, গ্রো-জোন, চ্যানেল/বেড এবং রিজার্ভার ট্যাংকের ধারণক্ষমতা সংরক্ষণ।',
      'পানির pH, EC, Dissolved Oxygen (DO), পানির ও রুট-জোন তাপমাত্রা পর্যবেক্ষণ এবং সীমার বাইরে গেলেই স্বয়ংক্রিয় সতর্কতা।',
      'সংস্করণযুক্ত নিউট্রিয়েন্ট রেসিপি, ডোজিং/রিফিল লগ, হার্ভেস্ট গ্রেডিং (A/B/Reject) এবং প্রতি গাছ, প্রতি চ্যানেল, প্রতি বর্গমিটার ও প্রতি সাইকেলে নিট লাভ।',
    ],
    bulletsEn: [
      'Models NFT, DWC, substrate, aeroponic, and aquaponic systems, reservoirs, channels/beds, and plant-site capacity.',
      'Tracks pH, EC, Dissolved Oxygen, water/root-zone temperature, sensor calibration, and automated out-of-range alerts.',
      'Versioned nutrient recipes, dosing logs, graded harvest batches, and exact profit per plant, channel, m², and crop cycle.',
    ],
  },
  {
    id: 'doc-ml-transparency',
    icon: BrainCircuit,
    titleBn: '৫. মেশিন লার্নিং, বাজার ঝুঁকি ও বৈজ্ঞানিক স্বচ্ছতা',
    titleEn: '5. Machine Learning, Market Risk & Data Limitations',
    summaryBn: 'AgriPulse DSS কোনো কাল্পনিক নিশ্চয়তা দেয় না—সিনথেটিক বেঞ্চমার্ক ও সীমাবদ্ধতা সম্পূর্ণ স্বচ্ছভাবে প্রকাশ করে।',
    summaryEn: 'All local scikit-learn models expose reproducible synthetic benchmarks and explicit caveats via the interactive Model Card.',
    bulletsBn: [
      'Yield Regressor (R² 0.939) ও Cobweb Harvest-Price Model (R² 0.914) এবং ১০৪-ফসলের Suitability Classifier সিনথেটিক হোল্ডআউট ডেটায় মূল্যায়িত।',
      'বাজারদর ও আঞ্চলিক চাষের চাপ ক্যাটালগ-ভিত্তিক সিনারিও—লাইভ বাজার ফিড নয়; চূড়ান্ত সিদ্ধান্তে স্থানীয় বাজার ও কৃষি অফিসারের পরামর্শ নিন।',
      'জৈব, রাসায়নিক ও সমন্বিত সারের তুলনায় আপনার এলাকার প্রকৃত লেবার হাজিরা বিবেচনা করা হয়।',
    ],
    bulletsEn: [
      'Yield Regressor (R² 0.939), Cobweb Price Model (R² 0.914), and 104-crop classifier are evaluated on synthetic holdout sets.',
      'Market prices and regional planting pressure are illustrative catalog scenarios—always verify locally before investing.',
      'Fertilizer strategy comparisons dynamically adjust for your local daily labor wage.',
    ],
  },
  {
    id: 'doc-architecture-api',
    icon: Database,
    titleBn: '৬. ডেটাবেস ইন্টিগ্রিটি, API ও ডেভেলপার তথ্য',
    titleEn: '6. Database Integrity, REST & IoT APIs',
    summaryBn: 'SQLite WAL মোড, ভার্সনড মাইগ্রেশন (v1–v4), DB-লেভেল ownership trigger এবং FastAPI OpenAPI ডকুমেন্টেশন।',
    summaryEn: 'Built on SQLite WAL with transactional versioned migrations (v1–v4), ownership triggers, and strict Pydantic v2 contracts.',
    bulletsBn: [
      'প্রতিটি সংযোগে PRAGMA foreign_keys = ON, WAL জার্নালিং এবং একই ব্যবহারকারীর মালিকানা নিশ্চিতকারী DB ট্রিগার সক্রিয়।',
      'পুরোনো completed_tasks_json নর্মালাইজড active_crop_tasks টেবিলে মাইগ্রেট করা হয়েছে এবং UTC ISO-8601 সময় নীতি মেনে চলে।',
      'লোকাল ব্যাকএন্ড চালু থাকলে http://127.0.0.1:8000/docs-এ সব REST ও IoT এন্ডপয়েন্ট ইন্টারঅ্যাক্টিভভাবে পরীক্ষা করা যাবে।',
    ],
    bulletsEn: [
      'Enforces PRAGMA foreign_keys = ON, WAL concurrency, and database triggers blocking cross-user or cross-plot links.',
      'Normalizes legacy task JSON into active_crop_tasks with composite query indexes and strict UTC timestamp validation.',
      'Explore all Soil, Plot, IoT, and Hydroponics endpoints interactively at http://127.0.0.1:8000/docs.',
    ],
  },
];

export const DocsGuidePage: React.FC<Props> = ({
  lang,
  isAuthenticated,
  onBackHome,
  onOpenStory,
  onOpenModelCard,
  onOpenRegister,
  onOpenDashboard,
}) => (
  <div className="pb-16 sm:pb-20">
    {/* Full-Width Docs Header Band */}
    <section className="relative w-full overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-emerald-50/35 to-white transition-colors dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
      <div className="saas-grid-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Back to Home'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenModelCard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <BrainCircuit className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'ML মডেল কার্ড' : 'ML Model Card'}
            </button>
            <a
              href="http://127.0.0.1:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Swagger API
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-6 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
            <BookOpen className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'সম্পূর্ণ ডকুমেন্টেশন ও ব্যবহার নির্দেশিকা' : 'DOCUMENTATION & TECHNICAL GUIDE'}
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {lang === 'bn'
              ? 'AgriPulse DSS — বিস্তারিত গাইড, নিয়ম ও প্রযুক্তিগত বিবরণ'
              : 'AgriPulse DSS — Complete User & Engineering Documentation'}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            {lang === 'bn'
              ? 'হোম পেজকে পরিষ্কার ও ভিজ্যুয়াল রেখে সব বিস্তারিত নিয়ম, আঞ্চলিক একক, IoT সেন্সর সেটআপ, হাইড্রোপনিক ও API বিবরণ এখানে সাজিয়ে রাখা হয়েছে।'
              : 'Everything in depth—regional land units, >80% rain-hold logic, IoT sensor calibration, hydroponic operations, ML caveats, and REST APIs.'}
          </p>
        </div>
      </div>
    </section>

    {/* 2-Column Docs Layout: Sticky TOC + Readable Sections */}
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12">
      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="sticky top-24 space-y-2 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="px-2 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {lang === 'bn' ? 'সূচিপত্র' : 'On This Page'}
            </div>
            {DOC_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              return (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 transition dark:text-slate-300 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300"
                >
                  <Icon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">{lang === 'bn' ? sec.titleBn : sec.titleEn}</span>
                </a>
              );
            })}
            <div className="border-t border-slate-200/80 pt-3 mt-2 dark:border-slate-800">
              <button
                type="button"
                onClick={onOpenStory}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'গল্পে গল্পে পড়ুন' : 'Read Farmer Story'}
              </button>
            </div>
          </div>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          {DOC_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <Reveal key={sec.id}>
              <article
                id={sec.id}
                className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                      {lang === 'bn' ? sec.titleBn : sec.titleEn}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                      {lang === 'bn' ? sec.summaryBn : sec.summaryEn}
                    </p>
                  </div>
                </div>

                <ul className="space-y-2.5 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300 sm:text-sm">
                  {(lang === 'bn' ? sec.bulletsBn : sec.bulletsEn).map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
              </Reveal>
            );
          })}

          {/* IoT Quick Sample Payload Card */}
          <div className="rounded-2xl border border-sky-200/80 bg-sky-50/50 p-6 space-y-3 dark:border-sky-900/60 dark:bg-sky-950/30">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <Wifi className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              {lang === 'bn' ? 'IoT সেন্সর পেলোড উদাহরণ (Soil & Hydroponics)' : 'Sample IoT HTTPS Ingestion Payloads'}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-3.5 font-mono-num text-[11px] text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
{`POST /api/v1/iot/soil-sensors/{uid}/readings
X-Sensor-Key: <device-key>

{
  "moisture_pct": 54.2,
  "soil_temp_c": 22.8,
  "measured_at": "2026-12-14T05:00:00Z"
}`}
              </pre>
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-3.5 font-mono-num text-[11px] text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
{`POST /api/v1/iot/hydro-sensors/{uid}/readings
X-Sensor-Key: <device-key>

{
  "ph": 5.9,
  "ec_ms_cm": 1.4,
  "dissolved_oxygen_mg_l": 7.5,
  "water_temp_c": 21.0
}`}
              </pre>
            </div>
          </div>

          {/* Bottom Docs CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/40">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'হাতে-কলমে ব্যবহার করে দেখতে চান?' : 'Ready to try AgriPulse DSS hands-on?'}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {lang === 'bn'
                    ? 'ড্যাশবোর্ডে প্রবেশ করে মাটি ও হাইড্রোপনিক মডিউল পরীক্ষা করুন।'
                    : 'Open the workspace to test soil plots, irrigation advisories, and hydroponics.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={isAuthenticated ? onOpenDashboard : onOpenRegister}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              {isAuthenticated
                ? lang === 'bn' ? 'ড্যাশবোর্ডে যান' : 'Open Dashboard'
                : lang === 'bn' ? 'ফ্রি খামার খুলুন' : 'Create Free Account'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
);
