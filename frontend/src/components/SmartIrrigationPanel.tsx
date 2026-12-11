import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Droplets,
  ShieldAlert,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatBDT, tText, UI } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import type { Lang, WeatherAdvisoryResponse } from '../types/api';

interface Props {
  data: WeatherAdvisoryResponse | null;
  loading: boolean;
  lang: Lang;
  simulateRain: boolean;
  onToggleSimulateRain: () => void;
}

export const SmartIrrigationPanel: React.FC<Props> = ({
  data,
  loading,
  lang,
  simulateRain,
  onToggleSimulateRain,
}) => {
  const currency = useCurrency();
  if (loading && !data) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-10 text-center text-slate-500 shadow-sm">
        {lang === 'bn'
          ? 'লাইভ আবহাওয়া ও মাটির আর্দ্রতা তথ্য লোড হচ্ছে...'
          : 'Fetching live Open-Meteo weather & soil moisture telemetry...'}
      </div>
    );
  }

  if (!data) return null;

  const { irrigation, spray_window, pest_risk, daily_decisions } = data;

  const bannerTheme =
    irrigation.status === 'HOLD_RAIN_COMING'
      ? 'border-amber-300 bg-gradient-to-br from-amber-50 via-orange-50/70 to-white'
      : irrigation.status === 'IRRIGATE_NOW' || irrigation.status === 'HEAT_STRESS_SPLIT'
      ? 'border-sky-300 bg-gradient-to-br from-sky-50 via-blue-50/70 to-white'
      : 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-green-50/60 to-white';

  const badgeTheme =
    irrigation.status === 'HOLD_RAIN_COMING'
      ? 'bg-amber-600 text-white'
      : irrigation.status === 'IRRIGATE_NOW' || irrigation.status === 'HEAT_STRESS_SPLIT'
      ? 'bg-sky-600 text-white'
      : 'bg-emerald-700 text-white';

  // Downsample 72h points every 3 hours for ultra-clean chart readability
  const chartData = data.hourly_forecast
    .filter((_, i) => i % 3 === 0)
    .map((pt) => ({
      label: `+${pt.hour_offset}h`,
      rainProb: pt.rain_prob_pct,
      rainMm: pt.rain_mm,
      soilMoisture: pt.soil_moisture_pct,
      temp: pt.temp_c,
    }));

  return (
    <div className="space-y-6">
      {/* Primary Traffic-Light Irrigation Decision Card */}
      <div className={`rounded-2xl border-2 p-5 sm:p-6 shadow-sm transition-all ${bannerTheme}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide ${badgeTheme}`}>
                <CloudRain className="h-3.5 w-3.5" />
                {irrigation.status === 'HOLD_RAIN_COMING'
                  ? lang === 'bn'
                    ? 'বৃষ্টি আসছে · সেচ বন্ধ রাখুন'
                    : 'PRE-RAIN IRRIGATION HOLD'
                  : irrigation.status === 'OPTIMAL_MOISTURE'
                  ? lang === 'bn'
                    ? 'মাটির রস যথেষ্ট'
                    : 'OPTIMAL SOIL MOISTURE'
                  : lang === 'bn'
                  ? 'সেচ প্রয়োজন'
                  : 'IRRIGATION RECOMMENDED'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-600">
                <span
                  className={`h-2 w-2 rounded-full ${
                    data.live_api_connected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {data.data_source}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
              {tText(irrigation.headline, lang)}
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {tText(irrigation.explanation, lang)}
            </p>

            <div className="pt-1 grid gap-2 sm:grid-cols-2">
              {irrigation.action_steps.map((step, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-xl bg-white/85 border border-slate-200/80 px-3 py-2 text-xs sm:text-sm text-slate-700"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{tText(step, lang)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-stretch sm:items-end gap-3 shrink-0">
            {irrigation.estimated_savings_bdt > 0 && (
              <div className="rounded-xl bg-white border border-emerald-200 px-4 py-3 text-left sm:text-right shadow-xs">
                <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  {lang === 'bn' ? 'সম্ভাব্য নগদ সাশ্রয়' : 'Estimated Loss Prevented'}
                </div>
                <div className="text-2xl font-extrabold text-emerald-800">
                  {formatBDT(irrigation.estimated_savings_bdt, lang, currency.code, currency.perBdt)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {lang === 'bn' ? 'পাম্প জ্বালানি + লেবার খরচ বাঁচবে' : 'Pump fuel + labor avoided'}
                </div>
              </div>
            )}

            <button
              onClick={onToggleSimulateRain}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                simulateRain
                  ? 'bg-amber-700 text-white hover:bg-amber-800'
                  : 'bg-zinc-900 text-white hover:bg-zinc-800'
              }`}
            >
              <CloudRain className="h-4 w-4" />
              {simulateRain ? tText(UI.simulateRainOn, lang) : tText(UI.simulateRainOff, lang)}
            </button>
          </div>
        </div>
      </div>

      {/* 4 Live Field Telemetry Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{lang === 'bn' ? 'নিকটতম পূর্বাভাস' : 'Nearest forecast'}</span>
            <Thermometer className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {data.current_temp_c}°C
          </div>
          <div className="text-xs text-slate-500">
            {lang === 'bn' ? `বাতাসের আর্দ্রতা ${data.current_humidity_pct}%` : `Humidity ${data.current_humidity_pct}%`}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{lang === 'bn' ? 'মাটির রস সূচক*' : 'Soil Moisture Index*'}</span>
            <Droplets className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {data.current_soil_moisture_pct}%
          </div>
          <div className="text-xs text-slate-500">
            {data.current_soil_moisture_pct >= 45
              ? lang === 'bn'
                ? 'সূচক অনুযায়ী পর্যাপ্ত'
                : 'Index indicates adequate'
              : lang === 'bn'
              ? 'সূচক কম'
              : 'Index is low'}
          </div>
          <div className="mt-1 text-[10px] leading-relaxed text-slate-400">
            {data.soil_moisture_source === 'sensor'
              ? lang === 'bn'
                ? `*${data.soil_sensor_readings_used ?? 0}টি fresh ক্যালিব্রেটেড সেন্সর; সবচেয়ে শুকনো রিডিং ব্যবহৃত`
                : `*Driest of ${data.soil_sensor_readings_used ?? 0} fresh calibrated sensor(s)`
              : lang === 'bn'
              ? '*৩–৯ সেমি স্তরের মডেলভিত্তিক সূচক; মাটি-নির্দিষ্ট পরিমাপ নয়'
              : '*Modeled 3–9 cm layer index; not a soil-specific measurement'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{lang === 'bn' ? '৭২ ঘণ্টায় মোট বৃষ্টি' : '72h Forecast Rain'}</span>
            <CloudRain className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {data.rain_next_72h_mm} mm
          </div>
          <div className="text-xs text-slate-500">
            {lang === 'bn'
              ? `৪৮ ঘণ্টায় সর্বোচ্চ সম্ভাবনা ${irrigation.max_rain_prob_48h_pct}%`
              : `48h peak prob: ${irrigation.max_rain_prob_48h_pct}%`}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{lang === 'bn' ? 'বাতাসের গতি' : 'Wind Speed'}</span>
            <Wind className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {data.current_wind_kmh} <span className="text-sm font-semibold text-slate-500">km/h</span>
          </div>
          <div className="text-xs text-slate-500">
            {spray_window.is_safe_now
              ? lang === 'bn'
                ? 'স্প্রে করার জন্য শান্ত'
                : 'Calm for spraying'
              : lang === 'bn'
              ? 'স্প্রে স্থগিত রাখুন'
              : 'Hold spraying'}
          </div>
        </div>
      </div>

      {/* 72-Hour Rain & Soil Moisture Chart + Spray/Pest Advisories */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'bn'
                  ? 'আগামী ৭২ ঘণ্টার বৃষ্টি ও মাটির আর্দ্রতা পূর্বাভাস'
                  : '72-Hour Rainfall Probability, Precipitation & Soil Moisture'}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === 'bn'
                  ? 'সেচ বা সার প্রয়োগের আগে বৃষ্টির সময়সূচি দেখে নিন'
                  : 'FAO-56 evapotranspiration & precipitation timeline to prevent pre-rain irrigation loss'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
                {lang === 'bn' ? 'বৃষ্টির সম্ভাবনা (%)' : 'Rain Prob %'}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                {lang === 'bn' ? 'মাটির রস (%)' : 'Soil Moisture %'}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                {lang === 'bn' ? 'বৃষ্টি (মিমি)' : 'Rain (mm)'}
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#64748b' }} unit="mm" />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="rainProb"
                  name={lang === 'bn' ? 'বৃষ্টির সম্ভাবনা %' : 'Rain Prob %'}
                  fill="#bae6fd"
                  stroke="#0284c7"
                  strokeWidth={2}
                  fillOpacity={0.45}
                  isAnimationActive={false}
                />
                <Bar
                  yAxisId="right"
                  dataKey="rainMm"
                  name={lang === 'bn' ? 'বৃষ্টি (মিমি)' : 'Rain (mm)'}
                  fill="#4f46e5"
                  radius={[4, 4, 0, 0]}
                  barSize={14}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="soilMoisture"
                  name={lang === 'bn' ? 'মাটির রস %' : 'Soil Moisture %'}
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spray Window + Pest/Disease Watch */}
        <div className="space-y-4">
          <div
            className={`rounded-2xl border p-4 shadow-xs ${
              spray_window.is_safe_now
                ? 'border-emerald-200 bg-emerald-50/50'
                : 'border-rose-200 bg-rose-50/60'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
              {spray_window.is_safe_now ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-600" />
              )}
              <span className={spray_window.is_safe_now ? 'text-emerald-800' : 'text-rose-800'}>
                {lang === 'bn' ? 'কীটনাশক / পাতায় স্প্রে সময়' : 'Spray Window Advisor'}
              </span>
            </div>
            <h4 className="mt-2 font-bold text-slate-900 text-sm">
              {tText(spray_window.headline, lang)}
            </h4>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              {tText(spray_window.detail, lang)}
            </p>
            {spray_window.best_window_hours && (
              <div className="mt-2.5 rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200/70">
                {lang === 'bn' ? 'সেরা সময়: ' : 'Best Window: '}
                {spray_window.best_window_hours}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                {lang === 'bn' ? 'রোগ ও পোকার আবহাওয়া ঝুঁকি' : 'Pest & Fungal Watch'}
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  pest_risk.risk_level === 'HIGH'
                    ? 'bg-rose-100 text-rose-800'
                    : pest_risk.risk_level === 'MODERATE'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {pest_risk.risk_level}
              </span>
            </div>
            <h4 className="mt-2 font-bold text-slate-900 text-sm">
              {tText(pest_risk.disease_watch, lang)}
            </h4>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              {tText(pest_risk.advice, lang)}
            </p>
            <div className="mt-2 text-[11px] font-mono text-slate-500">{pest_risk.trigger_metrics}</div>
          </div>
        </div>
      </div>

      {/* Unified Daily Action Checklist */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-3">
          {lang === 'bn' ? 'আজকের করণীয় সিদ্ধান্ত তালিকা (ক্ষতি প্রতিরোধ)' : "Today's Actionable Farm Decisions"}
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          {daily_decisions.map((card) => (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      card.priority === 'URGENT'
                        ? 'bg-amber-100 text-amber-900'
                        : card.priority === 'HIGH'
                        ? 'bg-rose-100 text-rose-800'
                        : card.priority === 'GOOD'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {card.priority}
                  </span>
                  {card.impact_bdt && card.impact_bdt > 0 && (
                    <span className="text-xs font-bold text-emerald-700">
                      {lang === 'bn' ? 'সাশ্রয় ' : 'Save '}
                      {formatBDT(card.impact_bdt, lang, currency.code, currency.perBdt)}
                    </span>
                  )}
                </div>
                <h4 className="mt-1.5 text-sm font-bold text-slate-900">{tText(card.title, lang)}</h4>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{tText(card.summary, lang)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
