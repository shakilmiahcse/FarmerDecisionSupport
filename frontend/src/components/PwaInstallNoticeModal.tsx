import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  CheckCircle2,
  Download,
  Share2,
  Smartphone,
  Sprout,
  X,
} from './Icons';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendDeviceNotification,
  type NotificationPermissionState,
} from '../services/notifications';
import { showInfoToast, showSuccessToast } from '../utils/sweetAlert';
import type { Lang } from '../types/api';

interface Props {
  open: boolean;
  lang: Lang;
  canPromptNative: boolean;
  isInstalled: boolean;
  isIos: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'manual'>;
  onClose: () => void;
  onNotificationStateChange?: (state: NotificationPermissionState) => void;
}

export const PwaInstallNoticeModal: React.FC<Props> = ({
  open,
  lang,
  canPromptNative,
  isInstalled,
  isIos,
  onPromptInstall,
  onClose,
  onNotificationStateChange,
}) => {
  useBodyScrollLock(open);
  const [showManualSteps, setShowManualSteps] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermissionState>(getNotificationPermission);

  if (!open) return null;

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const outcome = await onPromptInstall();
      if (outcome === 'accepted') {
        showSuccessToast(
          lang === 'bn'
            ? 'AgriPulse অ্যাপ ইনস্টল হচ্ছে! হোম স্ক্রিন থেকে খুলতে পারবেন।'
            : 'AgriPulse DSS is installing to your device!',
        );
        onClose();
      } else if (outcome === 'manual') {
        setShowManualSteps(true);
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    setNotifPerm(result);
    onNotificationStateChange?.(result);
    if (result === 'granted') {
      await sendDeviceNotification({
        title: lang === 'bn' ? 'AgriPulse জরুরি নোটিফিকেশন চালু হয়েছে!' : 'AgriPulse Urgent Alerts Enabled!',
        body:
          lang === 'bn'
            ? 'এখন থেকে বৃষ্টি, সেচ বিরতি ও হাইড্রোপনিক pH/EC জরুরি সতর্কতা সরাসরি আপনার ডিভাইসে পাবেন।'
            : 'You will now receive urgent rain-hold, pump, and hydroponic pH/EC alerts directly on your device.',
        tag: 'agripulse-welcome-notif',
        targetPage: 'overview',
      });
      showSuccessToast(
        lang === 'bn' ? 'জরুরি নোটিফিকেশন চালু হয়েছে!' : 'Urgent notifications enabled!',
      );
    } else if (result === 'denied') {
      showInfoToast(
        lang === 'bn'
          ? 'ব্রাউজার সেটিংস থেকে নোটিফিকেশন অনুমতি চালু করুন।'
          : 'Enable notifications in browser site settings to receive alerts.',
      );
    }
  };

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
        aria-labelledby="pwa-install-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Clean Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b border-emerald-200/70 bg-gradient-to-r from-emerald-50 via-teal-50/60 to-amber-50/40 px-6 py-5 dark:border-slate-800 dark:from-slate-900 dark:via-emerald-950/40 dark:to-slate-900">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-md shadow-emerald-700/20 dark:bg-emerald-600">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Smartphone className="h-3 w-3" />
                {lang === 'bn' ? 'মোবাইল ও ডেস্কটপ অ্যাপ (PWA)' : 'INSTALLABLE NATIVE APP (PWA)'}
              </span>
              <h2 id="pwa-install-title" className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'ফোনে AgriPulse অ্যাপ ইনস্টল করুন' : 'Install AgriPulse DSS App'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close dialog'}
            className="rounded-xl p-2 text-slate-500 hover:bg-white/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body (Clipped cleanly inside rounded shell) */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 space-y-5">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
            {lang === 'bn'
              ? 'প্লে-স্টোর ছাড়াই এক ক্লিকে আপনার ফোনের হোম স্ক্রিনে AgriPulse DSS অ্যাপ ইনস্টল করুন—তাহলে ১ ট্যাপেই খামারে ঢুকতে পারবেন এবং জরুরি আবহাওয়া, সেচ ও হাইড্রোপনিক সতর্কতা সরাসরি ফোনে পাবেন।'
              : 'Install AgriPulse DSS directly to your phone or desktop home screen for instant 1-tap access and urgent rain-hold, soil, and hydroponic pH/EC notifications.'}
          </p>

          {/* 3 Clear Farmer Benefits */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            {[
              {
                bn: 'হোম স্ক্রিন থেকে নেটিভ অ্যাপের মতো দ্রুত ওপেন করুন',
                en: 'Launch directly from your home screen in full-screen app mode',
              },
              {
                bn: 'বৃষ্টি (>৮০%), পাম্প, ও হাইড্রোপনিক pH/EC জরুরি নোটিফিকেশন',
                en: 'Urgent rain-hold (>80%), pump failure, and pH/EC threshold alerts',
              },
              {
                bn: 'খুব কম জায়গা ও কম ইন্টারনেট ডেটায় মসৃণ ব্যবহার',
                en: 'Lightweight install with fast cached app shell loading',
              },
            ].map((item) => (
              <div key={item.en} className="flex items-start gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{lang === 'bn' ? item.bn : item.en}</span>
              </div>
            ))}
          </div>

          {/* Manual Install Instructions (iOS Safari or when browser hasn't fired native prompt yet) */}
          {(showManualSteps || isIos) && !isInstalled && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-950 space-y-2 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
              <div className="flex items-center gap-1.5 font-extrabold">
                <Share2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                {isIos
                  ? lang === 'bn' ? 'আইফোন / সাফারিতে ইনস্টল করার ২ ধাপ:' : 'Install on iPhone / Safari (2 steps):'
                  : lang === 'bn' ? 'ব্রাউজার থেকে ইনস্টল করার ২ ধাপ:' : 'Install from your browser (2 steps):'}
              </div>
              <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
                {isIos ? (
                  <>
                    <li>{lang === 'bn' ? 'নিচের Share আইকনে ট্যাপ করুন।' : 'Tap the Share button at the bottom of Safari.'}</li>
                    <li>{lang === 'bn' ? '“Add to Home Screen” বেছে নিয়ে Add চাপুন।' : 'Select “Add to Home Screen” and tap Add.'}</li>
                  </>
                ) : (
                  <>
                    <li>{lang === 'bn' ? 'ব্রাউজারের অ্যাড্রেস বারের ডানদিকে ইনস্টল আইকন অথবা মেনু (⋮)-এ ক্লিক করুন।' : 'Click the Install icon in the address bar or open browser menu (⋮).'}</li>
                    <li>{lang === 'bn' ? '“Install AgriPulse DSS” বা “Add to Home Screen” নির্বাচন করুন।' : 'Choose “Install AgriPulse DSS” or “Add to Home Screen”.'}</li>
                  </>
                )}
              </ol>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2.5">
            {!isInstalled && (
              <button
                type="button"
                disabled={installing}
                onClick={handleInstallClick}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition cursor-pointer disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" />
                {canPromptNative
                  ? lang === 'bn' ? 'এখনই অ্যাপ ইনস্টল করুন' : 'Install AgriPulse App Now'
                  : lang === 'bn' ? 'কীভাবে অ্যাপ ইনস্টল করবেন' : 'Install App to Home Screen'}
              </button>
            )}

            <button
              type="button"
              onClick={handleEnableNotifications}
              disabled={notifPerm === 'granted'}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
                notifPerm === 'granted'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-default'
                  : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/80'
              }`}
            >
              <Bell className="h-4 w-4" />
              {notifPerm === 'granted'
                ? lang === 'bn' ? 'জরুরি নোটিফিকেশন চালু আছে ✓' : 'Urgent Notifications Active ✓'
                : lang === 'bn' ? 'ফোনে জরুরি নোটিফিকেশন চালু করুন' : 'Enable Urgent Phone Notifications'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {lang === 'bn' ? 'পরে করবো, ড্যাশবোর্ডে যান' : 'Maybe later, continue to Dashboard'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};
