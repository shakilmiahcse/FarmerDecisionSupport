import React from 'react';
import { ArrowRight, Beaker, CloudRain, Globe, ShieldCheck, Sprout } from 'lucide-react';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  isAuthenticated: boolean;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenDashboard: () => void;
  onOpenModelCard: () => void;
  onOpenStory: () => void;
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
  onOpenHome,
}) => (
  <footer className="border-t border-slate-200 bg-white text-slate-600 transition-colors dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
    <div className="public-footer-content mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="grid gap-10 border-b border-slate-200/80 pb-10 dark:border-slate-800 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <button type="button" onClick={onOpenHome} className="inline-flex items-center gap-2.5 text-left cursor-pointer">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs dark:bg-emerald-600">
              <Sprout className="h-5 w-5" />
            </span>
            <div>
              <strong className="block text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                AgriPulse DSS
              </strong>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'প্রিসিশন কৃষি ও হাইড্রোপনিক প্ল্যাটফর্ম' : 'Precision Agronomy & Hydroponics Platform'}
              </span>
            </div>
          </button>
          <p className="max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {lang === 'bn'
              ? 'মাটি ও হাইড্রোপনিক খামারের জন্য লাইভ আবহাওয়া, IoT সেন্সর, ML বিশ্লেষণ ও ইউনিট লাভ ট্র্যাকিং।'
              : 'Evidence-led decision support for open-field soil farms and controlled-environment hydroponics.'}
          </p>
        </div>

        <nav className="space-y-3 md:col-span-3" aria-label="Quick links">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            {lang === 'bn' ? 'দ্রুত লিংক' : 'Quick Links'}
          </h3>
          <div className="flex flex-col items-start gap-2 text-sm">
            {isAuthenticated ? (
              <button type="button" onClick={onOpenDashboard} className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer">
                {lang === 'bn' ? 'ড্যাশবোর্ডে ফিরুন' : 'Open Workspace'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <>
                <button type="button" onClick={onOpenRegister} className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer">
                  {lang === 'bn' ? 'খামার অ্যাকাউন্ট তৈরি' : 'Create Farm Account'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={onOpenLogin} className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer">
                  {lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button type="button" onClick={onOpenStory} className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer">
              {lang === 'bn' ? 'কৃষকের গল্প (কেন AgriPulse?)' : 'Farmer Story (Why AgriPulse?)'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={onOpenModelCard} className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer">
              {lang === 'bn' ? 'ML মডেল কার্ড ও বেঞ্চমার্ক' : 'ML Model Card'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </nav>

        <div className="space-y-3 md:col-span-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            {lang === 'bn' ? 'মূল মডিউল' : 'Core Modules'}
          </h3>
          <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
            <li className="flex items-center gap-2">
              <CloudRain className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              {lang === 'bn' ? 'স্মার্ট সেচ ও IoT মাটির সেন্সর' : 'Smart Irrigation & Calibrated Soil Probes'}
            </li>
            <li className="flex items-center gap-2">
              <Beaker className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              {lang === 'bn' ? 'হাইড্রোপনিক (NFT/DWC/সাবস্ট্রেট) ও লাভ' : 'Hydroponics (NFT/DWC/Substrate) & Unit Economics'}
            </li>
            <li className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {lang === 'bn' ? 'বহু-অঞ্চল, আঞ্চলিক বিঘা ও দ্বিভাষিক UI' : 'Multi-Region Demos, Regional Bigha & Bilingual UI'}
            </li>
          </ul>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} AgriPulse DSS</span>
        <span className="inline-flex items-start gap-1.5 sm:max-w-[65%] sm:text-right">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {lang === 'bn'
            ? 'পরামর্শ সিদ্ধান্তে সহায়ক, নিশ্চয়তা নয়। বাজারদর ও সিনথেটিক ML অনুমান স্থানীয় অবস্থার সাথে যাচাই করুন।'
            : 'Guidance supports farm decisions, not guarantees. Always verify modeled prices and agronomic recommendations locally.'}
        </span>
      </div>
    </div>
  </footer>
);
