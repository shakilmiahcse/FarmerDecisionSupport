import React, { useEffect, useState } from 'react';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import { api } from '../services/api';
import type { Lang, LocationSearchResult } from '../types/api';

export interface SelectedLocation {
  name: string;
  lat: number;
  lon: number;
  region_id: string;
}

interface Props {
  lang: Lang;
  value: SelectedLocation;
  onSelect: (loc: SelectedLocation) => void;
  placeholder?: string;
}

export const SmartLocationPicker: React.FC<Props> = ({ lang, value, onSelect, placeholder }) => {
  const [query, setQuery] = useState(value.name);
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [openDropdown, setOpenDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    setQuery(value.name);
  }, [value.name]);

  useEffect(() => {
    if (!openDropdown) return;
    const timer = setTimeout(() => {
      setSearching(true);
      api
        .searchLocations(query)
        .then((res) => setResults(res.results))
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [query, openDropdown]);

  const handleUseCurrentGps = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError(
        lang === 'bn'
          ? 'আপনার ব্রাউজারে GPS সাপোর্ট নেই—নিচে এলাকার নাম সার্চ করুন।'
          : 'GPS is not supported in this browser—search your area below.'
      );
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          const rev = await api.reverseGeocode(lat, lon);
          const name = lang === 'bn' ? rev.location_name_bn : rev.location_name_en;
          setQuery(name);
          setOpenDropdown(false);
          onSelect({
            name,
            lat: rev.lat,
            lon: rev.lon,
            region_id: rev.nearest_region_id,
          });
        } catch {
          setGpsError(
            lang === 'bn'
              ? 'লোকেশন শনাক্ত করা যায়নি, অনুগ্রহ করে নাম লিখে খুঁজুন।'
              : 'Could not resolve GPS address; please search your city.'
          );
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setGpsError(
          lang === 'bn'
            ? 'GPS অনুমতি দেওয়া হয়নি—নিচে এলাকার নাম লিখে সিলেক্ট করুন।'
            : 'Location permission denied—type your village, city, or district below.'
        );
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  return (
    <div className="space-y-2 relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onFocus={() => setOpenDropdown(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpenDropdown(true);
            }}
            placeholder={
              placeholder ||
              (lang === 'bn'
                ? 'জেলা, উপজেলা বা শহরের নাম খুঁজুন (যেমন: Bogura, Rajshahi)...'
                : 'Search village, district, or city (Google Maps style)...')
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleUseCurrentGps}
          disabled={gpsLoading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition shrink-0 cursor-pointer disabled:opacity-60"
          title={lang === 'bn' ? 'মোবাইল GPS লোকেশন ব্যবহার করুন' : 'Use Current GPS Location'}
        >
          {gpsLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Crosshair className="h-4 w-4 text-emerald-700" />
          )}
          <span className="hidden sm:inline">
            {lang === 'bn' ? 'বর্তমান GPS' : 'Use GPS'}
          </span>
        </button>
      </div>

      {gpsError && <div className="text-[11px] font-medium text-amber-700">{gpsError}</div>}

      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <MapPin className="h-3 w-3 text-emerald-600" />
        <span>
          {value.name} ({value.lat.toFixed(3)}°, {value.lon.toFixed(3)}°)
        </span>
      </div>

      {openDropdown && (
        <div className="absolute left-0 right-0 top-12 z-40 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
          <div className="flex items-center justify-between bg-slate-50 px-3.5 py-2 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
            <span>
              {searching
                ? lang === 'bn'
                  ? 'লোকেশন খোঁজা হচ্ছে...'
                  : 'Searching locations...'
                : lang === 'bn'
                ? 'লোকেশন সাজেশন'
                : 'Location suggestions'}
            </span>
            <button
              type="button"
              onClick={() => setOpenDropdown(false)}
              className="text-emerald-700 font-bold hover:underline cursor-pointer"
            >
              {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
            {results.length === 0 && !searching ? (
              <div className="px-4 py-3 text-xs text-slate-500">
                {lang === 'bn' ? 'কোনো লোকেশন পাওয়া যায়নি' : 'No matching places found'}
              </div>
            ) : (
              results.map((r, idx) => (
                <button
                  key={`${r.lat}-${r.lon}-${idx}`}
                  type="button"
                  onClick={() => {
                    const chosenName = lang === 'bn' ? r.name_bn : r.name;
                    setQuery(chosenName);
                    setOpenDropdown(false);
                    onSelect({
                      name: chosenName,
                      lat: r.lat,
                      lon: r.lon,
                      region_id: r.region_id,
                    });
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50/70 transition flex items-start gap-2.5 cursor-pointer"
                >
                  <MapPin className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {lang === 'bn' ? r.name_bn : r.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {r.admin} · {r.country}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
