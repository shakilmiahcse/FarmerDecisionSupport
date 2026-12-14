import type {
  ActiveCropFollowUp,
  HydroObservationAlertView,
  Lang,
  MarketRadarResponse,
  WeatherAdvisoryResponse,
} from '../types/api';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export interface UrgentFarmAlert {
  id: string;
  severity: 'critical' | 'high' | 'medium';
  category: 'weather' | 'hydroponics' | 'market' | 'crop';
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  targetPage: 'weather' | 'hydroponics' | 'market' | 'followup' | 'sensors';
  createdAt?: string;
}

const SENT_ALERTS_KEY = 'agripulse_sent_notifications_v1';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function sendDeviceNotification(options: {
  title: string;
  body: string;
  tag: string;
  targetPage?: string;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const payload = {
    body: options.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: options.tag,
    data: { targetPage: options.targetPage ?? 'overview' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(options.title, payload);
        return true;
      }
    }
    new Notification(options.title, payload);
    return true;
  } catch {
    return false;
  }
}

function getAlreadySentSet(): Set<string> {
  try {
    const raw = sessionStorage.getItem(SENT_ALERTS_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function markAlertSent(id: string): void {
  try {
    const set = getAlreadySentSet();
    set.add(id);
    sessionStorage.setItem(SENT_ALERTS_KEY, JSON.stringify([...set].slice(-80)));
  } catch {
    // ignore storage errors
  }
}

export async function dispatchNewUrgentAlerts(alerts: UrgentFarmAlert[], lang: Lang): Promise<number> {
  if (getNotificationPermission() !== 'granted') return 0;
  const sent = getAlreadySentSet();
  let delivered = 0;

  // Dispatch critical & high alerts automatically once per session
  const urgent = alerts.filter((a) => a.severity === 'critical' || a.severity === 'high');
  for (const alert of urgent.slice(0, 3)) {
    if (sent.has(alert.id)) continue;
    const ok = await sendDeviceNotification({
      title: lang === 'bn' ? alert.titleBn : alert.titleEn,
      body: lang === 'bn' ? alert.bodyBn : alert.bodyEn,
      tag: alert.id,
      targetPage: alert.targetPage,
    });
    if (ok) {
      markAlertSent(alert.id);
      delivered += 1;
    }
  }
  return delivered;
}

export function buildUrgentFarmAlerts(params: {
  weatherData: WeatherAdvisoryResponse | null;
  hydroAlerts: HydroObservationAlertView[];
  marketData: MarketRadarResponse | null;
  activeFollowups: ActiveCropFollowUp[];
}): UrgentFarmAlert[] {
  const list: UrgentFarmAlert[] = [];

  // 1. Open Hydroponic critical/high alerts (pH/EC/DO/pump/leak/pest)
  for (const ha of params.hydroAlerts) {
    if (ha.status === 'resolved') continue;
    const sev: UrgentFarmAlert['severity'] =
      ha.severity === 'critical' ? 'critical' : ha.severity === 'high' ? 'high' : 'medium';
    list.push({
      id: `hydro-${ha.id}-${ha.status}`,
      severity: sev,
      category: 'hydroponics',
      titleBn: `হাইড্রোপনিক জরুরি সতর্কতা: ${ha.title}`,
      titleEn: `Hydroponic Alert: ${ha.title}`,
      bodyBn: ha.details || ha.action_taken || 'পানির মান বা সিস্টেম দ্রুত পরীক্ষা করুন।',
      bodyEn: ha.details || ha.action_taken || 'Inspect reservoir parameters or pump immediately.',
      targetPage: 'hydroponics',
    });
  }

  // 2. Smart Irrigation (>80% Rain Hold, Urgent Irrigation, or Heat Stress)
  if (params.weatherData?.irrigation) {
    const irr = params.weatherData.irrigation;
    const status = irr.status;
    if (status === 'HOLD_RAIN_COMING' || status === 'IRRIGATE_NOW' || status === 'HEAT_STRESS_SPLIT') {
      list.push({
        id: `weather-irr-${status}-${Math.round(params.weatherData.rain_next_24h_mm)}`,
        severity: status === 'IRRIGATE_NOW' ? 'critical' : 'high',
        category: 'weather',
        titleBn:
          status === 'HOLD_RAIN_COMING'
            ? 'সেচ বিরতি সতর্কতা (বৃষ্টি আসছে)'
            : status === 'HEAT_STRESS_SPLIT'
            ? 'তাপপ্রবাহ ও বিভক্ত সেচ সতর্কতা'
            : 'জরুরি সেচ প্রয়োজন',
        titleEn:
          status === 'HOLD_RAIN_COMING'
            ? 'Irrigation Hold Alert (Rain Incoming)'
            : status === 'HEAT_STRESS_SPLIT'
            ? 'Heat Stress Split-Irrigation Alert'
            : 'Urgent Irrigation Needed',
        bodyBn: irr.headline.bn,
        bodyEn: irr.headline.en,
        targetPage: 'weather',
      });
    }
  }

  // 3. Severe Market Oversupply Alert
  if (params.marketData?.signals) {
    const highRisk = params.marketData.signals.find(
      (c) => c.oversupply_risk === 'HIGH' || c.action_badge === 'HERD_CRASH_TRAP',
    );
    if (highRisk) {
      list.push({
        id: `market-risk-${highRisk.crop_id}`,
        severity: 'medium',
        category: 'market',
        titleBn: `বাজারে দাম পতনের ঝুঁকি: ${highRisk.name.bn}`,
        titleEn: `Market Oversupply Risk: ${highRisk.name.en}`,
        bodyBn: highRisk.advisory.bn,
        bodyEn: highRisk.advisory.en,
        targetPage: 'market',
      });
    }
  }

  // 4. Pending Care Tasks on Active Soil Crop
  const firstActive = params.activeFollowups[0];
  if (firstActive) {
    const pendingTasks = firstActive.tasks.filter((t) => !t.completed);
    if (pendingTasks.length > 0) {
      list.push({
        id: `crop-tasks-${firstActive.id}-${pendingTasks.length}`,
        severity: 'medium',
        category: 'crop',
        titleBn: `${firstActive.crop_name.bn} পরিচর্যার ${pendingTasks.length}টি কাজ বাকি`,
        titleEn: `${pendingTasks.length} pending care tasks for ${firstActive.crop_name.en}`,
        bodyBn: pendingTasks[0].title.bn,
        bodyEn: pendingTasks[0].title.en,
        targetPage: 'followup',
      });
    }
  }

  const order = { critical: 0, high: 1, medium: 2 };
  return list.sort((a, b) => order[a.severity] - order[b.severity]);
}
