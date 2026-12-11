import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Search, ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { tText } from '../i18n/translations';
import { formatBDT } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import { PaginationControls } from './PaginationControls';
import type { Lang, MarketRadarResponse } from '../types/api';

interface Props {
  data: MarketRadarResponse | null;
  loading: boolean;
  lang: Lang;
  onSimulateAlternative: (cropId: string) => void;
}

export const MarketOversupplyPanel: React.FC<Props> = ({
  data,
  loading,
  lang,
  onSimulateAlternative,
}) => {
  const currency = useCurrency();
  const [query, setQuery] = useState('');
  const [signalFilter, setSignalFilter] = useState<'all' | 'risk' | 'opportunity' | 'stable'>('all');
  const [sortMode, setSortMode] = useState<'pressure' | 'price-drop' | 'sowing'>('pressure');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredSignals = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return [...(data?.signals ?? [])]
      .filter((signal) => {
        const matchesSearch =
          !search ||
          `${signal.name.en} ${signal.name.bn} ${signal.crop_id} ${signal.category}`
            .toLocaleLowerCase()
            .includes(search);
        const isRisk = signal.oversupply_risk === 'HIGH' || signal.oversupply_risk === 'CRITICAL';
        const isOpportunity = signal.action_badge === 'UNDER_PLANTED_OPPORTUNITY';
        const isStable = signal.action_badge === 'BALANCED_STABLE';
        const matchesFilter =
          signalFilter === 'all' ||
          (signalFilter === 'risk' && isRisk) ||
          (signalFilter === 'opportunity' && isOpportunity) ||
          (signalFilter === 'stable' && isStable);
        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        if (sortMode === 'price-drop') {
          return Math.max(0, -b.expected_price_change_pct) - Math.max(0, -a.expected_price_change_pct);
        }
        if (sortMode === 'sowing') {
          return b.regional_area_change_pct - a.regional_area_change_pct;
        }
        return b.cobweb_pressure_index - a.cobweb_pressure_index;
      });
  }, [data?.signals, query, signalFilter, sortMode]);

  useEffect(() => {
    setPage(1);
  }, [pageSize, query, signalFilter, sortMode]);

  const visibleSignals = filteredSignals.slice((page - 1) * pageSize, page * pageSize);

  if (loading && !data) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center text-slate-500 border border-slate-200">
        {lang === 'bn' ? 'বাজারের জোগান ও দাম বিশ্লেষণ চলছে...' : 'Analyzing Cobweb market supply-demand signals...'}
      </div>
    );
  }
  if (!data) return null;

  const chartData = [...data.signals]
    .sort((a, b) => b.cobweb_pressure_index - a.cobweb_pressure_index)
    .slice(0, 8)
    .map((s) => ({
    name: lang === 'bn' ? s.name.bn.split(' ')[0] : s.name.en.split(' ')[0],
    spot: s.current_spot_price_bdt_kg * currency.perBdt,
    harvest: s.forecast_harvest_price_bdt_kg * currency.perBdt,
    }));

  return (
    <div className="space-y-6">
      {/* Anti-Herd Summary Banner */}
      <div className="data-panel-enter rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
              {lang === 'bn' ? 'কবওয়েব মার্কেট ক্র্যাশ প্রোটেকশন (ML)' : 'COBWEB THEOREM · ANTI-HERD MARKET ENGINE'}
            </span>
            <h2 className="mt-2 text-lg sm:text-xl font-extrabold text-slate-900">
              {tText(data.summary_headline, lang)}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              {lang === 'bn'
                ? 'নিচের বাজার সংকেতগুলো ক্যাটালগের রেফারেন্স দাম ও মডেল করা সরবরাহ-চাপের দৃশ্যপট; এগুলো লাইভ বাজারদর বা মাঠের জরিপ নয়। সিদ্ধান্তের আগে স্থানীয় বাজারে দাম যাচাই করুন।'
                : 'These signals use catalog reference prices and modeled supply-pressure scenarios—not live quotes or measured field surveys. Verify local market prices before making planting decisions.'}
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-center">
              <div className="text-2xl font-extrabold text-rose-700">{data.high_risk_count}</div>
              <div className="text-[11px] font-semibold text-rose-800">
                {lang === 'bn' ? 'দাম পতনের ঝুঁকি' : 'Crash Risk'}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-center">
              <div className="text-2xl font-extrabold text-emerald-700">{data.opportunity_count}</div>
              <div className="text-[11px] font-semibold text-emerald-800">
                {lang === 'bn' ? 'নিরাপদ সুযোগ' : 'Safe Margin'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Catalog Reference Price vs Modeled Harvest Scenario Bar Chart */}
      <div className="data-panel-enter rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-1">
          {lang === 'bn'
            ? `রেফারেন্স দাম বনাম মডেল দৃশ্যপট (${currency.code}/কেজি)`
            : `Reference Price vs. Modeled Harvest Scenario (${currency.code}/kg)`}
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          {lang === 'bn'
            ? 'দামগুলো স্থির ক্যাটালগ benchmark; চার্টের পরিবর্তন মডেলের অনুমান, নিশ্চিত বাজার পূর্বাভাস নয়।'
            : 'Prices are fixed catalog benchmarks; chart changes are model estimates, not verified market forecasts.'}
        </p>
        <p className="mb-2 text-[11px] font-semibold text-slate-400">
          {lang === 'bn'
            ? `ঝুঁকি সূচক অনুযায়ী শীর্ষ ${chartData.length}টি ফসল`
            : `Top ${chartData.length} crops by oversupply risk`}
        </p>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit={currency.code} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="spot"
                name={lang === 'bn' ? `রেফারেন্স দাম (${currency.code}/কেজি)` : `Reference Price (${currency.code}/kg)`}
                fill="#94a3b8"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="harvest"
                name={lang === 'bn' ? `মডেল করা হার্ভেস্ট দর (${currency.code}/কেজি)` : `Modeled Harvest Price (${currency.code}/kg)`}
                fill="#16a34a"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Individual Market Signal Cards */}
      <div className="data-panel-enter overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-slate-900">
              {lang === 'bn' ? 'ফসলভিত্তিক বাজার সংকেত' : 'Crop-by-crop Market Signals'}
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              {filteredSignals.length} / {data.signals.length} {lang === 'bn' ? 'টি ফসল' : 'crops'}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <label className="relative sm:col-span-2 xl:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={lang === 'bn' ? 'ফসল খুঁজুন...' : 'Search crops...'}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <select
              value={signalFilter}
              onChange={(event) => setSignalFilter(event.target.value as typeof signalFilter)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              aria-label={lang === 'bn' ? 'বাজার সংকেত ফিল্টার' : 'Market signal filter'}
            >
              <option value="all">{lang === 'bn' ? 'সব সংকেত' : 'All signals'}</option>
              <option value="risk">{lang === 'bn' ? 'উচ্চ ঝুঁকি আগে' : 'High-risk signals'}</option>
              <option value="opportunity">{lang === 'bn' ? 'বিশেষ সুযোগ' : 'Opportunities'}</option>
              <option value="stable">{lang === 'bn' ? 'স্থিতিশীল' : 'Stable signals'}</option>
            </select>
            <select
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as typeof sortMode)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              aria-label={lang === 'bn' ? 'বাজার সংকেত সাজান' : 'Sort market signals'}
            >
              <option value="pressure">{lang === 'bn' ? 'ঝুঁকি সূচক: বেশি আগে' : 'Risk pressure: highest first'}</option>
              <option value="price-drop">{lang === 'bn' ? 'দাম পতনের মাত্রা: বেশি আগে' : 'Price-drop magnitude: highest first'}</option>
              <option value="sowing">{lang === 'bn' ? 'চাষের জমি বৃদ্ধি: বেশি আগে' : 'Sowing increase: highest first'}</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-2 sm:p-5">
        {visibleSignals.map((sig) => {
          const isDanger = sig.action_badge === 'HERD_CRASH_TRAP' || sig.action_badge === 'OVERCROWDED_CAUTION';
          return (
            <div
              key={sig.crop_id}
              className={`data-item-enter rounded-2xl border p-5 shadow-xs transition-transform duration-200 hover:-translate-y-0.5 ${
                sig.action_badge === 'HERD_CRASH_TRAP'
                  ? 'border-rose-300 bg-rose-50/40'
                  : sig.action_badge === 'OVERCROWDED_CAUTION'
                  ? 'border-amber-200 bg-amber-50/30'
                  : 'border-emerald-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900">
                    {tText(sig.name, lang)}
                  </h4>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                    <span>
                      {lang === 'bn' ? 'চাষের জমি পরিবর্তন: ' : 'Regional Sowing: '}
                      <strong className={sig.regional_area_change_pct > 15 ? 'text-rose-700' : 'text-emerald-700'}>
                        {sig.regional_area_change_pct > 0 ? '+' : ''}
                        {sig.regional_area_change_pct}%
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      {lang === 'bn' ? 'কোল্ড স্টোরেজ: ' : 'Storage Fill: '}
                      <strong>{sig.cold_storage_fill_pct}%</strong>
                    </span>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                    sig.action_badge === 'HERD_CRASH_TRAP'
                      ? 'bg-rose-600 text-white'
                      : sig.action_badge === 'OVERCROWDED_CAUTION'
                      ? 'bg-amber-500 text-white'
                      : sig.action_badge === 'UNDER_PLANTED_OPPORTUNITY'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-sky-100 text-sky-800'
                  }`}
                >
                  {isDanger ? <AlertTriangle className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                  {sig.action_badge === 'HERD_CRASH_TRAP'
                    ? lang === 'bn'
                      ? 'হুজুগে চাষের ফাঁদ'
                      : 'HERD CRASH TRAP'
                    : sig.action_badge === 'OVERCROWDED_CAUTION'
                    ? lang === 'bn'
                      ? 'অতিরিক্ত চাষ'
                      : 'OVERCROWDED'
                    : sig.action_badge === 'UNDER_PLANTED_OPPORTUNITY'
                    ? lang === 'bn'
                      ? 'সেরা সুযোগ'
                      : 'OPPORTUNITY'
                    : lang === 'bn'
                    ? 'স্থিতিশীল'
                    : 'STABLE'}
                </span>
              </div>

              {/* Price & Risk Progress Bar */}
              <div className="mt-3 flex items-center justify-between rounded-xl bg-white/90 border border-slate-200/80 px-3.5 py-2.5">
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'bn' ? 'রেফারেন্স দাম → মডেল দৃশ্যপট' : 'Reference → Modeled Scenario'}
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {formatBDT(sig.current_spot_price_bdt_kg, lang, currency.code, currency.perBdt)} → {formatBDT(sig.forecast_harvest_price_bdt_kg, lang, currency.code, currency.perBdt)}/kg
                  </div>
                </div>
                <div
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                    sig.expected_price_change_pct <= -15
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {sig.expected_price_change_pct < 0 ? (
                    <TrendingDown className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5" />
                  )}
                  {sig.expected_price_change_pct > 0 ? '+' : ''}
                  {sig.expected_price_change_pct}%
                </div>
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                  <span>{lang === 'bn' ? 'অতি-উৎপাদন ঝুঁকি সূচক' : 'Cobweb Oversupply Pressure'}</span>
                  <span>{sig.cobweb_pressure_index}/100</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      sig.cobweb_pressure_index >= 70
                        ? 'bg-rose-600'
                        : sig.cobweb_pressure_index >= 45
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                    style={{ width: `${Math.min(100, sig.cobweb_pressure_index)}%` }}
                  />
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-700 leading-relaxed">
                {tText(sig.advisory, lang)}
              </p>

              {sig.safer_alternative_id && sig.safer_alternative_name && (
                <button
                  onClick={() => onSimulateAlternative(sig.safer_alternative_id!)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  {lang === 'bn'
                    ? `নিরাপদ বিকল্প: ${sig.safer_alternative_name.bn} এর লাভ দেখুন`
                    : `Simulate Safer Alternative: ${sig.safer_alternative_name.en}`}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
        {visibleSignals.length === 0 && (
          <div className="md:col-span-2 py-12 text-center text-sm text-slate-500">
            {lang === 'bn' ? 'এই খোঁজ বা ফিল্টারে কোনো সংকেত পাওয়া যায়নি।' : 'No market signals match this search or filter.'}
          </div>
        )}
        </div>
        <PaginationControls
          lang={lang}
          page={page}
          pageSize={pageSize}
          totalItems={filteredSignals.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </div>
  );
};
