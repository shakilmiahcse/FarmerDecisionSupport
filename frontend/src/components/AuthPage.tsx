import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sprout,
  Sun,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import { tText } from '../i18n/translations';
import type { AuthResponse, AutoSeasonInfo, Lang } from '../types/api';

interface Props {
  initialMode: 'login' | 'register';
  lang: Lang;
  theme: 'light' | 'dark';
  autoSeason: AutoSeasonInfo | null;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onBackHome: () => void;
  onAuthSuccess: (auth: AuthResponse) => void;
}

export const AuthPage: React.FC<Props> = ({
  initialMode,
  lang,
  theme,
  autoSeason,
  onToggleLang,
  onToggleTheme,
  onBackHome,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({
              full_name: fullName.trim(),
              identifier: identifier.trim(),
              password,
              preferred_lang: lang,
            })
          : await api.login({
              identifier: identifier.trim(),
              password,
            });
      onAuthSuccess(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (demoId: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.login({ identifier: demoId, password: 'demo1234' });
      onAuthSuccess(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Left Brand Column — Cohesive Light in Light Mode, Deep Slate in Dark Mode */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-gradient-to-br from-emerald-50 via-teal-50/70 to-amber-50/40 p-12 text-slate-900 border-r border-slate-200/80 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30 dark:text-slate-100 dark:border-slate-800">
        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs dark:bg-emerald-600">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">AgriPulse DSS</div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Precision Farm Operations</div>
          </div>
        </button>

        <div className="space-y-8 my-auto">
          {autoSeason && (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{tText(autoSeason.label, lang)}</span>
            </div>
          )}

          <h2 className="text-3xl font-extrabold leading-snug tracking-tight text-slate-900 dark:text-white">
            {lang === 'bn'
              ? 'প্রতিটি খামারের মাটি, লেবার খরচ ও বাজার ঝুঁকি আলাদা — সিদ্ধান্তও তাই হওয়া উচিত ব্যক্তিগত।'
              : 'Every field has its own soil chemistry, labor economics, and market exposure.'}
          </h2>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'bn'
              ? 'লগইন করলে আপনার জমির লোকেশন, বাজেট ও রোপণকৃত ফসলের বর্তমান ধাপ অনুযায়ী প্রতিদিন পরিষ্কার ফলো-আপ পরামর্শ ও অ্যাক্টিভিটি লগ সংরক্ষিত থাকবে।'
              : 'Sign in to manage your farm ledger—automatic seasonal detection, GPS travel awareness, >80% rain irrigation holds, and stage-by-stage active crop care.'}
          </p>

          <div className="border-t border-slate-200/80 dark:border-slate-800 pt-6 grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'সিনথেটিক মডেল' : 'Synthetic model'}
              </div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'bn' ? 'বাস্তব মাঠে যাচাই বাকি' : 'Field validation pending'}
              </div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-bold text-emerald-700 dark:text-emerald-400">&gt;80%</div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5">Strict Rain Hold Threshold</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-slate-800 pt-5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            PBKDF2 Salted · Bearer Auth
          </span>
          <span className="font-mono-num">SQLite · FastAPI</span>
        </div>
      </div>

      {/* Right Clean Auth Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Back to Home'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-slate-600" />
              )}
              <span>{theme === 'dark' ? (lang === 'bn' ? 'লাইট' : 'Light') : (lang === 'bn' ? 'ডার্ক' : 'Dark')}</span>
            </button>
            <button
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm space-y-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {mode === 'login'
                  ? lang === 'bn'
                    ? 'আপনার খামারে লগইন করুন'
                    : 'Sign in to AgriPulse'
                  : lang === 'bn'
                  ? 'নতুন খামার অ্যাকাউন্ট খুলুন'
                  : 'Create a farm account'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {mode === 'login'
                  ? lang === 'bn'
                    ? 'আপনার সংরক্ষিত জমি, ফলো-আপ পরিচর্যা ও লগ দেখতে সাইন ইন করুন।'
                    : 'Access your saved plot profile, active crop care, and decision log.'
                  : lang === 'bn'
                  ? 'অ্যাকাউন্ট খোলার পর ‘আমার খামার’ সেটআপে আপনার জমির তথ্য দিন।'
                  : 'Register to save your field profile and unlock tailored recommendations.'}
              </p>
            </div>

            {/* Restrained Segmented Tab */}
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg py-2 transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {lang === 'bn' ? 'লগইন' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-lg py-2 transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {lang === 'bn' ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-full-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {lang === 'bn' ? 'আপনার পূর্ণ নাম' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="auth-full-name"
                      type="text"
                      name="full_name"
                      autoComplete="name"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={lang === 'bn' ? 'যেমন: মো: করিম মিয়া' : 'e.g. Rahim Uddin'}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-identifier" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {lang === 'bn' ? 'ইমেইল অথবা মোবাইল নম্বর' : 'Email or Phone'}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-identifier"
                    type="text"
                    name="identifier"
                    autoComplete="username"
                    required
                    minLength={3}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="rahim@farm.bd / 017XXXXXXXX"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-password"
                    type={showPw ? 'text' : 'password'}
                    name="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-10 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    aria-label="Toggle password"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? lang === 'bn'
                    ? 'যাচাই হচ্ছে...'
                    : 'Signing in...'
                  : mode === 'login'
                  ? lang === 'bn'
                    ? 'লগইন করুন'
                    : 'Sign In'
                  : lang === 'bn'
                  ? 'অ্যাকাউন্ট তৈরি করে খামার সেটআপ করুন'
                  : 'Create Account & Continue'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Evaluator Demo Access */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {lang === 'bn' ? 'দ্রুত ডেমো অ্যাকাউন্ট (১-ক্লিক):' : 'Instant evaluator demo accounts:'}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('rahim@farm.bd')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left hover:border-emerald-500 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-emerald-500"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'রহিম উদ্দিন' : 'Rahim Uddin'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'বগুড়া · ৩ বিঘা জমি' : 'Bogura, BD · 3 Bigha'}
                  </div>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('alex@agripulse.io')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left hover:border-emerald-500 transition cursor-pointer dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-emerald-500"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">Alex Miller</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? 'আইওয়া, USA · ১০ একর' : 'Iowa, USA · 10 Acre'}
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center text-[11px] text-slate-400 dark:text-slate-500">
          AgriPulse DSS · Precision Decision Support Platform
        </div>
      </div>
    </div>
  );
};
