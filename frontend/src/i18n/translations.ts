import type { AreaUnit, BilingualText, Lang, SeasonType } from '../types/api';

export function tText(text: BilingualText, lang: Lang): string {
  return lang === 'bn' ? text.bn : text.en;
}

export function formatBDT(
  amount: number,
  lang: Lang,
  currencyCode = 'BDT',
  perBdt = 1,
): string {
  const converted = amount * perBdt;
  return new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 0,
  }).format(converted);
}

export function formatWeight(kg: number, lang: Lang): string {
  if (lang === 'bn') {
    const maund = (kg / 40).toFixed(1);
    return `${maund} মন (${Math.round(kg).toLocaleString('en-IN')} কেজি)`;
  }
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(2)} t (${Math.round(kg).toLocaleString('en-US')} kg)`;
  }
  return `${Math.round(kg).toLocaleString('en-US')} kg`;
}

export const SOIL_LABELS: Record<string, BilingualText> = {
  loamy: { en: 'Loamy (Doash)', bn: 'দোআঁশ মাটি' },
  sandy_loam: { en: 'Sandy Loam (Bele-Doash)', bn: 'বেলে-দোআঁশ মাটি' },
  clay_loam: { en: 'Clay Loam (Etel-Doash)', bn: 'এঁটেল-দোআঁশ মাটি' },
  silt_loam: { en: 'Silt Loam (Poli-Doash)', bn: 'পলি-দোআঁশ মাটি' },
  clay: { en: 'Clay (Etel)', bn: 'এঁটেল মাটি' },
  sandy: { en: 'Sandy (Bele)', bn: 'বেলে মাটি' },
};

export const SEASON_LABELS: Record<SeasonType, BilingualText> = {
  rabi: { en: 'Rabi (Winter · Nov–Mar)', bn: 'রবি মৌসুম (শীতকাল · নভে–মার্চ)' },
  kharif_1: { en: 'Kharif-1 (Summer · Apr–Jul)', bn: 'খরিফ-১ (গ্রীষ্মকাল · এপ্রি–জুলাই)' },
  kharif_2: { en: 'Kharif-2 (Monsoon · Aug–Oct)', bn: 'খরিফ-২ (বর্ষাকাল · আগ–অক্টো)' },
};

export const UNIT_LABELS: Record<AreaUnit, BilingualText> = {
  bigha: { en: 'Bigha', bn: 'বিঘা' },
  decimal: { en: 'Decimal', bn: 'শতাংশ' },
  acre: { en: 'Acre', bn: 'একর' },
  hectare: { en: 'Hectare', bn: 'হেক্টর' },
  sqm: { en: 'm²', bn: 'বর্গমিটার' },
};

export const UI = {
  brandSubtitle: {
    en: 'Precision Farm Intelligence & Anti-Loss DSS',
    bn: 'কৃষি-সহায়ক ডিসিশন সাপোর্ট সিস্টেম',
  },
  tabs: {
    weather: { en: 'Weather & Irrigation', bn: 'আবহাওয়া ও সেচ সিদ্ধান্ত' },
    advisor: { en: 'ML Crop Advisor', bn: 'কোন ফসল লাগাবেন?' },
    market: { en: 'Market Crash Radar', bn: 'বাজার ঝুঁকি ও হুজুগে চাষ' },
    economics: { en: 'Cost & Profit Lab', bn: 'খরচ, লেবার ও সার লাভ' },
  },
  quickPresets: {
    en: 'Quick Farm Presets:',
    bn: 'দ্রুত খামার প্রিসেট:',
  },
  mlCardBtn: {
    en: 'ML Model Card',
    bn: 'ML মডেল রিপোর্ট',
  },
  liveWeather: {
    en: 'Live Open-Meteo',
    bn: 'লাইভ ওয়েদার API',
  },
  fallbackWeather: {
    en: 'Local Fallback',
    bn: 'লোকাল মডেল',
  },
  simulateRainOn: {
    en: 'Pre-Rain Alert Demo: ON',
    bn: 'বৃষ্টি সতর্কতা ডেমো: চালু',
  },
  simulateRainOff: {
    en: 'Test "Rain Coming" Hold',
    bn: 'বৃষ্টির আগে সেচ বন্ধ টেস্ট করুন',
  },
};
