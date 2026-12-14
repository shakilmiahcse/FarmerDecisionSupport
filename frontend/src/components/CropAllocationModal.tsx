import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Search, Settings2, X } from './Icons';
import { SOIL_LABELS, tText } from '../i18n/translations';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { showErrorAlert } from '../utils/sweetAlert';
import { api } from '../services/api';
import type {
  ActiveCropFollowUp,
  AreaUnit,
  CropMeta,
  FarmPlot,
  Lang,
} from '../types/api';

export interface CropAllocationPayload {
  crop_id: string;
  plot_id: number;
  section_id?: number;
  section_name: string;
  allocated_area: number;
  area_unit: AreaUnit;
  terrain_type: 'high' | 'plain' | 'low' | 'haor';
  sowing_date?: string;
  flooded_start_month: number | null;
  flooded_end_month: number | null;
}

interface Props {
  open: boolean;
  cropId: string | null;
  editing: ActiveCropFollowUp | null;
  crops: CropMeta[];
  lang: Lang;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: CropAllocationPayload) => Promise<void>;
  onOpenLandConfig?: () => void;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SQM_PER_ACRE = 4046.8564224;
const SQM_PER_DECIMAL = SQM_PER_ACRE / 100;
const SQM_PER_HECTARE = 10000;

const areaToHectares = (area: number, unit: AreaUnit, bighaSqm = 1335.46) => {
  if (unit === 'sqm') return area / SQM_PER_HECTARE;
  if (unit === 'decimal') return (area * SQM_PER_DECIMAL) / SQM_PER_HECTARE;
  if (unit === 'bigha') return (area * bighaSqm) / SQM_PER_HECTARE;
  if (unit === 'acre') return (area * SQM_PER_ACRE) / SQM_PER_HECTARE;
  return area;
};

const hectaresToArea = (hectares: number, unit: AreaUnit, bighaSqm = 1335.46) => {
  const sqm = hectares * SQM_PER_HECTARE;
  if (unit === 'sqm') return sqm;
  if (unit === 'decimal') return sqm / SQM_PER_DECIMAL;
  if (unit === 'bigha') return sqm / bighaSqm;
  if (unit === 'acre') return sqm / SQM_PER_ACRE;
  return hectares;
};

const unitLabel = (unit: AreaUnit, lang: Lang) => {
  if (lang === 'bn') {
    if (unit === 'bigha') return 'বিঘা';
    if (unit === 'decimal') return 'শতাংশ';
    if (unit === 'acre') return 'একর';
    if (unit === 'sqm') return 'বর্গমিটার';
    return 'হেক্টর';
  }
  return unit === 'sqm' ? 'm²' : unit;
};

const terrainLabel = (terrain: CropAllocationPayload['terrain_type'], lang: Lang) => {
  if (terrain === 'high') return lang === 'bn' ? 'উঁচু জমি' : 'High land';
  if (terrain === 'low') return lang === 'bn' ? 'নিচু জমি' : 'Low land';
  if (terrain === 'haor') return lang === 'bn' ? 'হাওর' : 'Haor';
  return lang === 'bn' ? 'মাঝারি/সমতল জমি' : 'Plain / medium land';
};

export const CropAllocationModal: React.FC<Props> = ({
  open,
  cropId,
  editing,
  crops,
  lang,
  saving,
  onClose,
  onSubmit,
  onOpenLandConfig,
}) => {
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [plotId, setPlotId] = useState<number | null>(null);
  const [sectionId, setSectionId] = useState<number | null>(null);
  const [plotQuery, setPlotQuery] = useState('');
  const [plotPickerOpen, setPlotPickerOpen] = useState(false);
  const [cropQuery, setCropQuery] = useState('');
  const [cropPickerOpen, setCropPickerOpen] = useState(false);
  const [selectedCropId, setSelectedCropId] = useState(cropId ?? '');
  const [sectionName, setSectionName] = useState('');
  const [allocatedArea, setAllocatedArea] = useState('');
  const [sowingDate, setSowingDate] = useState('');
  const [terrain, setTerrain] = useState<CropAllocationPayload['terrain_type']>('plain');
  const [floodStart, setFloodStart] = useState('');
  const [floodEnd, setFloodEnd] = useState('');
  const [error, setError] = useState<string | null>(null);

  useBodyScrollLock(open);

  const selectPlotAndAutoSection = (plot: FarmPlot, currentEditing: ActiveCropFollowUp | null) => {
    setPlotId(plot.id);
    setPlotQuery(plot.name);
    if (currentEditing?.plot_id === plot.id) {
      const bSqm = plot.bigha_sqm ?? 1335.46;
      setAllocatedArea(
        Number(
          hectaresToArea(
            areaToHectares(currentEditing.allocated_area, currentEditing.area_unit, bSqm),
            plot.area_unit,
            bSqm,
          ).toFixed(2),
        ).toString(),
      );
      const matchedSection =
        plot.sections?.find((s) => s.id === currentEditing.section_id) ??
        plot.sections?.find((s) => s.name.toLowerCase() === currentEditing.section_name.toLowerCase()) ??
        null;
      if (matchedSection) {
        setSectionId(matchedSection.id);
        setSectionName(matchedSection.name);
        setTerrain(matchedSection.terrain_type);
      }
      return;
    }

    const firstFreeSection =
      plot.sections?.find((s) => s.remaining_area > 0.001) ??
      plot.sections?.[0] ??
      null;
    if (firstFreeSection) {
      setSectionId(firstFreeSection.id);
      setSectionName(firstFreeSection.name);
      setTerrain(firstFreeSection.terrain_type);
      setAllocatedArea(firstFreeSection.remaining_area > 0 ? Number(firstFreeSection.remaining_area.toFixed(2)).toString() : '');
      if (firstFreeSection.terrain_type !== 'haor') {
        setFloodStart('');
        setFloodEnd('');
      }
    } else {
      setSectionId(null);
      setSectionName('');
      setTerrain('plain');
      setAllocatedArea(plot.remaining_area > 0 ? Number(plot.remaining_area.toFixed(2)).toString() : '');
    }
  };

  useEffect(() => {
    if (!open) return;
    let active = true;
    setError(null);
    setSelectedCropId(editing?.crop_id ?? cropId ?? '');
    setSectionName(editing?.section_name ?? '');
    setSowingDate(editing?.sowing_date ?? new Date().toISOString().slice(0, 10));
    setTerrain(editing?.terrain_type ?? 'plain');
    setFloodStart(editing?.flooded_start_month?.toString() ?? '');
    setFloodEnd(editing?.flooded_end_month?.toString() ?? '');
    setAllocatedArea(editing?.allocated_area.toString() ?? '');
    setPlotId(editing?.plot_id ?? null);
    setPlotQuery(editing?.plot_name ?? '');
    setSectionId(editing?.section_id ?? null);
    setCropQuery('');
    setPlotPickerOpen(false);
    setCropPickerOpen(false);

    api.getFarmPlots()
      .then((loadedPlots) => {
        if (!active) return;
        setPlots(loadedPlots);
        const preferred = editing
          ? loadedPlots.find((plot) => plot.id === editing.plot_id)
          : loadedPlots.find((plot) => plot.is_default && plot.remaining_area > 0) ??
            loadedPlots.find((plot) => plot.remaining_area > 0) ??
            loadedPlots[0];
        if (preferred) {
          selectPlotAndAutoSection(preferred, editing);
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load plots.');
      });
    return () => {
      active = false;
    };
  }, [open, cropId, editing]);

  const selectedPlot = plots.find((plot) => plot.id === plotId) ?? null;
  const selectedSection = selectedPlot?.sections?.find((section) => section.id === sectionId) ?? null;
  const selectedCrop = crops.find((crop) => crop.id === selectedCropId) ?? null;

  // Always derive terrain automatically from the configured section whenever one is linked
  const effectiveTerrain: CropAllocationPayload['terrain_type'] =
    selectedSection?.terrain_type ?? terrain;

  const availableArea = useMemo(() => {
    if (!selectedPlot) return 0;
    const bSqm = selectedPlot.bigha_sqm ?? 1335.46;
    const currentAllocation = editing?.plot_id === selectedPlot.id
      ? hectaresToArea(areaToHectares(editing.allocated_area, editing.area_unit, bSqm), selectedPlot.area_unit, bSqm)
      : 0;
    if (selectedSection) {
      const sameSectionEdit =
        editing &&
        editing.plot_id === selectedPlot.id &&
        (editing.section_id === selectedSection.id ||
          editing.section_name.toLowerCase() === selectedSection.name.toLowerCase());
      return selectedSection.remaining_area + (sameSectionEdit ? currentAllocation : 0);
    }
    return selectedPlot.remaining_area + currentAllocation;
  }, [editing, selectedPlot, selectedSection]);

  const matchingPlots = plots.filter((plot) =>
    `${plot.name} ${plot.location_name}`.toLocaleLowerCase().includes(plotQuery.trim().toLocaleLowerCase()),
  );
  const matchingCrops = crops.filter((crop) =>
    `${crop.name_en} ${crop.name_bn} ${crop.id} ${crop.category}`
      .toLocaleLowerCase()
      .includes(cropQuery.trim().toLocaleLowerCase()),
  ).slice(0, 12);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCropId || !selectedPlot || (!editing && !selectedSection)) {
      setError(lang === 'bn' ? 'ফসল ও জমির নির্দিষ্ট অংশ নির্বাচন করুন।' : 'Choose a crop and a named field section.');
      return;
    }
    if (!sectionName.trim()) {
      setError(lang === 'bn' ? 'ফসল, জমি ও জমির অংশ নির্বাচন করুন।' : 'Choose a crop, plot, and field section.');
      return;
    }
    const area = Number(allocatedArea);
    if (!Number.isFinite(area) || area <= 0 || area > availableArea + 1e-6) {
      setError(
        lang === 'bn'
          ? `এই অংশে সর্বোচ্চ ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)} বরাদ্দ করা যাবে।`
          : `Available area in this section is ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}.`,
      );
      return;
    }
    if (effectiveTerrain === 'haor' && Boolean(floodStart) !== Boolean(floodEnd)) {
      setError(lang === 'bn' ? 'প্লাবন শুরুর ও শেষের মাস দুটিই দিন।' : 'Provide both flood-window months.');
      return;
    }
    setError(null);
    try {
      await onSubmit({
        crop_id: selectedCropId,
        plot_id: selectedPlot.id,
        section_id: selectedSection?.id,
        section_name: selectedSection?.name ?? sectionName.trim(),
        allocated_area: area,
        area_unit: selectedPlot.area_unit,
        terrain_type: effectiveTerrain,
        sowing_date: sowingDate || undefined,
        flooded_start_month: effectiveTerrain === 'haor' && floodStart ? Number(floodStart) : null,
        flooded_end_month: effectiveTerrain === 'haor' && floodEnd ? Number(floodEnd) : null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save crop allocation.';
      setError(msg);
      void showErrorAlert(lang === 'bn' ? 'সংরক্ষণ করা যায়নি' : 'Could not save', msg);
    }
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="crop-allocation-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="shrink-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 id="crop-allocation-title" className="text-lg font-extrabold text-slate-900 dark:text-white">
              {editing
                ? lang === 'bn' ? 'ফসলের জমি বরাদ্দ সম্পাদনা' : 'Edit crop allocation'
                : lang === 'bn' ? 'নতুন ফসলের জমি বরাদ্দ' : 'Allocate land to a crop'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'bn'
                ? 'জমির অংশ বেছে নিলেই কনফিগার করা জমির ধরন ও মাটির তথ্য স্বয়ংক্রিয়ভাবে যুক্ত হবে।'
                : 'Select a configured field section—its terrain type and soil profile are inherited automatically.'}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close dialog'}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-5 p-5">
          {!editing && (
            <div className="relative">
              <label htmlFor="alloc-crop-search" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                {lang === 'bn' ? 'ফসল খুঁজুন' : 'Search crop'}
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-950">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  id="alloc-crop-search"
                  name="crop_search"
                  value={selectedCrop ? `${selectedCrop.name_en} · ${selectedCrop.name_bn}` : cropQuery}
                  onFocus={() => {
                    setCropPickerOpen(true);
                    setCropQuery('');
                    setSelectedCropId('');
                  }}
                  onChange={(event) => {
                    setCropQuery(event.target.value);
                    setSelectedCropId('');
                    setCropPickerOpen(true);
                  }}
                  placeholder={lang === 'bn' ? 'নাম বা ফসলের ধরন লিখুন' : 'Type a crop name or category'}
                  className="w-full bg-transparent py-2.5 text-sm text-slate-900 outline-none dark:text-slate-100"
                />
              </div>
              {cropPickerOpen && (
                <div className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  {matchingCrops.map((crop) => (
                    <button
                      type="button"
                      key={crop.id}
                      onClick={() => {
                        setSelectedCropId(crop.id);
                        setCropQuery('');
                        setCropPickerOpen(false);
                      }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-emerald-50 dark:text-slate-200 dark:hover:bg-emerald-950/60 cursor-pointer"
                    >
                      <span className="font-semibold">{lang === 'bn' ? crop.name_bn : crop.name_en}</span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{crop.name_en} · {crop.category}</span>
                    </button>
                  ))}
                  {matchingCrops.length === 0 && (
                    <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                      {lang === 'bn' ? 'কোনো ফসল মেলেনি' : 'No crops found'}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {editing && selectedCrop && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
              {lang === 'bn' ? selectedCrop.name_bn : selectedCrop.name_en}
            </div>
          )}

          <div className="relative">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="alloc-plot-search" className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {lang === 'bn' ? 'আগে থেকে কনফিগার করা জমি (প্লট)' : 'Configured farm plot'}
              </label>
              {onOpenLandConfig && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLandConfig();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 cursor-pointer"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'জমি / সেকশন কনফিগার করুন' : 'Configure plots & sections'}
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-950">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                id="alloc-plot-search"
                name="plot_search"
                value={plotQuery}
                disabled={Boolean(editing)}
                onFocus={() => setPlotPickerOpen(true)}
                onChange={(event) => {
                  setPlotQuery(event.target.value);
                  setPlotId(null);
                  setPlotPickerOpen(true);
                }}
                placeholder={lang === 'bn' ? 'জমির নাম বা অবস্থান লিখুন' : 'Type plot name or location'}
                className="w-full bg-transparent py-2.5 text-sm text-slate-900 outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-100"
              />
            </div>
            {plotPickerOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                {matchingPlots.map((plot) => (
                  <button
                    type="button"
                    key={plot.id}
                    onClick={() => {
                      selectPlotAndAutoSection(plot, editing);
                      setPlotPickerOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-slate-800 hover:bg-emerald-50 dark:text-slate-200 dark:hover:bg-emerald-950/60 cursor-pointer"
                  >
                    <span>
                      <b>{plot.name}</b>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{plot.location_name}</span>
                    </span>
                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                      {plot.remaining_area.toFixed(2)} {unitLabel(plot.area_unit, lang)} {lang === 'bn' ? 'বাকি' : 'free'}
                    </span>
                  </button>
                ))}
                {matchingPlots.length === 0 && (
                  <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'কোনো জমি মেলেনি—আগে জমি যোগ করুন।' : 'No plot found. Add a plot before allocating crops.'}
                  </p>
                )}
              </div>
            )}
          </div>

          {selectedPlot && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 sm:col-span-2 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <b>{selectedPlot.name}</b> · {lang === 'bn' ? 'মোট প্লট' : 'Plot total'}: {selectedPlot.area.toFixed(2)} {unitLabel(selectedPlot.area_unit, lang)} ({lang === 'bn' ? 'বরাদ্দ' : 'used'} {selectedPlot.used_area.toFixed(2)})
                  </span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">
                    {selectedSection
                      ? lang === 'bn'
                        ? `এই অংশে বাকি: ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}`
                        : `Section remaining: ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}`
                      : lang === 'bn'
                        ? `অবশিষ্ট: ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}`
                        : `Remaining: ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}`}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="alloc-section" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {lang === 'bn' ? 'জমির নির্দিষ্ট অংশ/সেকশন' : 'Field section'}
                </label>
                {editing ? (
                  <input
                    id="alloc-section"
                    name="section_name"
                    required
                    maxLength={100}
                    value={sectionName}
                    onChange={(event) => setSectionName(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                ) : (
                  <select
                    id="alloc-section"
                    name="section_id"
                    value={sectionId ?? ''}
                    onChange={(event) => {
                      const id = Number(event.target.value);
                      const section = selectedPlot.sections?.find((item) => item.id === id);
                      setSectionId(id || null);
                      setSectionName(section?.name ?? '');
                      if (section) {
                        setTerrain(section.terrain_type);
                        setAllocatedArea(
                          section.remaining_area > 0
                            ? Number(section.remaining_area.toFixed(2)).toString()
                            : '',
                        );
                        if (section.terrain_type !== 'haor') {
                          setFloodStart('');
                          setFloodEnd('');
                        }
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">{lang === 'bn' ? 'নির্বাচন করুন' : 'Select section'}</option>
                    {selectedPlot.sections?.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.name} ({terrainLabel(section.terrain_type, lang)}) · {section.remaining_area.toFixed(2)} {unitLabel(section.area_unit, lang)} {lang === 'bn' ? 'বাকি' : 'free'}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="alloc-area" className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {lang === 'bn' ? `আয়তন (${unitLabel(selectedPlot.area_unit, lang)})` : `Area (${unitLabel(selectedPlot.area_unit, lang)})`}
                  </label>
                  {availableArea > 0 && (
                    <button
                      type="button"
                      onClick={() => setAllocatedArea(Number(availableArea.toFixed(2)).toString())}
                      className="text-[11px] font-bold text-emerald-700 hover:underline dark:text-emerald-400 cursor-pointer"
                    >
                      {lang === 'bn' ? `সবটুকু (${availableArea.toFixed(2)})` : `Use max (${availableArea.toFixed(2)})`}
                    </button>
                  )}
                </div>
                <input
                  id="alloc-area"
                  name="allocated_area"
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={availableArea}
                  value={allocatedArea}
                  onChange={(event) => setAllocatedArea(event.target.value)}
                  placeholder={availableArea > 0 ? availableArea.toFixed(2) : '0.50'}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              {/* Auto-inherited Land Type from configured section (no duplicate selection!) */}
              {selectedSection ? (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {lang === 'bn' ? 'জমির ধরন (স্বয়ংক্রিয়)' : 'Land Type (Auto-inherited)'}
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/90 bg-slate-50 px-3 py-2.5 text-sm dark:border-emerald-800/60 dark:bg-slate-800/70">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      {terrainLabel(selectedSection.terrain_type, lang)}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {SOIL_LABELS[selectedSection.soil_type]
                        ? tText(SOIL_LABELS[selectedSection.soil_type], lang)
                        : selectedSection.soil_type}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label htmlFor="alloc-terrain" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {lang === 'bn' ? 'জমির ধরন' : 'Terrain'}
                  </label>
                  <select
                    id="alloc-terrain"
                    name="terrain_type"
                    value={terrain}
                    onChange={(event) => {
                      const value = event.target.value as CropAllocationPayload['terrain_type'];
                      setTerrain(value);
                      if (value !== 'haor') {
                        setFloodStart('');
                        setFloodEnd('');
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="high">{lang === 'bn' ? 'উঁচু' : 'High land'}</option>
                    <option value="plain">{lang === 'bn' ? 'মাঝারি/সমতল' : 'Plain / medium'}</option>
                    <option value="low">{lang === 'bn' ? 'নিচু' : 'Low land'}</option>
                    <option value="haor">{lang === 'bn' ? 'হাওর' : 'Haor'}</option>
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="alloc-sowing-date" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {lang === 'bn' ? 'বপন/রোপণের তারিখ' : 'Sowing / transplanting date'}
                </label>
                <input
                  id="alloc-sowing-date"
                  name="sowing_date"
                  type="date"
                  value={sowingDate}
                  onChange={(event) => setSowingDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              {effectiveTerrain === 'haor' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="alloc-flood-start" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {lang === 'bn' ? 'প্লাবন শুরু' : 'Flood window starts'}
                    </label>
                    <select
                      id="alloc-flood-start"
                      name="flooded_start_month"
                      value={floodStart}
                      onChange={(event) => setFloodStart(event.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">{lang === 'bn' ? 'নির্বাচন করুন' : 'Select month'}</option>
                      {MONTHS.map((month, index) => (
                        <option key={month} value={index + 1}>
                          {lang === 'bn' ? `${index + 1} মাস` : month}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="alloc-flood-end" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {lang === 'bn' ? 'প্লাবন শেষ' : 'Flood window ends'}
                    </label>
                    <select
                      id="alloc-flood-end"
                      name="flooded_end_month"
                      value={floodEnd}
                      onChange={(event) => setFloodEnd(event.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">{lang === 'bn' ? 'নির্বাচন করুন' : 'Select month'}</option>
                      {MONTHS.map((month, index) => (
                        <option key={month} value={index + 1}>
                          {lang === 'bn' ? `${index + 1} মাস` : month}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 sm:col-span-2 dark:bg-amber-950/50 dark:text-amber-200">
                    {lang === 'bn'
                      ? 'প্লাবন-মাসে সতর্কতা দেখানো হবে, কিন্তু ফসল বা সেচ স্বয়ংক্রিয়ভাবে বন্ধ হবে না। পানির গভীরতা ও ধানের জাত স্থানীয়ভাবে যাচাই করুন।'
                      : 'Flood months trigger a field warning only. Crop choice and irrigation are not blocked automatically; verify water depth and variety locally.'}
                  </p>
                </>
              )}
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving || !selectedPlot}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? lang === 'bn' ? 'সেভ হচ্ছে...' : 'Saving...'
                : editing
                ? lang === 'bn' ? 'বরাদ্দ আপডেট' : 'Update allocation'
                : lang === 'bn' ? 'ফসল শুরু করুন' : 'Start crop'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
