import React from 'react';
import { ArrowRight, BarChart3, CloudRain, Globe, MapPin, ShieldCheck, Sprout } from 'lucide-react';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  isAuthenticated: boolean;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenDashboard: () => void;
  onOpenModelCard: () => void;
}

export const PublicFooter: React.FC<Props> = ({
  lang,
  isAuthenticated,
  onOpenLogin,
  onOpenRegister,
  onOpenDashboard,
  onOpenModelCard,
}) => (
  <footer className="public-footer relative mt-10 overflow-hidden text-stone-100">
    <div className="footer-topline absolute inset-x-0 top-0 h-px" />
    <div className="footer-field-art pointer-events-none absolute right-0 top-0 h-40 w-[min(42vw,420px)]" aria-hidden="true">
      <svg viewBox="0 0 360 150" className="h-full w-full" fill="none">
        <path className="footer-contour" d="M75 26c74 34 140 37 258 5M35 55c89 35 169 39 302 4M8 88c104 36 201 43 340 9M-7 121c106 30 225 37 369 7" />
        <g className="footer-rice-stalk" stroke="#D8C16F" strokeLinecap="round" strokeLinejoin="round">
          <path d="M278 151c-9-43-5-79 18-118" strokeWidth="2.5" />
          <path d="m295 49-13-11m17 4 2-17m3 17 14-10m-27 30-16-8m22 3 8-15m-25 34-15-6m23 2 9-14" strokeWidth="2" />
          <path d="M299 29c-5-6-4-12 0-17 6 4 7 10 0 17Zm16 1c-1-8 3-13 9-15 3 7 0 13-9 15Zm-32 10c-7-3-9-9-7-15 7 1 11 7 7 15Zm26 4c1-8 6-12 13-12 1 8-4 13-13 12Zm-34 12c-7-2-10-8-8-14 8 1 12 6 8 14Zm27 4c2-7 8-10 15-8 0 8-7 12-15 8Z" fill="#D8C16F" strokeWidth="1.2" />
        </g>
      </svg>
    </div>

    <div className="public-footer-content relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="grid gap-9 border-b border-white/10 pb-8 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5">
          <a
            href="#public-home"
            aria-label={lang === 'bn' ? 'AgriPulse DSS হোমে যান' : 'Go to AgriPulse DSS home'}
            className="inline-flex items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
          >
            <span className="footer-brand-mark flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#D8C16F]">
              <Sprout className="h-5 w-5" />
            </span>
            <span>
              <strong className="block text-base font-extrabold tracking-tight text-white">AgriPulse DSS</strong>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200/75">
                {lang === 'bn' ? 'প্রিসিশন ফার্ম ইন্টেলিজেন্স' : 'PRECISION FARM INTELLIGENCE'}
              </span>
            </span>
          </a>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-300">
            {lang === 'bn'
              ? 'স্থানীয় মাটি, আবহাওয়া ও বাজারের তথ্য একসঙ্গে এনে কৃষকের প্রতিটি সিদ্ধান্তে ব্যবহারিক সহায়তা।'
              : 'Practical field decisions, informed by local soil, weather and market signals.'}
          </p>
          <div className="footer-status mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/5 px-3 py-1.5 text-[11px] font-semibold text-emerald-100/85">
            <span className="footer-status-dot h-1.5 w-1.5 rounded-full bg-emerald-300" />
            {lang === 'bn' ? 'ডেটা-ভিত্তিক কৃষি সিদ্ধান্ত' : 'Evidence-led farm decisions'}
          </div>
        </div>

        <nav className="md:col-span-3" aria-label={lang === 'bn' ? 'দ্রুত লিংক' : 'Quick links'}>
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
            {lang === 'bn' ? 'শুরু করুন' : 'Get started'}
          </h2>
          <div className="mt-3 space-y-1">
            {isAuthenticated ? (
              <button type="button" onClick={onOpenDashboard} className="footer-link">
                {lang === 'bn' ? 'ড্যাশবোর্ডে ফিরুন' : 'Return to dashboard'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <>
                <button type="button" onClick={onOpenRegister} className="footer-link">
                  {lang === 'bn' ? 'খামার প্রোফাইল তৈরি' : 'Create a farm profile'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={onOpenLogin} className="footer-link">
                  {lang === 'bn' ? 'অ্যাকাউন্টে লগইন' : 'Sign in to your account'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button type="button" onClick={onOpenModelCard} className="footer-link">
              {lang === 'bn' ? 'মডেল ও ডেটা সম্পর্কে' : 'Models & methodology'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </nav>

        <div className="md:col-span-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
            {lang === 'bn' ? 'এক নজরে প্ল্যাটফর্ম' : 'Platform at a glance'}
          </h2>
          <ul className="mt-3 grid gap-2 text-xs text-stone-300 sm:grid-cols-2 md:grid-cols-1">
            <li className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-emerald-300" />
              {lang === 'bn' ? 'অঞ্চলভিত্তিক পরামর্শ' : 'Region-aware guidance'}
            </li>
            <li className="flex items-center gap-2">
              <CloudRain className="h-3.5 w-3.5 text-sky-300" />
              {lang === 'bn' ? 'আবহাওয়া ও সেচ সংকেত' : 'Weather & irrigation signals'}
            </li>
            <li className="flex items-center gap-2">
              <BarChart3 className="h-3.5 w-3.5 text-amber-200" />
              {lang === 'bn' ? 'ফসল ও বাজার বিশ্লেষণ' : 'Crop & market analysis'}
            </li>
            <li className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-emerald-300" />
              {lang === 'bn' ? 'বহু-অঞ্চলের ডেমো' : 'Multi-region demos'}
            </li>
          </ul>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-5 text-[11px] text-stone-400 sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} AgriPulse DSS</span>
        <span className="inline-flex items-start gap-1.5 leading-relaxed sm:max-w-[66%] sm:text-right">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300/70" />
          {lang === 'bn'
            ? 'পরামর্শ সিদ্ধান্তে সহায়ক, নিশ্চয়তা নয়। বাজারদর ও মুদ্রা রূপান্তর আনুমানিক—স্থানীয় তথ্য যাচাই করুন।'
            : 'Guidance supports decisions, not guarantees. Market prices and currency conversions are indicative; verify local conditions.'}
        </span>
      </div>
    </div>
  </footer>
);
