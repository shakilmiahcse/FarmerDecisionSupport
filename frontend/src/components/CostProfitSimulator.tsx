import React from 'react';
import { Award, Calculator, Leaf, Scale, ShieldCheck, Users } from 'lucide-react';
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
import { formatBDT, formatWeight, tText, UNIT_LABELS } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import type { AreaUnit, CropMeta, EconomicsResponse, Lang } from '../types/api';

interface Props {
  data: EconomicsResponse | null;
  loading: boolean;
  lang: Lang;
  crops: CropMeta[];
  selectedCropId: string;
  laborWage: number;
  landArea: number;
  areaUnit: AreaUnit;
  irrigationsSaved: number;
  customPrice: number | null;
  onChangeCrop: (cropId: string) => void;
  onChangeLaborWage: (wage: number) => void;
  onChangeLandArea: (area: number) => void;
  onChangeAreaUnit: (unit: AreaUnit) => void;
  onChangeIrrigationsSaved: (n: number) => void;
  onChangeCustomPrice: (price: number | null) => void;
}

export const CostProfitSimulator: React.FC<Props> = ({
  data,
  loading,
  lang,
  crops,
  selectedCropId,
  laborWage,
  landArea,
  areaUnit,
  irrigationsSaved,
  customPrice,
  onChangeCrop,
  onChangeLaborWage,
  onChangeLandArea,
  onChangeAreaUnit,
  onChangeIrrigationsSaved,
  onChangeCustomPrice,
}) => {
  const currency = useCurrency();
  const chartData =
    data?.strategies.map((s) => ({
      name:
        s.strategy === 'hybrid'
          ? lang === 'bn'
            ? 'সমন্বিত সার'
            : 'Hybrid (INM)'
          : s.strategy === 'organic'
          ? lang === 'bn'
            ? 'প্রাকৃতিক জৈব'
            : 'Organic'
          : lang === 'bn'
          ? 'রাসায়নিক সার'
          : 'Chemical',
      seed: s.cost_breakdown.seed_bdt,
      labor: s.cost_breakdown.labor_bdt,
      fertilizer: s.cost_breakdown.fertilizer_bdt,
      irrigation: s.cost_breakdown.irrigation_bdt,
      pestTransport: s.cost_breakdown.pest_control_bdt + s.cost_breakdown.harvest_transport_bdt,
    })) ?? [];

  return (
    <div className="space-y-6">
      {/* Interactive Simulator Controls */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Calculator className="h-5 w-5 text-emerald-700" />
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              {lang === 'bn'
                ? 'লেবার মজুরি, প্রাকৃতিক বনাম রাসায়নিক সার ও লাভ ক্যালকুলেটর'
                : 'Input Cost, Labor Wage & Organic vs. Chemical ROI Simulator'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'আপনার এলাকার লেবারের দৈনিক মজুরি ও জমির মাপ বসিয়ে প্রকৃত লাভ ও লস-সীমা (Break-Even) হিসাব করুন'
                : 'Adjust local daily labor wages, smart weather-saved irrigations, and stress-test harvest prices'}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'bn' ? 'ফসল নির্বাচন করুন' : 'Select Crop'}
            </label>
            <select
              value={selectedCropId}
              onChange={(e) => {
                onChangeCustomPrice(null);
                onChangeCrop(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              {crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'bn' ? `${c.name_bn} (${c.name_en})` : c.name_en}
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
                max={200}
                step={0.5}
                value={landArea}
                onChange={(e) => onChangeLandArea(Math.max(0.5, Number(e.target.value) || 1))}
                className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm font-bold text-slate-900"
              />
              <select
                value={areaUnit}
                onChange={(e) => onChangeAreaUnit(e.target.value as AreaUnit)}
                className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-sm font-medium text-slate-800"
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
              <Users className="inline h-3.5 w-3.5 mr-1 text-emerald-700" />
              {lang === 'bn'
                ? `লেবার মজুরি: ${formatBDT(laborWage, lang, currency.code, currency.perBdt)}/দিন`
                : `Labor Wage: ${formatBDT(laborWage, lang, currency.code, currency.perBdt)}/day`}
            </label>
            <input
              type="range"
              min={400}
              max={1300}
              step={25}
              value={laborWage}
              onChange={(e) => onChangeLaborWage(Number(e.target.value))}
              className="w-full accent-emerald-700 mt-2 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>{formatBDT(400, lang, currency.code, currency.perBdt)}</span>
              <span>{formatBDT(850, lang, currency.code, currency.perBdt)}</span>
              <span>{formatBDT(1300, lang, currency.code, currency.perBdt)}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'bn'
                ? `আবহাওয়া দেখে বাঁচানো সেচ: ${irrigationsSaved} বার`
                : `Weather-Saved Irrigations: ${irrigationsSaved}`}
            </label>
            <input
              type="range"
              min={0}
              max={4}
              step={1}
              value={irrigationsSaved}
              onChange={(e) => onChangeIrrigationsSaved(Number(e.target.value))}
              className="w-full accent-sky-600 mt-2 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0</span>
              <span>2</span>
              <span>4</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {lang === 'bn'
                ? `বাজারদর টেস্ট (ঐচ্ছিক ${currency.code}/কেজি)`
                : `Price Stress Test (${currency.code}/kg)`}
            </label>
            <div className="flex gap-1.5">
              <input
                type="number"
                placeholder={data
                  ? String(Math.round(data.baseline_harvest_price_bdt_kg * currency.perBdt))
                  : 'Auto'}
                value={customPrice === null ? '' : String(Math.round(customPrice * currency.perBdt))}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeCustomPrice(val === '' ? null : Math.max(5, Number(val) / currency.perBdt));
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900"
              />
              {customPrice !== null && (
                <button
                  onClick={() => onChangeCustomPrice(null)}
                  className="rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {lang === 'bn' ? 'অটো' : 'Auto'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {loading && !data && (
        <div className="rounded-2xl bg-white p-10 text-center text-slate-500 border border-slate-200">
          {lang === 'bn' ? 'খরচ ও লাভ হিসাব করা হচ্ছে...' : 'Simulating fertilizer & labor economics...'}
        </div>
      )}

      {data && (
        <>
          {/* Executive Summary Recommendation */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <Award className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                  {tText(data.summary_advice, lang)}
                </h3>
                <p className="mt-1 text-xs text-emerald-800">
                  {lang === 'bn'
                    ? `মোট প্রয়োজনীয় শ্রম: ${data.total_labor_days} জন-দিন · হার্ভেস্ট সম্ভাব্য দাম: ${formatBDT(data.baseline_harvest_price_bdt_kg, lang, currency.code, currency.perBdt)}/কেজি · দাম পতনের ঝুঁকি (Crash): ${formatBDT(data.crash_price_bdt_kg, lang, currency.code, currency.perBdt)}/কেজি`
                    : `Est. Labor Requirement: ${data.total_labor_days} person-days · Forecast Harvest Price: ${formatBDT(data.baseline_harvest_price_bdt_kg, lang, currency.code, currency.perBdt)}/kg · Crash Stress Price: ${formatBDT(data.crash_price_bdt_kg, lang, currency.code, currency.perBdt)}/kg`}
                </p>
              </div>
            </div>
          </div>

          {/* 3 Side-by-Side Strategy Cards */}
          <div className="grid gap-4 lg:grid-cols-3">
            {data.strategies.map((s) => (
              <div
                key={s.strategy}
                className={`rounded-2xl border-2 bg-white p-5 shadow-xs flex flex-col justify-between ${
                  s.recommended
                    ? 'border-emerald-500 ring-2 ring-emerald-100'
                    : 'border-slate-200/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        s.recommended
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {s.recommended && <ShieldCheck className="h-3.5 w-3.5" />}
                      {s.recommended
                        ? lang === 'bn'
                          ? 'সেরা লাভজনক পদ্ধতি'
                          : 'RECOMMENDED'
                        : s.strategy.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <Leaf className="h-3.5 w-3.5" />
                      {lang === 'bn' ? 'মাটির স্বাস্থ্য' : 'Soil'} {s.soil_health_index}/100
                    </span>
                  </div>

                  <h4 className="mt-3 text-base font-extrabold text-slate-900">
                    {tText(s.label, lang)}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {tText(s.description, lang)}
                  </p>

                  {/* Key Financial KPIs */}
                  <div className="mt-4 rounded-xl bg-slate-50 p-3.5 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        {lang === 'bn' ? 'সম্ভাব্য ফলন (ML)' : 'ML Predicted Yield'}
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatWeight(s.expected_yield_kg, lang)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        {lang === 'bn' ? 'বিক্রয়মূল্য (প্রিমিয়ামসহ)' : 'Effective Farmgate Price'}
                      </span>
                      <span className="font-bold text-slate-900">{formatBDT(s.farmgate_price_bdt_kg, lang, currency.code, currency.perBdt)}/kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        {lang === 'bn' ? 'মোট উৎপাদন খরচ' : 'Total Production Cost'}
                      </span>
                      <span className="font-bold text-slate-800">
                        {formatBDT(s.cost_breakdown.total_cost_bdt, lang, currency.code, currency.perBdt)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        {lang === 'bn' ? 'মোট বিক্রি (আয়)' : 'Gross Revenue'}
                      </span>
                      <span className="font-bold text-slate-800">
                        {formatBDT(s.gross_revenue_bdt, lang, currency.code, currency.perBdt)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                      <span className="font-bold text-slate-800">
                        {lang === 'bn' ? 'নিট লাভ (Net Profit)' : 'Expected Net Profit'}
                      </span>
                      <span
                        className={`text-lg font-extrabold ${
                          s.net_profit_bdt >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatBDT(s.net_profit_bdt, lang, currency.code, currency.perBdt)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Break-Even & Crash Stress Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">ROI</div>
                    <div className="font-extrabold text-emerald-700">{s.roi_pct}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">
                      <Scale className="inline h-3 w-3 mr-0.5" />
                      {lang === 'bn' ? 'খরচ/কেজি' : 'Break-Even'}
                    </div>
                    <div className="font-extrabold text-slate-900">{formatBDT(s.break_even_price_bdt_kg, lang, currency.code, currency.perBdt)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">
                      {lang === 'bn' ? 'দাম পড়লে' : 'Crash Profit'}
                    </div>
                    <div
                      className={`font-extrabold ${
                        s.crash_net_profit_bdt >= 0 ? 'text-slate-800' : 'text-rose-700'
                      }`}
                    >
                      {formatBDT(s.crash_net_profit_bdt, lang, currency.code, currency.perBdt)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Stacked Cost Breakdown Chart */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {lang === 'bn'
                ? 'খাতওয়ারি খরচের তুলনা (বীজ, লেবার, সার, সেচ ও পরিবহন)'
                : `Itemized Cost Breakdown by Fertilizer Strategy (${currency.code})`}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {lang === 'bn'
                ? `লেবার মজুরি ও সারের খরচের তুলনা। স্থানীয় মুদ্রার রূপান্তর আনুমানিক; মূল হিসাব BDT-তে।`
                : `Transparent cost split. Local-currency conversion is indicative; the underlying model is denominated in BDT.`}
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(value: number) => formatBDT(value, lang, currency.code, currency.perBdt)}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="labor" stackId="a" name={lang === 'bn' ? 'লেবার মজুরি' : 'Labor Wages'} fill="#1b4332" isAnimationActive={false} />
                  <Bar dataKey="fertilizer" stackId="a" name={lang === 'bn' ? 'সার খরচ' : 'Fertilizer'} fill="#16a34a" isAnimationActive={false} />
                  <Bar dataKey="seed" stackId="a" name={lang === 'bn' ? 'বীজ' : 'Seeds'} fill="#d97706" isAnimationActive={false} />
                  <Bar dataKey="irrigation" stackId="a" name={lang === 'bn' ? 'সেচ' : 'Irrigation'} fill="#0284c7" isAnimationActive={false} />
                  <Bar dataKey="pestTransport" stackId="a" name={lang === 'bn' ? 'ওষুধ ও পরিবহন' : 'Pest & Transport'} fill="#64748b" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
