import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  CloudRain,
  FastForward,
  MapPin,
  Pencil,
  Sprout,
  Archive,
} from 'lucide-react';
import { tText } from '../i18n/translations';
import type { ActiveCropFollowUp, CareTaskItem, Lang } from '../types/api';

interface Props {
  followups: ActiveCropFollowUp[];
  followup: ActiveCropFollowUp | null;
  lang: Lang;
  busy: boolean;
  onSelectCrop: (activeCropId: number) => void;
  onToggleTask: (activeCropId: number, task: CareTaskItem) => void;
  onAdvanceDays: (activeCropId: number) => void;
  onEditAllocation: (followup: ActiveCropFollowUp) => void;
  onArchiveCrop: (activeCropId: number) => void;
  onGoToAdvisor: () => void;
}

export const ActiveCropFollowUpPanel: React.FC<Props> = ({
  followups,
  followup,
  lang,
  busy,
  onSelectCrop,
  onToggleTask,
  onAdvanceDays,
  onEditAllocation,
  onArchiveCrop,
  onGoToAdvisor,
}) => {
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
      {followups.length > 1 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-slate-900">
              {lang === 'bn' ? 'আমার সব ফসলের ফলো-আপ' : 'Follow-up for every active crop'}
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
              {followups.length} {lang === 'bn' ? 'টি ফসল' : 'crops'}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {followups.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => onSelectCrop(item.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  item.id === followup.id
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-slate-200 bg-white hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-slate-900">{tText(item.crop_name, lang)}</span>
                  <span className="text-xs font-bold text-emerald-800">{item.progress_pct}%</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {item.plot_name} · {item.section_name} · {item.allocated_area} {item.area_unit}
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  {lang === 'bn' ? 'জমি ব্যবহৃত/অবশিষ্ট: ' : 'Plot used / remaining: '}
                  {item.plot_used_area.toFixed(2)} / {item.plot_remaining_area.toFixed(2)} {item.plot_area_unit}
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.max(3, item.progress_pct)}%` }} />
                </div>
                <div className="mt-2 text-xs text-slate-600">
                  {tText(item.current_stage_name, lang)}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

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
            <p className="text-xs font-semibold text-slate-600">
              <MapPin className="mr-1 inline h-3.5 w-3.5" />
              {followup.plot_name} · {followup.section_name} · {followup.allocated_area} {followup.area_unit}
              {' · '}
              {lang === 'bn'
                ? followup.terrain_type === 'high' ? 'উঁচু জমি' : followup.terrain_type === 'low' ? 'নিচু জমি' : followup.terrain_type === 'haor' ? 'হাওর' : 'সমতল জমি'
                : followup.terrain_type === 'high' ? 'High land' : followup.terrain_type === 'low' ? 'Low land' : followup.terrain_type === 'haor' ? 'Haor' : 'Plain land'}
            </p>
            <p className="text-xs font-semibold text-emerald-800">
              {lang === 'bn' ? 'জমির মোট/ব্যবহৃত/অবশিষ্ট: ' : 'Plot total / used / remaining: '}
              {followup.plot_area.toFixed(2)} / {followup.plot_used_area.toFixed(2)} / {followup.plot_remaining_area.toFixed(2)} {followup.plot_area_unit}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={busy}
              onClick={() => onAdvanceDays(followup.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-60"
            >
              <FastForward className="h-3.5 w-3.5 text-emerald-700" />
              {lang === 'bn' ? '+১৫ দিন পরের ধাপ দেখুন' : 'Preview +15 Days'}
            </button>
            <button
              onClick={onGoToAdvisor}
              className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900 transition cursor-pointer"
            >
              {lang === 'bn' ? 'আরেকটি ফসল যোগ করুন' : 'Add another crop'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onEditAllocation(followup)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'বরাদ্দ সম্পাদনা' : 'Edit allocation'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onArchiveCrop(followup.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              <Archive className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'হার্ভেস্ট/বন্ধ' : 'Harvest / archive'}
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
      <div className="rounded-2xl border border-emerald-200 bg-white p-4">
        <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-900">
          {lang === 'bn' ? 'এই ফসলের সেচ-পরামর্শ' : 'Irrigation advice for this crop'}
        </div>
        <div className="mt-1 text-sm font-bold text-slate-900">{tText(followup.irrigation.headline, lang)}</div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{tText(followup.irrigation.explanation, lang)}</p>
      </div>

      {/* Stage Care & Profit-Maximizing Checklist */}
      <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs space-y-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
            {lang === 'bn' ? 'এই ধাপের মাঠ-পর্যবেক্ষণ তালিকা' : 'STAGE FIELD-CHECK LIST'}
          </div>
          <p className="mt-1 text-sm text-slate-600">{tText(followup.stage_goal, lang)}</p>
          <p className="mt-1 text-xs text-amber-800">
            {lang === 'bn'
              ? 'এগুলো সাধারণ পর্যবেক্ষণ-স্মারক; মাটি পরীক্ষা ও স্থানীয় কৃষি নির্দেশনা ছাড়া সার বা বালাইনাশক প্রয়োগ করবেন না।'
              : 'These are general field-check reminders. Do not apply fertilizer or pesticides without soil-test or local extension guidance.'}
          </p>
        </div>

        <div className="space-y-3">
          {followup.tasks.map((task) => (
            <button
              key={task.task_id}
              type="button"
              disabled={busy}
              onClick={() => onToggleTask(followup.id, task)}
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
                  {task.impact_bdt > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      {lang === 'bn' ? 'সম্ভাব্য প্রভাব' : 'Potential impact'}
                    </span>
                  )}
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
