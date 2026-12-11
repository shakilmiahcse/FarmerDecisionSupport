import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  Copy,
  Droplets,
  Info,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import { api, getApiBaseUrl } from '../services/api';
import type { AreaUnit, FarmPlot, Lang, SoilSensorCreated, SoilSensorView } from '../types/api';

interface Props {
  lang: Lang;
  isTravelMode: boolean;
  readingsUsedInAdvice: number;
  defaultLocationName: string;
  onRefreshDecision: () => Promise<void>;
}

interface SensorDraft {
  name: string;
  zoneName: string;
  depthCm: string;
  dryReference: string;
  wetReference: string;
}

const EMPTY_DRAFT: SensorDraft = {
  name: '',
  zoneName: '',
  depthCm: '',
  dryReference: '',
  wetReference: '',
};

function formatReadingTime(value: string | null, lang: Lang): string {
  if (!value) return lang === 'bn' ? 'এখনও কোনো রিডিং আসেনি' : 'No reading received yet';
  return new Date(value).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US');
}

function formatAreaUnit(unit: AreaUnit, lang: Lang): string {
  if (lang === 'bn') {
    return unit === 'bigha' ? 'বিঘা' : unit === 'acre' ? 'একর' : 'হেক্টর';
  }
  return unit === 'bigha' ? 'bigha' : unit;
}

interface ModalFrameProps {
  titleId: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalFrame: React.FC<ModalFrameProps> = ({ titleId, onClose, children }) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[min(90vh,900px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {children}
      </div>
    </div>
  );
};

export const SoilSensorPanel: React.FC<Props> = ({
  lang,
  isTravelMode,
  readingsUsedInAdvice,
  defaultLocationName,
  onRefreshDecision,
}) => {
  const [sensors, setSensors] = useState<SoilSensorView[]>([]);
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [draft, setDraft] = useState<SensorDraft>(EMPTY_DRAFT);
  const [plotDraft, setPlotDraft] = useState({ name: '', area: '', areaUnit: 'bigha' as AreaUnit, locationName: '' });
  const [calibrationInputs, setCalibrationInputs] = useState<Record<number, { dry: string; wet: string }>>({});
  const [newSensor, setNewSensor] = useState<SoilSensorCreated | null>(null);
  const [selectedPlotId, setSelectedPlotId] = useState<number | null>(null);
  const [plotSearch, setPlotSearch] = useState('');
  const [plotDropdownOpen, setPlotDropdownOpen] = useState(false);
  const [selectionInitialized, setSelectionInitialized] = useState(false);
  const [sensorModalOpen, setSensorModalOpen] = useState(false);
  const [plotModalOpen, setPlotModalOpen] = useState(false);
  const [returnToSensorAfterPlot, setReturnToSensorAfterPlot] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingPlot, setSavingPlot] = useState(false);
  const [settingAdvicePlotId, setSettingAdvicePlotId] = useState<number | null>(null);
  const [refreshingDecision, setRefreshingDecision] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const hasLoaded = useRef(false);

  const refreshPlots = useCallback(async () => {
    try {
      setPlots(await api.getFarmPlots());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load farm plots.');
    }
  }, []);

  const refreshSensors = useCallback(async () => {
    if (!hasLoaded.current) setLoading(true);
    try {
      setSensors(await api.getSoilSensors());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load soil sensors.');
    } finally {
      hasLoaded.current = true;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSensors();
    void refreshPlots();
    const timer = window.setInterval(() => void refreshSensors(), 15_000);
    return () => window.clearInterval(timer);
  }, [refreshPlots, refreshSensors]);

  useEffect(() => {
    if (selectionInitialized) return;
    const preferredPlot = plots.find((plot) => plot.is_default) ?? plots[0];
    if (!preferredPlot) return;
    setSelectedPlotId(preferredPlot.id);
    setPlotSearch(preferredPlot.name);
    setSelectionInitialized(true);
  }, [plots, selectionInitialized]);

  const selectedPlot = plots.find((plot) => plot.id === selectedPlotId) ?? null;
  const plotSensors = useMemo(
    () => sensors.filter((sensor) => sensor.plot_id === selectedPlotId),
    [sensors, selectedPlotId],
  );
  const matchingPlots = useMemo(() => {
    const query = plotSearch.trim().toLocaleLowerCase();
    return plots.filter((plot) =>
      `${plot.name} ${plot.location_name}`.toLocaleLowerCase().includes(query),
    );
  }, [plotSearch, plots]);

  const openPlotModal = (fromSensorModal = false) => {
    setError(null);
    setPlotDraft((current) => ({
      ...current,
      locationName: current.locationName || defaultLocationName,
    }));
    setReturnToSensorAfterPlot(fromSensorModal);
    setSensorModalOpen(false);
    setPlotModalOpen(true);
  };

  const closePlotModal = () => {
    setPlotModalOpen(false);
    if (returnToSensorAfterPlot) setSensorModalOpen(true);
    setReturnToSensorAfterPlot(false);
  };

  const handleCreatePlot = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSavingPlot(true);
    try {
      const created = await api.createFarmPlot({
        name: plotDraft.name,
        area: Number(plotDraft.area),
        area_unit: plotDraft.areaUnit,
        location_name: plotDraft.locationName,
      });
      setPlots((current) => [...current, created].sort((a, b) => {
        if (a.is_default !== b.is_default) return a.is_default ? -1 : 1;
        return a.name.localeCompare(b.name);
      }));
      setSelectedPlotId(created.id);
      setPlotSearch(created.name);
      setPlotDropdownOpen(false);
      setSelectionInitialized(true);
      setPlotDraft({ name: '', area: '', areaUnit: 'bigha', locationName: defaultLocationName });
      setPlotModalOpen(false);
      if (returnToSensorAfterPlot) setSensorModalOpen(true);
      setReturnToSensorAfterPlot(false);
      void refreshPlots();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add farm plot.');
    } finally {
      setSavingPlot(false);
    }
  };

  const handleSetAdvicePlot = async (plot: FarmPlot) => {
    if (plot.is_default) return;
    setError(null);
    setSettingAdvicePlotId(plot.id);
    try {
      await api.setDefaultFarmPlot(plot.id);
      setPlots((current) =>
        current.map((item) => ({ ...item, is_default: item.id === plot.id })),
      );
      await refreshPlots();
      await onRefreshDecision();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update the irrigation plot.');
    } finally {
      setSettingAdvicePlotId(null);
    }
  };

  const handleCreateSensor = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!selectedPlotId) {
      setError(
        lang === 'bn'
          ? 'সেন্সর যোগ করার আগে একটি জমি নির্বাচন বা নতুন জমি যোগ করুন।'
          : 'Select an existing plot or add a new plot before registering a sensor.',
      );
      return;
    }
    const dryProvided = draft.dryReference.trim() !== '';
    const wetProvided = draft.wetReference.trim() !== '';
    if (dryProvided !== wetProvided) {
      setError(
        lang === 'bn'
          ? 'ক্যালিব্রেশনের জন্য শুকনো ও field-capacity—দুই রেফারেন্সই দিতে হবে।'
          : 'Enter both the dry and field-capacity calibration references.',
      );
      return;
    }

    setSaving(true);
    try {
      const created = await api.createSoilSensor({
        plot_id: selectedPlotId,
        name: draft.name,
        zone_name: draft.zoneName,
        depth_cm: draft.depthCm ? Number(draft.depthCm) : null,
        dry_reference_pct: dryProvided ? Number(draft.dryReference) : null,
        wet_reference_pct: wetProvided ? Number(draft.wetReference) : null,
      });
      setNewSensor(created);
      setDraft(EMPTY_DRAFT);
      setSensorModalOpen(false);
      await refreshSensors();
      await onRefreshDecision();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register sensor.');
    } finally {
      setSaving(false);
    }
  };

  const handleCalibrate = async (sensor: SoilSensorView) => {
    const values = calibrationInputs[sensor.id] ?? {
      dry: sensor.dry_reference_pct?.toString() ?? '',
      wet: sensor.wet_reference_pct?.toString() ?? '',
    };
    const dry = Number(values.dry);
    const wet = Number(values.wet);
    if (!values.dry || !values.wet || !Number.isFinite(dry) || !Number.isFinite(wet) || wet <= dry) {
      setError(
        lang === 'bn'
          ? 'সঠিক ক্যালিব্রেশনের জন্য field-capacity রিডিং শুকনো রিডিংয়ের চেয়ে বেশি হতে হবে।'
          : 'The field-capacity reference must be higher than the dry reference.',
      );
      return;
    }

    setError(null);
    try {
      await api.calibrateSoilSensor(sensor.id, {
        dry_reference_pct: dry,
        wet_reference_pct: wet,
      });
      await refreshSensors();
      await onRefreshDecision();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sensor calibration.');
    }
  };

  const handleDeactivate = async (sensor: SoilSensorView) => {
    const confirmed = window.confirm(
      lang === 'bn'
        ? `${sensor.name} সেন্সরটি নিষ্ক্রিয় করবেন? এর API key আর কাজ করবে না।`
        : `Deactivate ${sensor.name}? Its API key will stop working.`,
    );
    if (!confirmed) return;

    setError(null);
    try {
      await api.deactivateSoilSensor(sensor.id);
      setNewSensor((current) => current?.id === sensor.id ? null : current);
      await refreshSensors();
      await onRefreshDecision();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate sensor.');
    }
  };

  const copyText = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setError(
        lang === 'bn'
          ? 'ক্লিপবোর্ডে কপি করা যায়নি। HTTPS বা নিরাপদ browser context ব্যবহার করুন।'
          : 'Could not copy to clipboard. Use HTTPS or a secure browser context.',
      );
    }
  };

  const handleRefreshDecision = async () => {
    setRefreshingDecision(true);
    setError(null);
    try {
      await onRefreshDecision();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh irrigation decision.');
    } finally {
      setRefreshingDecision(false);
    }
  };

  const activeSensorCount = sensors.filter((sensor) => sensor.is_active).length;
  const sensorsUsedInAdvice = isTravelMode ? 0 : readingsUsedInAdvice;
  const existingZoneNames = new Set(
    plotSensors
      .filter((sensor) => sensor.is_active)
      .map((sensor) => sensor.zone_name.trim().toLocaleLowerCase()),
  );
  const hasDuplicateZone = Boolean(
    draft.zoneName.trim() &&
      existingZoneNames.has(draft.zoneName.trim().toLocaleLowerCase()),
  );

  const ingestUrl = newSensor
    ? `${getApiBaseUrl().replace(/\/+$/, '')}/api/v1/iot/soil-sensors/${newSensor.device_uid}/readings`
    : '';
  const sampleRequest = newSensor
    ? [
        `curl -X POST "${ingestUrl}" \\`,
        '  -H "Content-Type: application/json" \\',
        `  -H "X-Sensor-Key: ${newSensor.api_key}" \\`,
        `  -d '{"moisture_pct": 28.4}'`,
      ].join('\n')
    : '';

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800">
              <Waves className="h-4 w-4" />
              {lang === 'bn' ? 'লাইভ ফিল্ড টেলিমেট্রি' : 'LIVE FIELD TELEMETRY'}
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {lang === 'bn' ? 'মাটির সেন্সর ও রিডিং' : 'Soil Sensors & Readings'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {lang === 'bn'
                ? 'আগে থেকে সংরক্ষিত জমি বেছে নিয়ে নির্দিষ্ট অংশে সেন্সর বসান। রিডিং ১৫ সেকেন্ড পরপর দেখা হয়; শুধু গত ৩০ মিনিটের ক্যালিব্রেটেড রিডিং সেচ-পরামর্শে ব্যবহৃত হবে।'
                : 'Choose a saved plot and define the exact installation zone. Readings refresh every 15 seconds; only fresh, calibrated readings influence irrigation advice.'}
            </p>
            {isTravelMode && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                {lang === 'bn'
                  ? 'ভ্রমণ মোড চালু: হোম-খামারের সেন্সর ভিন্ন লোকেশনের পরামর্শে ব্যবহৃত হচ্ছে না।'
                  : 'Travel mode is active: home-farm sensors are excluded from advice for the away location.'}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openPlotModal()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
            >
              <MapPin className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'জমি যোগ করুন' : 'Add a plot'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setSensorModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900"
            >
              <Plus className="h-3.5 w-3.5" />
              {lang === 'bn' ? 'নতুন সেন্সর' : 'Add sensor'}
            </button>
            <button
              type="button"
              onClick={() => void refreshSensors()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {lang === 'bn' ? 'রিডিং রিফ্রেশ' : 'Refresh readings'}
            </button>
            <button
              type="button"
              onClick={() => void handleRefreshDecision()}
              disabled={refreshingDecision}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              <Activity className="h-3.5 w-3.5" />
              {refreshingDecision
                ? lang === 'bn' ? 'আপডেট হচ্ছে...' : 'Updating...'
                : lang === 'bn' ? 'সেচ সিদ্ধান্ত আপডেট' : 'Refresh irrigation advice'}
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'সক্রিয় সেন্সর' : 'Active sensors'}</div>
            <div className="mt-0.5 text-xl font-extrabold text-slate-900">{activeSensorCount}</div>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3">
            <div className="text-[11px] text-emerald-800">
              {lang === 'bn' ? 'সিদ্ধান্তে ব্যবহৃত' : 'Used in advice'}
            </div>
            <div className="mt-0.5 text-xl font-extrabold text-emerald-900">{sensorsUsedInAdvice}</div>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 sm:col-span-1">
            {lang === 'bn'
              ? 'সেচ-পরামর্শের জন্য নির্ধারিত জমির fresh সেন্সরের মধ্যে সবচেয়ে কম calibrated index ব্যবহার হয়।'
              : 'Advice uses the driest fresh calibrated sensor on the plot selected for irrigation decisions.'}
          </div>
        </div>
      </section>

      {error && !sensorModalOpen && !plotModalOpen && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
          {error}
        </div>
      )}

      {newSensor && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold text-amber-950">
                {lang === 'bn' ? 'সেন্সর API key — এখনই সংরক্ষণ করুন' : 'Sensor API key — save it now'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                {lang === 'bn'
                  ? 'নিরাপত্তার জন্য key পরে আর দেখানো হবে না। সেন্সরের firmware-এ যুক্ত করুন; কারও সঙ্গে শেয়ার করবেন না।'
                  : 'For security, this key will not be shown again. Add it to the device firmware and keep it private.'}
              </p>
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-white p-2">
                  <code className="min-w-0 flex-1 break-all text-xs text-slate-800">{newSensor.api_key}</code>
                  <button type="button" onClick={() => void copyText('key', newSensor.api_key)} className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-xs font-bold text-amber-950">
                    {copied === 'key' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {lang === 'bn' ? 'কপি' : 'Copy'}
                  </button>
                </div>
                <div className="rounded-lg border border-amber-200 bg-white p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
                    <span>{lang === 'bn' ? 'ডিভাইস থেকে পাঠানোর নমুনা' : 'Example device request'}</span>
                    <button type="button" onClick={() => void copyText('request', sampleRequest)} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">
                      {copied === 'request' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {lang === 'bn' ? 'নমুনা কপি' : 'Copy example'}
                    </button>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-all text-[11px] leading-relaxed text-slate-800">{sampleRequest}</pre>
                </div>
                <button type="button" onClick={() => setNewSensor(null)} className="text-xs font-semibold text-amber-950 underline underline-offset-2">
                  {lang === 'bn' ? 'key সংরক্ষণ করেছি, বন্ধ করুন' : 'I saved the key, close this'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.7fr)]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-extrabold text-slate-900">
              {lang === 'bn' ? 'আমার সেন্সরসমূহ' : 'My sensors'}
            </h3>
            <span className="text-xs text-slate-500">
              {lang === 'bn' ? 'শেষ আপডেট' : 'Last poll'} · 15s
            </span>
          </div>

          {loading && sensors.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              {lang === 'bn' ? 'সেন্সর লোড হচ্ছে...' : 'Loading sensors...'}
            </div>
          ) : sensors.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Droplets className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                {lang === 'bn' ? 'এখনও কোনো সেন্সর যোগ করা হয়নি' : 'No sensors registered yet'}
              </p>
              {plots.length === 0 && (
                <div className="mt-3">
                  <p className="text-xs text-slate-500">
                    {lang === 'bn'
                      ? 'সেন্সর যোগ করার আগে প্রথমে জমির নাম ও পরিমাণ সংরক্ষণ করুন।'
                      : 'Save a plot name and area before registering its first sensor.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openPlotModal()}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {lang === 'bn' ? 'প্রথম জমি যোগ করুন' : 'Add your first plot'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            sensors.map((sensor) => {
              const inputs = calibrationInputs[sensor.id] ?? {
                dry: sensor.dry_reference_pct?.toString() ?? '',
                wet: sensor.wet_reference_pct?.toString() ?? '',
              };
              return (
                <article key={sensor.id} className={`rounded-2xl border bg-white p-4 shadow-sm ${sensor.is_active ? 'border-slate-200' : 'border-slate-100 opacity-70'}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-extrabold text-slate-900">{sensor.name}</h4>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sensor.is_active ? sensor.reading_is_fresh ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>
                          {!sensor.is_active
                            ? lang === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'
                            : sensor.reading_is_fresh
                            ? lang === 'bn' ? 'লাইভ' : 'LIVE'
                            : lang === 'bn' ? 'পুরনো / অপেক্ষমাণ' : 'STALE / WAITING'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">{sensor.plot_name}</span>
                        {' · '}
                        {sensor.zone_name}
                        {sensor.depth_cm ? ` · ${sensor.depth_cm} cm` : ''}
                        {' · ID '}
                        <code>{sensor.device_uid}</code>
                      </p>
                    </div>
                    {sensor.is_active && (
                      <button type="button" onClick={() => void handleDeactivate(sensor)} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                        <Trash2 className="h-3.5 w-3.5" />
                        {lang === 'bn' ? 'নিষ্ক্রিয়' : 'Deactivate'}
                      </button>
                    )}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="text-[11px] text-slate-500">{lang === 'bn' ? 'সেন্সরের raw রিডিং' : 'Raw sensor reading'}</div>
                      <div className="mt-0.5 text-2xl font-extrabold text-slate-900">
                        {sensor.latest_moisture_pct === null ? '—' : `${sensor.latest_moisture_pct}%`}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {formatReadingTime(sensor.latest_reading_at, lang)}
                      </div>
                    </div>
                    <div className={`rounded-xl p-3 ${sensor.calibrated_moisture_pct === null ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                      <div className="text-[11px] text-slate-600">{lang === 'bn' ? 'ক্যালিব্রেটেড আর্দ্রতা সূচক' : 'Calibrated moisture index'}</div>
                      <div className="mt-0.5 text-2xl font-extrabold text-slate-900">
                        {sensor.calibrated_moisture_pct === null ? '—' : `${sensor.calibrated_moisture_pct}%`}
                      </div>
                      <div className="text-[10px] text-slate-600">
                        {sensor.calibrated_moisture_pct === null
                          ? lang === 'bn' ? 'ক্যালিব্রেশন না হওয়া পর্যন্ত পরামর্শে ব্যবহৃত হবে না' : 'Excluded from advice until calibrated'
                          : lang === 'bn' ? 'শুকনো ও field-capacity রেফারেন্স থেকে' : 'Mapped from dry and field-capacity references'}
                      </div>
                    </div>
                  </div>

                  {sensor.is_active && (
                    <div className="mt-4 grid gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                      <label className="text-[11px] font-semibold text-slate-600">
                        {lang === 'bn' ? 'শুকনো মাটির raw %' : 'Dry-soil raw %'}
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={inputs.dry}
                          onChange={(event) => setCalibrationInputs((current) => ({
                            ...current,
                            [sensor.id]: { ...inputs, dry: event.target.value },
                          }))}
                          className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900"
                        />
                      </label>
                      <label className="text-[11px] font-semibold text-slate-600">
                        {lang === 'bn' ? 'field-capacity raw %' : 'Field-capacity raw %'}
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={inputs.wet}
                          onChange={(event) => setCalibrationInputs((current) => ({
                            ...current,
                            [sensor.id]: { ...inputs, wet: event.target.value },
                          }))}
                          className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900"
                        />
                      </label>
                      <button type="button" onClick={() => void handleCalibrate(sensor)} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900">
                        {lang === 'bn' ? 'ক্যালিব্রেট করুন' : 'Save calibration'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        <div className="space-y-5">
          <section className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-800" />
              <div className="space-y-3 text-xs leading-relaxed text-blue-950">
                <h3 className="font-extrabold">{lang === 'bn' ? 'ইনস্টল ও কানেকশন নির্দেশনা' : 'Installation & connection guide'}</h3>
                <ol className="list-decimal space-y-1.5 pl-4">
                  {lang === 'bn' ? (
                    <>
                      <li>একাধিক সেন্সরকে আলাদা জোনের নামে যোগ করুন; জোনের নাম বাস্তব প্লট/বেডের সঙ্গে মিলিয়ে রাখুন।</li>
                      <li>প্রস্তুতকারকের নির্দেশনা অনুযায়ী root-zone-এ বসান; জমির কিনারা, পানি জমা জায়গা বা emitter-এর ঠিক পাশে নয়। একই জোনের সেন্সর একই গভীরতায় বসান।</li>
                      <li>প্রতিটি সেন্সরের নিজস্ব API key একবারই দেখানো হয়। ESP32/গেটওয়েতে HTTPS, `X-Sensor-Key` header এবং JSON body ব্যবহার করুন।</li>
                      <li>প্রতি ৫ মিনিটে `moisture_pct` (0–100 raw %) পাঠান। নতুন সেন্সর reading এলে ৩০ মিনিটের মধ্যে “LIVE” হবে।</li>
                      <li>ক্যালিব্রেট করতে শুকনো মাটি ও field-capacity অবস্থায় একই সেন্সরের raw মান মেপে দিন। Air/water reading দিয়ে field calibration করবেন না।</li>
                    </>
                  ) : (
                    <>
                      <li>Register each placement with its own zone name so readings stay tied to the real bed/plot.</li>
                      <li>Install at the manufacturer-recommended root-zone depth; avoid field edges, standing water, and direct emitter placement. Keep depth consistent within a zone.</li>
                      <li>Each device has a one-time API key. Use HTTPS, the `X-Sensor-Key` header, and JSON from the sensor or gateway.</li>
                      <li>Send raw `moisture_pct` (0–100) every 5 minutes. A reading becomes stale after 30 minutes.</li>
                      <li>Calibrate with measured dry-soil and field-capacity readings for that sensor and soil. Do not use air/water readings as field calibration.</li>
                    </>
                  )}
                </ol>
                <p className="rounded-lg border border-blue-200 bg-white/80 p-2">
                  {lang === 'bn'
                    ? 'শুধু fresh ও calibrated সেন্সর সিদ্ধান্ত বদলায়; একাধিক সেন্সরের মধ্যে সবচেয়ে শুকনো সূচকটি ব্যবহার হয়। এটি প্রাথমিক advisory—সেচের আগে জোনের অবস্থা যাচাই করুন। পাম্প স্বয়ংক্রিয়ভাবে চালু/বন্ধ হয় না।'
                    : 'Only fresh, calibrated sensors affect advice; the driest index is used. This is decision support—verify the zone before irrigation. Pumps are not controlled automatically.'}
                </p>
              </div>
            </div>
          </section>
        </div>
      </section>

      {sensorModalOpen && (
        <ModalFrame
          titleId="soil-sensor-modal-title"
          onClose={() => setSensorModalOpen(false)}
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                {lang === 'bn' ? 'সেন্সর সেটআপ' : 'SENSOR SETUP'}
              </div>
              <h3 id="soil-sensor-modal-title" className="mt-1 text-lg font-extrabold text-slate-900">
                {lang === 'bn' ? 'নতুন সেন্সর যোগ করুন' : 'Add a new sensor'}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {lang === 'bn'
                  ? 'জমি নির্বাচন করুন, তারপর সেন্সরের ইনস্টল করা অংশ নির্দিষ্ট করুন।'
                  : 'Choose the saved plot, then identify the exact installation zone.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSensorModalOpen(false)}
              aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={(event) => void handleCreateSensor(event)} className="space-y-5 p-5 sm:p-6">
            {error && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="sensor-plot-search" className="mb-1.5 block text-xs font-bold text-slate-700">
                {lang === 'bn' ? 'জমি খুঁজুন ও নির্বাচন করুন *' : 'Search and select a plot *'}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="sensor-plot-search"
                  type="search"
                  role="combobox"
                  autoFocus
                  aria-expanded={plotDropdownOpen}
                  aria-controls="sensor-plot-options"
                  aria-autocomplete="list"
                  autoComplete="off"
                  value={plotSearch}
                  onFocus={() => setPlotDropdownOpen(true)}
                  onBlur={() => {
                    window.setTimeout(() => setPlotDropdownOpen(false), 100);
                  }}
                  onChange={(event) => {
                    setPlotSearch(event.target.value);
                    setSelectedPlotId(null);
                    setPlotDropdownOpen(true);
                  }}
                  placeholder={lang === 'bn' ? 'জমির নাম বা লোকেশন লিখুন...' : 'Search by plot name or location...'}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                {plotDropdownOpen && (
                  <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    <div
                      id="sensor-plot-options"
                      role="listbox"
                      className="max-h-56 overflow-y-auto p-1"
                    >
                      {matchingPlots.map((plot) => {
                        const installed = sensors.filter((sensor) => sensor.plot_id === plot.id);
                        const zones = [...new Set(installed.map((sensor) => sensor.zone_name))];
                        return (
                          <button
                            key={plot.id}
                            type="button"
                            role="option"
                            aria-selected={selectedPlotId === plot.id}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                              setSelectedPlotId(plot.id);
                              setPlotSearch(plot.name);
                              setPlotDropdownOpen(false);
                            }}
                            className={`w-full rounded-lg px-3 py-2.5 text-left hover:bg-emerald-50 ${
                              selectedPlotId === plot.id ? 'bg-emerald-50' : ''
                            }`}
                          >
                            <span className="flex items-center justify-between gap-3">
                              <span className="font-semibold text-slate-900">{plot.name}</span>
                              <span className="flex shrink-0 items-center gap-2">
                                {plot.is_default && (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-900">
                                    {lang === 'bn' ? 'সেচের জমি' : 'ADVICE PLOT'}
                                  </span>
                                )}
                                <span className="text-[11px] text-slate-500">
                                  {plot.area} {formatAreaUnit(plot.area_unit, lang)}
                                </span>
                              </span>
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate-500">
                              {plot.location_name || (lang === 'bn' ? 'লোকেশন উল্লেখ নেই' : 'Location not set')}
                            </span>
                            <span className="mt-1 block text-[11px] font-medium text-amber-800">
                              {zones.length > 0
                                ? `${lang === 'bn' ? 'সেন্সর আছে:' : 'Sensors installed:'} ${zones.join(' · ')}`
                                : lang === 'bn' ? 'এখনও কোনো অংশে সেন্সর নেই' : 'No sensor zones yet'}
                            </span>
                          </button>
                        );
                      })}
                      {matchingPlots.length === 0 && (
                        <p className="px-3 py-3 text-xs text-slate-500">
                          {plots.length === 0
                            ? lang === 'bn' ? 'এখনও জমি যোগ করা হয়নি। আগে জমি যোগ করুন।' : 'No saved plots yet. Add a plot first.'
                            : lang === 'bn' ? 'এই নামে কোনো জমি পাওয়া যায়নি।' : 'No plot matches this search.'}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => openPlotModal(true)}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-3 py-2.5 text-left text-xs font-bold text-emerald-800 hover:bg-emerald-50"
                    >
                      <Plus className="h-4 w-4" />
                      {lang === 'bn' ? 'নতুন জমি যোগ করুন' : 'Add a new plot'}
                    </button>
                  </div>
                )}
              </div>
              {selectedPlot && (
                <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 text-emerald-800" />
                      <div>
                        <div className="text-sm font-bold text-emerald-950">{selectedPlot.name}</div>
                        <div className="text-[11px] text-emerald-800">
                          {selectedPlot.area} {formatAreaUnit(selectedPlot.area_unit, lang)}
                          {selectedPlot.location_name ? ` · ${selectedPlot.location_name}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-emerald-900">
                      {selectedPlot.is_default
                        ? lang === 'bn' ? 'সেচের জন্য নির্বাচিত জমি' : 'Selected for irrigation advice'
                        : lang === 'bn' ? 'সেচের জমি নয়' : 'Not the advice plot'}
                    </span>
                  </div>
                  {!selectedPlot.is_default && (
                    <button
                      type="button"
                      onClick={() => void handleSetAdvicePlot(selectedPlot)}
                      disabled={settingAdvicePlotId === selectedPlot.id}
                      className="mt-2 text-[11px] font-bold text-emerald-900 underline underline-offset-2 disabled:opacity-60"
                    >
                      {settingAdvicePlotId === selectedPlot.id
                        ? lang === 'bn' ? 'আপডেট হচ্ছে...' : 'Updating...'
                        : lang === 'bn' ? 'সেচ-পরামর্শের জমি হিসেবে নির্বাচন করুন' : 'Use this plot for irrigation advice'}
                    </button>
                  )}
                  <div className="mt-2 border-t border-emerald-200 pt-2">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-900">
                      {lang === 'bn' ? 'এই জমির সেন্সর বসানোর অংশ' : 'Sensor zones on this plot'}
                    </div>
                    {plotSensors.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {plotSensors.map((sensor) => (
                          <span
                            key={sensor.id}
                            className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                              sensor.is_active ? 'bg-white text-emerald-900' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {sensor.zone_name} · {sensor.is_active
                              ? sensor.reading_is_fresh ? lang === 'bn' ? 'লাইভ' : 'LIVE' : lang === 'bn' ? 'অপেক্ষমাণ' : 'WAITING'
                              : lang === 'bn' ? 'নিষ্ক্রিয়' : 'INACTIVE'}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-emerald-800">
                        {lang === 'bn' ? 'এ জমিতে এখনো সেন্সর বসানো হয়নি।' : 'No sensors have been placed on this plot yet.'}
                      </p>
                    )}
                  </div>
                </div>
              )}
              {!selectedPlot && plots.length === 0 && (
                <button
                  type="button"
                  onClick={() => openPlotModal(true)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 underline underline-offset-2"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lang === 'bn' ? 'আগে জমি যোগ করুন' : 'Add a plot first'}
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">
                {lang === 'bn' ? 'সেন্সরের নাম *' : 'Sensor name *'}
                <input
                  required
                  minLength={1}
                  maxLength={80}
                  value={draft.name}
                  onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                  placeholder={lang === 'bn' ? 'যেমন: উত্তর পাশের সেন্সর' : 'e.g. North bed sensor'}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                {lang === 'bn' ? 'জমির কোন অংশে বসানো হবে? *' : 'Installation zone / part *'}
                <input
                  required
                  minLength={1}
                  maxLength={80}
                  value={draft.zoneName}
                  onChange={(event) => setDraft((current) => ({ ...current, zoneName: event.target.value }))}
                  placeholder={lang === 'bn' ? 'যেমন: উত্তর-পূর্ব বেড, সেকশন A' : 'e.g. North-east bed, Section A'}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
                {hasDuplicateZone && (
                  <span className="mt-1 block font-medium text-amber-800">
                    {lang === 'bn'
                      ? 'এই অংশে একটি সক্রিয় সেন্সর আছে—দ্বিতীয় সেন্সরটি একই জায়গায় বসানো নিশ্চিত করুন।'
                      : 'An active sensor already uses this zone. Confirm the second probe will be placed intentionally.'}
                  </span>
                )}
              </label>
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              {lang === 'bn' ? 'ইনস্টল গভীরতা (সেমি, ঐচ্ছিক)' : 'Installation depth (cm, optional)'}
              <input
                type="number"
                min="1"
                max="200"
                step="0.5"
                value={draft.depthCm}
                onChange={(event) => setDraft((current) => ({ ...current, depthCm: event.target.value }))}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            <div>
              <div className="text-xs font-bold text-slate-700">
                {lang === 'bn' ? 'ঐচ্ছিক: এই সেন্সরের ক্যালিব্রেশন' : 'Optional: calibrate this sensor'}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <label className="text-[11px] font-semibold text-slate-600">
                  {lang === 'bn' ? 'শুকনো মাটির raw %' : 'Dry-soil raw %'}
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={draft.dryReference}
                    onChange={(event) => setDraft((current) => ({ ...current, dryReference: event.target.value }))}
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="text-[11px] font-semibold text-slate-600">
                  {lang === 'bn' ? 'field-capacity raw %' : 'Field-capacity raw %'}
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={draft.wetReference}
                    onChange={(event) => setDraft((current) => ({ ...current, wetReference: event.target.value }))}
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>
              <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
                {lang === 'bn'
                  ? 'দুটি রেফারেন্সই দিতে হবে। যাচাইকৃত raw মান না থাকলে ফাঁকা রাখুন; ক্যালিব্রেশন না হওয়া পর্যন্ত রিডিং পরামর্শে যাবে না।'
                  : 'Provide both references or leave both blank. Uncalibrated readings are visible but excluded from irrigation advice.'}
              </p>
            </div>

            <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
              <button
                type="button"
                onClick={() => setSensorModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving || !selectedPlotId}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {saving
                  ? lang === 'bn' ? 'তৈরি হচ্ছে...' : 'Registering...'
                  : lang === 'bn' ? 'সেন্সর রেজিস্টার ও API key তৈরি' : 'Register sensor & create API key'}
              </button>
            </div>
          </form>
        </ModalFrame>
      )}

      {plotModalOpen && (
        <ModalFrame titleId="farm-plot-modal-title" onClose={closePlotModal}>
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                {lang === 'bn' ? 'জমির রেকর্ড' : 'LAND RECORD'}
              </div>
              <h3 id="farm-plot-modal-title" className="mt-1 text-lg font-extrabold text-slate-900">
                {lang === 'bn' ? 'নতুন জমি যোগ করুন' : 'Add a farm plot'}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {lang === 'bn'
                  ? 'জমি সংরক্ষণের পর এই জমির অংশ/জোনে সেন্সর যোগ করতে পারবেন।'
                  : 'After saving, register sensors for specific zones on this plot.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closePlotModal}
              aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={(event) => void handleCreatePlot(event)} className="space-y-4 p-5 sm:p-6">
            {error && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
                {error}
              </div>
            )}
            <label className="block text-xs font-semibold text-slate-700">
              {lang === 'bn' ? 'জমি/প্লটের নাম *' : 'Land / plot name *'}
              <input
                required
                autoFocus
                minLength={2}
                maxLength={100}
                value={plotDraft.name}
                onChange={(event) => setPlotDraft((current) => ({ ...current, name: event.target.value }))}
                placeholder={lang === 'bn' ? 'যেমন: উত্তর পাশের সবজি জমি' : 'e.g. North vegetable field'}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
              <label className="block text-xs font-semibold text-slate-700">
                {lang === 'bn' ? 'জমির পরিমাণ *' : 'Land area *'}
                <input
                  required
                  type="number"
                  min="0.01"
                  max="10000"
                  step="0.01"
                  value={plotDraft.area}
                  onChange={(event) => setPlotDraft((current) => ({ ...current, area: event.target.value }))}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                {lang === 'bn' ? 'একক *' : 'Unit *'}
                <select
                  value={plotDraft.areaUnit}
                  onChange={(event) => setPlotDraft((current) => ({ ...current, areaUnit: event.target.value as AreaUnit }))}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  <option value="bigha">{lang === 'bn' ? 'বিঘা' : 'Bigha'}</option>
                  <option value="acre">{lang === 'bn' ? 'একর' : 'Acre'}</option>
                  <option value="hectare">{lang === 'bn' ? 'হেক্টর' : 'Hectare'}</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">
              {lang === 'bn' ? 'লোকেশন (ঐচ্ছিক)' : 'Location (optional)'}
              <input
                maxLength={140}
                value={plotDraft.locationName}
                onChange={(event) => setPlotDraft((current) => ({ ...current, locationName: event.target.value }))}
                placeholder={lang === 'bn' ? 'গ্রাম, উপজেলা বা এলাকার নাম' : 'Village, district, or area'}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
              <button
                type="button"
                onClick={closePlotModal}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={savingPlot}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
              >
                <MapPin className="h-4 w-4" />
                {savingPlot
                  ? lang === 'bn' ? 'জমি সংরক্ষণ হচ্ছে...' : 'Saving plot...'
                  : lang === 'bn' ? 'জমি সংরক্ষণ করুন' : 'Save plot'}
              </button>
            </div>
          </form>
        </ModalFrame>
      )}
    </div>
  );
};
