import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Beaker,
  Bell,
  Check,
  CheckCircle2,
  CloudRain,
  Download,
  Sprout,
  TrendingDown,
  Wifi,
} from './Icons';
import { api } from '../services/api';
import {
  requestNotificationPermission,
  sendDeviceNotification,
  type NotificationPermissionState,
  type UrgentFarmAlert,
} from '../services/notifications';
import type { LiveSocketStatus } from '../hooks/useLiveNotifications';
import { showInfoToast, showSuccessToast } from '../utils/sweetAlert';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  alerts: UrgentFarmAlert[];
  seenIds: Set<string>;
  unreadCount: number;
  permission: NotificationPermissionState;
  socketStatus: LiveSocketStatus;
  isInstalled: boolean;
  onMarkSeen: (id: string) => void;
  onMarkAllSeen: () => void;
  onPermissionChange: (next: NotificationPermissionState) => void;
  onNavigate: (page: UrgentFarmAlert['targetPage']) => void;
  onOpenInstallModal: () => void;
}

export const NotificationDropdown: React.FC<Props> = ({
  lang,
  alerts,
  seenIds,
  unreadCount,
  permission,
  socketStatus,
  isInstalled,
  onMarkSeen,
  onMarkAllSeen,
  onPermissionChange,
  onNavigate,
  onOpenInstallModal,
}) => {
  const [open, setOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    onPermissionChange(res);
    if (res === 'granted') {
      await sendDeviceNotification({
        title: lang === 'bn' ? 'AgriPulse নোটিফিকেশন চালু হয়েছে' : 'AgriPulse Alerts Enabled',
        body:
          lang === 'bn'
            ? 'এখন থেকে লাইভ WebSocket ও জরুরি খামার সতর্কতা সরাসরি ফোনে পাবেন।'
            : 'You will now receive live WebSocket farm alerts directly on your device.',
        tag: 'agripulse-notif-enabled',
        targetPage: 'overview',
      });
      showSuccessToast(lang === 'bn' ? 'ডিভাইস নোটিফিকেশন চালু হয়েছে!' : 'Device notifications enabled!');
    } else if (res === 'denied') {
      showInfoToast(
        lang === 'bn'
          ? 'ব্রাউজার সাইট সেটিংস থেকে নোটিফিকেশন অনুমতি চালু করুন।'
          : 'Allow notifications in browser site settings.',
      );
    }
  };

  const handleTestLivePush = async () => {
    setTesting(true);
    try {
      await api.triggerTestLiveNotification();
      if (permission === 'granted') {
        showSuccessToast(
          lang === 'bn' ? 'সার্ভার থেকে লাইভ WebSocket অ্যালার্ট পাঠানো হয়েছে!' : 'Live WebSocket alert pushed from server!',
        );
      }
    } catch {
      showInfoToast(
        lang === 'bn' ? 'টেস্ট পুশ পাঠানো যায়নি।' : 'Could not send live test push.',
      );
    } finally {
      setTesting(false);
    }
  };

  const categoryIcon = (cat: UrgentFarmAlert['category']) => {
    if (cat === 'hydroponics') return Beaker;
    if (cat === 'weather') return CloudRain;
    if (cat === 'market') return TrendingDown;
    return Sprout;
  };

  const severityDot = (sev: UrgentFarmAlert['severity']) => {
    if (sev === 'critical') return 'bg-rose-500';
    if (sev === 'high') return 'bg-amber-500';
    return 'bg-sky-500';
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Topbar Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={lang === 'bn' ? 'জরুরি নোটিফিকেশন দেখুন' : 'Open urgent notifications'}
        title={lang === 'bn' ? 'জরুরি নোটিফিকেশন' : 'Urgent notifications'}
        className={`relative inline-flex items-center justify-center rounded-xl border p-2 transition cursor-pointer ${
          open
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
        }`}
      >
        <Bell className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 font-mono-num text-[9px] font-extrabold text-white shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Smart Anchored Notification Popover Dropdown */}
      {open && (
        <div
          role="menu"
          aria-label={lang === 'bn' ? 'নোটিফিকেশন তালিকা' : 'Notifications menu'}
          className="fixed inset-x-3 top-16 z-40 flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/15 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[400px] dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-black/50"
        >
          {/* Dropdown Header: Title + Live WebSocket Indicator + Mark All Read */}
          <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'নোটিফিকেশন' : 'Notifications'}
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 font-mono-num text-[10px] font-extrabold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                  {unreadCount} {lang === 'bn' ? 'নতুন' : 'new'}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  socketStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
                title="WebSocket Live Stream"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    socketStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {socketStatus === 'connected'
                  ? lang === 'bn' ? 'লাইভ' : 'Live'
                  : lang === 'bn' ? 'সংযোগ...' : 'Syncing'}
              </span>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllSeen}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50 transition cursor-pointer shrink-0"
              >
                <Check className="h-3 w-3" />
                {lang === 'bn' ? 'সব পড়া হয়েছে' : 'Mark all read'}
              </button>
            )}
          </div>

          {/* Compact Live Push & Device Permission Bar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              {permission === 'granted' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Wifi className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              )}
              {permission === 'granted'
                ? lang === 'bn' ? 'ফোন নোটিফিকেশন চালু' : 'Device alerts active'
                : lang === 'bn' ? 'ফোন নোটিফিকেশন বন্ধ' : 'Device alerts off'}
            </span>
            <div className="flex items-center gap-1.5">
              {permission !== 'granted' && (
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 cursor-pointer"
                >
                  {lang === 'bn' ? 'চালু করুন' : 'Enable'}
                </button>
              )}
              <button
                type="button"
                disabled={testing}
                onClick={handleTestLivePush}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
              >
                {testing
                  ? lang === 'bn' ? 'পাঠানো হচ্ছে...' : 'Pushing...'
                  : lang === 'bn' ? 'লাইভ টেস্ট' : 'Live Test'}
              </button>
            </div>
          </div>

          {/* Scrollable Alerts Body (Clipped cleanly inside rounded dropdown) */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800">
            {alerts.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'এই মুহূর্তে কোনো জরুরি বার্তা নেই।'
                  : 'You’re all caught up—no urgent farm alerts right now.'}
              </div>
            ) : (
              alerts.map((alert) => {
                const Icon = categoryIcon(alert.category);
                const isSeen = seenIds.has(alert.id);
                return (
                  <button
                    key={alert.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onMarkSeen(alert.id);
                      onNavigate(alert.targetPage);
                      setOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-left transition flex items-start gap-3 cursor-pointer ${
                      isSeen
                        ? 'bg-white opacity-75 hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                        : 'bg-emerald-50/45 hover:bg-emerald-50/80 dark:bg-emerald-950/25 dark:hover:bg-emerald-950/45'
                    }`}
                  >
                    <div className="relative mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-emerald-700 dark:bg-slate-800 dark:text-emerald-400">
                      <Icon className="h-3.5 w-3.5" />
                      <span
                        className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-slate-900 ${severityDot(alert.severity)}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs truncate ${
                            isSeen
                              ? 'font-semibold text-slate-700 dark:text-slate-300'
                              : 'font-extrabold text-slate-900 dark:text-white'
                          }`}
                        >
                          {lang === 'bn' ? alert.titleBn : alert.titleEn}
                        </span>
                        {!isSeen && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
                            title={lang === 'bn' ? 'অপঠিত' : 'Unread'}
                          />
                        )}
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        {lang === 'bn' ? alert.bodyBn : alert.bodyEn}
                      </p>
                    </div>
                    <ArrowRight className="mt-1.5 h-3 w-3 shrink-0 text-slate-400" />
                  </button>
                );
              })
            )}
          </div>

          {/* Subtle Footer Strip */}
          {!isInstalled && (
            <div className="shrink-0 border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenInstallModal();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50 transition cursor-pointer"
              >
                <Download className="h-3 w-3" />
                {lang === 'bn' ? 'ফোনে অ্যাপ ইনস্টল করে লাইভ অ্যালার্ট পান' : 'Install PWA app for instant alerts'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
