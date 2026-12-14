import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  SlidersHorizontal,
  Sprout,
  Trash2,
  Wallet,
  X,
} from './Icons';
import { SOIL_LABELS, tText, UNIT_LABELS } from '../i18n/translations';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { api } from '../services/api';
import { SmartLocationPicker } from './SmartLocationPicker';
import type {
  AreaUnit,
  AutoSeasonInfo,
  BighaStandard,
  CatalogMetaResponse,
  FarmProfileData,
  FarmProfileResponse,
  FertilizerStrategy,
  Lang,
} from '../types/api';

interface Props {
  open: boolean;
  canDismiss: boolean;
  lang: Lang;
  catalog: CatalogMetaResponse | null;
  autoSeason: AutoSeasonInfo | null;
  initialProfile: FarmProfileResponse;
  onClose: () => void;
  onSaved: (profile: FarmProfileResponse) => void;
}

export const FarmOnboardingModal: React.FC<Props> = ({
  open,
  canDismiss,
  lang,
  catalog,
  autoSeason,
  initialProfile,
  onClose,
  onSaved,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<FarmProfileData>({
    farm_name: initialProfile.farm_name,
    region_id: initialProfile.region_id,
    location_name: initialProfile.location_name,
    home_lat: initialProfile.home_lat,
    home_lon: initialProfile.home_lon,
    soil_type: initialProfile.soil_type,
    soil_n: initialProfile.soil_n,
    soil_p: initialProfile.soil_p,
    soil_k: initialProfile.soil_k,
    soil_ph: initialProfile.soil_ph,
    land_area: initialProfile.land_area,
    area_unit: initialProfile.area_unit,
    bigha_standard: initialProfile.bigha_standard ?? 'bd_standard_33_decimal',
    custom_bigha_sqm: initialProfile.custom_bigha_sqm ?? null,
    labor_wage_bdt: initialProfile.labor_wage_bdt,
    fertilizer_strategy: initialProfile.fertilizer_strategy,
    current_crop_id: initialProfile.current_crop_id,
    budget_bdt: initialProfile.budget_bdt,
    has_cold_storage: initialProfile.has_cold_storage,
    start_tracking_crop: true,
  });
  const [budgetText, setBudgetText] = useState(String(initialProfile.budget_bdt));
  const [showLabNpk, setShowLabNpk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plotSections, setPlotSections] = useState<Array<{
    name: string;
    area: string;
    terrain_type: 'high' | 'plain' | 'low' | 'haor';
  }>>([
    { name: lang === 'bn' ? 'নিচু জমি' : 'Low land', area: String(initialProfile.land_area * 0.3), terrain_type: 'low' },
    { name: lang === 'bn' ? 'মাঝারি/সমতল জমি' : 'Plain / medium land', area: String(initialProfile.land_area * 0.7), terrain_type: 'plain' },
  ]);

  React.useEffect(() => {
    setForm({
      farm_name: initialProfile.farm_name,
      region_id: initialProfile.region_id,
      location_name: initialProfile.location_name,
      home_lat: initialProfile.home_lat,
      home_lon: initialProfile.home_lon,
      soil_type: initialProfile.soil_type,
      soil_n: initialProfile.soil_n,
      soil_p: initialProfile.soil_p,
      soil_k: initialProfile.soil_k,
      soil_ph: initialProfile.soil_ph,
      land_area: initialProfile.land_area,
      area_unit: initialProfile.area_unit,
      bigha_standard: initialProfile.bigha_standard ?? 'bd_standard_33_decimal',
      custom_bigha_sqm: initialProfile.custom_bigha_sqm ?? null,
      labor_wage_bdt: initialProfile.labor_wage_bdt,
      fertilizer_strategy: initialProfile.fertilizer_strategy,
      current_crop_id: initialProfile.current_crop_id,
      budget_bdt: initialProfile.budget_bdt,
      has_cold_storage: initialProfile.has_cold_storage,
      start_tracking_crop: !initialProfile.onboarding_completed,
    });
    setBudgetText(String(initialProfile.budget_bdt));
    setPlotSections([
      { name: initialProfile.land_area ? (lang === 'bn' ? 'নিচু জমি' : 'Low land') : '', area: String(initialProfile.land_area * 0.3), terrain_type: 'low' },
      { name: lang === 'bn' ? 'মাঝারি/সমতল জমি' : 'Plain / medium land', area: String(initialProfile.land_area * 0.7), terrain_type: 'plain' },
    ]);
    setStep(1);
    setError(null);
  }, [initialProfile, open]);

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    api.getFarmPlots()
      .then((plots) => {
        if (!active) return;
        const sections = plots.find((plot) => plot.is_default)?.sections ?? [];
        if (sections.length > 0) {
          setPlotSections(sections.map((section) => ({
            name: section.name,
            area: String(section.area),
            terrain_type: section.terrain_type,
          })));
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [open]);

  useBodyScrollLock(open);

  if (!open) return null;

  const handleSoilChange = (soil: string) => {
    const defaults = catalog?.soil_defaults?.[soil];
    setForm((prev) => ({
      ...prev,
      soil_type: soil,
      ...(defaults ? { soil_n: defaults.n, soil_p: defaults.p, soil_k: defaults.k, soil_ph: defaults.ph } : {}),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    const parsedBudget = Math.min(50000000, Math.max(5000, Number(budgetText) || 50000));
    const sectionPayload = plotSections.map((section) => ({
      name: section.name.trim(),
      area: Number(section.area),
      terrain_type: section.terrain_type,
      soil_type: form.soil_type,
    }));
    const sectionsTotal = sectionPayload.reduce((sum, section) => sum + (Number.isFinite(section.area) ? section.area : 0), 0);
    if (
      sectionPayload.some((section) => !section.name || section.area <= 0) ||
      Math.abs(sectionsTotal - form.land_area) > 0.001
    ) {
      setSaving(false);
      setError(
        lang === 'bn'
          ? `সকল জমির অংশের মোট আয়তন অবশ্যই ${form.land_area} ${form.area_unit}-এর সমান হতে হবে।`
          : `The named sections must add up to exactly ${form.land_area} ${form.area_unit}.`,
      );
      return;
    }
    try {
      const updated = await api.updateFarmProfile({
        ...form,
        budget_bdt: parsedBudget,
        plot_sections: sectionPayload,
      });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save farm profile');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/60 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && canDismiss && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="shrink-0 bg-emerald-950 px-6 py-4 text-white flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-300">
              {lang === 'bn' ? `ধাপ ${step} / ৩ · আমার খামার সেটআপ` : `STEP ${step} OF 3 · MY FARM PROFILE`}
            </div>
            <h2 className="text-lg font-extrabold">
              {lang === 'bn' ? 'আপনার খামারের তথ্য সংরক্ষণ করুন' : 'Save Your Personalized Farm Profile'}
            </h2>
          </div>
          {canDismiss && (
            <button
              onClick={onClose}
              className="rounded-xl p-1.5 text-emerald-200 hover:bg-white/15 cursor-pointer"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Auto-Detected Season Info Strip (No manual season selection!) */}
        {autoSeason && (
          <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-2 flex items-center justify-between text-xs text-emerald-900">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CalendarCheck className="h-3.5 w-3.5 text-emerald-700" />
              {tText(autoSeason.label, lang)}
            </span>
            <span className="text-[11px] text-emerald-700">
              {lang === 'bn' ? 'API থেকে অটো নির্ধারিত' : 'Auto-detected via API'}
            </span>
          </div>
        )}

        {/* Step Indicator */}
        <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50 text-xs font-bold">
          {[
            { num: 1 as const, icon: MapPin, bn: '১. লোকেশন ও খামার', en: '1. Location' },
            { num: 2 as const, icon: Sprout, bn: '২. জমি ও মাটি', en: '2. Land & Soil' },
            { num: 3 as const, icon: Wallet, bn: '৩. লেবার ও বাজেট', en: '3. Labor & Budget' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition cursor-pointer ${
                  step === s.num
                    ? 'border-emerald-700 text-emerald-900 bg-white'
                    : 'border-transparent text-slate-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? s.bn : s.en}</span>
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'আপনার খামারের নাম' : 'Farm / Plot Name'}
                </label>
                <input
                  type="text"
                  value={form.farm_name}
                  onChange={(e) => setForm({ ...form, farm_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'খামারের লোকেশন (GPS অথবা সার্চ করুন)' : 'Farm Location (GPS or Search)'}
                </label>
                <SmartLocationPicker
                  lang={lang}
                  value={{
                    name: form.location_name,
                    lat: form.home_lat,
                    lon: form.home_lon,
                    region_id: form.region_id,
                  }}
                  onSelect={(loc) => {
                    const reg = catalog?.regions.find((r) => r.id === loc.region_id);
                    setForm((prev) => ({
                      ...prev,
                      location_name: loc.name,
                      home_lat: loc.lat,
                      home_lon: loc.lon,
                      region_id: loc.region_id,
                      ...(reg ? { labor_wage_bdt: Math.min(1200, reg.default_labor_wage_bdt) } : {}),
                    }));
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'বর্তমানে কোন ফসল চাষ করছেন বা শুরু করতে চান?' : 'Active or Planned Crop'}
                </label>
                <select
                  value={form.current_crop_id}
                  onChange={(e) => setForm({ ...form, current_crop_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold"
                >
                  {(catalog?.crops ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'bn' ? `${c.name_bn} (${c.name_en})` : c.name_en}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'জমির পরিমাণ' : 'Plot Area'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0.5}
                      max={500}
                      step={0.5}
                      value={form.land_area}
                      onChange={(e) =>
                        {
                          const nextArea = Math.max(0.5, Number(e.target.value) || 1);
                          setForm({ ...form, land_area: nextArea });
                          setPlotSections((current) => {
                            if (current.length !== 2) return current;
                            return current.map((section, index) => ({
                              ...section,
                              area: String(Number((nextArea * (index === 0 ? 0.3 : 0.7)).toFixed(3))),
                            }));
                          });
                        }
                      }
                      className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold"
                    />
                    <select
                      value={form.area_unit}
                      onChange={(e) => setForm({ ...form, area_unit: e.target.value as AreaUnit })}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold"
                    >
                      {(Object.keys(UNIT_LABELS) as AreaUnit[]).map((u) => (
                        <option key={u} value={u}>
                          {tText(UNIT_LABELS[u], lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {form.area_unit === 'bigha' && (
                    <div className="mt-2 space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-600">
                        {lang === 'bn' ? 'আঞ্চলিক বিঘার মাপ (১ বিঘা = কত m²)' : 'Regional Bigha Standard'}
                      </label>
                      <select
                        value={form.bigha_standard ?? 'bd_standard_33_decimal'}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            bigha_standard: e.target.value as BighaStandard,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700"
                      >
                        {(catalog?.bigha_presets ?? [
                          { id: 'bd_standard_33_decimal' as BighaStandard, name_en: 'Bangladesh Standard (33 decimal · 1,335.46 m²)', name_bn: 'বাংলাদেশ প্রচলিত (৩৩ শতাংশ · ১,৩৩৫.৪৬ m²)' },
                          { id: 'bd_33_06_decimal' as BighaStandard, name_en: 'Bangladesh Legacy (33.06 decimal · 1,337.80 m²)', name_bn: 'বাংলাদেশ লিগ্যাসি (৩৩.০৬ শতাংশ · ১,৩৩৭.৮০ m²)' },
                          { id: 'custom' as BighaStandard, name_en: 'Custom Regional Bigha', name_bn: 'কাস্টম আঞ্চলিক বিঘা' },
                        ]).map((preset) => (
                          <option key={preset.id} value={preset.id}>
                            {lang === 'bn' ? preset.name_bn : preset.name_en}
                          </option>
                        ))}
                      </select>
                      {form.bigha_standard === 'custom' && (
                        <input
                          type="number"
                          min={50}
                          max={50000}
                          step={0.1}
                          value={form.custom_bigha_sqm ?? 1335.46}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              custom_bigha_sqm: Math.max(50, Number(e.target.value) || 1335.46),
                            })
                          }
                          placeholder={lang === 'bn' ? '১ বিঘা = বর্গমিটার' : 'Square meters per bigha'}
                          className="w-full rounded-xl border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'মাটির ধরন' : 'Soil Texture'}
                  </label>
                  <select
                    value={form.soil_type}
                    onChange={(e) => handleSoilChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold"
                  >
                    {Object.entries(SOIL_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {tText(v, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      {lang === 'bn' ? 'জমির আলাদা অংশের নাম দিন' : 'Divide the farm into named sections'}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {lang === 'bn'
                        ? 'প্রতিটি অংশের জমির আয়তন নির্দিষ্ট করুন। মোট অংশ অবশ্যই পুরো জমির সমান হবে।'
                        : 'Name each field and enter its area. All sections must equal the total farm area.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlotSections((current) => [
                      ...current,
                      {
                        name: lang === 'bn' ? `জমির অংশ ${current.length + 1}` : `Field section ${current.length + 1}`,
                        area: '0',
                        terrain_type: 'plain',
                      },
                    ])}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-800"
                  >
                    <Plus className="h-3 w-3" />
                    {lang === 'bn' ? 'অংশ যোগ' : 'Add section'}
                  </button>
                </div>

                <div className="space-y-2">
                  {plotSections.map((section, index) => (
                    <div key={index} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:grid-cols-[1fr_100px_130px_32px]">
                      <input
                        value={section.name}
                        onChange={(event) => setPlotSections((current) =>
                          current.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item),
                        )}
                        placeholder={lang === 'bn' ? 'যেমন: উত্তর পাশের জমি' : 'e.g. North field'}
                        className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold outline-none focus:border-emerald-600"
                      />
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={section.area}
                        onChange={(event) => setPlotSections((current) =>
                          current.map((item, itemIndex) => itemIndex === index ? { ...item, area: event.target.value } : item),
                        )}
                        className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold"
                      />
                      <select
                        value={section.terrain_type}
                        onChange={(event) => setPlotSections((current) =>
                          current.map((item, itemIndex) => itemIndex === index
                            ? { ...item, terrain_type: event.target.value as typeof item.terrain_type }
                            : item),
                        )}
                        className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold"
                      >
                        <option value="low">{lang === 'bn' ? 'নিচু' : 'Low land'}</option>
                        <option value="plain">{lang === 'bn' ? 'মাঝারি/সমতল' : 'Plain / medium'}</option>
                        <option value="high">{lang === 'bn' ? 'উঁচু' : 'High land'}</option>
                        <option value="haor">{lang === 'bn' ? 'হাওর' : 'Haor'}</option>
                      </select>
                      <button
                        type="button"
                        aria-label={lang === 'bn' ? 'অংশ মুছুন' : 'Remove section'}
                        disabled={plotSections.length <= 1}
                        onClick={() => setPlotSections((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-500">
                    {lang === 'bn' ? 'অংশভুক্ত আয়তন' : 'Sections total'}
                  </span>
                  <span className={
                    Math.abs(plotSections.reduce((sum, section) => sum + (Number(section.area) || 0), 0) - form.land_area) < 0.001
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }>
                    {plotSections.reduce((sum, section) => sum + (Number(section.area) || 0), 0).toFixed(2)} / {form.land_area} {form.area_unit}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3 flex items-center justify-between gap-2">
                <div className="text-xs text-emerald-900">
                  {lang === 'bn'
                    ? `অটো মাটি প্রোফাইল: N=${form.soil_n}, P=${form.soil_p}, K=${form.soil_k}, pH=${form.soil_ph}`
                    : `Auto soil profile: N=${form.soil_n}, P=${form.soil_p}, K=${form.soil_k}, pH=${form.soil_ph}`}
                </div>
                <button
                  type="button"
                  onClick={() => setShowLabNpk((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-300 px-2.5 py-1 text-[11px] font-bold text-emerald-800 shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  {lang === 'bn' ? 'ল্যাব রিপোর্ট' : 'Lab NPK/pH'}
                </button>
              </div>

              {showLabNpk && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Nitrogen (N): {form.soil_n}</label>
                    <input
                      type="range"
                      min={15}
                      max={180}
                      value={form.soil_n}
                      onChange={(e) => setForm({ ...form, soil_n: Number(e.target.value) })}
                      className="w-full accent-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Phosphorus (P): {form.soil_p}</label>
                    <input
                      type="range"
                      min={10}
                      max={120}
                      value={form.soil_p}
                      onChange={(e) => setForm({ ...form, soil_p: Number(e.target.value) })}
                      className="w-full accent-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Potassium (K): {form.soil_k}</label>
                    <input
                      type="range"
                      min={15}
                      max={160}
                      value={form.soil_k}
                      onChange={(e) => setForm({ ...form, soil_k: Number(e.target.value) })}
                      className="w-full accent-emerald-700"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Soil pH: {form.soil_ph.toFixed(1)}</label>
                    <input
                      type="range"
                      min={4.8}
                      max={8.2}
                      step={0.1}
                      value={form.soil_ph}
                      onChange={(e) => setForm({ ...form, soil_ph: Number(e.target.value) })}
                      className="w-full accent-emerald-700"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'bn'
                      ? `এলাকার লেবার মজুরি: ৳${form.labor_wage_bdt}/দিন`
                      : `Daily Labor Wage: ৳${form.labor_wage_bdt}/day`}
                  </label>
                  <input
                    type="range"
                    min={400}
                    max={1300}
                    step={25}
                    value={form.labor_wage_bdt}
                    onChange={(e) => setForm({ ...form, labor_wage_bdt: Number(e.target.value) })}
                    className="w-full accent-emerald-700 mt-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'মৌসুমি বিনিয়োগ বাজেট (টাকা)' : 'Seasonal Farm Budget (BDT)'}
                  </label>
                  <input
                    type="number"
                    min={5000}
                    max={50000000}
                    step={5000}
                    value={budgetText}
                    onChange={(e) => setBudgetText(e.target.value)}
                    onBlur={() => {
                      const clamped = Math.min(50000000, Math.max(5000, Number(budgetText) || 50000));
                      setBudgetText(String(clamped));
                      setForm((prev) => ({ ...prev, budget_bdt: clamped }));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'পছন্দের সার পদ্ধতি' : 'Preferred Fertilizer Strategy'}
                  </label>
                  <select
                    value={form.fertilizer_strategy}
                    onChange={(e) =>
                      setForm({ ...form, fertilizer_strategy: e.target.value as FertilizerStrategy })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold"
                  >
                    <option value="hybrid">
                      {lang === 'bn' ? 'সমন্বিত (জৈব + রাসায়নিক)' : 'Hybrid (INM Optimal)'}
                    </option>
                    <option value="organic">
                      {lang === 'bn' ? 'প্রাকৃতিক / জৈব সার' : 'Natural / Organic'}
                    </option>
                    <option value="chemical">
                      {lang === 'bn' ? 'রাসায়নিক সার' : 'Chemical Fertilizer'}
                    </option>
                  </select>
                </div>

                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.has_cold_storage}
                      onChange={(e) => setForm({ ...form, has_cold_storage: e.target.checked })}
                      className="h-4 w-4 accent-emerald-700"
                    />
                    {lang === 'bn' ? 'কোল্ড স্টোরেজ সুবিধা আছে' : 'Cold-Storage Access'}
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                {lang === 'bn' ? 'আগের ধাপ' : 'Back'}
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-900 cursor-pointer"
              >
                {lang === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-900 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {saving
                  ? lang === 'bn'
                    ? 'সেভ হচ্ছে...'
                    : 'Saving...'
                  : lang === 'bn'
                  ? 'খামার সেভ করুন ও সিদ্ধান্ত দেখুন'
                  : 'Save My Farm & Open Workspace'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};
