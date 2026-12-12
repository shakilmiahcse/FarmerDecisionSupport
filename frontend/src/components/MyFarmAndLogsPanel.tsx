import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MapPin, Search, Settings2, ShieldCheck, Sprout, Wallet } from 'lucide-react';
import { formatBDT, SOIL_LABELS, tText, UNIT_LABELS } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import { PaginationControls } from './PaginationControls';
import { api } from '../services/api';
import type { DecisionLogItem, FarmPlot, FarmProfileResponse, Lang, UserPublic } from '../types/api';

interface Props {
  lang: Lang;
  user: UserPublic;
  profile: FarmProfileResponse;
  logs: DecisionLogItem[];
  totalSavedBdt: number;
  onEditProfile: () => void;
}

export const MyFarmAndLogsPanel: React.FC<Props> = ({
  lang,
  user,
  profile,
  logs,
  totalSavedBdt,
  onEditProfile,
}) => {
  const currency = useCurrency();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  useEffect(() => {
    let active = true;
    api.getFarmPlots()
      .then((items) => active && setPlots(items))
      .catch(() => active && setPlots([]));
    return () => { active = false; };
  }, [profile.updated_at]);
  const decisionTypes = useMemo(
    () => [...new Set(logs.map((log) => log.decision_type))].sort(),
    [logs],
  );
  const filteredLogs = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return [...logs]
      .filter((log) => {
        const matchesSearch =
          !search ||
          `${log.title_en} ${log.title_bn} ${log.decision_type} ${log.notes} ${log.crop_id ?? ''}`
            .toLocaleLowerCase()
            .includes(search);
        return matchesSearch && (typeFilter === 'all' || log.decision_type === typeFilter);
      })
      .sort((a, b) => {
        const dateOrder = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return dateOrder || b.id - a.id;
      });
  }, [logs, query, typeFilter]);
  const visibleLogs = filteredLogs.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [pageSize, query, typeFilter]);

  return (
    <div className="space-y-6">
      {/* Saved Farm Profile Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              {lang === 'bn' ? 'সংরক্ষিত খামার প্রোফাইল (SQLite)' : 'PERSISTENT FARM PROFILE'}
            </div>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900">{profile.farm_name}</h2>
            <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-700" />
              {profile.location_name} ({profile.home_lat.toFixed(3)}°, {profile.home_lon.toFixed(3)}°) ·{' '}
              {user.identifier}
            </p>
          </div>
          <button
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
          >
            <Settings2 className="h-4 w-4" />
            {lang === 'bn' ? 'খামারের তথ্য আপডেট করুন' : 'Edit My Farm Info'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'জমির মাপ' : 'Plot Size'}</div>
            <div className="mt-1 text-base font-extrabold text-slate-900">
              {profile.land_area} {tText(UNIT_LABELS[profile.area_unit], lang)}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'মাটির ধরন' : 'Soil & pH'}</div>
            <div className="mt-1 text-base font-extrabold text-slate-900">
              {SOIL_LABELS[profile.soil_type]
                ? tText(SOIL_LABELS[profile.soil_type], lang)
                : profile.soil_type}
            </div>
            <div className="text-[11px] text-slate-500">pH {profile.soil_ph} · N {profile.soil_n}</div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Wallet className="h-3 w-3" />
              {lang === 'bn' ? 'বাজেট ও হাজিরা' : 'Budget & Wage'}
            </div>
            <div className="mt-1 text-base font-extrabold text-slate-900">
              {formatBDT(profile.budget_bdt, lang, currency.code, currency.perBdt)}
            </div>
            <div className="text-[11px] text-slate-500">
              {lang === 'bn'
                ? `লেবার ${formatBDT(profile.labor_wage_bdt, lang, currency.code, currency.perBdt)}/দিন`
                : `Labor ${formatBDT(profile.labor_wage_bdt, lang, currency.code, currency.perBdt)}/day`}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-3.5">
            <div className="text-[11px] text-emerald-800 flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              {lang === 'bn' ? 'মোট সংরক্ষিত লাভ' : 'Tracked Savings'}
            </div>
            <div className="mt-1 text-base font-extrabold text-emerald-800">
              {formatBDT(totalSavedBdt, lang, currency.code, currency.perBdt)}
            </div>
            <div className="text-[11px] text-emerald-700">
              {profile.has_cold_storage
                ? lang === 'bn'
                  ? 'কোল্ড স্টোরেজ: আছে'
                  : 'Cold Storage: Yes'
                : lang === 'bn'
                ? 'কোল্ড স্টোরেজ: নেই'
                : 'Cold Storage: No'}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              {lang === 'bn' ? 'জমির ধরনভিত্তিক কনফিগারেশন' : 'Land Section Configuration'}
            </div>
            <h3 className="mt-1 text-base font-extrabold text-slate-900">
              {lang === 'bn' ? 'প্রতিটি অংশের ধরন ও বাকি জমি' : 'Type and remaining area for each field'}
            </h3>
          </div>
          <button
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-white"
          >
            <Settings2 className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'কনফিগার করুন' : 'Configure'}
          </button>
        </div>

        {plots.flatMap((plot) => plot.sections ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            {lang === 'bn'
              ? 'এখনও আলাদা জমির অংশ যোগ করা হয়নি। “কনফিগার করুন” থেকে জমির ধরন ও নাম দিন।'
              : 'No named sections yet. Use Configure to add each field type and area.'}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {plots.flatMap((plot) => (plot.sections ?? []).map((section) => (
              <div key={section.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                      <Sprout className="h-4 w-4 text-emerald-700" />
                      {section.name}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {section.terrain_type === 'low'
                        ? (lang === 'bn' ? 'নিচু জমি' : 'Low land')
                        : section.terrain_type === 'high'
                        ? (lang === 'bn' ? 'উঁচু জমি' : 'High land')
                        : section.terrain_type === 'haor'
                        ? (lang === 'bn' ? 'হাওর' : 'Haor')
                        : (lang === 'bn' ? 'মাঝারি/সমতল জমি' : 'Plain / medium land')}
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800">
                    {section.remaining_area.toFixed(2)} / {section.area.toFixed(2)} {tText(UNIT_LABELS[section.area_unit], lang)}
                  </span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-600" style={{ width: `${section.utilization_pct}%` }} />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
                  <span>{lang === 'bn' ? 'চাষ শুরু' : 'In use'} {section.used_area.toFixed(2)}</span>
                  <span>{section.utilization_pct}%</span>
                </div>
              </div>
            )))}
          </div>
        )}
      </div>

      {/* Complete Activity & Decision Log */}
      <div className="data-panel-enter rounded-3xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 p-6 pb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <h3 className="text-base font-extrabold text-slate-900">
              {lang === 'bn' ? 'খামারের সম্পূর্ণ অ্যাক্টিভিটি ও সিদ্ধান্ত লগ' : 'Farm Activity & Follow-Up Log'}
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {filteredLogs.length} / {logs.length} {lang === 'bn' ? 'টি রেকর্ড' : 'records'}
          </span>
        </div>

        <div className="grid gap-2 border-y border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={lang === 'bn' ? 'সিদ্ধান্ত বা নোট খুঁজুন...' : 'Search decisions or notes...'}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            aria-label={lang === 'bn' ? 'সিদ্ধান্তের ধরন' : 'Decision type'}
          >
            <option value="all">{lang === 'bn' ? 'সব ধরনের সিদ্ধান্ত' : 'All decision types'}</option>
            {decisionTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>

        <div className="divide-y divide-slate-100 px-6">
          {visibleLogs.map((log) => (
            <div key={log.id} className="data-item-enter py-3 flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                    {log.decision_type}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {lang === 'bn' ? log.title_bn : log.title_en}
                  </span>
                </div>
                {log.notes && <p className="text-xs text-slate-500">{log.notes}</p>}
              </div>
              <div className="text-right">
                {log.estimated_impact_bdt > 0 && (
                  <div className="text-xs font-extrabold text-emerald-700">
                    +{formatBDT(log.estimated_impact_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                )}
                <div className="text-[10px] text-slate-400">
                  {new Date(log.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
          {visibleLogs.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">
              {lang === 'bn' ? 'কোনো অ্যাক্টিভিটি পাওয়া যায়নি।' : 'No activity matches this search or filter.'}
            </div>
          )}
        </div>
        <PaginationControls
          lang={lang}
          page={page}
          pageSize={pageSize}
          totalItems={filteredLogs.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
};
