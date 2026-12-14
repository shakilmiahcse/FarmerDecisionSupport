import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Layers,
  MapPin,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sprout,
  Star,
  Trash2,
  Wallet,
  X,
} from './Icons';
import { formatBDT, SOIL_LABELS, tText, UNIT_LABELS } from '../i18n/translations';
import { useCurrency } from '../i18n/CurrencyContext';
import { PaginationControls } from './PaginationControls';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { showErrorAlert, showSuccessToast } from '../utils/sweetAlert';
import { api } from '../services/api';
import type {
  AreaUnit,
  BighaStandard,
  DecisionLogItem,
  FarmPlot,
  FarmProfileResponse,
  Lang,
  UserPublic,
} from '../types/api';

interface Props {
  lang: Lang;
  user: UserPublic;
  profile: FarmProfileResponse;
  logs: DecisionLogItem[];
  totalSavedBdt: number;
  onEditProfile: () => void;
}

type TerrainType = 'high' | 'plain' | 'low' | 'haor';

interface SectionDraft {
  name: string;
  area: string;
  terrain_type: TerrainType;
  soil_type: string;
}

const terrainLabel = (terrain: TerrainType, lang: Lang) => {
  if (terrain === 'low') return lang === 'bn' ? 'নিচু জমি' : 'Low land';
  if (terrain === 'high') return lang === 'bn' ? 'উঁচু জমি' : 'High land';
  if (terrain === 'haor') return lang === 'bn' ? 'হাওর' : 'Haor';
  return lang === 'bn' ? 'মাঝারি/সমতল জমি' : 'Plain / medium land';
};

const terrainBadgeClass = (terrain: TerrainType) => {
  if (terrain === 'high') return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60';
  if (terrain === 'low') return 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60';
  if (terrain === 'haor') return 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60';
  return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60';
};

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
  const [plotsLoading, setPlotsLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Add New Plot Modal state
  const [addPlotOpen, setAddPlotOpen] = useState(false);
  const [newPlotName, setNewPlotName] = useState('');
  const [newPlotLocation, setNewPlotLocation] = useState(profile.location_name);
  const [newPlotArea, setNewPlotArea] = useState('2');
  const [newPlotUnit, setNewPlotUnit] = useState<AreaUnit>(profile.area_unit);
  const [newPlotBighaStd, setNewPlotBighaStd] = useState<BighaStandard>(
    profile.bigha_standard ?? 'bd_standard_33_decimal',
  );
  const [newPlotCustomBigha, setNewPlotCustomBigha] = useState('');
  const [newPlotSections, setNewPlotSections] = useState<SectionDraft[]>([
    {
      name: lang === 'bn' ? 'মূল অংশ' : 'Main section',
      area: '2',
      terrain_type: 'plain',
      soil_type: profile.soil_type,
    },
  ]);

  // Edit Existing Plot Sections Modal state
  const [editingPlot, setEditingPlot] = useState<FarmPlot | null>(null);
  const [editSections, setEditSections] = useState<SectionDraft[]>([]);

  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useBodyScrollLock(addPlotOpen || Boolean(editingPlot));

  const loadPlots = () => {
    setPlotsLoading(true);
    api.getFarmPlots()
      .then((items) => setPlots(items))
      .catch(() => setPlots([]))
      .finally(() => setPlotsLoading(false));
  };

  useEffect(() => {
    loadPlots();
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

  const openAddPlotModal = () => {
    setModalError(null);
    setNewPlotName('');
    setNewPlotLocation(profile.location_name);
    setNewPlotArea('2');
    setNewPlotUnit(profile.area_unit);
    setNewPlotBighaStd(profile.bigha_standard ?? 'bd_standard_33_decimal');
    setNewPlotCustomBigha('');
    setNewPlotSections([
      {
        name: lang === 'bn' ? 'মূল অংশ' : 'Main section',
        area: '2',
        terrain_type: 'plain',
        soil_type: profile.soil_type,
      },
    ]);
    setAddPlotOpen(true);
  };

  const openEditSectionsModal = (plot: FarmPlot) => {
    setModalError(null);
    setEditingPlot(plot);
    if (plot.sections && plot.sections.length > 0) {
      setEditSections(
        plot.sections.map((s) => ({
          name: s.name,
          area: String(s.area),
          terrain_type: s.terrain_type,
          soil_type: s.soil_type || profile.soil_type,
        })),
      );
    } else {
      setEditSections([
        {
          name: lang === 'bn' ? 'মূল অংশ' : 'Main section',
          area: String(plot.area),
          terrain_type: 'plain',
          soil_type: profile.soil_type,
        },
      ]);
    }
  };

  const handleSetDefaultPlot = async (plotId: number) => {
    try {
      await api.setDefaultFarmPlot(plotId);
      const msg = lang === 'bn' ? 'ডিফল্ট জমি আপডেট হয়েছে।' : 'Default plot updated.';
      setBannerMsg(msg);
      showSuccessToast(msg);
      loadPlots();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update default plot.';
      setBannerMsg(msg);
      void showErrorAlert(lang === 'bn' ? 'আপডেট ব্যর্থ' : 'Update failed', msg);
    }
  };

  const handleCreatePlot = async (event: React.FormEvent) => {
    event.preventDefault();
    setModalError(null);
    const totalArea = Number(newPlotArea);
    if (!newPlotName.trim() || !Number.isFinite(totalArea) || totalArea <= 0) {
      setModalError(lang === 'bn' ? 'জমির সঠিক নাম ও আয়তন দিন।' : 'Enter a valid plot name and area.');
      return;
    }
    const parsedSections = newPlotSections.map((s) => ({
      name: s.name.trim(),
      area: Number(s.area),
      terrain_type: s.terrain_type,
      soil_type: s.soil_type || profile.soil_type,
    }));
    const sectionSum = parsedSections.reduce((acc, s) => acc + (Number.isFinite(s.area) ? s.area : 0), 0);
    if (
      parsedSections.some((s) => !s.name || !Number.isFinite(s.area) || s.area <= 0) ||
      Math.abs(sectionSum - totalArea) > 0.005
    ) {
      setModalError(
        lang === 'bn'
          ? `সব সেকশনের মোট আয়তন অবশ্যই ${totalArea.toFixed(2)} ${tText(UNIT_LABELS[newPlotUnit], lang)}-এর সমান হতে হবে।`
          : `All sections must add up to ${totalArea.toFixed(2)} ${tText(UNIT_LABELS[newPlotUnit], lang)}.`,
      );
      return;
    }
    setModalSaving(true);
    try {
      await api.createFarmPlot({
        name: newPlotName.trim(),
        location_name: newPlotLocation.trim() || profile.location_name,
        area: totalArea,
        area_unit: newPlotUnit,
        bigha_standard: newPlotUnit === 'bigha' ? newPlotBighaStd : undefined,
        custom_bigha_sqm:
          newPlotUnit === 'bigha' && newPlotBighaStd === 'custom' && Number(newPlotCustomBigha) > 0
            ? Number(newPlotCustomBigha)
            : null,
        sections: parsedSections,
      });
      setAddPlotOpen(false);
      const msg =
        lang === 'bn'
          ? 'নতুন জমি ও সেকশন সফলভাবে কনফিগার হয়েছে!'
          : 'New plot and sections configured!';
      setBannerMsg(msg);
      showSuccessToast(msg);
      loadPlots();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create plot.';
      setModalError(msg);
      void showErrorAlert(lang === 'bn' ? 'জমি যোগ করা যায়নি' : 'Could not save plot', msg);
    } finally {
      setModalSaving(false);
    }
  };

  const handleSaveEditedSections = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingPlot) return;
    setModalError(null);
    const parsedSections = editSections.map((s) => ({
      name: s.name.trim(),
      area: Number(s.area),
      terrain_type: s.terrain_type,
      soil_type: s.soil_type || profile.soil_type,
    }));
    const sectionSum = parsedSections.reduce((acc, s) => acc + (Number.isFinite(s.area) ? s.area : 0), 0);
    if (
      parsedSections.some((s) => !s.name || !Number.isFinite(s.area) || s.area <= 0) ||
      Math.abs(sectionSum - editingPlot.area) > 0.005
    ) {
      setModalError(
        lang === 'bn'
          ? `সব সেকশনের মোট আয়তন অবশ্যই ${editingPlot.area.toFixed(2)} ${tText(UNIT_LABELS[editingPlot.area_unit], lang)}-এর সমান হতে হবে।`
          : `All sections must add up to ${editingPlot.area.toFixed(2)} ${tText(UNIT_LABELS[editingPlot.area_unit], lang)}.`,
      );
      return;
    }
    setModalSaving(true);
    try {
      await api.updateFarmPlotSections(editingPlot.id, parsedSections);
      setEditingPlot(null);
      const msg =
        lang === 'bn'
          ? 'জমির সেকশন ও জমির ধরন সফলভাবে আপডেট হয়েছে।'
          : 'Plot sections and land types updated successfully.';
      setBannerMsg(msg);
      showSuccessToast(msg);
      loadPlots();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update sections.';
      setModalError(msg);
      void showErrorAlert(lang === 'bn' ? 'সেকশন আপডেট হয়নি' : 'Could not update sections', msg);
    } finally {
      setModalSaving(false);
    }
  };

  const newSectionsSum = newPlotSections.reduce((sum, s) => sum + (Number(s.area) || 0), 0);
  const newPlotAreaNum = Number(newPlotArea) || 0;
  const editSectionsSum = editSections.reduce((sum, s) => sum + (Number(s.area) || 0), 0);

  return (
    <div className="space-y-6">
      {bannerMsg && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            aria-label="Dismiss"
            className="rounded-lg p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* FIRST-CLASS LAND & PLOT CONFIGURATION MANAGER */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700">
              <Layers className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'জমি (প্লট) ও সেকশন কনফিগারেশন' : 'LAND PLOTS & FIELD SECTIONS'}
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900">
              {lang === 'bn'
                ? 'আপনার জমিগুলো একবার কনফিগার করুন — ফসল বরাদ্দে ধরন অটো নেবে'
                : 'Configure each plot and land type once — auto-inherited by crops'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {lang === 'bn'
                ? 'প্রতিটি জমির অংশে উঁচু, মাঝারি, নিচু বা হাওর ধরন ও মাটির ধরন নির্ধারণ করে রাখুন। নতুন ফসল শুরু করার সময় আর দ্বিতীয়বার জমির ধরন দিতে হবে না।'
                : 'Set terrain (high, medium, low, haor) and soil type per field section. New crop allocations inherit them automatically.'}
            </p>
          </div>
          <button
            type="button"
            onClick={openAddPlotModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {lang === 'bn' ? 'নতুন জমি (প্লট) যোগ করুন' : 'Add New Plot'}
          </button>
        </div>

        {plotsLoading && plots.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
            {lang === 'bn' ? 'জমির তথ্য লোড হচ্ছে...' : 'Loading configured plots...'}
          </div>
        ) : plots.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-3">
            <p className="text-sm text-slate-600">
              {lang === 'bn'
                ? 'এখনো কোনো জমি কনফিগার করা হয়নি। উপরের “নতুন জমি (প্লট) যোগ করুন” বাটনে ক্লিক করে আপনার প্রথম জমি যুক্ত করুন।'
                : 'No plots configured yet. Click “Add New Plot” above to set up your first plot and sections.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {plots.map((plot) => {
              const unitStr = tText(UNIT_LABELS[plot.area_unit], lang);
              return (
                <div key={plot.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900">{plot.name}</h3>
                        {plot.is_default && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            <Star className="h-3 w-3 fill-current" />
                            {lang === 'bn' ? 'মূল জমি' : 'Default'}
                          </span>
                        )}
                        <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                          {plot.area.toFixed(2)} {unitStr}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                          {plot.location_name || profile.location_name}
                        </span>
                        <span>·</span>
                        <span>
                          {lang === 'bn'
                            ? `বরাদ্দ ${plot.used_area.toFixed(2)} / বাকি ${plot.remaining_area.toFixed(2)} ${unitStr}`
                            : `Used ${plot.used_area.toFixed(2)} / Free ${plot.remaining_area.toFixed(2)} ${unitStr}`}
                        </span>
                        {plot.area_unit === 'bigha' && plot.bigha_sqm && (
                          <>
                            <span>·</span>
                            <span>
                              {lang === 'bn'
                                ? `১ বিঘা = ${Math.round(plot.bigha_sqm)} বর্গমি.`
                                : `1 bigha = ${Math.round(plot.bigha_sqm)} m²`}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!plot.is_default && (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultPlot(plot.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Star className="h-3.5 w-3.5" />
                          {lang === 'bn' ? 'মূল জমি করুন' : 'Set Default'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditSectionsModal(plot)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        {lang === 'bn' ? 'সেকশন কনফিগার করুন' : 'Configure Sections'}
                      </button>
                    </div>
                  </div>

                  {plot.sections && plot.sections.length > 0 ? (
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {plot.sections.map((section) => (
                        <div key={section.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900 truncate">
                                <Sprout className="h-4 w-4 text-emerald-700 shrink-0" />
                                <span className="truncate">{section.name}</span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${terrainBadgeClass(section.terrain_type)}`}>
                                  {terrainLabel(section.terrain_type, lang)}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  {SOIL_LABELS[section.soil_type]
                                    ? tText(SOIL_LABELS[section.soil_type], lang)
                                    : section.soil_type}
                                </span>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800">
                              {section.remaining_area.toFixed(2)} / {section.area.toFixed(2)} {tText(UNIT_LABELS[section.area_unit], lang)}
                            </span>
                          </div>
                          <div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                              <div className="h-full rounded-full bg-emerald-600" style={{ width: `${section.utilization_pct}%` }} />
                            </div>
                            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                              <span>{lang === 'bn' ? 'চাষে ব্যবহৃত' : 'In use'}: {section.used_area.toFixed(2)}</span>
                              <span>{section.utilization_pct}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {lang === 'bn'
                          ? 'এই জমিতে এখনো আলাদা সেকশন ভাগ করা হয়নি। “সেকশন কনফিগার করুন” থেকে অংশ ও ধরন যোগ করুন।'
                          : 'No sections defined for this plot yet. Use Configure Sections to divide it by land type.'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved Farm Profile Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              {lang === 'bn' ? 'সংরক্ষিত খামার প্রোফাইল (SQLite)' : 'PERSISTENT FARM PROFILE'}
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900">{profile.farm_name}</h2>
            <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-700" />
              {profile.location_name} ({profile.home_lat.toFixed(3)}°, {profile.home_lon.toFixed(3)}°) ·{' '}
              {user.identifier}
            </p>
          </div>
          <button
            onClick={onEditProfile}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Settings2 className="h-4 w-4" />
            {lang === 'bn' ? 'খামার প্রোফাইল ও বাজেট বদলান' : 'Edit Farm Profile & Budget'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'মূল জমির মাপ' : 'Primary Plot Size'}</div>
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

      {/* ADD NEW PLOT MODAL */}
      {addPlotOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !modalSaving) setAddPlotOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-plot-title"
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="shrink-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h2 id="add-plot-title" className="text-base font-extrabold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'নতুন জমি (প্লট) কনফিগার করুন' : 'Configure New Farm Plot'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn'
                      ? 'জমির নাম, মোট আয়তন ও অংশভিত্তিক জমির ধরন একবার সেট করে দিন।'
                      : 'Set plot size and land types once; crop allocations will inherit them automatically.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddPlotOpen(false)}
                  aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close dialog'}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreatePlot} className="min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-5 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="plot-name" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {lang === 'bn' ? 'জমির নাম' : 'Plot Name'}
                    </label>
                    <input
                      id="plot-name"
                      name="plot_name"
                      required
                      minLength={2}
                      value={newPlotName}
                      onChange={(e) => setNewPlotName(e.target.value)}
                      placeholder={lang === 'bn' ? 'যেমন: উত্তর পাড়ার জমি' : 'e.g. North Field'}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="plot-location" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {lang === 'bn' ? 'অবস্থান / মৌজা' : 'Location'}
                    </label>
                    <input
                      id="plot-location"
                      name="plot_location"
                      value={newPlotLocation}
                      onChange={(e) => setNewPlotLocation(e.target.value)}
                      placeholder={profile.location_name}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="plot-area" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {lang === 'bn' ? 'মোট আয়তন' : 'Total Area'}
                    </label>
                    <input
                      id="plot-area"
                      name="plot_area"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={newPlotArea}
                      onChange={(e) => {
                        setNewPlotArea(e.target.value);
                        if (newPlotSections.length === 1) {
                          setNewPlotSections([{ ...newPlotSections[0], area: e.target.value }]);
                        }
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="plot-unit" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {lang === 'bn' ? 'একক' : 'Area Unit'}
                    </label>
                    <select
                      id="plot-unit"
                      name="plot_unit"
                      value={newPlotUnit}
                      onChange={(e) => setNewPlotUnit(e.target.value as AreaUnit)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {(['bigha', 'decimal', 'acre', 'hectare', 'sqm'] as AreaUnit[]).map((u) => (
                        <option key={u} value={u}>
                          {tText(UNIT_LABELS[u], lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {newPlotUnit === 'bigha' && (
                  <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <div>
                      <label htmlFor="plot-bigha-std" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {lang === 'bn' ? 'আঞ্চলিক বিঘার মাপ' : 'Regional Bigha Preset'}
                      </label>
                      <select
                        id="plot-bigha-std"
                        value={newPlotBighaStd}
                        onChange={(e) => setNewPlotBighaStd(e.target.value as BighaStandard)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="bd_standard_33_decimal">
                          {lang === 'bn' ? 'প্রচলিত ৩৩ শতাংশ (১,৩৩৫ বর্গমি.)' : 'BD Standard 33 Decimal (1,335 m²)'}
                        </option>
                        <option value="bd_33_06_decimal">
                          {lang === 'bn' ? 'লিগ্যাসি ৩৩.০৬ শতাংশ (১,৩৩৮ বর্গমি.)' : 'Legacy 33.06 Decimal (1,338 m²)'}
                        </option>
                        <option value="bd_50_decimal">
                          {lang === 'bn' ? 'বৃহৎ ৫০ শতাংশ (২,০২৩ বর্গমি.)' : '50 Decimal Bigha (2,023 m²)'}
                        </option>
                        <option value="west_bengal_20_katha">
                          {lang === 'bn' ? '২০ কাঠা (১,৩৩৮ বর্গমি.)' : '20 Katha (1,338 m²)'}
                        </option>
                        <option value="custom">{lang === 'bn' ? 'কাস্টম বর্গমিটার' : 'Custom m²'}</option>
                      </select>
                    </div>
                    {newPlotBighaStd === 'custom' && (
                      <div>
                        <label htmlFor="plot-custom-sqm" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                          {lang === 'bn' ? '১ বিঘা = কত বর্গমিটার?' : 'Square meters per bigha'}
                        </label>
                        <input
                          id="plot-custom-sqm"
                          type="number"
                          min={50}
                          max={50000}
                          step="0.01"
                          required
                          value={newPlotCustomBigha}
                          onChange={(e) => setNewPlotCustomBigha(e.target.value)}
                          placeholder="1335.46"
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {lang === 'bn' ? 'জমির অংশ ও জমির ধরন' : 'Field Sections & Land Types'}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {lang === 'bn'
                          ? 'মোট অংশ অবশ্যই প্লটের মোট আয়তনের সমান হবে।'
                          : 'Sections must sum to the total plot area.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = Math.max(0, Number((newPlotAreaNum - newSectionsSum).toFixed(2)));
                        setNewPlotSections((curr) => [
                          ...curr,
                          {
                            name: lang === 'bn' ? `অংশ ${curr.length + 1}` : `Section ${curr.length + 1}`,
                            area: remaining > 0 ? String(remaining) : '0.5',
                            terrain_type: 'plain',
                            soil_type: profile.soil_type,
                          },
                        ]);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {lang === 'bn' ? 'আরেকটি অংশ যোগ' : 'Add Section'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {newPlotSections.map((section, idx) => (
                      <div key={idx} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-2.5 sm:grid-cols-[1.2fr_82px_138px_156px_32px] dark:border-slate-700 dark:bg-slate-900">
                        <input
                          name={`new_section_name_${idx}`}
                          value={section.name}
                          required
                          onChange={(e) =>
                            setNewPlotSections((curr) =>
                              curr.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                            )
                          }
                          placeholder={lang === 'bn' ? 'অংশের নাম' : 'Section name'}
                          className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <input
                          name={`new_section_area_${idx}`}
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={section.area}
                          onChange={(e) =>
                            setNewPlotSections((curr) =>
                              curr.map((item, i) => (i === idx ? { ...item, area: e.target.value } : item)),
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <select
                          name={`new_section_terrain_${idx}`}
                          value={section.terrain_type}
                          onChange={(e) =>
                            setNewPlotSections((curr) =>
                              curr.map((item, i) =>
                                i === idx ? { ...item, terrain_type: e.target.value as TerrainType } : item,
                              ),
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        >
                          <option value="high">{lang === 'bn' ? 'উঁচু জমি' : 'High land'}</option>
                          <option value="plain">{lang === 'bn' ? 'মাঝারি/সমতল' : 'Plain / medium'}</option>
                          <option value="low">{lang === 'bn' ? 'নিচু জমি' : 'Low land'}</option>
                          <option value="haor">{lang === 'bn' ? 'হাওর' : 'Haor'}</option>
                        </select>
                        <select
                          name={`new_section_soil_${idx}`}
                          value={section.soil_type}
                          onChange={(e) =>
                            setNewPlotSections((curr) =>
                              curr.map((item, i) => (i === idx ? { ...item, soil_type: e.target.value } : item)),
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        >
                          {Object.entries(SOIL_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {tText(v, lang)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={newPlotSections.length <= 1}
                          aria-label={lang === 'bn' ? 'অংশ মুছুন' : 'Remove section'}
                          onClick={() => setNewPlotSections((curr) => curr.filter((_, i) => i !== idx))}
                          className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-500 dark:text-slate-400">
                      {lang === 'bn' ? 'সেকশনগুলোর মোট আয়তন' : 'Sections total'}
                    </span>
                    <span
                      className={
                        Math.abs(newSectionsSum - newPlotAreaNum) < 0.005
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {newSectionsSum.toFixed(2)} / {newPlotAreaNum.toFixed(2)} {tText(UNIT_LABELS[newPlotUnit], lang)}
                    </span>
                  </div>
                </div>

                {modalError && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                    {modalError}
                  </div>
                )}

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={modalSaving}
                    onClick={() => setAddPlotOpen(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={modalSaving}
                    className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                  >
                    {modalSaving
                      ? lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...'
                      : lang === 'bn' ? 'জমি সংরক্ষণ করুন' : 'Save Plot'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* EDIT EXISTING PLOT SECTIONS MODAL */}
      {editingPlot &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !modalSaving) setEditingPlot(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-sections-title"
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="shrink-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h2 id="edit-sections-title" className="text-base font-extrabold text-slate-900 dark:text-white">
                    {lang === 'bn' ? `সেকশন কনফিগার — ${editingPlot.name}` : `Configure Sections — ${editingPlot.name}`}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn'
                      ? `মোট আয়তন: ${editingPlot.area.toFixed(2)} ${tText(UNIT_LABELS[editingPlot.area_unit], lang)} · প্রতিটি অংশের ধরন ও মাটি নির্ধারণ করুন।`
                      : `Total plot area: ${editingPlot.area.toFixed(2)} ${tText(UNIT_LABELS[editingPlot.area_unit], lang)} · Set terrain and soil type for each section.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPlot(null)}
                  aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close dialog'}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditedSections} className="min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-4 p-5">
                {editingPlot.used_area > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                    {lang === 'bn'
                      ? 'এই জমিতে বর্তমানে সক্রিয় ফসল বরাদ্দ আছে। সেকশন বদলাতে চাইলে আগে চলমান ফসলটি সম্পন্ন/আর্কাইভ করুন অথবা নতুন জমি যোগ করুন।'
                      : 'Active crops are currently allocated on this plot. Archive active crops before replacing sections, or add a new plot.'}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {lang === 'bn' ? 'জমির অংশসমূহ' : 'Field Sections'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const remaining = Math.max(0, Number((editingPlot.area - editSectionsSum).toFixed(2)));
                      setEditSections((curr) => [
                        ...curr,
                        {
                          name: lang === 'bn' ? `অংশ ${curr.length + 1}` : `Section ${curr.length + 1}`,
                          area: remaining > 0 ? String(remaining) : '0.5',
                          terrain_type: 'plain',
                          soil_type: profile.soil_type,
                        },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {lang === 'bn' ? 'অংশ যোগ' : 'Add Section'}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {editSections.map((section, idx) => (
                    <div key={idx} className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 sm:grid-cols-[1.2fr_82px_138px_156px_32px] dark:border-slate-700 dark:bg-slate-800/60">
                      <input
                        name={`edit_section_name_${idx}`}
                        value={section.name}
                        required
                        onChange={(e) =>
                          setEditSections((curr) =>
                            curr.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                          )
                        }
                        placeholder={lang === 'bn' ? 'অংশের নাম' : 'Section name'}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <input
                        name={`edit_section_area_${idx}`}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={section.area}
                        onChange={(e) =>
                          setEditSections((curr) =>
                            curr.map((item, i) => (i === idx ? { ...item, area: e.target.value } : item)),
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <select
                        name={`edit_section_terrain_${idx}`}
                        value={section.terrain_type}
                        onChange={(e) =>
                          setEditSections((curr) =>
                            curr.map((item, i) =>
                              i === idx ? { ...item, terrain_type: e.target.value as TerrainType } : item,
                            ),
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="high">{lang === 'bn' ? 'উঁচু জমি' : 'High land'}</option>
                        <option value="plain">{lang === 'bn' ? 'মাঝারি/সমতল' : 'Plain / medium'}</option>
                        <option value="low">{lang === 'bn' ? 'নিচু জমি' : 'Low land'}</option>
                        <option value="haor">{lang === 'bn' ? 'হাওর' : 'Haor'}</option>
                      </select>
                      <select
                        name={`edit_section_soil_${idx}`}
                        value={section.soil_type}
                        onChange={(e) =>
                          setEditSections((curr) =>
                            curr.map((item, i) => (i === idx ? { ...item, soil_type: e.target.value } : item)),
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {Object.entries(SOIL_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {tText(v, lang)}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={editSections.length <= 1}
                        aria-label={lang === 'bn' ? 'অংশ মুছুন' : 'Remove section'}
                        onClick={() => setEditSections((curr) => curr.filter((_, i) => i !== idx))}
                        className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'সেকশনগুলোর মোট আয়তন' : 'Sections total'}
                  </span>
                  <span
                    className={
                      Math.abs(editSectionsSum - editingPlot.area) < 0.005
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {editSectionsSum.toFixed(2)} / {editingPlot.area.toFixed(2)} {tText(UNIT_LABELS[editingPlot.area_unit], lang)}
                  </span>
                </div>

                {modalError && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                    {modalError}
                  </div>
                )}

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={modalSaving}
                    onClick={() => setEditingPlot(null)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={modalSaving || editingPlot.used_area > 0}
                    className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                  >
                    {modalSaving
                      ? lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...'
                      : lang === 'bn' ? 'সেকশন আপডেট করুন' : 'Update Sections'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
