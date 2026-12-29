import React, { useEffect, useState } from 'react';
import { ArrowLeft, Crown, KeyRound, Loader2, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { FirstPayLogoMark } from '../components/FirstPayArt';
import { LanguageToggle } from '../components/LanguageToggle';
import { getTranslator } from '../i18n/translations';
import type { AdminSessionUser, AppPage, Lang } from '../types';

interface Props {
  lang: Lang;
  gateToken: string | null;
  onGateUnlocked: (token: string) => void;
  onChangeLang: (lang: Lang) => void;
  onAuthenticated: (token: string, admin: AdminSessionUser) => void;
  onNavigate: (page: AppPage) => void;
}

export const AdminLoginPage: React.FC<Props> = ({
  lang,
  gateToken,
  onGateUnlocked,
  onChangeLang,
  onAuthenticated,
  onNavigate,
}) => {
  const t = getTranslator(lang);
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [gateStep, setGateStep] = useState<1 | 2>(1);
  const [taxCode, setTaxCode] = useState('');
  const [taxToken, setTaxToken] = useState('');
  const [gateCode, setGateCode] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);
  const [adminId, setAdminId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gateToken) return;
    let active = true;
    setAdminId('');
    setPassword('');
    setConfirmPassword('');
    setError(null);
    setChecking(true);
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setNeedsSetup(Boolean(data?.needsSetup));
          setChecking(false);
        }
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [gateToken]);

  const handleVerifyTaxGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    const trimmed = taxCode.trim();
    if (!trimmed) {
      setGateError(t('premiumTaxError'));
      return;
    }
    setGateBusy(true);
    try {
      const res = await fetch('/api/admin/verify-tax-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taxCode: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.taxToken) {
        setGateError(
          res.status === 429 ? data?.error || t('premiumTaxError') : t('premiumTaxError')
        );
        return;
      }
      setTaxToken(String(data.taxToken));
      setTaxCode('');
      setGateStep(2);
    } catch {
      setGateError(
        lang === 'bn'
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
          : 'Unable to verify right now. Please try again.'
      );
    } finally {
      setGateBusy(false);
    }
  };

  const handleVerifyGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    const trimmed = gateCode.trim();
    if (!trimmed) {
      setGateError(t('premiumCodeError'));
      return;
    }
    setGateBusy(true);
    try {
      const res = await fetch('/api/admin/verify-gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taxToken, code: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.gateToken) {
        if (res.status === 403 && data?.code === 'TAX_REQUIRED') {
          setGateStep(1);
          setTaxToken('');
          setGateCode('');
          setGateError(t('premiumTaxError'));
          return;
        }
        setGateError(
          res.status === 429 ? data?.error || t('premiumCodeError') : t('premiumCodeError')
        );
        return;
      }
      setGateCode('');
      setTaxToken('');
      setGateStep(1);
      onGateUnlocked(String(data.gateToken));
    } catch {
      setGateError(
        lang === 'bn'
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
          : 'Unable to verify right now. Please try again.'
      );
    } finally {
      setGateBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedId = adminId.trim();
    if (!trimmedId || !password) {
      setError(
        lang === 'bn'
          ? 'অ্যাডমিন আইডি এবং পাসওয়ার্ড দিন।'
          : 'Admin ID and password are required.'
      );
      return;
    }

    if (needsSetup) {
      if (password.length < 6) {
        setError(
          lang === 'bn'
            ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
            : 'Password must be at least 6 characters.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError(
          lang === 'bn'
            ? 'দুইটি পাসওয়ার্ড এক হয়নি—আবার মিলিয়ে লিখুন।'
            : 'Passwords do not match.'
        );
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateToken,
          adminId: trimmedId,
          password,
          displayName: needsSetup ? displayName.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403 && data?.code === 'GATE_REQUIRED') {
          onGateUnlocked('');
          setGateError(t('premiumCodeError'));
          return;
        }
        setError(
          data?.error ||
            (lang === 'bn' ? 'অ্যাডমিন আইডি বা পাসওয়ার্ড ভুল হয়েছে।' : 'Authentication failed.')
        );
        return;
      }
      setNeedsSetup(false);
      onAuthenticated(data.token, data.admin);
      onNavigate('adminDashboard');
    } catch {
      setError(
        lang === 'bn'
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি।'
          : 'Unable to reach backend authentication server.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (!gateToken) {
    return (
      <div className="min-h-screen bg-[#F4FAF6] text-[#0E2419] flex flex-col">
        <header className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-emerald-100 bg-white/80 backdrop-blur-md">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#0E2419] hover:text-emerald-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('navHome')}
          </button>
          <LanguageToggle lang={lang} onChange={onChangeLang} />
        </header>

        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md rounded-3xl bg-white border border-amber-100 p-6 sm:p-8 shadow-xl">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/25">
                <Crown className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-xl font-extrabold text-[#0E2419] leading-tight">
                  {t('premiumSubTitle')}
                </h1>
                <p className="text-xs font-medium text-amber-700">
                  {gateStep === 1 ? t('premiumStep1Badge') : t('premiumStep2Badge')}
                </p>
              </div>
            </div>

            <div className="mb-4 flex items-center gap-2">
              <div
                className={`h-1.5 flex-1 rounded-full ${gateStep >= 1 ? 'bg-amber-500' : 'bg-slate-200'}`}
              />
              <div
                className={`h-1.5 flex-1 rounded-full ${gateStep >= 2 ? 'bg-emerald-500' : 'bg-slate-200'}`}
              />
            </div>

            {gateStep === 1 ? (
              <form onSubmit={handleVerifyTaxGate} className="space-y-4">
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {t('premiumTaxPrompt')}
                </p>
                <div className="relative">
                  <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-amber-500" />
                  <input
                    type="password"
                    autoFocus
                    autoComplete="off"
                    value={taxCode}
                    onChange={(e) => {
                      setTaxCode(e.target.value);
                      if (gateError) setGateError(null);
                    }}
                    placeholder={t('premiumTaxPlaceholder')}
                    maxLength={40}
                    className="w-full rounded-2xl border border-amber-200 bg-amber-50/40 pl-10 pr-4 py-3 text-sm font-bold text-[#0E2419] placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
                  />
                </div>

                {gateError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                    {gateError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={gateBusy || !taxCode.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-amber-500/25 hover:from-amber-600 hover:to-orange-600 transition cursor-pointer disabled:opacity-60"
                >
                  {gateBusy && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
                  <span>{t('premiumTaxBtn')}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyGate} className="space-y-4">
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {t('premiumCodePrompt')}
                </p>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-emerald-600" />
                  <input
                    type="password"
                    autoFocus
                    autoComplete="off"
                    value={gateCode}
                    onChange={(e) => {
                      setGateCode(e.target.value);
                      if (gateError) setGateError(null);
                    }}
                    placeholder={t('premiumCodePlaceholder')}
                    maxLength={40}
                    className="w-full rounded-2xl border border-emerald-200 bg-emerald-50/40 pl-10 pr-4 py-3 text-sm font-bold text-[#0E2419] placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>

                {gateError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                    {gateError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={gateBusy || !gateCode.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 transition cursor-pointer disabled:opacity-60"
                >
                  {gateBusy && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
                  <span>{t('premiumCodeBtn')}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#042318] text-white flex flex-col">
      {/* Separate Admin Portal Top Bar */}
      <header className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-emerald-900/80">
        <button
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 text-xs font-bold text-emerald-200 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('adminBackToSite')}
        </button>
        <LanguageToggle lang={lang} onChange={onChangeLang} variant="dark" />
      </header>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md rounded-3xl bg-[#073122] border border-emerald-800/80 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white p-1.5 shadow-md">
              <FirstPayLogoMark className="h-9 w-9" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-white leading-tight">
                {t('adminPortalTitle')}
              </h1>
              <p className="text-xs font-medium text-emerald-300">{t('adminPortalSub')}</p>
            </div>
          </div>

          {checking ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-2xl bg-emerald-900/50 border border-emerald-700/50 p-3.5">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-100">
                  {needsSetup ? (
                    <UserCheck className="h-4 w-4 text-amber-300" />
                  ) : (
                    <Lock className="h-4 w-4 text-emerald-400" />
                  )}
                  <span>
                    {needsSetup ? t('adminSetupTitle') : t('adminLoginTitle')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-emerald-200/80 leading-relaxed">
                  {needsSetup ? t('adminSetupSub') : t('adminLoginSub')}
                </p>
              </div>

              {needsSetup && (
                <div>
                  <label className="block text-xs font-bold text-emerald-100 mb-1.5">
                    {t('adminDisplayNameLabel')}
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Super Admin"
                    maxLength={60}
                    className="w-full rounded-xl border border-emerald-700 bg-emerald-950/70 px-3.5 py-3 text-sm text-white placeholder-emerald-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-emerald-100 mb-1.5">
                  {lang === 'bn' ? 'অ্যাডমিন আইডি (বা ইমেইল)' : 'Admin ID (or Email)'}
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
                  <input
                    type="text"
                    autoComplete="username"
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    placeholder="admin"
                    maxLength={64}
                    className="w-full rounded-xl border border-emerald-700 bg-emerald-950/70 pl-10 pr-3.5 py-3 text-sm text-white placeholder-emerald-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-100 mb-1.5">
                  {needsSetup
                    ? lang === 'bn'
                      ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)'
                      : 'New Password (min 6 characters)'
                    : t('adminPasswordLabel')}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-400" />
                  <input
                    type="password"
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    maxLength={128}
                    className="w-full rounded-xl border border-emerald-700 bg-emerald-950/70 pl-10 pr-3.5 py-3 text-sm text-white placeholder-emerald-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              </div>

              {needsSetup && (
                <div>
                  <label className="block text-xs font-bold text-emerald-100 mb-1.5">
                    {lang === 'bn' ? 'পাসওয়ার্ড নিশ্চিত করুন (আবার লিখুন)' : 'Confirm Password'}
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    maxLength={128}
                    className="w-full rounded-xl border border-emerald-700 bg-emerald-950/70 px-3.5 py-3 text-sm text-white placeholder-emerald-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-500/20 border border-red-400/40 px-3.5 py-2.5 text-xs font-medium text-red-100">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/40 hover:bg-emerald-400 transition disabled:opacity-60 cursor-pointer"
              >
                {busy && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
                {needsSetup ? t('adminSetupBtn') : t('adminLoginBtn')}
              </button>

              <div className="flex items-center gap-2 pt-2 text-[11px] text-emerald-300/80 justify-center">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Verified server-side with salted scrypt password hashing</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
