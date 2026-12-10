import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  CloudRain,
  FastForward,
  Sprout,
} from 'lucide-react';
import { formatBDT, tText } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import type { ActiveCropFollowUp, CareTaskItem, Lang } from '../types/api';

interface Props {
  followup: ActiveCropFollowUp | null;
  lang: Lang;
  busy: boolean;
  onToggleTask: (task: CareTaskItem) => void;
  onAdvanceDays: () => void;
  onGoToAdvisor: () => void;
}

export const ActiveCropFollowUpPanel: React.FC<Props> = ({
  followup,
  lang,
  busy,
  onToggleTask,
  onAdvanceDays,
  onGoToAdvisor,
}) => {
  const currency = useCurrency();
  if (!followup) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center space-y-4 shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Sprout className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">
          {lang === 'bn' ? 'এখনও কোনো ফসল ট্র্যাক করা হয়নি' : 'No Active Crop Being Tracked Yet'}
        </h2>
        <p className="mx-auto max-w-md text-sm text-slate-600">
          {lang === 'bn'
            ? '“ফসল নির্বাচন” পেজ থেকে আপনার পছন্দের ফসল (যেমন টমেটো বা সরিষা) চাষ শুরু করলে এখানে রোপণ থেকে হার্ভেস্ট পর্যন্ত ধাপে ধাপে ফলো-আপ পরিচর্যা পাবেন।'
            : 'Start growing a recommended crop from the Crop Advisor to unlock stage-by-stage care follow-ups, fertilizer split schedules, and harvest alerts.'}
        </p>
        <button
          onClick={onGoToAdvisor}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 cursor-pointer"
        >
          {lang === 'bn' ? 'ফসল নির্বাচন করুন' : 'Choose a Crop to Grow'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Clean Lifecycle Header Card */}
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              <Sprout className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'চলমান ফসল ফলো-আপ ট্র্যাকার' : 'ACTIVE CROP FOLLOW-UP TRACKER'}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {tText(followup.crop_name, lang)}
            </h2>
            <p className="text-xs text-slate-500 flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5" />
              {lang === 'bn'
                ? `রোপণ তারিখ: ${followup.sowing_date} · দিন ${followup.days_elapsed} / ${followup.total_duration_days}`
                : `Sown: ${followup.sowing_date} · Day ${followup.days_elapsed} of ${followup.total_duration_days}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={busy}
              onClick={onAdvanceDays}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-60"
            >
              <FastForward className="h-3.5 w-3.5 text-emerald-700" />
              {lang === 'bn' ? '+১৫ দিন পরের ধাপ দেখুন' : 'Preview +15 Days'}
            </button>
            <button
              onClick={onGoToAdvisor}
              className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900 transition cursor-pointer"
            >
              {lang === 'bn' ? 'অন্য ফসল শুরু করুন' : 'Switch Crop'}
            </button>
          </div>
        </div>

        {/* 5-Stage Progress Bar & Timeline */}
        <div className="space-y-3">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-emerald-800">
              {lang === 'bn' ? 'বর্তমান ধাপ: ' : 'Current Stage: '}
              {tText(followup.current_stage_name, lang)}
            </span>
            <span className="text-slate-600">{followup.progress_pct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-green-500 transition-all"
              style={{ width: `${Math.max(4, followup.progress_pct)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 pt-1">
            {followup.timeline.map((st) => (
              <div
                key={st.key}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  st.status === 'current'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold'
                    : st.status === 'completed'
                    ? 'border-emerald-200 bg-white text-emerald-700'
                    : 'border-slate-100 bg-slate-50/70 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono opacity-80">{st.day_range}</div>
                <div className="mt-0.5 leading-snug">{tText(st.name, lang)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Weather-Linked Follow-Up Banner */}
      <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex items-start gap-3">
        <CloudRain className="h-5 w-5 text-sky-700 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-sky-950 font-medium leading-relaxed">
          {tText(followup.weather_followup, lang)}
        </div>
      </div>

      {/* Stage Care & Profit-Maximizing Checklist */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
            {lang === 'bn' ? 'এই ধাপের করণীয় পরিচর্যা ও লাভ বাড়ানোর কৌশল' : 'STAGE FOLLOW-UP CARE & PROFIT CHECKLIST'}
          </div>
          <p className="mt-1 text-sm text-slate-600">{tText(followup.stage_goal, lang)}</p>
        </div>

        <div className="space-y-3">
          {followup.tasks.map((task) => (
            <button
              key={task.task_id}
              type="button"
              disabled={busy}
              onClick={() => onToggleTask(task)}
              className={`w-full rounded-2xl border-2 p-4 text-left transition flex items-start gap-3.5 cursor-pointer ${
                task.completed
                  ? 'border-emerald-300 bg-emerald-50/60'
                  : 'border-slate-200 bg-white hover:border-emerald-300'
              }`}
            >
              {task.completed ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <Circle className="h-5 w-5 text-slate-300 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4
                    className={`text-sm font-extrabold ${
                      task.completed ? 'text-emerald-900 line-through' : 'text-slate-900'
                    }`}
                  >
                    {tText(task.title, lang)}
                  </h4>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    +{formatBDT(task.impact_bdt, lang, currency.code, currency.perBdt)} {lang === 'bn' ? 'লাভ/সাশ্রয়' : 'value'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {tText(task.detail, lang)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
