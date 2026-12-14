import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertOctagon,
  ArrowRight,
  Award,
  CalendarCheck,
  Eye,
  MapPin,
  Play,
  Search,
  SlidersHorizontal,
  Sprout,
  TrendingDown,
  TrendingUp,
  X,
} from './Icons';
import {
  formatBDT,
  formatWeight,
  SOIL_LABELS,
  tText,
  UNIT_LABELS,
} from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import { PaginationControls } from './PaginationControls';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { api } from '../services/api';
import type {
  AreaUnit,
  AutoSeasonInfo,
  CropAdvisorResponse,
  CropRecommendationItem,
  FertilizerStrategy,
  Lang,
  FarmPlot,
} from '../types/api';

interface FarmInputs {
  soilType: string;
  soilN: number;
  soilP: number;
  soilK: number;
  soilPh: number;
  landArea: number;
  areaUnit: AreaUnit;
  laborWage: number;
  fertStrategy: FertilizerStrategy;
}

interface Props {
  data: CropAdvisorResponse | null;
  autoSeason: AutoSeasonInfo | null;
  activeCropId?: string | null;
  loading: boolean;
  startingCrop: boolean;
  lang: Lang;
  inputs: FarmInputs;
  onChangeInputs: (patch: Partial<FarmInputs>) => void;
  onSelectSoilType: (soilType: string) => void;
  onStartGrowing: (cropId: string) => void;
  onOpenEconomics: (cropId: string) => void;
}

export const CropAdvisorPanel: React.FC<Props> = ({
  data,
  autoSeason,
  activeCropId,
  loading,
  startingCrop,
  lang,
  inputs,
  onChangeInputs,
  onSelectSoilType,
  onStartGrowing,
  onOpenEconomics,
}) => {
  const [showFilters, setShowFilters] = useState(false);
  const currency = useCurrency();
  const [detailCrop, setDetailCrop] = useState<CropRecommendationItem | null>(null);
  useBodyScrollLock(Boolean(detailCrop));
  const [cropQuery, setCropQuery] = useState('');
  const [seasonFilter, setSeasonFilter] = useState<'all' | 'in-season' | 'off-season'>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'moderate-low'>('all');
  const [sortMode, setSortMode] = useState<'priority' | 'profit' | 'fit'>('priority');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [plots, setPlots] = useState<FarmPlot[]>([]);

  useEffect(() => {
    let active = true;
    api.getFarmPlots()
      .then((items) => active && setPlots(items))
      .catch(() => active && setPlots([]));
    return () => { active = false; };
  }, []);

  const filteredCrops = useMemo(() => {
    const query = cropQuery.trim().toLocaleLowerCase();
    return [...(data?.recommendations ?? [])]
      .filter((crop) => {
        const matchesQuery =
          !query ||
          `${crop.name.en} ${crop.name.bn} ${crop.crop_id} ${crop.category}`
            .toLocaleLowerCase()
            .includes(query);
        const matchesSeason =
          seasonFilter === 'all' ||
          (seasonFilter === 'in-season' ? crop.season_match : !crop.season_match);
        const matchesRisk =
          riskFilter === 'all' ||
          (riskFilter === 'high'
            ? crop.oversupply_risk === 'HIGH' || crop.oversupply_risk === 'CRITICAL'
            : crop.oversupply_risk === 'LOW' || crop.oversupply_risk === 'MODERATE');
        return matchesQuery && matchesSeason && matchesRisk;
      })
      .sort((a, b) => {
        if (sortMode === 'profit') return b.expected_net_profit_bdt - a.expected_net_profit_bdt;
        if (sortMode === 'fit') return b.suitability_score - a.suitability_score;
        return b.decision_score - a.decision_score;
      });
  }, [cropQuery, data?.recommendations, riskFilter, seasonFilter, sortMode]);

  useEffect(() => {
    setPage(1);
  }, [cropQuery, pageSize, riskFilter, seasonFilter, sortMode]);

  const visibleCrops = filteredCrops.slice((page - 1) * pageSize, page * pageSize);
  const sectionList = plots.flatMap((plot) => (plot.sections ?? []).map((section) => ({ plot, section })));
  const rankSectionCrops = (terrain: 'high' | 'plain' | 'low' | 'haor') =>
    [...(data?.recommendations ?? [])]
      .map((crop) => {
        const text = `${crop.crop_id} ${crop.category} ${crop.name.en} ${crop.name.bn}`.toLowerCase();
        let fitBonus = 0;
        if (terrain === 'low' || terrain === 'haor') {
          if (/rice|jute|sugarcane|কলা|ধান|পাট/.test(text)) fitBonus = 14;
          if (/tomato|potato|maize|টমেটো|আলু|ভুট্টা/.test(text)) fitBonus = -8;
        }
        if (terrain === 'high') {
          if (/potato|maize|sesame|groundnut|আলু|ভুট্টা|তিল/.test(text)) fitBonus = 12;
          if (/rice|jute|ধান|পাট/.test(text)) fitBonus = -8;
        }
        if (terrain === 'plain') {
          if (/vegetable|tomato|onion|tomato|সবজি|পেঁয়াজ|টমেটো/.test(text)) fitBonus = 8;
        }
        return { crop, sectionScore: crop.decision_score + fitBonus };
      })
      .sort((a, b) => b.sectionScore - a.sectionScore)
      .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Compact Header with Auto-Detected Season (NO manual season picker!) & Collapsible What-If Filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                {lang === 'bn' ? 'আপনার জমির জন্য সেরা ফসল তালিকা' : 'ML Crop Recommendations for Your Plot'}
              </h2>
              {autoSeason && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <CalendarCheck className="h-3 w-3" />
                  {tText(autoSeason.label, lang)}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {lang === 'bn'
                ? 'বাজারদর ক্যাটালগের রেফারেন্স, লাইভ দাম নয়—স্থানীয় বাজার যাচাই করুন। ফলনের পরিসর মডেলের গাছভিত্তিক বিস্তার, নিশ্চিত সীমা নয়।'
                : 'Market prices are catalog references, not live quotes—verify locally. Yield ranges show tree-to-tree model spread, not calibrated confidence intervals.'}
            </p>
          </div>

          <button
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showFilters
              ? lang === 'bn'
                ? 'সিমুলেটর বন্ধ করুন'
                : 'Hide What-If Controls'
              : lang === 'bn'
              ? 'মাটি/লেবার টেস্ট করুন'
              : 'What-If Soil / Wage'}
          </button>
        </div>

        {showFilters && (
          <div className="pt-4 border-t border-slate-100 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'bn' ? 'মাটির ধরন' : 'Soil Texture'}
              </label>
              <select
                value={inputs.soilType}
                onChange={(e) => onSelectSoilType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
              >
                {Object.entries(SOIL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {tText(v, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'bn' ? 'জমির পরিমাণ' : 'Plot Area'}
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={inputs.landArea}
                  onChange={(e) =>
                    onChangeInputs({ landArea: Math.max(0.5, Number(e.target.value) || 1) })
                  }
                  className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold"
                />
                <select
                  value={inputs.areaUnit}
                  onChange={(e) => onChangeInputs({ areaUnit: e.target.value as AreaUnit })}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold"
                >
                  {(Object.keys(UNIT_LABELS) as AreaUnit[]).map((u) => (
                    <option key={u} value={u}>
                      {tText(UNIT_LABELS[u], lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'bn'
                  ? `লেবার মজুরি: ${formatBDT(inputs.laborWage, lang, currency.code, currency.perBdt)}`
                  : `Labor Wage: ${formatBDT(inputs.laborWage, lang, currency.code, currency.perBdt)}`}
              </label>
              <input
                type="range"
                min={400}
                max={1200}
                step={25}
                value={inputs.laborWage}
                onChange={(e) => onChangeInputs({ laborWage: Number(e.target.value) })}
                className="w-full accent-emerald-700 mt-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {lang === 'bn' ? 'সার পদ্ধতি' : 'Fertilizer'}
              </label>
              <select
                value={inputs.fertStrategy}
                onChange={(e) =>
                  onChangeInputs({ fertStrategy: e.target.value as FertilizerStrategy })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
              >
                <option value="hybrid">{lang === 'bn' ? 'সমন্বিত (সেরা)' : 'Hybrid (INM)'}</option>
                <option value="organic">{lang === 'bn' ? 'প্রাকৃতিক জৈব' : 'Organic'}</option>
                <option value="chemical">{lang === 'bn' ? 'রাসায়নিক' : 'Chemical'}</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {sectionList.length > 0 && data && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              {lang === 'bn' ? 'জমির অংশ অনুযায়ী সাজেশন তুলনা' : 'Crop comparison by land section'}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {lang === 'bn'
                ? 'প্রতিটি অংশের বাকি জমি ও জমির ধরন অনুসারে বাজার ঝুঁকি ও মডেল স্কোর তুলনা করা হয়েছে।'
                : 'The cards compare remaining area, terrain fit, market risk, and model score.'}
            </p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {sectionList.map(({ plot, section }) => {
              const ranked = rankSectionCrops(section.terrain_type);
              return (
                <div key={section.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                        <MapPin className="h-4 w-4 text-emerald-700" />
                        {section.name}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {plot.name} · {section.remaining_area.toFixed(2)} / {section.area.toFixed(2)} {tText(UNIT_LABELS[section.area_unit], lang)} {lang === 'bn' ? 'বাকি' : 'remaining'}
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">
                      {section.utilization_pct}% {lang === 'bn' ? 'চাষ' : 'used'}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {ranked.map(({ crop, sectionScore }, index) => (
                      <button
                        key={crop.crop_id}
                        type="button"
                        onClick={() => onStartGrowing(crop.crop_id)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-left hover:border-emerald-300 hover:bg-emerald-50"
                      >
                        <span className="min-w-0">
                          <span className="mr-1.5 text-[10px] font-black text-emerald-700">#{index + 1}</span>
                          <span className="text-xs font-bold text-slate-900">{tText(crop.name, lang)}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-xs font-extrabold text-emerald-700">{sectionScore.toFixed(0)}</span>
                          <span className="block text-[9px] text-slate-500">{lang === 'bn' ? 'সিদ্ধান্ত স্কোর' : 'decision score'}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {loading && !data && (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200">
          {lang === 'bn' ? 'লোকাল ML মডেল হিসাব করছে...' : 'Running local ML crop advisor...'}
        </div>
      )}

      {data && (
        <>
          {/* #1 Highlighted Winner — Clean, Spacious */}
          <div className="data-panel-enter rounded-3xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-white to-green-50/40 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-3 py-1 text-[11px] font-bold text-white">
                <Award className="h-3.5 w-3.5" />
                {lang === 'bn' ? 'সেরা নিরাপদ ফসল (#১)' : '#1 SAFEST PROFITABLE PICK'}
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900">
                {tText(data.top_recommendation.name, lang)}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                {tText(data.top_recommendation.verdict_reason, lang)}
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
              <div className="sm:text-right">
                <div className="text-xs text-slate-500">
                  {lang === 'bn' ? 'সম্ভাব্য নিট লাভ' : 'Expected Net Profit'}
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {formatBDT(data.top_recommendation.expected_net_profit_bdt, lang, currency.code, currency.perBdt)}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setDetailCrop(data.top_recommendation)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'বিস্তারিত' : 'Details'}
                </button>
                <button
                  disabled={startingCrop}
                  onClick={() => onStartGrowing(data.top_recommendation.crop_id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-900 cursor-pointer disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  {activeCropId === data.top_recommendation.crop_id
                    ? lang === 'bn'
                      ? 'চলমান আছে'
                      : 'Active'
                    : lang === 'bn'
                    ? 'চাষ শুরু করুন'
                    : 'Start Growing'}
                </button>
              </div>
            </div>
          </div>

          {/* Uncluttered, Scannable Crop Table / Cards */}
          <div className="data-panel-enter rounded-3xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500 uppercase tracking-wide">
              <span>{lang === 'bn' ? '১০৪+ ফসলের উপযোগিতা র‍্যাংকিং' : 'Ranked Global Crop Catalog'}</span>
              <span>{filteredCrops.length} / {data.recommendations.length} {lang === 'bn' ? 'টি ফসল' : 'crops'}</span>
            </div>

            <div className="grid gap-2 border-b border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-2 xl:grid-cols-4">
              <label className="relative sm:col-span-2 xl:col-span-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={cropQuery}
                  onChange={(event) => setCropQuery(event.target.value)}
                  placeholder={lang === 'bn' ? 'ফসল খুঁজুন...' : 'Search crops...'}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <select
                value={seasonFilter}
                onChange={(event) => setSeasonFilter(event.target.value as typeof seasonFilter)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                aria-label={lang === 'bn' ? 'মৌসুম ফিল্টার' : 'Season filter'}
              >
                <option value="all">{lang === 'bn' ? 'সব মৌসুম' : 'All seasons'}</option>
                <option value="in-season">{lang === 'bn' ? 'মৌসুমে উপযোগী' : 'In season'}</option>
                <option value="off-season">{lang === 'bn' ? 'মৌসুমের বাইরে' : 'Off season'}</option>
              </select>
              <select
                value={riskFilter}
                onChange={(event) => setRiskFilter(event.target.value as typeof riskFilter)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                aria-label={lang === 'bn' ? 'বাজার ঝুঁকি ফিল্টার' : 'Market risk filter'}
              >
                <option value="all">{lang === 'bn' ? 'সব ঝুঁকি' : 'All risk levels'}</option>
                <option value="high">{lang === 'bn' ? 'উচ্চ / সংকটজনক ঝুঁকি' : 'High / critical risk'}</option>
                <option value="moderate-low">{lang === 'bn' ? 'মাঝারি / কম ঝুঁকি' : 'Moderate / low risk'}</option>
              </select>
              <select
                value={sortMode}
                onChange={(event) => setSortMode(event.target.value as typeof sortMode)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                aria-label={lang === 'bn' ? 'ফসল সাজান' : 'Sort crops'}
              >
                <option value="priority">{lang === 'bn' ? 'সিদ্ধান্তের গুরুত্ব: বেশি আগে' : 'Decision priority: highest first'}</option>
                <option value="profit">{lang === 'bn' ? 'সম্ভাব্য লাভ: বেশি আগে' : 'Expected profit: highest first'}</option>
                <option value="fit">{lang === 'bn' ? 'জমির উপযোগিতা: বেশি আগে' : 'Plot fit: highest first'}</option>
              </select>
            </div>

            <div className="divide-y divide-slate-100">
              {visibleCrops.map((crop, idx) => {
                const isActive = activeCropId === crop.crop_id;
                const isTrap = crop.oversupply_risk === 'CRITICAL' || crop.oversupply_risk === 'HIGH';
                return (
                  <div
                    key={crop.crop_id}
                    className="data-item-enter px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/70 transition"
                  >
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-xs font-extrabold text-slate-700 shrink-0 mt-0.5">
                        #{(page - 1) * pageSize + idx + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                            {tText(crop.name, lang)}
                          </h4>
                          {isActive && (
                            <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                              {lang === 'bn' ? 'চাষ চলছে' : 'GROWING'}
                            </span>
                          )}
                          {!crop.season_match && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              {lang === 'bn' ? 'অন্য মৌসুম' : 'Off-season'}
                            </span>
                          )}
                          {isTrap && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                              <AlertOctagon className="h-3 w-3" />
                              {lang === 'bn' ? 'বাজার ধস ঝুঁকি' : 'Crash Risk'}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>
                            {lang === 'bn' ? 'উপযোগিতা' : 'Fit'}: <strong>{crop.suitability_score}%</strong>
                          </span>
                          <span>·</span>
                          <span>
                            {crop.duration_days} {lang === 'bn' ? 'দিন' : 'days'}
                          </span>
                          <span>·</span>
                          <span>
                            {lang === 'bn' ? 'হার্ভেস্ট দাম' : 'Harvest'}:{' '}
                            <strong>{formatBDT(crop.forecast_harvest_price_bdt_kg, lang, currency.code, currency.perBdt)}/kg</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                      <div className="sm:text-right">
                        <div
                          className={`text-sm sm:text-base font-extrabold ${
                            crop.expected_net_profit_bdt >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {formatBDT(crop.expected_net_profit_bdt, lang, currency.code, currency.perBdt)}
                        </div>
                        <div className="text-[11px] text-slate-500">ROI {crop.roi_pct}%</div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setDetailCrop(crop)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {lang === 'bn' ? 'বিস্তারিত' : 'Details'}
                        </button>
                        <button
                          disabled={startingCrop || isActive}
                          onClick={() => onStartGrowing(crop.crop_id)}
                          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800 cursor-default'
                              : 'bg-emerald-800 text-white hover:bg-emerald-900'
                          }`}
                        >
                          <Sprout className="h-3.5 w-3.5" />
                          {isActive
                            ? lang === 'bn'
                              ? 'চলমান'
                              : 'Active'
                            : lang === 'bn'
                            ? 'চাষ শুরু'
                            : 'Start'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {visibleCrops.length === 0 && (
                <div className="px-5 py-12 text-center text-sm text-slate-500">
                  {lang === 'bn' ? 'এই খোঁজ বা ফিল্টারে কোনো ফসল পাওয়া যায়নি।' : 'No crops match this search or filter.'}
                </div>
              )}
            </div>
            <PaginationControls
              lang={lang}
              page={page}
              pageSize={pageSize}
              totalItems={filteredCrops.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </>
      )}

      {/* Clean Crop Detail Modal (Keeps Main Page Uncluttered!) */}
      {detailCrop &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/60 p-4 backdrop-blur-xs"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setDetailCrop(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
            <div className="shrink-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {tText(detailCrop.name, lang)}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'bn' ? 'সম্পূর্ণ ML ফলন, বাজার ঝুঁকি ও লাভ বিশ্লেষণ' : 'Full ML Yield, Market Risk & Financial Breakdown'}
                </p>
              </div>
              <button
                onClick={() => setDetailCrop(null)}
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 space-y-5">
              {detailCrop.herd_trap_warning && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 leading-relaxed">
                  {tText(detailCrop.herd_trap_warning, lang)}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'সম্ভাব্য ফলন' : 'ML Yield'}</div>
                  <div className="mt-1 text-sm font-extrabold text-slate-900">
                    {formatWeight(detailCrop.predicted_yield_for_plot_kg, lang)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {Math.round(detailCrop.yield_confidence_low_kg)}–{Math.round(detailCrop.yield_confidence_high_kg)} kg
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {lang === 'bn' ? 'গাছভিত্তিক অনুমান পরিসর' : 'Tree estimate range'}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'মোট খরচ' : 'Total Cost'}</div>
                  <div className="mt-1 text-sm font-extrabold text-slate-900">
                    {formatBDT(detailCrop.total_cost_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {lang === 'bn' ? 'খরচ/কেজি' : 'Break-even'}: {formatBDT(detailCrop.break_even_price_bdt_kg, lang, currency.code, currency.perBdt)}
                  </div>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-3.5">
                  <div className="text-[11px] text-emerald-800">{lang === 'bn' ? 'সম্ভাব্য লাভ' : 'Net Profit'}</div>
                  <div className="mt-1 text-sm font-extrabold text-emerald-800">
                    {formatBDT(detailCrop.expected_net_profit_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="text-[10px] text-emerald-700">ROI {detailCrop.roi_pct}%</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'দাম ধসে লাভ' : 'Crash Stress'}</div>
                  <div
                    className={`mt-1 text-sm font-extrabold ${
                      detailCrop.crash_scenario_profit_bdt >= 0 ? 'text-slate-900' : 'text-rose-700'
                    }`}
                  >
                    {formatBDT(detailCrop.crash_scenario_profit_bdt, lang, currency.code, currency.perBdt)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {lang === 'bn' ? 'দাম পরিবর্তন' : 'Price'}: {detailCrop.price_change_pct}%
                  </div>
                </div>
              </div>

              {/* Catalog Reference Price vs Modeled Harvest Scenario */}
              <div className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between text-xs">
                <div>
                  <div className="text-slate-500">{lang === 'bn' ? 'রেফারেন্স দাম → মডেল দৃশ্যপট' : 'Reference Price → Modeled Scenario'}</div>
                  <div className="mt-1 text-base font-extrabold text-slate-900">
                    {formatBDT(detailCrop.current_spot_price_bdt_kg, lang, currency.code, currency.perBdt)} → {formatBDT(detailCrop.forecast_harvest_price_bdt_kg, lang, currency.code, currency.perBdt)}/kg
                  </div>
                </div>
                <div
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-extrabold ${
                    detailCrop.price_change_pct < -15
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {detailCrop.price_change_pct < 0 ? (
                    <TrendingDown className="h-4 w-4" />
                  ) : (
                    <TrendingUp className="h-4 w-4" />
                  )}
                  {detailCrop.price_change_pct}% · {lang === 'bn' ? 'এলাকায় চাষ' : 'Area'}{' '}
                  {detailCrop.regional_area_change_pct > 0 ? '+' : ''}
                  {detailCrop.regional_area_change_pct}%
                </div>
              </div>

              {/* Explainable ML Factors */}
              <div>
                <div className="text-xs font-bold text-slate-700 mb-2">
                  {lang === 'bn' ? 'মডেলের সিদ্ধান্তের মূল কারণ (Explainable AI)' : 'Top Agronomic ML Drivers'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {detailCrop.top_drivers.map((d) => (
                    <span
                      key={d.feature}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                        d.direction === 'positive'
                          ? 'bg-emerald-50 text-emerald-800'
                          : d.direction === 'negative'
                          ? 'bg-amber-50 text-amber-900'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tText(d.label, lang)} ({d.impact_score >= 0 ? '+' : ''}
                      {d.impact_score})
                    </span>
                  ))}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => {
                    const cid = detailCrop.crop_id;
                    setDetailCrop(null);
                    onOpenEconomics(cid);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  {lang === 'bn' ? 'জৈব বনাম রাসায়নিক খরচ দেখুন' : 'Simulate Organic vs Chemical Cost'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  disabled={startingCrop}
                  onClick={() => {
                    const cid = detailCrop.crop_id;
                    setDetailCrop(null);
                    onStartGrowing(cid);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-900 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'এই ফসল চাষ শুরু করুন (ফলো-আপ চালু)' : 'Start Growing This Crop'}
                </button>
              </div>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
};
