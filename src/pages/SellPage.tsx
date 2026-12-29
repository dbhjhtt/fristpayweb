import React, { useState } from 'react';
import { ArrowLeft, Loader2, ShieldAlert, Wallet } from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import type { AppPage, AppSettings, Lang, TransactionRecord, UserProfile } from '../types';
import { formatTimestamp } from '../firebase';
import { PaymentProviderLogo } from '../components/PaymentProviderLogo';

interface Props {
  lang?: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  transactions: TransactionRecord[];
  onSubmitSell: (payload: {
    amountUsdt: number;
    method: 'nagad' | 'bkash';
    accountNumber: string;
  }) => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onRequireAuth: () => void;
}

export const SellPage: React.FC<Props> = ({
  lang = 'en',
  profile,
  settings,
  transactions,
  onSubmitSell,
  onNavigate,
  onRequireAuth,
}) => {
  const t = getTranslator(lang);
  const [amountInput, setAmountInput] = useState('5');
  const [method, setMethod] = useState<'nagad' | 'bkash'>('bkash');
  const [accountNumber, setAccountNumber] = useState(
    profile?.bkashNumber || profile?.nagadNumber || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const availableUsdt = profile?.usdtBalance ?? 0;
  const parsedUsdt = Number(amountInput);
  const validUsdt = Number.isFinite(parsedUsdt) && parsedUsdt > 0 ? parsedUsdt : 0;
  const payoutBdt = validUsdt * settings.sellRateBdt;
  const sellOrders = transactions.filter((t) => t.type === 'sell').slice(0, 5);

  const handleMethodChange = (next: 'nagad' | 'bkash') => {
    setMethod(next);
    if (next === 'nagad' && profile?.nagadNumber) setAccountNumber(profile.nagadNumber);
    if (next === 'bkash' && profile?.bkashNumber) setAccountNumber(profile.bkashNumber);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (validUsdt < settings.minSellUsdt) {
      setFormError(`Minimum sell amount is ${settings.minSellUsdt} USDT.`);
      return;
    }
    if (validUsdt > availableUsdt) {
      setFormError(
        `Insufficient available USDT (${availableUsdt.toFixed(2)} USDT). Submit and approve a Buy request first.`
      );
      return;
    }
    if (accountNumber.trim().length < 6) {
      setFormError(`Enter your withdrawal ${method === 'nagad' ? 'Nagad' : 'bKash'} number.`);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitSell({
        amountUsdt: Number(validUsdt.toFixed(2)),
        method,
        accountNumber: accountNumber.trim(),
      });
      setAmountInput('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit sell request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fp-enter space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm text-[#0E2419] hover:bg-emerald-50"
          aria-label={t('back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-xl font-extrabold text-[#0E2419]">{t('sellPageTitle')}</h1>
          <p className="text-xs text-slate-500">
            1 USDT = ৳{settings.sellRateBdt.toFixed(2)} · {t('sellPageSub')}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl bg-sky-50 p-3.5 text-xs text-sky-900">
        <ShieldAlert className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
        <p className="leading-relaxed">{t('demoBanner')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        <form onSubmit={handleSubmit} className="fp-surface-card p-5 space-y-4 lg:col-span-7">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 p-4 text-white flex items-center justify-between">
            <div>
              <p className="text-xs text-emerald-100">{t('availableUsdt')}</p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
                {availableUsdt.toFixed(2)}{' '}
                <span className="text-sm font-semibold text-emerald-200">USDT</span>
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
              <Wallet className="h-6 w-6 text-emerald-200" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">
                {t('sellAmount')} (min {settings.minSellUsdt} USDT)
              </label>
              <button
                type="button"
                onClick={() => setAmountInput(String(availableUsdt))}
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                {t('useMax')}
              </button>
            </div>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                min="0"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-20 font-display text-xl font-extrabold text-[#0E2419] tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                USDT
              </span>
            </div>
            {availableUsdt > 0 && (
              <div className="mt-2 flex gap-2">
                {[0.25, 0.5, 0.75, 1].map((pct) => (
                  <button
                    type="button"
                    key={pct}
                    onClick={() => setAmountInput((availableUsdt * pct).toFixed(2))}
                    className="flex-1 rounded-xl bg-emerald-50 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    {Math.round(pct * 100)}%
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-emerald-50/75 px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-900">{t('estimatedPayout')}</span>
            <span className="font-display text-xl font-extrabold text-emerald-700 tabular-nums">
              ৳{payoutBdt.toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-700 mb-2">{t('withdrawalMethod')}</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleMethodChange('bkash')}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-sm font-bold transition-all ${
                  method === 'bkash'
                    ? 'border-pink-500 bg-pink-50 text-pink-700'
                    : 'border-slate-100 bg-slate-50 text-slate-600'
                }`}
              >
                <PaymentProviderLogo provider="bkash" size="sm" />
                bKash
              </button>
              <button
                type="button"
                onClick={() => handleMethodChange('nagad')}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-sm font-bold transition-all ${
                  method === 'nagad'
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-slate-100 bg-slate-50 text-slate-600'
                }`}
              >
                <PaymentProviderLogo provider="nagad" size="sm" />
                Nagad
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t('receiveNumber')}
            </label>
            <input
              type="tel"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="01XXXXXXXXX"
              maxLength={20}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-medium text-[#0E2419] focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          {formError && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 active:scale-[0.99] transition disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
            {profile ? t('submitSell') : t('navLogin')}
          </button>
        </form>

        <section className="fp-surface-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-bold text-[#0E2419]">{t('recentSell')}</h2>
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              {t('viewAll')}
            </button>
          </div>
          {sellOrders.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">{t('noRecords')}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sellOrders.map((tx) => {
                const isBdtAdjustment =
                  tx.id.startsWith('wd_adm_') ||
                  tx.accountNumber === 'Admin Panel' ||
                  tx.amountUsdt <= 0;
                return (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-[#0E2419] tabular-nums">
                        {isBdtAdjustment
                          ? `-৳${tx.amountBdt.toLocaleString('en-BD')} BDT`
                          : `-${tx.amountUsdt.toFixed(2)} USDT`}
                      </p>
                      {tx.note && (
                        <p className="text-[11px] font-semibold text-amber-700 leading-snug">
                          {tx.note}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500 capitalize">
                        {isBdtAdjustment ? 'BDT' : tx.method} · {formatTimestamp(tx.createdAt)}
                      </p>
                    </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-sm font-bold text-emerald-700 tabular-nums">
                      ৳{tx.amountBdt.toLocaleString('en-BD')}
                    </p>
                    <p
                      className={`text-[11px] font-bold ${
                        tx.status === 'approved'
                          ? 'text-emerald-600'
                          : tx.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {t(tx.status)}
                    </p>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
