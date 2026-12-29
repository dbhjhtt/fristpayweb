import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  Lock,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { PaymentProviderLogo } from './PaymentProviderLogo';
import { getTranslator } from '../i18n/translations';
import { compressPaymentScreenshot } from '../utils/imageUpload';
import {
  calculateTaskRewardBdt,
  FIXED_TASK_REWARD_RATE_PCT,
  inferPaymentProvider,
  PAYMENT_PROVIDERS,
  toBasePaymentMethod,
} from '../utils/taskReward';
import type {
  AppSettings,
  Lang,
  MarketTaskItem,
  PaymentNumberItem,
  PaymentProvider,
} from '../types';

interface Props {
  lang: Lang;
  task: MarketTaskItem;
  settings: AppSettings;
  paymentNumbers: PaymentNumberItem[];
  onBack: () => void;
  onCopy: (text: string, label: string) => void;
  onSubmitOrder: (payload: {
    task: MarketTaskItem;
    paymentMethod: PaymentProvider;
    senderNumber: string;
    receiverNumber: string;
    txRef: string;
    screenshotDataUrl?: string;
  }) => Promise<void>;
}

export const PurchaseOrderPaymentView: React.FC<Props> = ({
  lang,
  task,
  settings,
  paymentNumbers,
  onBack,
  onCopy,
  onSubmitOrder,
}) => {
  const t = getTranslator(lang);
  const taskProvider = toBasePaymentMethod(inferPaymentProvider(task));
  const rewardBdt = calculateTaskRewardBdt(task.taskAmountBdt);

  const methodEnabled: Record<PaymentProvider, boolean> = useMemo(
    () => ({
      bkash: settings.bkashEnabled !== false,
      nagad: settings.nagadEnabled !== false,
      upay: settings.upayEnabled !== false,
    }),
    [settings.bkashEnabled, settings.nagadEnabled, settings.upayEnabled]
  );

  // Build active receiving numbers per provider (prefers admin /paymentNumbers, falls back to settings)
  const activeNumbersByMethod: Record<PaymentProvider, PaymentNumberItem[]> = useMemo(() => {
    const build = (method: PaymentProvider, fallbackNum?: string): PaymentNumberItem[] => {
      const custom = paymentNumbers
        .filter((n) => n.method === method && n.active)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      if (custom.length > 0) return custom;
      if (fallbackNum?.trim()) {
        return [
          {
            id: `default_${method}`,
            method,
            number: fallbackNum.trim(),
            label: 'Official',
            instructions: settings.depositInstructions,
            active: true,
            sortOrder: 1,
          },
        ];
      }
      return [];
    };

    return {
      bkash: build('bkash', settings.merchantBkash),
      nagad: build('nagad', settings.merchantNagad),
      upay: build('upay', settings.merchantUpay),
    };
  }, [
    paymentNumbers,
    settings.merchantBkash,
    settings.merchantNagad,
    settings.merchantUpay,
    settings.depositInstructions,
  ]);

  const [selectedMethod, setSelectedMethod] = useState<PaymentProvider>(() => {
    if (methodEnabled[taskProvider]) return taskProvider;
    const firstEnabled = PAYMENT_PROVIDERS.find((p) => methodEnabled[p.key]);
    return firstEnabled ? firstEnabled.key : 'bkash';
  });

  const [selectedReceiverId, setSelectedReceiverId] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState('');
  const [txRef, setTxRef] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const methodNumbers = activeNumbersByMethod[selectedMethod];

  useEffect(() => {
    if (methodNumbers.length > 0) {
      const stillValid = methodNumbers.some((n) => n.id === selectedReceiverId);
      if (!stillValid) setSelectedReceiverId(methodNumbers[0].id);
    } else {
      setSelectedReceiverId('');
    }
  }, [selectedMethod, methodNumbers, selectedReceiverId]);

  const chosenReceiver =
    methodNumbers.find((n) => n.id === selectedReceiverId) ?? methodNumbers[0] ?? null;

  const instructionsText =
    chosenReceiver?.instructions?.trim() ||
    settings.depositInstructions?.trim() ||
    'Send Money to the official payment number above, enter your sender number & Transaction ID (TrxID), and submit for admin verification.';

  const handleUploadScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const compressed = await compressPaymentScreenshot(file);
      setScreenshotDataUrl(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process screenshot.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!methodEnabled[selectedMethod]) {
      setErrorMsg(t('noMethodsEnabledNotice'));
      return;
    }
    const cleanSender = senderNumber.trim();
    if (cleanSender.length < 4) {
      setErrorMsg('Please enter your sender payment number.');
      return;
    }
    const cleanTx = txRef.trim();
    if (cleanTx.length < 3) {
      setErrorMsg('Please enter the exact Transaction ID (TrxID).');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitOrder({
        task,
        paymentMethod: selectedMethod,
        senderNumber: cleanSender,
        receiverNumber: chosenReceiver?.number || '',
        txRef: cleanTx,
        screenshotDataUrl: screenshotDataUrl || undefined,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit purchase order.');
    } finally {
      setSubmitting(false);
    }
  };

  const anyEnabled = methodEnabled.bkash || methodEnabled.nagad || methodEnabled.upay;

  return (
    <div className="animate-fp-enter space-y-5 max-w-3xl mx-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200/80 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('back')}
        </button>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800">
          <Lock className="h-3 w-3 text-emerald-600" />
          <span>{t('rewardRateLabel')}: {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%</span>
        </div>
      </div>

      {/* Purchase Order Summary Card */}
      <section className="fp-balance-card rounded-[24px] p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <PaymentProviderLogo provider={taskProvider} size="lg" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                Purchase Order
              </p>
              <h1 className="font-display text-lg sm:text-xl font-extrabold truncate">
                {task.name}
              </h1>
              <p className="text-[11px] font-mono text-emerald-100/90 truncate">
                ID: {task.id}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white/10 px-4 py-2.5 backdrop-blur-sm tabular-nums text-right shrink-0">
            <div>
              <p className="text-[10px] font-bold text-emerald-100">{t('taskAmountLabel')}</p>
              <p className="font-display text-lg font-extrabold">
                ৳{task.taskAmountBdt.toLocaleString('en-BD')}
              </p>
            </div>
            <div className="border-l border-white/20 pl-3">
              <p className="text-[10px] font-bold text-emerald-100">{t('rewardAmountLabel')}</p>
              <p className="font-display text-lg font-extrabold text-emerald-200">
                +৳{rewardBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Step 1: Select Payment Method (EXACTLY THREE: bKash, Nagad, Upay) */}
      <section className="fp-surface-card p-5 space-y-3.5 border border-emerald-100/70">
        <div>
          <h2 className="font-display text-base font-extrabold text-[#064E3B]">
            1. {t('selectPaymentMethodTitle')}
          </h2>
          <p className="text-xs text-slate-500">{t('selectPaymentMethodSub')}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PAYMENT_PROVIDERS.map((provider) => {
            const isSelected = selectedMethod === provider.key;
            const enabled = methodEnabled[provider.key];
            return (
              <button
                key={provider.key}
                type="button"
                disabled={!enabled}
                onClick={() => setSelectedMethod(provider.key)}
                className={`relative flex sm:flex-col items-center gap-3 rounded-2xl border-2 p-4 text-left sm:text-center transition-all active:scale-[0.98] ${
                  !enabled
                    ? 'border-slate-200 bg-slate-50 opacity-55 cursor-not-allowed'
                    : isSelected
                      ? `${provider.border} ${provider.softBg} shadow-md`
                      : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                {isSelected && enabled && (
                  <span
                    className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full text-white shadow-xs"
                    style={{ backgroundColor: provider.color }}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                )}
                <PaymentProviderLogo provider={provider.key} size="md" />
                <div className="min-w-0">
                  <p className="font-display text-sm font-extrabold text-[#0E2419]">
                    {lang === 'bn' ? provider.nameBn : provider.name}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {enabled ? t('methodEnabledLabel') : t('methodDisabledLabel')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {!anyEnabled && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex items-center gap-2 text-xs font-semibold text-amber-800">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{t('noMethodsEnabledNotice')}</span>
          </div>
        )}
      </section>

      {/* Step 2 & 3: Payment Instructions + Proof Form */}
      {anyEnabled && (
        <form onSubmit={handleSubmit} className="fp-surface-card p-5 space-y-5 border border-emerald-100/70">
          {/* Receiver Payment Number */}
          <div className="space-y-2.5">
            <h2 className="font-display text-base font-extrabold text-[#064E3B]">
              2. {t('receiverNumberLabel')} ({selectedMethod.toUpperCase()})
            </h2>

            {methodNumbers.length === 0 ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-semibold text-amber-800">
                No active {selectedMethod.toUpperCase()} number is configured yet. Please contact support or ask Admin to add one in Payment Settings.
              </div>
            ) : (
              <div className="space-y-2">
                {methodNumbers.map((num) => {
                  const active = chosenReceiver?.id === num.id;
                  return (
                    <div
                      key={num.id}
                      onClick={() => setSelectedReceiverId(num.id)}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-3.5 cursor-pointer transition-colors ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50/60 hover:border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PaymentProviderLogo provider={selectedMethod} size="sm" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-500 uppercase">
                            {num.label || 'Official Account'}
                          </p>
                          <p className="font-mono text-base sm:text-lg font-extrabold text-[#0E2419] tracking-wide">
                            {num.number}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCopy(num.number, `${selectedMethod.toUpperCase()} ${t('receiverNumberLabel')}`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-emerald-700 shadow-xs ring-1 ring-emerald-200 hover:bg-emerald-50 shrink-0"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {t('copy')}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="rounded-2xl bg-[#F4FAF6] border border-emerald-100 p-3.5 flex items-start gap-2.5 text-xs text-emerald-950">
              <Info className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{instructionsText}</p>
            </div>
          </div>

          {/* Sender Number, TrxID & Screenshot */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <h2 className="font-display text-base font-extrabold text-[#064E3B]">
              3. Payment Proof Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('senderNumberLabel')} ({selectedMethod.toUpperCase()})
                </label>
                <input
                  type="tel"
                  required
                  maxLength={32}
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('txIdLabel')} (TrxID)
                </label>
                <input
                  type="text"
                  required
                  maxLength={64}
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value.toUpperCase())}
                  placeholder="e.g. BL78H92K1X"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-sm font-bold uppercase focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
            </div>

            {/* Screenshot Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('screenshotRequiredNotice')}
              </label>
              {screenshotDataUrl ? (
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3">
                  <img
                    src={screenshotDataUrl}
                    alt="Payment proof preview"
                    className="h-18 w-18 rounded-xl object-cover ring-1 ring-emerald-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Screenshot attached
                    </p>
                    <p className="text-[11px] text-slate-500">Ready for admin verification.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreenshotDataUrl('')}
                    className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100"
                    aria-label="Remove screenshot"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/35 px-4 py-5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition-colors">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{uploading ? 'Processing image...' : 'Upload Payment Screenshot'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={handleUploadScreenshot}
                  />
                </label>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || uploading || !methodEnabled[selectedMethod]}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-55 transition-all"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('submitPurchaseOrderBtn')} · ৳{task.taskAmountBdt.toLocaleString('en-BD')}
          </button>

          <p className="text-center text-[11px] text-slate-500">
            Rewards (+৳{rewardBdt.toFixed(2)} at 4.00%) are credited only after admin verifies your payment.
          </p>
        </form>
      )}
    </div>
  );
};
