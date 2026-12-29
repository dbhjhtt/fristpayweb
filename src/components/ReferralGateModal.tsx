import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { FirstPayLogoMark } from './FirstPayArt';
import type { Lang, UserProfile } from '../types';

interface Props {
  open: boolean;
  lang: Lang;
  email: string;
  emailVerified: boolean;
  profile: UserProfile | null;
  onSubmitCode: (code: string) => Promise<void>;
  onCheckVerification: () => Promise<boolean>;
  onResendVerification: () => Promise<void>;
  onRetryLoad: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

/**
 * Full-screen mandatory post-login gate:
 * 1) For unverified Email/Password users: prompts them to verify their Gmail link
 *    (keeps Firestore security rules strictly requiring email_verified == true).
 * 2) Once verified, blocks access to the app until a valid referral code is submitted.
 */
export const ReferralGateModal: React.FC<Props> = ({
  open,
  lang,
  email,
  emailVerified,
  profile,
  onSubmitCode,
  onCheckVerification,
  onResendVerification,
  onRetryLoad,
  onSignOut,
}) => {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    if (!open) {
      setUnlocked(false);
      setError(null);
      setResent(false);
    }
  }, [open]);

  useEffect(() => {
    setUnlocked(false);
    setError(null);
  }, [profile?.uid]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  if (!open) return null;

  // Step 1: Gmail verification gate for Email/Password accounts
  if (!emailVerified) {
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#064E3B]/95 via-[#0B3B2E]/95 to-[#062218]/98 backdrop-blur-md p-4 sm:p-6 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-email-gate-title"
      >
        <div className="w-full max-w-md rounded-[30px] bg-white p-6 sm:p-8 shadow-[0_30px_90px_rgba(0,0,0,0.45)] border border-emerald-100/80 animate-fp-enter space-y-5 text-center">
          <div className="mx-auto flex h-18 w-18 items-center justify-center rounded-[24px] bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200">
            <MailCheck className="h-9 w-9" />
          </div>

          <div className="space-y-1.5">
            <h1
              id="verify-email-gate-title"
              className="font-display text-2xl font-extrabold text-[#0E2419]"
            >
              {lang === 'bn' ? 'আপনার জিমেইল ভেরিফাই করুন' : 'Verify Your Gmail'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {lang === 'bn'
                ? 'আমরা আপনার জিমেইল ইনবক্সে একটি ভেরিফিকেশন লিংক পাঠিয়েছি। লিংকে ক্লিক করার পর নিচের বাটনে চাপুন।'
                : 'We sent a verification link to your Gmail inbox. Click the link, then tap the button below.'}
            </p>
            <p className="pt-1 font-mono text-xs font-bold text-emerald-800 break-all">{email}</p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-left text-xs font-semibold text-red-700">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {resent && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              {lang === 'bn'
                ? 'নতুন ভেরিফিকেশন লিংক পাঠানো হয়েছে! ইনবক্স বা স্প্যাম ফোল্ডার চেক করুন।'
                : 'Verification email resent! Please check your inbox or spam folder.'}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setError(null);
                setBusy(true);
                try {
                  const ok = await onCheckVerification();
                  if (!ok) {
                    setError(
                      lang === 'bn'
                        ? 'এখনো ভেরিফাই হয়নি। অনুগ্রহ করে জিমেইলের লিংকে ক্লিক করে আবার চেষ্টা করুন।'
                        : 'Email not verified yet. Please click the link in your Gmail inbox first.'
                    );
                  }
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : lang === 'bn'
                        ? 'যাচাই করা যায়নি। আবার চেষ্টা করুন।'
                        : 'Could not check verification status.'
                  );
                } finally {
                  setBusy(false);
                }
              }}
              className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <RefreshCw className="h-4.5 w-4.5" />
              )}
              <span>
                {lang === 'bn' ? 'ভেরিফাই করেছি — এগিয়ে যান' : "I've Verified — Continue"}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setError(null);
                setResent(false);
                setBusy(true);
                try {
                  await onResendVerification();
                  setResent(true);
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : lang === 'bn'
                        ? 'ইমেইল পাঠানো যায়নি। কিছুক্ষণ পর চেষ্টা করুন।'
                        : 'Unable to resend email right now.'
                  );
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
            >
              {lang === 'bn' ? 'আবার ভেরিফিকেশন ইমেইল পাঠান' : 'Resend Verification Email'}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-red-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'লগআউট করুন' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Brief account sync state
  if (!profile) {
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#064E3B]/95 via-[#0B3B2E]/95 to-[#062218]/98 backdrop-blur-md p-4 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'bn' ? 'অ্যাকাউন্ট লোড হচ্ছে' : 'Loading account'}
      >
        <div className="w-full max-w-sm rounded-[30px] bg-white p-7 text-center shadow-[0_30px_90px_rgba(0,0,0,0.45)] space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#0E2419]">
            {lang === 'bn' ? 'অ্যাকাউন্ট প্রস্তুত হচ্ছে...' : 'Preparing your account...'}
          </h2>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onRetryLoad();
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {lang === 'bn' ? 'আবার চেষ্টা করুন' : 'Retry'}
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-slate-500 hover:text-red-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'লগআউট করুন' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 3: Mandatory Referral Code Gate
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = code.trim().toUpperCase();

    if (!clean) {
      setError(
        lang === 'bn'
          ? 'চালিয়ে যেতে একটি রেফার কোড লিখুন।'
          : 'Please enter a referral code to continue.'
      );
      return;
    }
    if (clean.length < 4 || !/^[A-Z0-9]+$/.test(clean)) {
      setError(
        lang === 'bn'
          ? 'রেফার কোডে কমপক্ষে ৪টি ইংরেজি অক্ষর বা সংখ্যা (A–Z, 0–9) থাকতে হবে।'
          : 'Referral code must be at least 4 letters/numbers (A–Z, 0–9).'
      );
      return;
    }
    if (clean === profile.referralCode.toUpperCase()) {
      setError(
        lang === 'bn'
          ? 'আপনি নিজের রেফার কোড ব্যবহার করতে পারবেন না।'
          : 'You cannot use your own referral code.'
      );
      return;
    }

    setBusy(true);
    try {
      await onSubmitCode(clean);
      setUnlocked(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : lang === 'bn'
            ? 'রেফার কোডটি সঠিক নয়। যাচাই করে আবার চেষ্টা করুন।'
            : 'Referral code not found. Please check and try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#064E3B]/95 via-[#0B3B2E]/95 to-[#062218]/98 backdrop-blur-md p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="referral-gate-title"
    >
      <div className="w-full max-w-md rounded-[30px] bg-white p-6 sm:p-8 shadow-[0_30px_90px_rgba(0,0,0,0.45)] border border-emerald-100/80 animate-fp-enter space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="relative">
            <div className="flex h-20 w-20 items-center justify-center rounded-[24px] bg-gradient-to-br from-emerald-50 to-teal-50 ring-2 ring-emerald-200 shadow-inner">
              <FirstPayLogoMark className="h-12 w-12" />
            </div>
            <span className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FF9F1C] to-[#F5820D] text-white shadow-md ring-2 ring-white">
              {unlocked ? <CheckCircle2 className="h-4.5 w-4.5" /> : <KeyRound className="h-4 w-4" />}
            </span>
          </div>

          <div className="space-y-1.5">
            <h1
              id="referral-gate-title"
              className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#0E2419]"
            >
              {lang === 'bn' ? 'রেফার কোড দিন' : 'Enter Referral Code'}
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-600 max-w-xs mx-auto">
              {lang === 'bn'
                ? 'অ্যাপের ভেতর ঢুকতে একটি বৈধ রেফার কোড দিয়ে সাবমিট করুন।'
                : 'Submit a valid referral code to enter and unlock the app.'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs">
          <div className="min-w-0">
            <p className="font-bold text-[#0E2419] truncate">{profile.displayName}</p>
            <p className="text-[11px] text-slate-500 truncate">{profile.email}</p>
          </div>
          <span className="shrink-0 rounded-xl bg-amber-50 border border-amber-200/80 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-700">
            {lang === 'bn' ? 'বাধ্যতামূলক' : 'Required'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="mandatory-referral-code-input"
              className="block text-xs font-extrabold uppercase tracking-wider text-slate-600"
            >
              {lang === 'bn' ? 'রেফার কোড' : 'Referral Code'}
            </label>
            <input
              id="mandatory-referral-code-input"
              type="text"
              autoFocus
              autoComplete="off"
              maxLength={20}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                if (error) setError(null);
              }}
              placeholder="FPXXXXXX"
              className="w-full min-h-[58px] rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 px-4 py-3 text-center font-mono text-2xl font-extrabold uppercase tracking-[0.2em] text-[#064E3B] placeholder:text-slate-300 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 transition-all"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !code.trim()}
            className="flex w-full min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#059669] to-[#047857] px-5 py-3.5 text-base font-extrabold text-white shadow-[0_12px_28px_rgba(5,150,105,0.35)] hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{lang === 'bn' ? 'যাচাই হচ্ছে...' : 'Verifying code...'}</span>
              </>
            ) : (
              <>
                <span>{lang === 'bn' ? 'সাবমিট ও অ্যাপ খুলুন' : 'Submit & Unlock App'}</span>
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </button>
        </form>

        <div className="pt-1 border-t border-slate-100 text-center">
          <button
            type="button"
            disabled={busy}
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-red-600 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{lang === 'bn' ? 'অন্য অ্যাকাউন্টে লগইন করুন' : 'Sign out & switch account'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
