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
  ShieldCheck,
  Sprout,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import { tText } from '../i18n/translations';
import type { AuthResponse, AutoSeasonInfo, Lang } from '../types/api';

interface Props {
  initialMode: 'login' | 'register';
  lang: Lang;
  autoSeason: AutoSeasonInfo | null;
  onToggleLang: () => void;
  onBackHome: () => void;
  onAuthSuccess: (auth: AuthResponse) => void;
}

export const AuthPage: React.FC<Props> = ({
  initialMode,
  lang,
  autoSeason,
  onToggleLang,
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
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F7F6F2]">
      {/* Left Matte Botanical Editorial Column — Zero Neon Blobs, Quiet Craftsmanship */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#12241C] p-12 text-stone-100 border-r border-white/10">
        <button
          onClick={onBackHome}
          className="inline-flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9F0EC] text-[#12241C]">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">AgriPulse DSS</div>
            <div className="text-[11px] text-stone-400">Precision Farm Operations</div>
          </div>
        </button>

        <div className="space-y-8 my-auto">
          {autoSeason && (
            <div className="inline-flex items-center gap-2 border-l-2 border-emerald-400 pl-3 text-xs text-stone-300">
              <Calendar className="h-3.5 w-3.5 text-emerald-400" />
              <span>{tText(autoSeason.label, lang)}</span>
            </div>
          )}

          <h2 className="font-editorial text-3xl font-semibold leading-snug text-white">
            {lang === 'bn'
              ? 'প্রতিটি খামারের মাটি, লেবার খরচ ও বাজার ঝুঁকি আলাদা — সিদ্ধান্তও তাই হওয়া উচিত ব্যক্তিগত।'
              : 'Every field has its own soil chemistry, labor economics, and market exposure.'}
          </h2>

          <p className="text-sm text-stone-300/90 leading-relaxed">
            {lang === 'bn'
              ? 'লগইন করলে আপনার জমির লোকেশন, বাজেট ও রোপণকৃত ফসলের বর্তমান ধাপ অনুযায়ী প্রতিদিন পরিষ্কার ফলো-আপ পরামর্শ ও অ্যাক্টিভিটি লগ সংরক্ষিত থাকবে।'
              : 'Sign in to manage your farm ledger—automatic seasonal detection, GPS travel awareness, >80% rain irrigation holds, and stage-by-stage active crop care.'}
          </p>

          <div className="border-t border-white/10 pt-6 grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-mono-num text-lg font-semibold text-white">
                {lang === 'bn' ? 'সিনথেটিক মডেল' : 'Synthetic model'}
              </div>
              <div className="text-stone-400 mt-0.5">
                {lang === 'bn' ? 'বাস্তব মাঠে যাচাই বাকি' : 'Field validation pending'}
              </div>
            </div>
            <div>
              <div className="font-mono-num text-lg font-semibold text-white">&gt;80%</div>
              <div className="text-stone-400 mt-0.5">Strict Rain Hold Threshold</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-stone-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            PBKDF2 Salted · Bearer Auth
          </span>
          <span className="font-mono-num">SQLite · FastAPI</span>
        </div>
      </div>

      {/* Right Clean Auth Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            {lang === 'bn' ? 'হোম পেজে ফিরুন' : 'Back to Home'}
          </button>

          <button
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-500 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-[#1B4332]" />
            {lang === 'bn' ? 'English' : 'বাংলা'}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <div className="rounded-xl border border-stone-200 bg-white p-7 sm:p-8 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-6">
            <div className="space-y-1.5">
              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-zinc-900">
                {mode === 'login'
                  ? lang === 'bn'
                    ? 'আপনার খামারে লগইন করুন'
                    : 'Sign in to AgriPulse'
                  : lang === 'bn'
                  ? 'নতুন খামার অ্যাকাউন্ট খুলুন'
                  : 'Create a farm account'}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500">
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
            <div className="grid grid-cols-2 rounded-lg bg-stone-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-md py-2 transition cursor-pointer ${
                  mode === 'login' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-500 hover:text-zinc-800'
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
                className={`rounded-md py-2 transition cursor-pointer ${
                  mode === 'register' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {lang === 'bn' ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    {lang === 'bn' ? 'আপনার পূর্ণ নাম' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={lang === 'bn' ? 'যেমন: মো: করিম মিয়া' : 'e.g. Rahim Uddin'}
                      className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {lang === 'bn' ? 'ইমেইল অথবা মোবাইল নম্বর' : 'Email or Phone'}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="rahim@farm.bd / 017XXXXXXXX"
                    className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-10 py-2.5 text-sm text-zinc-900 focus:border-[#1B4332] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    aria-label="Toggle password"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] py-3 text-sm font-semibold text-white hover:bg-[#143326] transition cursor-pointer disabled:opacity-60"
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
            <div className="pt-4 border-t border-stone-200 space-y-2.5">
              <div className="text-[11px] font-medium text-zinc-500">
                {lang === 'bn' ? 'দ্রুত ডেমো অ্যাকাউন্ট (১-ক্লিক):' : 'Instant evaluator demo accounts:'}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('rahim@farm.bd')}
                  className="rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-2.5 text-left hover:border-[#1B4332] transition cursor-pointer"
                >
                  <div className="text-xs font-bold text-zinc-900">
                    {lang === 'bn' ? 'রহিম উদ্দিন' : 'Rahim Uddin'}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {lang === 'bn' ? 'বগুড়া · ৩ বিঘা জমি' : 'Bogura, BD · 3 Bigha'}
                  </div>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('alex@agripulse.io')}
                  className="rounded-lg border border-stone-200 bg-[#FAF9F6] px-3 py-2.5 text-left hover:border-[#1B4332] transition cursor-pointer"
                >
                  <div className="text-xs font-bold text-zinc-900">Alex Miller</div>
                  <div className="text-[11px] text-zinc-500">
                    {lang === 'bn' ? 'আইওয়া, USA · ১০ একর' : 'Iowa, USA · 10 Acre'}
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center text-[11px] text-zinc-400">
          AgriPulse DSS · Precision Decision Support Platform
        </div>
      </div>
    </div>
  );
};
