import React from 'react';
import { CheckCircle2, MapPin, Settings2, ShieldCheck, Wallet } from 'lucide-react';
import { formatBDT, SOIL_LABELS, tText, UNIT_LABELS } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import type { DecisionLogItem, FarmProfileResponse, Lang, UserPublic } from '../types/api';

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

      {/* Complete Activity & Decision Log */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <h3 className="text-base font-extrabold text-slate-900">
              {lang === 'bn' ? 'খামারের সম্পূর্ণ অ্যাক্টিভিটি ও সিদ্ধান্ত লগ' : 'Farm Activity & Follow-Up Log'}
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {logs.length} {lang === 'bn' ? 'টি রেকর্ড' : 'records'}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {logs.map((log) => (
            <div key={log.id} className="py-3 flex flex-wrap items-start justify-between gap-2">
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
        </div>
      </div>
    </div>
  );
};
