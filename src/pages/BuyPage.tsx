import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Headphones,
  Loader2,
  Lock,
  Receipt,
  ShieldAlert,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import { formatTimestamp } from '../firebase';
import { compressPaymentScreenshot } from '../utils/imageUpload';
import { PaymentProviderBadge } from '../components/PaymentProviderLogo';
import type {
  AppPage,
  AppSettings,
  Lang,
  TransactionRecord,
  UserProfile,
} from '../types';

const PRESET_AMOUNTS = [1000, 3000, 5000, 10000, 30000, 50000];
const USDT_RATE_BDT = 135;
const USDT_BONUS_PCT = 4;

const UsdtBscIcon: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
    <path
      d="M18 3L31 10.5V25.5L18 33L5 25.5V10.5L18 3Z"
      fill="#009990"
    />
    <path
      d="M18 3L31 10.5L18 18L5 10.5L18 3Z"
      fill="#14B8A6"
      fillOpacity="0.65"
    />
    <path
      d="M11.2 12.2H24.8V15H19.6V17.4C22.6 17.6 24.8 18.2 24.8 19C24.8 19.8 22.6 20.5 19.6 20.7V25.5H16.4V20.7C13.4 20.5 11.2 19.8 11.2 19C11.2 18.2 13.4 17.6 16.4 17.4V15H11.2V12.2ZM18 19.7C21 19.7 23.2 19.3 23.2 18.9C23.2 18.5 21 18.1 18 18.1C15 18.1 12.8 18.5 12.8 18.9C12.8 19.3 15 19.7 18 19.7Z"
      fill="#FFFFFF"
    />
  </svg>
);

interface Props {
  lang: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  transactions: TransactionRecord[];
  onSubmitDeposit: (payload: {
    amountBdt: number;
    method: 'usdt';
    senderNumber: string;
    receiverNumber: string;
    txRef: string;
    screenshotDataUrl?: string;
  }) => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onRequireAuth: () => void;
  onCopy: (text: string, label: string) => void;
}

export const BuyPage: React.FC<Props> = ({
  lang,
  profile,
  settings,
  transactions,
  onSubmitDeposit,
  onNavigate,
  onRequireAuth,
  onCopy,
}) => {
  const t = getTranslator(lang);

  // Admin-controlled Coming Soon lock — defaults to LOCKED (true) until admin explicitly turns it OFF
  const isComingSoon = settings.buyComingSoon !== false;

  const buyRateBdt = USDT_RATE_BDT;
  const buyBonusPct = USDT_BONUS_PCT;
  const minBuyBdt = Math.max(1, Number(settings.minBuyBdt ?? 700));
  const maxBuyBdt = Math.max(minBuyBdt, Number(settings.maxBuyBdt ?? 999999));

  const [amountInput, setAmountInput] = useState<string>('');
  const [step, setStep] = useState<'select' | 'checkout'>('select');
  const [showRecord, setShowRecord] = useState(false);

  // Checkout fields
  const [senderInput, setSenderInput] = useState('');
  const [txRef, setTxRef] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recordRef = useRef<HTMLDivElement>(null);

  const networkLabel = 'USDT-BSC';
  const receiverAddress = (settings.usdtBscAddress || '').trim();

  const parsedAmount = Number(amountInput);
  const isAmountValid =
    amountInput.trim() !== '' &&
    Number.isFinite(parsedAmount) &&
    parsedAmount >= minBuyBdt &&
    parsedAmount <= maxBuyBdt;

  const bonusBdt = isAmountValid ? Number(((parsedAmount * buyBonusPct) / 100).toFixed(2)) : 0;
  const totalReceivedBdt = isAmountValid ? Number((parsedAmount + bonusBdt).toFixed(2)) : 0;
  const estimatedUsdt = isAmountValid ? Number((totalReceivedBdt / buyRateBdt).toFixed(2)) : 0;

  const buyHistory = useMemo(
    () => transactions.filter((tx) => tx.type === 'buy'),
    [transactions]
  );

  const handleCopyValue = (value: string, label: string, key: string) => {
    if (!value) return;
    onCopy(value, label);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScreenshotError(null);
    try {
      const dataUrl = await compressPaymentScreenshot(file);
      setScreenshotDataUrl(dataUrl);
    } catch (err) {
      setScreenshotError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleProceedToCheckout = () => {
    if (isComingSoon) return;
    setFormError(null);
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!isAmountValid) {
      setFormError(
        `${t('rangeLabel')}: ${minBuyBdt.toLocaleString('en-BD')} – ${maxBuyBdt.toLocaleString('en-BD')} BDT`
      );
      return;
    }
    setStep('checkout');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isComingSoon) return;
    setFormError(null);
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!isAmountValid) {
      setFormError(t('enterValidAmountHint'));
      return;
    }
    if (!receiverAddress) {
      setFormError('Admin has not configured a USDT-BSC receiving address yet.');
      return;
    }
    const cleanSender = senderInput.trim();
    if (cleanSender.length < 4) {
      setFormError('Enter your sender BSC wallet address.');
      return;
    }
    const cleanTx = txRef.trim();
    if (cleanTx.length < 3) {
      setFormError('Enter a valid transaction hash (TxHash).');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitDeposit({
        amountBdt: parsedAmount,
        method: 'usdt',
        senderNumber: cleanSender,
        receiverNumber: receiverAddress,
        txRef: cleanTx,
        screenshotDataUrl: screenshotDataUrl || undefined,
      });
      setAmountInput('');
      setSenderInput('');
      setTxRef('');
      setScreenshotDataUrl('');
      setStep('select');
      setShowRecord(true);
      window.setTimeout(() => {
        recordRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit recharge order.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleRechargeRecord = () => {
    if (isComingSoon) return;
    setShowRecord((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => {
          recordRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
      return next;
    });
  };

  return (
    <div className="space-y-4 pb-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {step === 'checkout' && !isComingSoon && (
            <button
              type="button"
              onClick={() => {
                setStep('select');
                setFormError(null);
              }}
              aria-label={t('back')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-white text-[#064E3B] hover:bg-emerald-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <h1 className="font-display text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#0E2419] truncate">
            {t('buyPageTitle')}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {profile?.referralCode && (
            <button
              type="button"
              onClick={() => handleCopyValue(profile.referralCode, t('yourReferralCode'), 'ref')}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-emerald-100 bg-[#EAF8F2] px-3.5 text-xs font-extrabold tracking-wide text-[#064E3B] hover:bg-emerald-100/80 transition-colors"
            >
              <span className="font-mono">{profile.referralCode}</span>
              {copiedKey === 'ref' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-emerald-700/80" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('support')}
            aria-label={t('helpSupport')}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-100 bg-white text-[#064E3B] hover:bg-emerald-50 transition-colors"
          >
            <Headphones className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main content wrapper with Coming Soon lock overlay */}
      <div className="relative">
        {/* Coming Soon Overlay when locked by Admin */}
        {isComingSoon && (
          <div
            role="dialog"
            aria-modal="false"
            aria-labelledby="usdt-coming-soon-title"
            className="fixed inset-x-0 top-20 bottom-20 z-30 flex items-center justify-center p-4 sm:absolute sm:inset-0 sm:p-6"
          >
            <div className="w-full max-w-sm rounded-3xl border border-emerald-200 bg-white/95 p-6 sm:p-8 text-center shadow-[0_24px_60px_rgba(6,78,59,0.18)] backdrop-blur-md space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF8F2] text-[#009990] ring-1 ring-emerald-200">
                <Clock className="h-8 w-8" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#007971]">
                  <Lock className="h-3 w-3" />
                  {t('buyPageTitle')}
                </span>
                <h2
                  id="usdt-coming-soon-title"
                  className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0E2419]"
                >
                  {t('comingSoonTitle')}
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  {t('comingSoonDesc')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#009990] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#007D75] transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                {t('backToHomeBtn')}
              </button>
            </div>
          </div>
        )}

        {/* USDT Recharge Interface (dimmed & inert when Coming Soon is ON) */}
        <div
          aria-disabled={isComingSoon || undefined}
          className={`space-y-4 transition-all ${
            isComingSoon
              ? 'pointer-events-none select-none opacity-45 blur-[1.5px]'
              : ''
          }`}
        >
          {/* Mint Header Card: USDT Platform Balance + Recharge Record + USDT Active Tab */}
          <div className="rounded-2xl border border-[#CBEEDF] bg-gradient-to-br from-[#EAF8F2] via-[#E4F7F0] to-[#DCF5EB] p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#064E3B] leading-tight">
                  {t('buyPlatformBalance')}
                </h2>
                <p className="text-xs sm:text-sm text-[#064E3B]/75 mt-0.5">
                  {t('buyChooseAmountSub')}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleRechargeRecord}
                disabled={isComingSoon}
                className="inline-flex shrink-0 min-h-[40px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs sm:text-sm font-bold text-[#064E3B] hover:bg-white/60 transition-colors"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#009990] text-white shadow-xs">
                  <Wallet className="h-4 w-4" />
                </span>
                <span>{t('rechargeRecord')}</span>
              </button>
            </div>

            {/* USDT-only Mode Bar */}
            <div className="min-h-[46px] flex items-center justify-center rounded-xl bg-[#009990] text-sm font-extrabold tracking-wide text-white shadow-[0_6px_16px_rgba(0,153,144,0.28)]">
              USDT
            </div>
          </div>

          {step === 'select' ? (
            <>
              {/* Recharge Network Section (USDT-BSC only) */}
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2 px-0.5">
                  <h3 className="font-display text-base font-extrabold text-[#0E2419]">
                    {t('rechargeNetwork')}
                  </h3>
                  <span className="text-xs font-medium text-slate-400">
                    {t('selectReceivingNetwork')}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    disabled={isComingSoon}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-[#0D9488] bg-[#F2FBF8] px-4 py-3.5 shadow-xs"
                  >
                    <UsdtBscIcon className="h-7 w-7" />
                    <span className="text-xs font-extrabold tracking-wide text-[#064E3B]">
                      {networkLabel}
                    </span>
                  </button>
                </div>
              </section>

              {/* Select Amount 3x2 Grid */}
              <section className="space-y-2.5">
                <h3 className="font-display text-base font-extrabold text-[#0E2419] px-0.5">
                  {t('selectAmount')}
                </h3>
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  {PRESET_AMOUNTS.map((amt) => {
                    const selected = parsedAmount === amt && amountInput.trim() !== '';
                    return (
                      <button
                        key={amt}
                        type="button"
                        disabled={isComingSoon}
                        onClick={() => {
                          setAmountInput(String(amt));
                          setFormError(null);
                        }}
                        className={`min-h-[54px] rounded-xl border text-sm sm:text-base font-extrabold tabular-nums transition-all ${
                          selected
                            ? 'border-[#009990] bg-[#EAF8F2] text-[#007971] ring-1 ring-[#009990]/30 shadow-xs'
                            : 'border-slate-200/90 bg-white text-[#0E2419] hover:border-emerald-300'
                        }`}
                      >
                        {amt}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Enter Custom Amount */}
              <section className="rounded-2xl border border-[#CBEEDF] bg-[#EAF8F2] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <label
                    htmlFor="usdt-custom-amount"
                    className="font-bold text-[#064E3B]"
                  >
                    {t('enterCustomAmount')}
                  </label>
                  <span className="font-medium text-slate-500 tabular-nums">
                    {t('rangeLabel')}: {minBuyBdt} – {maxBuyBdt}
                  </span>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-white px-3.5 py-2.5 focus-within:border-[#009990] focus-within:ring-2 focus-within:ring-[#009990]/15 transition-all">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-[#064E3B]">
                    BDT
                  </span>
                  <input
                    id="usdt-custom-amount"
                    type="number"
                    inputMode="decimal"
                    min={minBuyBdt}
                    max={maxBuyBdt}
                    disabled={isComingSoon}
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="0"
                    className="w-full bg-transparent text-lg font-extrabold text-[#0E2419] tabular-nums placeholder:text-slate-300 focus:outline-none"
                  />
                </div>
              </section>

              {/* Estimate / Summary Card */}
              <section className="rounded-2xl border border-[#CBEEDF] bg-[#EAF8F2] p-3.5 space-y-3">
                {/* Top Formula Row */}
                <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 text-center px-1">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500 truncate">
                      {t('rechargeAmountLabel')}
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#0E2419] tabular-nums mt-0.5">
                      {isAmountValid ? `৳${parsedAmount.toLocaleString('en-BD')}` : '-'}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-400">+</span>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500 truncate">
                      {t('bonusLabel')} {buyBonusPct}%
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#007971] tabular-nums mt-0.5">
                      {isAmountValid
                        ? `৳${bonusBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}`
                        : '-'}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-400">=</span>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500 truncate">
                      {t('totalReceivedLabel')}
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#064E3B] tabular-nums mt-0.5">
                      {isAmountValid
                        ? `৳${totalReceivedBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}`
                        : '-'}
                    </p>
                  </div>
                </div>

                {/* Inner White Panel */}
                <div className="rounded-xl border border-emerald-100/80 bg-white px-4 py-4 text-center space-y-3">
                  <p className="text-xs font-medium text-slate-400">
                    {t('estimatedRechargeAmount')}
                  </p>
                  {isAmountValid ? (
                    <div className="space-y-0.5">
                      <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#064E3B] tabular-nums">
                        {estimatedUsdt.toFixed(2)} USDT
                      </p>
                      <p className="text-xs font-medium text-slate-500 tabular-nums">
                        ৳{totalReceivedBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}{' '}
                        {t('totalReceivedLabel')}
                      </p>
                    </div>
                  ) : (
                    <p className="font-display text-lg sm:text-xl font-extrabold text-[#064E3B] leading-snug">
                      {t('enterValidAmountHint')}
                    </p>
                  )}

                  {/* Bottom 2-column network & fixed 135 BDT rate strip */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs font-bold text-[#0E2419] truncate">
                      {networkLabel}
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs font-bold text-[#0E2419] tabular-nums truncate">
                      1 USDT ≈ {buyRateBdt} BDT
                    </div>
                  </div>
                </div>
              </section>

              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Primary CTA Button */}
              <button
                type="button"
                disabled={isComingSoon || !isAmountValid}
                onClick={handleProceedToCheckout}
                className={`w-full min-h-[52px] rounded-2xl px-6 py-3.5 text-sm sm:text-base font-extrabold transition-all ${
                  isAmountValid && !isComingSoon
                    ? 'bg-[#009990] text-white shadow-[0_10px_24px_rgba(0,153,144,0.28)] hover:bg-[#007D75]'
                    : 'bg-slate-200/90 text-slate-500 cursor-not-allowed'
                }`}
              >
                {t('confirmRechargeOrderBtn')}
              </button>
            </>
          ) : (
            /* Step 2: USDT-BSC Payment Proof Checkout */
            <form
              onSubmit={handleSubmitOrder}
              className="rounded-2xl border border-emerald-100 bg-white p-4 sm:p-5 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-display text-base font-extrabold text-[#064E3B]">
                    {t('completeOrderStep')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {networkLabel} · ৳{parsedAmount.toLocaleString('en-BD')} (+{buyBonusPct}% {t('bonusLabel')})
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {t('totalReceivedLabel')}
                  </p>
                  <p className="font-display text-sm font-extrabold text-[#007971] tabular-nums">
                    {estimatedUsdt.toFixed(2)} USDT
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#CBEEDF] bg-[#EAF8F2] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#064E3B]">
                  {t('usdtBscAddressLabel')}
                </p>
                {receiverAddress ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-emerald-100">
                    <span className="font-mono text-xs sm:text-sm font-bold text-[#0E2419] break-all">
                      {receiverAddress}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyValue(receiverAddress, networkLabel, 'recv')}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#009990] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#007D75]"
                    >
                      {copiedKey === 'recv' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === 'recv' ? t('copied') : t('copy')}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-bold text-amber-700">
                    Administrator has not added a receiving {networkLabel} address yet.
                  </p>
                )}
                {settings.depositInstructions && (
                  <p className="text-[11px] leading-relaxed text-[#064E3B]/80">
                    {settings.depositInstructions}
                  </p>
                )}
              </div>

              {/* Sender BSC Wallet Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('senderWalletOrAddress')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={senderInput}
                  onChange={(e) => setSenderInput(e.target.value)}
                  placeholder="0x..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono font-bold focus:border-[#009990] focus:bg-white focus:outline-none"
                />
              </div>

              {/* TxHash */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('txHashOrTrxId')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="0x... (TxHash)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono font-bold uppercase focus:border-[#009990] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Optional Payment Screenshot Upload */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  {t('uploadScreenshotLabel')}{' '}
                  <span className="font-normal text-slate-400">({t('screenshotRequiredNotice')})</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {screenshotDataUrl ? (
                  <div className="relative rounded-xl border border-emerald-200 bg-emerald-50/40 p-2 flex items-center gap-3">
                    <img
                      src={screenshotDataUrl}
                      alt="Payment proof"
                      className="h-16 w-16 rounded-lg object-cover border border-emerald-100"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#064E3B] truncate">
                        Screenshot attached
                      </p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-bold text-[#009990] hover:underline"
                      >
                        {t('changeScreenshotBtn')}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setScreenshotDataUrl('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                      aria-label={t('removeScreenshotBtn')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-200 bg-[#F4FBF8] px-4 py-3 text-xs font-bold text-[#064E3B] hover:border-[#009990]"
                  >
                    <Upload className="h-4 w-4 text-[#009990]" />
                    <span>{t('uploadScreenshotHint')}</span>
                  </button>
                )}
                {screenshotError && (
                  <p className="text-xs font-bold text-red-600">{screenshotError}</p>
                )}
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('select');
                    setFormError(null);
                  }}
                  className="min-h-[48px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  {t('back')}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !receiverAddress}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#009990] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#007D75] disabled:bg-slate-300"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t('submitBuy')}
                </button>
              </div>
            </form>
          )}

          {/* Recharge Record Section (toggled by Recharge Record button) */}
          {showRecord && (
            <div
              ref={recordRef}
              className="rounded-2xl border border-emerald-100 bg-white p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-[#009990]" />
                  <h3 className="font-display text-sm font-extrabold text-[#064E3B]">
                    {t('rechargeRecord')}
                  </h3>
                </div>
                <span className="text-xs font-bold text-slate-400 tabular-nums">
                  {buyHistory.length}
                </span>
              </div>

              {buyHistory.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  {t('noRechargeOrdersYet')}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {buyHistory.slice(0, 15).map((tx) => {
                    const isBdtAdjustment =
                      tx.id.startsWith('dep_adm_') ||
                      tx.accountNumber === 'Admin Panel' ||
                      tx.amountUsdt <= 0;
                    return (
                    <div
                      key={tx.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-sm font-extrabold text-[#064E3B] tabular-nums">
                            +৳{Number(tx.amountBdt || 0).toLocaleString('en-BD', { minimumFractionDigits: 2 })} BDT
                          </span>
                          {isBdtAdjustment ? (
                            <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                              BDT
                            </span>
                          ) : tx.method === 'bkash' || tx.method === 'nagad' ? (
                            <PaymentProviderBadge provider={tx.method} />
                          ) : (
                            <span className="rounded-md bg-[#009990] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                              USDT-BSC
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 truncate">
                          {tx.txRef || tx.accountNumber}
                        </p>
                        {tx.note && (
                          <p className="text-[11px] font-semibold text-emerald-700 leading-snug">
                            {tx.note}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          {formatTimestamp(tx.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold capitalize ${
                          tx.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : tx.status === 'rejected'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {t(tx.status)}
                      </span>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
