import React, { useEffect, useState } from 'react';
import { Loader2, ShieldCheck, X } from 'lucide-react';
import { FirstPayLogoMark } from './FirstPayArt';
import { getTranslator } from '../i18n/translations';
import type { Lang } from '../types';

interface Props {
  open: boolean;
  lang: Lang;
  loading: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
}

export const AuthModal: React.FC<Props> = ({
  open,
  lang,
  loading,
  initialMode = 'register',
  onClose,
  onGoogleSignIn,
}) => {
  const t = getTranslator(lang);
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  if (!open) return null;

  const isRegister = mode === 'register';
  const isBusy = loading || submitting;

  const formatError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err || '');
    if (raw.includes('popup-closed-by-user') || raw.includes('cancelled-popup-request')) {
      return lang === 'bn'
        ? 'লগইন পপআপ বন্ধ করা হয়েছে।'
        : 'Sign-in popup was closed before completing.';
    }
    if (raw.includes('popup-blocked')) {
      return lang === 'bn'
        ? 'ব্রাউজার পপআপ ব্লক করেছে।'
        : 'Browser blocked the sign-in popup.';
    }
    if (raw.includes('network-request-failed')) {
      return lang === 'bn'
        ? 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
        : 'Network error. Please check your connection.';
    }
    if (raw.includes('DB_TIMEOUT') || raw.includes('internal-error')) {
      return lang === 'bn'
        ? 'ব্রাউজার স্টোরেজ টাইমআউট হয়েছে। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।'
        : 'Browser storage timed out. Please refresh and try again.';
    }
    return raw || (lang === 'bn' ? 'Google দিয়ে লগইন করা যায়নি।' : 'Unable to sign in right now.');
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      setError(formatError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-emerald-950/45 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-fp-enter w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <FirstPayLogoMark className="h-10 w-10" />
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#064E3B] leading-tight">
                {t('brand')}
              </h2>
              <p className="text-xs font-medium text-emerald-700">{t('tagline')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors cursor-pointer"
            aria-label="Close sign-in dialog"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Login / Registration Tabs */}
        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              !isRegister
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white/70 hover:text-[#0E2419]'
            }`}
          >
            {t('navLogin')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              isRegister
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-white/70 hover:text-[#0E2419]'
            }`}
          >
            {t('navRegister')}
          </button>
        </div>

        <div className="mt-5 text-center">
          <h3 className="font-display text-xl font-extrabold text-[#0E2419]">
            {isRegister
              ? lang === 'bn'
                ? 'Google দিয়ে রেজিস্ট্রেশন করুন'
                : 'Register with Google'
              : lang === 'bn'
                ? 'Google দিয়ে লগইন করুন'
                : 'Login with Google'}
          </h3>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            {isRegister
              ? lang === 'bn'
                ? 'এক ক্লিকে Google দিয়ে রেজিস্ট্রেশন করে ভেতরে ঢুকুন, তারপর রেফার কোড দিয়ে সাবমিট করুন।'
                : 'One tap to register with Google, then submit a referral code to unlock your account.'
              : lang === 'bn'
                ? 'আপনার Google অ্যাকাউন্ট দিয়ে নিরাপদে লগইন করুন।'
                : 'Sign in safely with your Google account.'}
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-100 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={isBusy}
          onClick={handleGoogle}
          className="mt-5 flex w-full min-h-[54px] items-center justify-center gap-3 rounded-2xl border-2 border-emerald-200 bg-white px-5 py-3 text-sm font-extrabold text-[#0E2419] shadow-md shadow-emerald-900/5 hover:border-emerald-400 hover:bg-emerald-50/40 active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
        >
          {isBusy ? (
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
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
          )}
          <span>{isRegister ? 'Register with Google' : 'Login with Google'}</span>
        </button>

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-800">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            {lang === 'bn'
              ? 'ভেতরে ঢোকার পর রেফার কোড দিয়ে সাবমিট করলেই অ্যাপ খুলে যাবে।'
              : 'After entering, submit a referral code to unlock the app.'}
          </span>
        </div>
      </div>
    </div>
  );
};
