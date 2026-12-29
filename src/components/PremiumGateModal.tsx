import React, { useEffect, useState } from 'react';
import { Crown, KeyRound, Loader2, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import type { Lang } from '../types';

interface Props {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onUnlocked: (gateToken: string) => void;
}

/**
 * Two-step disguised Premium Subscription gate:
 * Step 1: Premium Token / Tax Code -> /api/admin/verify-tax-code
 * Step 2: Premium Subscription Code -> /api/admin/verify-gate
 */
export const PremiumGateModal: React.FC<Props> = ({ open, lang, onClose, onUnlocked }) => {
  const t = getTranslator(lang);
  const [step, setStep] = useState<1 | 2>(1);
  const [taxCode, setTaxCode] = useState('');
  const [taxToken, setTaxToken] = useState('');
  const [subCode, setSubCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setTaxCode('');
      setTaxToken('');
      setSubCode('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleVerifyTaxCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = taxCode.trim();
    if (!trimmed) {
      setError(t('premiumTaxError'));
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/verify-tax-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taxCode: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.taxToken) {
        setError(res.status === 429 ? data?.error || t('premiumTaxError') : t('premiumTaxError'));
        return;
      }
      setTaxToken(String(data.taxToken));
      setTaxCode('');
      setStep(2);
    } catch {
      setError(
        lang === 'bn'
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
          : 'Unable to verify right now. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySubscriptionCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = subCode.trim();
    if (!trimmed) {
      setError(t('premiumCodeError'));
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/verify-gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taxToken, code: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.gateToken) {
        if (res.status === 403 && data?.code === 'TAX_REQUIRED') {
          setStep(1);
          setTaxToken('');
          setSubCode('');
          setError(t('premiumTaxError'));
          return;
        }
        setError(res.status === 429 ? data?.error || t('premiumCodeError') : t('premiumCodeError'));
        return;
      }
      onUnlocked(String(data.gateToken));
    } catch {
      setError(
        lang === 'bn'
          ? 'সার্ভারের সাথে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
          : 'Unable to verify right now. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-[#042318]/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="premium-gate-title"
    >
      <div
        className="animate-fp-enter w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-amber-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/25">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <h2
                id="premium-gate-title"
                className="font-display text-xl font-extrabold text-[#0E2419] leading-tight"
              >
                {t('premiumSubTitle')}
              </h2>
              <p className="text-xs font-medium text-amber-700">
                {step === 1 ? t('premiumStep1Badge') : t('premiumStep2Badge')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Minimal 2-step indicator */}
        <div className="mt-4 flex items-center gap-2">
          <div
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              step >= 1 ? 'bg-amber-500' : 'bg-slate-200'
            }`}
          />
          <div
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              step >= 2 ? 'bg-emerald-500' : 'bg-slate-200'
            }`}
          />
        </div>

        {step === 1 ? (
          <form onSubmit={handleVerifyTaxCode} className="mt-4 space-y-3.5">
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
                  if (error) setError(null);
                }}
                placeholder={t('premiumTaxPlaceholder')}
                maxLength={40}
                className="w-full rounded-2xl border border-amber-200 bg-amber-50/40 pl-10 pr-4 py-3 text-sm font-bold text-[#0E2419] placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="flex-1 min-h-[46px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-60"
              >
                {t('premiumCancel')}
              </button>
              <button
                type="submit"
                disabled={busy || !taxCode.trim()}
                className="flex-[1.6] min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-amber-500/25 hover:from-amber-600 hover:to-orange-600 active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t('premiumTaxBtn')}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifySubscriptionCode} className="mt-4 space-y-3.5">
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {t('premiumCodePrompt')}
            </p>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-emerald-600" />
              <input
                type="password"
                autoFocus
                autoComplete="off"
                value={subCode}
                onChange={(e) => {
                  setSubCode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t('premiumCodePlaceholder')}
                maxLength={40}
                className="w-full rounded-2xl border border-emerald-200 bg-emerald-50/40 pl-10 pr-4 py-3 text-sm font-bold text-[#0E2419] placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="flex-1 min-h-[46px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-60"
              >
                {t('premiumCancel')}
              </button>
              <button
                type="submit"
                disabled={busy || !subCode.trim()}
                className="flex-[1.6] min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t('premiumCodeBtn')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
