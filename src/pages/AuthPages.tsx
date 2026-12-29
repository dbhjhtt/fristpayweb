import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { FirstPayLogoMark, WalletHeroArt } from '../components/FirstPayArt';
import { getTranslator } from '../i18n/translations';
import type { AppPage, Lang } from '../types';

interface Props {
  mode: 'login' | 'register';
  lang: Lang;
  loading: boolean;
  onGoogleAuth: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.45c-.28 1.5-1.12 2.77-2.38 3.62v3h3.85c2.25-2.07 3.57-5.13 3.57-8.83z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.85-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.27v3.12A12 12 0 0012 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.25 14.28A7.2 7.2 0 014.87 12c0-.79.14-1.56.38-2.28V6.6H1.27A12 12 0 000 12c0 1.94.46 3.77 1.27 5.4l3.98-3.12z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 001.27 6.6l3.98 3.12c.95-2.85 3.61-4.97 6.75-4.97z"
    />
  </svg>
);

export const AuthPage: React.FC<Props> = ({ mode, lang, loading, onGoogleAuth, onNavigate }) => {
  const t = getTranslator(lang);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === 'register';
  const isBusy = loading || submitting;

  useEffect(() => {
    setError(null);
  }, [mode]);

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err || '');
    if (raw.includes('popup-closed-by-user') || raw.includes('cancelled-popup-request')) {
      return lang === 'bn'
        ? 'লগইন পপআপ বন্ধ করা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
        : 'Sign-in popup was closed. Please try again.';
    }
    if (raw.includes('popup-blocked')) {
      return lang === 'bn'
        ? 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
        : 'Browser blocked the sign-in popup. Please allow popups and try again.';
    }
    if (raw.includes('unauthorized-domain')) {
      return lang === 'bn'
        ? 'এই ডোমেইনটি অনুমোদিত নয়।'
        : 'This domain is not authorized for Google Sign-In.';
    }
    if (raw.includes('network-request-failed')) {
      return lang === 'bn'
        ? 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
        : 'Network error. Please check your internet connection and try again.';
    }
    if (raw.includes('DB_TIMEOUT') || raw.includes('internal-error')) {
      return lang === 'bn'
        ? 'ব্রাউজার স্টোরেজ টাইমআউট হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।'
        : 'Browser storage timed out. Please refresh the page and try again.';
    }
    return raw || (lang === 'bn' ? 'Google দিয়ে লগইন করা যায়নি। আবার চেষ্টা করুন।' : 'Unable to sign in with Google.');
  };

  const handleGoogleClick = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onGoogleAuth();
      onNavigate('dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fp-enter max-w-4xl mx-auto py-4 sm:py-8">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0E2419] shadow-sm hover:bg-emerald-50 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('navHome')}
      </button>

      <div className="grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-[28px] bg-white shadow-xl shadow-emerald-950/8">
        {/* Left Brand Panel */}
        <div className="fp-balance-card p-6 sm:p-8 text-white md:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white p-1 shadow-md">
                <FirstPayLogoMark className="h-9 w-9" />
              </div>
              <div>
                <p className="font-display text-xl font-extrabold">{t('brand')}</p>
                <p className="text-xs text-emerald-100">{t('tagline')}</p>
              </div>
            </div>
            <h2 className="mt-6 font-display text-2xl font-extrabold leading-tight">
              {t('heroTitle')}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
              {t('heroSubtitle')}
            </p>
          </div>

          <div className="hidden md:flex justify-center pt-6 animate-fp-float">
            <WalletHeroArt className="h-36 w-48" />
          </div>
        </div>

        {/* Right Google Auth Panel */}
        <div className="p-6 sm:p-10 md:col-span-7 flex flex-col justify-center">
          {/* Login / Registration Tabs */}
          <div
            role="tablist"
            aria-label={lang === 'bn' ? 'লগইন বা রেজিস্ট্রেশন নির্বাচন করুন' : 'Choose Login or Registration'}
            className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => onNavigate('login')}
              className={`min-h-[42px] rounded-xl text-sm font-extrabold transition-all cursor-pointer ${
                !isRegister
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white/70 hover:text-[#0E2419]'
              }`}
            >
              {t('navLogin')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => onNavigate('register')}
              className={`min-h-[42px] rounded-xl text-sm font-extrabold transition-all cursor-pointer ${
                isRegister
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white/70 hover:text-[#0E2419]'
              }`}
            >
              {t('navRegister')}
            </button>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2419]">
            {isRegister
              ? lang === 'bn'
                ? 'Google দিয়ে রেজিস্ট্রেশন করুন'
                : 'Register with Google'
              : lang === 'bn'
                ? 'Google দিয়ে লগইন করুন'
                : 'Login with Google'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {isRegister
              ? lang === 'bn'
                ? 'নিচের বাটনে ক্লিক করে সরাসরি Google অ্যাকাউন্ট দিয়ে রেজিস্ট্রেশন করুন। এরপর রেফার কোড দিয়ে সাবমিট করলেই অ্যাপ খুলে যাবে।'
                : 'Tap the button below to register instantly with your Google account, then submit a referral code to unlock the app.'
              : lang === 'bn'
                ? 'নিচের বাটনে ক্লিক করে আপনার Google অ্যাকাউন্ট দিয়ে লগইন করুন।'
                : 'Tap the button below to sign in quickly with your Google account.'}
          </p>

          {error && (
            <p className="mt-5 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={handleGoogleClick}
            className="mt-6 flex w-full min-h-[56px] items-center justify-center gap-3 rounded-2xl border-2 border-emerald-200 bg-white px-6 py-3.5 text-base font-extrabold text-[#0E2419] shadow-lg shadow-emerald-900/5 hover:border-emerald-400 hover:bg-emerald-50/40 active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
          >
            {isBusy ? (
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            ) : (
              <GoogleIcon className="h-6 w-6" />
            )}
            <span>
              {isRegister
                ? lang === 'bn'
                  ? 'Register with Google'
                  : 'Register with Google'
                : lang === 'bn'
                  ? 'Login with Google'
                  : 'Login with Google'}
            </span>
          </button>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-emerald-50/80 border border-emerald-100 px-4 py-3 text-xs text-emerald-900 leading-relaxed">
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-emerald-600 mt-0.5" />
            <span>
              {lang === 'bn'
                ? 'লগইন বা রেজিস্ট্রেশন করার পর রেফার কোড দিয়ে সাবমিট করলেই আপনার অ্যাকাউন্ট আনলক হয়ে যাবে।'
                : 'After signing in or registering, simply submit your referral code to unlock your account.'}
            </span>
          </div>

          <p className="mt-5 text-center text-xs text-slate-600">
            {isRegister ? t('haveAccount') : t('noAccount')}{' '}
            <button
              type="button"
              onClick={() => onNavigate(isRegister ? 'login' : 'register')}
              className="font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              {isRegister ? t('navLogin') : t('navRegister')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
