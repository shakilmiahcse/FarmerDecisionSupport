import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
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

export const CropAllocationModal: React.FC<Props> = ({
  open,
  cropId,
  editing,
  crops,
  lang,
  saving,
  onClose,
  onSubmit,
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

  useEffect(() => {
    if (!open) return;
    let active = true;
    setError(null);
    api.getFarmPlots()
      .then((loadedPlots) => {
        if (!active) return;
        setPlots(loadedPlots);
        const preferred = editing
          ? loadedPlots.find((plot) => plot.id === editing.plot_id)
          : loadedPlots.find((plot) => plot.is_default && plot.remaining_area > 0) ??
            loadedPlots.find((plot) => plot.remaining_area > 0);
        if (preferred) {
          setPlotId(preferred.id);
          setPlotQuery(preferred.name);
          if (editing?.plot_id === preferred.id) {
            const bSqm = preferred.bigha_sqm ?? 1335.46;
            setAllocatedArea(
              hectaresToArea(
                areaToHectares(editing.allocated_area, editing.area_unit, bSqm),
                preferred.area_unit,
                bSqm,
              ).toString(),
            );
          }
        }
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load plots.');
      });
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
    return () => {
      active = false;
    };
  }, [open, cropId, editing]);

  const selectedPlot = plots.find((plot) => plot.id === plotId) ?? null;
  const selectedSection = selectedPlot?.sections?.find((section) => section.id === sectionId) ?? null;
  const selectedCrop = crops.find((crop) => crop.id === selectedCropId) ?? null;
  const availableArea = useMemo(() => {
    if (!selectedPlot) return 0;
    if (selectedSection) return selectedSection.remaining_area;
    const bSqm = selectedPlot.bigha_sqm ?? 1335.46;
    const currentAllocation = editing?.plot_id === selectedPlot.id
      ? hectaresToArea(areaToHectares(editing.allocated_area, editing.area_unit, bSqm), selectedPlot.area_unit, bSqm)
      : 0;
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
          ? `এই জমিতে সর্বোচ্চ ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)} বরাদ্দ করা যাবে।`
          : `Available area is ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}.`,
      );
      return;
    }
    if (terrain === 'haor' && Boolean(floodStart) !== Boolean(floodEnd)) {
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
        terrain_type: terrain,
        sowing_date: sowingDate || undefined,
        flooded_start_month: terrain === 'haor' && floodStart ? Number(floodStart) : null,
        flooded_end_month: terrain === 'haor' && floodEnd ? Number(floodEnd) : null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save crop allocation.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="crop-allocation-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2 id="crop-allocation-title" className="text-lg font-extrabold text-slate-900">
              {editing
                ? lang === 'bn' ? 'ফসলের জমি বরাদ্দ সম্পাদনা' : 'Edit crop allocation'
                : lang === 'bn' ? 'নতুন ফসলের জমি বরাদ্দ' : 'Allocate land to a crop'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {lang === 'bn' ? 'প্রতিটি ফসলের অংশ, জমির ধরন ও ফলো-আপ আলাদা থাকবে।' : 'Each crop section gets its own land use and follow-up.'}
            </p>
          </div>
          <button type="button" disabled={saving} onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {!editing && (
            <div className="relative">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">{lang === 'bn' ? 'ফসল খুঁজুন' : 'Search crop'}</label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3">
                <Search className="h-4 w-4 text-slate-400" />
                <input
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
                  className="w-full py-3 text-sm outline-none"
                />
              </div>
              {cropPickerOpen && (
                <div className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                  {matchingCrops.map((crop) => (
                    <button
                      type="button"
                      key={crop.id}
                      onClick={() => {
                        setSelectedCropId(crop.id);
                        setCropQuery('');
                        setCropPickerOpen(false);
                      }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-emerald-50"
                    >
                      <span className="font-semibold">{lang === 'bn' ? crop.name_bn : crop.name_en}</span>
                      <span className="ml-2 text-xs text-slate-500">{crop.name_en} · {crop.category}</span>
                    </button>
                  ))}
                  {matchingCrops.length === 0 && <p className="px-3 py-2 text-xs text-slate-500">{lang === 'bn' ? 'কোনো ফসল মেলেনি' : 'No crops found'}</p>}
                </div>
              )}
            </div>
          )}
          {editing && selectedCrop && (
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950">
              {lang === 'bn' ? selectedCrop.name_bn : selectedCrop.name_en}
            </div>
          )}

          <div className="relative">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">{lang === 'bn' ? 'আগে থেকে থাকা জমি খুঁজুন' : 'Search existing plot'}</label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={plotQuery}
                disabled={Boolean(editing)}
                onFocus={() => setPlotPickerOpen(true)}
                onChange={(event) => {
                  setPlotQuery(event.target.value);
                  setPlotId(null);
                  setPlotPickerOpen(true);
                }}
                placeholder={lang === 'bn' ? 'জমির নাম বা অবস্থান লিখুন' : 'Type plot name or location'}
                className="w-full py-3 text-sm outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
              />
            </div>
            {plotPickerOpen && (
              <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                {matchingPlots.map((plot) => (
                  <button
                    type="button"
                    key={plot.id}
                    onClick={() => {
                      setPlotId(plot.id);
                      setPlotQuery(plot.name);
                      setAllocatedArea(
                        editing?.plot_id === plot.id
                          ? hectaresToArea(
                              areaToHectares(editing.allocated_area, editing.area_unit, plot.bigha_sqm ?? 1335.46),
                              plot.area_unit,
                              plot.bigha_sqm ?? 1335.46,
                            ).toString()
                          : '',
                      );
                      setPlotPickerOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-emerald-50"
                  >
                    <span><b>{plot.name}</b><span className="ml-2 text-xs text-slate-500">{plot.location_name}</span></span>
                    <span className="text-xs font-semibold text-emerald-800">{plot.remaining_area.toFixed(2)} {unitLabel(plot.area_unit, lang)} {lang === 'bn' ? 'বাকি' : 'free'}</span>
                  </button>
                ))}
                {matchingPlots.length === 0 && <p className="px-3 py-2 text-xs text-slate-500">{lang === 'bn' ? 'কোনো জমি মেলেনি—আগে জমি যোগ করুন।' : 'No plot found. Add a plot before allocating crops.'}</p>}
              </div>
            )}
          </div>

          {selectedPlot && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 sm:col-span-2">
                <b>{selectedPlot.name}</b> · {selectedPlot.used_area.toFixed(2)} / {selectedPlot.area.toFixed(2)} {unitLabel(selectedPlot.area_unit, lang)} {lang === 'bn' ? 'বরাদ্দ' : 'allocated'}
                {' · '}
                {editing
                  ? lang === 'bn'
                    ? `এই বরাদ্দসহ সর্বোচ্চ ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)} রাখা যাবে।`
                    : `Maximum size for this allocation (including its current area): ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}.`
                  : lang === 'bn'
                    ? `অবশিষ্ট ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}`
                    : `Remaining ${availableArea.toFixed(2)} ${unitLabel(selectedPlot.area_unit, lang)}`}
              </div>
              <label className="text-xs font-bold text-slate-700">
                {lang === 'bn' ? 'জমির নির্দিষ্ট অংশ/সেকশন' : 'Field section'}
                {editing ? (
                  <input required maxLength={100} value={sectionName} onChange={(event) => setSectionName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-emerald-600" />
                ) : (
                  <select
                    value={sectionId ?? ''}
                    onChange={(event) => {
                      const id = Number(event.target.value);
                      const section = selectedPlot.sections?.find((item) => item.id === id);
                      setSectionId(id || null);
                      setSectionName(section?.name ?? '');
                      setTerrain(section?.terrain_type ?? 'plain');
                    }}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal"
                  >
                    <option value="">নির্বাচন করুন / Select section</option>
                    {selectedPlot.sections?.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.name} · {section.remaining_area.toFixed(2)} {unitLabel(section.area_unit, lang)} {lang === 'bn' ? 'বাকি' : 'free'}
                      </option>
                    ))}
                  </select>
                )}
              </label>
              <label className="text-xs font-bold text-slate-700">
                {lang === 'bn' ? `আয়তন (${unitLabel(selectedPlot.area_unit, lang)})` : `Area (${unitLabel(selectedPlot.area_unit, lang)})`}
                <input required type="number" step="0.01" min="0.01" max={availableArea} value={allocatedArea} onChange={(event) => setAllocatedArea(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-emerald-600" />
              </label>
              <label className="text-xs font-bold text-slate-700">
                {lang === 'bn' ? 'জমির ধরন' : 'Terrain'}
                <select value={terrain} onChange={(event) => {
                  const value = event.target.value as CropAllocationPayload['terrain_type'];
                  setTerrain(value);
                  if (value !== 'haor') {
                    setFloodStart('');
                    setFloodEnd('');
                  }
                }} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal">
                  <option value="high">{lang === 'bn' ? 'উঁচু' : 'High land'}</option>
                  <option value="plain">{lang === 'bn' ? 'মাঝারি/সমতল' : 'Plain / medium'}</option>
                  <option value="low">{lang === 'bn' ? 'নিচু' : 'Low land'}</option>
                  <option value="haor">{lang === 'bn' ? 'হাওর' : 'Haor'}</option>
                </select>
              </label>
              <label className="text-xs font-bold text-slate-700">
                {lang === 'bn' ? 'বপন/রোপণের তারিখ' : 'Sowing / transplanting date'}
                <input type="date" value={sowingDate} onChange={(event) => setSowingDate(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-normal" />
              </label>
              {terrain === 'haor' && (
                <>
                  <label className="text-xs font-bold text-slate-700">
                    {lang === 'bn' ? 'প্লাবন শুরু' : 'Flood window starts'}
                    <select value={floodStart} onChange={(event) => setFloodStart(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal">
                      <option value="">{lang === 'bn' ? 'নির্বাচন করুন' : 'Select month'}</option>
                      {MONTHS.map((month, index) => <option key={month} value={index + 1}>{lang === 'bn' ? `${index + 1} মাস` : month}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    {lang === 'bn' ? 'প্লাবন শেষ' : 'Flood window ends'}
                    <select value={floodEnd} onChange={(event) => setFloodEnd(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal">
                      <option value="">{lang === 'bn' ? 'নির্বাচন করুন' : 'Select month'}</option>
                      {MONTHS.map((month, index) => <option key={month} value={index + 1}>{lang === 'bn' ? `${index + 1} মাস` : month}</option>)}
                    </select>
                  </label>
                  <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 sm:col-span-2">
                    {lang === 'bn'
                      ? 'প্লাবন-মাসে সতর্কতা দেখানো হবে, কিন্তু ফসল বা সেচ স্বয়ংক্রিয়ভাবে বন্ধ হবে না। পানির গভীরতা ও ধানের জাত স্থানীয়ভাবে যাচাই করুন।'
                      : 'Flood months trigger a field warning only. Crop choice and irrigation are not blocked automatically; verify water depth and variety locally.'}
                  </p>
                </>
              )}
            </div>
          )}

          {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">{error}</div>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" disabled={saving} onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 disabled:opacity-50">
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button type="submit" disabled={saving || !selectedPlot} className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {saving ? (lang === 'bn' ? 'সেভ হচ্ছে...' : 'Saving...') : editing ? (lang === 'bn' ? 'বরাদ্দ আপডেট' : 'Update allocation') : (lang === 'bn' ? 'ফসল শুরু করুন' : 'Start crop')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
