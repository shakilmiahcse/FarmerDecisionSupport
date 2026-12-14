import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Compass, Home, MapPin, Navigation, X } from './Icons';
import { SOIL_LABELS, tText } from '../i18n/translations';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { SmartLocationPicker, type SelectedLocation } from './SmartLocationPicker';
import type { FarmProfileResponse, Lang, TravelOverrideInputs } from '../types/api';

interface Props {
  open: boolean;
  lang: Lang;
  homeProfile: FarmProfileResponse;
  activeTravel: TravelOverrideInputs | null;
  onClose: () => void;
  onApplyTravelMode: (override: TravelOverrideInputs) => void;
  onReturnHome: () => void;
  onUpdateHomeLocation: (loc: SelectedLocation) => void;
}

function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const TravelLocationModal: React.FC<Props> = ({
  open,
  lang,
  homeProfile,
  activeTravel,
  onClose,
  onApplyTravelMode,
  onReturnHome,
  onUpdateHomeLocation,
}) => {
  const [picked, setPicked] = useState<SelectedLocation>({
    name: activeTravel?.location_name ?? homeProfile.location_name,
    lat: activeTravel?.lat ?? homeProfile.home_lat,
    lon: activeTravel?.lon ?? homeProfile.home_lon,
    region_id: homeProfile.region_id,
  });
  const [travelSoil, setTravelSoil] = useState(activeTravel?.soil_type ?? homeProfile.soil_type);
  const [travelArea, setTravelArea] = useState(activeTravel?.land_area ?? homeProfile.land_area);
  const [travelWage, setTravelWage] = useState(activeTravel?.labor_wage ?? homeProfile.labor_wage_bdt);

  useBodyScrollLock(open);

  if (!open) return null;

  const distKm = calcDistanceKm(homeProfile.home_lat, homeProfile.home_lon, picked.lat, picked.lon);
  const isAway = distKm >= 15;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/60 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="shrink-0 flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Navigation className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-extrabold">
                {lang === 'bn' ? 'লোকেশন ও ভ্রমণ মোড' : 'Location & Travel Mode'}
              </h2>
              <p className="text-[11px] text-slate-300">
                {lang === 'bn'
                  ? 'বর্তমান GPS লোকেশন নিন অথবা ভ্রমণকালে অন্য এলাকার পরামর্শ দেখুন'
                  : 'Use live GPS or inspect a visited location with separate inputs'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 space-y-5">
          {/* Home Farm Reference */}
          <div className="flex items-center justify-between rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <Home className="h-4 w-4 text-emerald-700" />
              <div>
                <div className="font-bold text-emerald-950">
                  {lang === 'bn' ? 'সংরক্ষিত হোম খামার:' : 'Saved Home Farm:'} {homeProfile.location_name}
                </div>
                <div className="text-[11px] text-emerald-700">
                  {homeProfile.farm_name} ({homeProfile.home_lat.toFixed(2)}°, {homeProfile.home_lon.toFixed(2)}°)
                </div>
              </div>
            </div>
            {activeTravel && (
              <button
                type="button"
                onClick={() => {
                  onReturnHome();
                  onClose();
                }}
                className="rounded-xl bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800 cursor-pointer"
              >
                {lang === 'bn' ? 'হোমে ফিরুন' : 'Return Home'}
              </button>
            )}
          </div>

          {/* Google-Style Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'bn' ? 'নতুন লোকেশন সার্চ করুন বা GPS নিন' : 'Search Any Place or Use Current GPS'}
            </label>
            <SmartLocationPicker lang={lang} value={picked} onSelect={setPicked} />
          </div>

          {/* Location Change / Travel Detection Box */}
          {isAway ? (
            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/60 p-4 space-y-3.5">
              <div className="flex items-start gap-2 text-xs">
                <Compass className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-amber-950">
                    {lang === 'bn'
                      ? `ভ্রমণ / নতুন এলাকা শনাক্ত হয়েছে (হোম খামার থেকে ~${distKm} কিমি দূরে)`
                      : `Travel Location Detected (~${distKm} km away from Home Farm)`}
                  </div>
                  <p className="mt-0.5 text-amber-900/80">
                    {lang === 'bn'
                      ? 'আপনার মূল খামারের ডাটা পরিবর্তন না করেই এই নতুন জায়গার জন্য আলাদা মাটি, জমি ও লেবার মজুরি দিয়ে পরামর্শ দেখুন:'
                      : 'Provide separate temporary plot inputs for this visited location without changing your Home Farm:'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'এই এলাকার মাটি' : 'Local Soil'}
                  </label>
                  <select
                    value={travelSoil}
                    onChange={(e) => setTravelSoil(e.target.value)}
                    className="w-full rounded-xl border border-amber-200 bg-white px-2 py-2 text-xs font-semibold"
                  >
                    {Object.entries(SOIL_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {tText(v, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'জমির মাপ' : 'Area'}
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={travelArea}
                    onChange={(e) => setTravelArea(Math.max(0.5, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-amber-200 bg-white px-2.5 py-2 text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {lang === 'bn' ? 'লেবার মজুরি' : 'Labor (৳)'}
                  </label>
                  <input
                    type="number"
                    min={300}
                    max={3000}
                    step={50}
                    value={travelWage}
                    onChange={(e) => setTravelWage(Math.max(300, Number(e.target.value) || 650))}
                    className="w-full rounded-xl border border-amber-200 bg-white px-2.5 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onApplyTravelMode({
                      lat: picked.lat,
                      lon: picked.lon,
                      location_name: picked.name,
                      soil_type: travelSoil,
                      land_area: travelArea,
                      labor_wage: travelWage,
                    });
                    onClose();
                  }}
                  className="flex-1 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-amber-700 cursor-pointer"
                >
                  {lang === 'bn'
                    ? 'ভ্রমণ মোডে এই এলাকার পরামর্শ দেখুন'
                    : 'Use Separate Inputs for This Location'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateHomeLocation(picked);
                    onClose();
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  {lang === 'bn' ? 'হোম লোকেশন বদলান' : 'Set as Home'}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                {lang === 'bn'
                  ? 'আপনি আপনার হোম খামারের কাছাকাছিই আছেন। অন্য কোনো শহর/জেলা সার্চ করলে ভ্রমণ মোডের আলাদা ইনপুট অপশন চালু হবে।'
                  : 'Selected place is near your Home Farm. Search a distant district/city to activate Travel Mode separate inputs.'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
