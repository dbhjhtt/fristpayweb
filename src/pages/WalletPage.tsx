import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Eye,
  EyeOff,
  Gauge,
  Loader2,
  Minus,
  Plus,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { PaymentProviderLogo } from '../components/PaymentProviderLogo';
import { getTranslator } from '../i18n/translations';
import type {
  AppPage,
  Lang,
  UserProfile,
  WalletAccountProvider,
  WalletAccountRecord,
} from '../types';

interface Props {
  lang: Lang;
  profile: UserProfile | null;
  walletAccounts: WalletAccountRecord[];
  unreadCount?: number;
  onOpenNotifications?: () => void;
  onAddWalletAccount: (payload: {
    provider: WalletAccountProvider;
    accountNumber: string;
    password: string;
  }) => Promise<void>;
  onUpdateWalletAccount: (
    account: WalletAccountRecord,
    updates: {
      accountNumber?: string;
      label?: string;
      disabled?: boolean;
      autoPayEnabled?: boolean;
      autoPayLimitBdt?: number;
      newPassword?: string;
    }
  ) => Promise<void>;
  onDeleteWalletAccount: (id: string) => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onRequireAuth: () => void;
}

const PROVIDER_OPTIONS: {
  id: WalletAccountProvider;
  labelEn: string;
  labelBn: string;
  subEn: string;
  subBn: string;
  logoProvider: 'bkash' | 'nagad' | 'upay';
  accentClass: string;
  isAgent?: boolean;
}[] = [
  {
    id: 'bkash',
    labelEn: 'bKash',
    labelBn: 'বিকাশ',
    subEn: 'Personal Account',
    subBn: 'পার্সোনাল অ্যাকাউন্ট',
    logoProvider: 'bkash',
    accentClass: 'hover:border-[#E2136E] hover:bg-pink-50/40',
  },
  {
    id: 'nagad',
    labelEn: 'Nagad',
    labelBn: 'নগদ',
    subEn: 'Personal Account',
    subBn: 'পার্সোনাল অ্যাকাউন্ট',
    logoProvider: 'nagad',
    accentClass: 'hover:border-[#F25C19] hover:bg-orange-50/40',
  },
  {
    id: 'upay',
    labelEn: 'Upay',
    labelBn: 'উপায়',
    subEn: 'Personal Account',
    subBn: 'পার্সোনাল অ্যাকাউন্ট',
    logoProvider: 'upay',
    accentClass: 'hover:border-[#005BAA] hover:bg-sky-50/40',
  },
  {
    id: 'bkash_agent',
    labelEn: 'bKash Agent',
    labelBn: 'বিকাশ এজেন্ট',
    subEn: 'Agent Account',
    subBn: 'এজেন্ট অ্যাকাউন্ট',
    logoProvider: 'bkash',
    accentClass: 'hover:border-[#C80B5C] hover:bg-rose-50/40',
    isAgent: true,
  },
];

const AUTOPAY_PRESETS = [500, 1000, 2000, 5000, 10000, 25000];
const AUTOPAY_STEP = 500;

function getProviderMeta(provider: WalletAccountProvider) {
  return PROVIDER_OPTIONS.find((p) => p.id === provider) ?? PROVIDER_OPTIONS[0];
}

export const WalletPage: React.FC<Props> = ({
  lang,
  profile,
  walletAccounts,
  unreadCount = 0,
  onOpenNotifications,
  onAddWalletAccount,
  onUpdateWalletAccount,
  onDeleteWalletAccount,
  onRequireAuth,
}) => {
  const t = getTranslator(lang);

  // Add Account Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<WalletAccountProvider | null>(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingAdd, setSavingAdd] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Disable toggle loading state
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Auto Pay Modal state
  const [autoPayAccount, setAutoPayAccount] = useState<WalletAccountRecord | null>(null);
  const [autoPayEnabled, setAutoPayEnabled] = useState(false);
  const [autoPayAmount, setAutoPayAmount] = useState<string>('0');
  const [savingAutoPay, setSavingAutoPay] = useState(false);
  const [autoPayError, setAutoPayError] = useState<string | null>(null);

  // Operation (Edit Details) Modal state
  const [opAccount, setOpAccount] = useState<WalletAccountRecord | null>(null);
  const [opNumber, setOpNumber] = useState('');
  const [opLabel, setOpLabel] = useState('');
  const [opNewPassword, setOpNewPassword] = useState('');
  const [showOpPassword, setShowOpPassword] = useState(false);
  const [savingOp, setSavingOp] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [opError, setOpError] = useState<string | null>(null);

  const openAddModal = () => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    setSelectedProvider(null);
    setAccountNumber('');
    setAccountPassword('');
    setShowPassword(false);
    setAddError(null);
    setAddModalOpen(true);
  };

  const closeAddModal = () => {
    if (savingAdd) return;
    setAddModalOpen(false);
    setSelectedProvider(null);
    setAccountNumber('');
    setAccountPassword('');
    setAddError(null);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!selectedProvider) return;
    const cleanNum = accountNumber.trim();
    if (cleanNum.length < 4 || cleanNum.length > 24) {
      setAddError(
        lang === 'bn'
          ? 'সঠিক অ্যাকাউন্ট নাম্বার দিন (৪–২৪ অক্ষর)।'
          : 'Enter a valid account number (4–24 characters).'
      );
      return;
    }
    if (accountPassword.trim().length < 4) {
      setAddError(
        lang === 'bn'
          ? 'অ্যাকাউন্ট পাসওয়ার্ড / পিন কমপক্ষে ৪ অক্ষরের হতে হবে।'
          : 'Account password / PIN must be at least 4 characters.'
      );
      return;
    }
    setAddError(null);
    setSavingAdd(true);
    try {
      await onAddWalletAccount({
        provider: selectedProvider,
        accountNumber: cleanNum,
        password: accountPassword.trim(),
      });
      closeAddModal();
    } catch (err) {
      setAddError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'অ্যাকাউন্ট যোগ করা যায়নি।'
            : 'Unable to add wallet account.'
      );
    } finally {
      setSavingAdd(false);
    }
  };

  const handleToggleDisable = async (acc: WalletAccountRecord) => {
    setTogglingId(acc.id);
    try {
      const nextDisabled = !acc.disabled;
      await onUpdateWalletAccount(acc, {
        disabled: nextDisabled,
        ...(nextDisabled ? { autoPayEnabled: false } : {}),
      });
    } finally {
      setTogglingId(null);
    }
  };

  const openAutoPayModal = (acc: WalletAccountRecord) => {
    if (acc.disabled) return;
    setAutoPayAccount(acc);
    setAutoPayEnabled(Boolean(acc.autoPayEnabled));
    setAutoPayAmount(String(acc.autoPayLimitBdt ?? 0));
    setAutoPayError(null);
  };

  const handleAdjustAutoPay = (delta: number) => {
    const current = Number(autoPayAmount) || 0;
    const next = Math.max(0, Math.min(10000000, current + delta));
    setAutoPayAmount(String(next));
    setAutoPayError(null);
  };

  const handleSaveAutoPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoPayAccount) return;
    const num = Number(autoPayAmount);
    if (!Number.isFinite(num) || num < 0 || num > 10000000) {
      setAutoPayError(
        lang === 'bn'
          ? 'সঠিক টাকার পরিমাণ লিখুন (০ – ১০,০০০,০০০)।'
          : 'Enter a valid amount (0 – 10,000,000).'
      );
      return;
    }
    setAutoPayError(null);
    setSavingAutoPay(true);
    try {
      await onUpdateWalletAccount(autoPayAccount, {
        autoPayEnabled,
        autoPayLimitBdt: Number(num.toFixed(2)),
      });
      setAutoPayAccount(null);
    } catch (err) {
      setAutoPayError(err instanceof Error ? err.message : 'Unable to update Auto Pay.');
    } finally {
      setSavingAutoPay(false);
    }
  };

  const openOperationModal = (acc: WalletAccountRecord) => {
    setOpAccount(acc);
    setOpNumber(acc.accountNumber);
    setOpLabel(acc.label || '');
    setOpNewPassword('');
    setShowOpPassword(false);
    setOpError(null);
  };

  const handleSaveOperation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opAccount) return;
    const cleanNum = opNumber.trim();
    if (cleanNum.length < 4 || cleanNum.length > 24) {
      setOpError(
        lang === 'bn'
          ? 'সঠিক অ্যাকাউন্ট নাম্বার দিন (৪–২৪ অক্ষর)।'
          : 'Enter a valid account number (4–24 characters).'
      );
      return;
    }
    const cleanPass = opNewPassword.trim();
    if (cleanPass !== '' && cleanPass.length < 4) {
      setOpError(
        lang === 'bn'
          ? 'নতুন লক পিন কমপক্ষে ৪ অক্ষরের হতে হবে।'
          : 'New lock PIN must be at least 4 characters.'
      );
      return;
    }
    setOpError(null);
    setSavingOp(true);
    try {
      await onUpdateWalletAccount(opAccount, {
        accountNumber: cleanNum,
        label: opLabel.trim().slice(0, 40),
        ...(cleanPass !== '' ? { newPassword: cleanPass } : {}),
      });
      setOpAccount(null);
    } catch (err) {
      setOpError(err instanceof Error ? err.message : 'Unable to update wallet account.');
    } finally {
      setSavingOp(false);
    }
  };

  const handleDeleteFromOp = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteWalletAccount(id);
      setOpAccount(null);
    } finally {
      setDeletingId(null);
    }
  };

  const activeMeta = selectedProvider ? getProviderMeta(selectedProvider) : null;
  const userBalanceBdt = Math.max(0, Number(profile?.balanceBdt ?? 0));

  return (
    <div className="animate-fp-enter max-w-2xl mx-auto space-y-5 pb-8">
      {/* Header matching Wallet Account Management screenshot */}
      <div className="flex items-center justify-between gap-3 border-b border-emerald-100/80 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#009990] to-[#059669] text-white shadow-md shadow-emerald-600/20">
            <Wallet className="h-5 w-5" />
          </div>
          <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0E2419] truncate">
            {t('walletMgmtTitle')}
          </h1>
        </div>

        {onOpenNotifications && (
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={t('notifications')}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#064E3B] hover:bg-emerald-50 transition-colors"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-500 text-[10px] font-extrabold text-white flex items-center justify-center shadow-xs tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Prominent full-width "+ Add Wallet Account" button */}
      <button
        type="button"
        onClick={openAddModal}
        className="w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#009990] to-[#059669] px-6 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-[0_10px_24px_rgba(0,153,144,0.28)] hover:brightness-105 active:scale-[0.99] transition-all"
      >
        <PlusCircle className="h-5 w-5" />
        <span>{t('addWalletAccountBtn')}</span>
      </button>

      {/* Linked Wallet Account Cards matching attached screenshot */}
      {walletAccounts.length > 0 ? (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-display text-sm font-extrabold text-[#064E3B]">
              {t('walletAddedAccountsTitle')}
            </h2>
            <span className="text-xs font-bold text-slate-400 tabular-nums">
              {walletAccounts.length}
            </span>
          </div>

          <div className="space-y-3.5">
            {walletAccounts.map((acc) => {
              const meta = getProviderMeta(acc.provider);
              const isDisabled = Boolean(acc.disabled);
              const isAutoPayOn = Boolean(acc.autoPayEnabled) && !isDisabled;
              const limitBdt = Number(acc.autoPayLimitBdt ?? 0);

              return (
                <div
                  key={acc.id}
                  className={`rounded-3xl border bg-white p-4 sm:p-5 shadow-[0_10px_30px_rgba(6,78,59,0.06)] transition-all space-y-4 ${
                    isDisabled
                      ? 'border-slate-200 bg-slate-50/75 opacity-80'
                      : 'border-slate-100 hover:border-emerald-200/80'
                  }`}
                >
                  {/* Top row: Logo | Number + sub + Balance/Limit chips | Online/Disabled status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="shrink-0 mt-0.5">
                        <PaymentProviderLogo provider={acc.provider} size="md" />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p className="font-display text-base sm:text-lg font-extrabold text-[#0E2419] tracking-tight tabular-nums truncate">
                          {acc.accountNumber}
                        </p>
                        <p className="text-xs font-medium text-slate-400 truncate">
                          {acc.label?.trim()
                            ? `${lang === 'bn' ? meta.labelBn : meta.labelEn} · ${acc.label}`
                            : `${lang === 'bn' ? meta.labelBn : meta.labelEn} · ${acc.accountNumber}`}
                        </p>

                        {/* Balance & Limit compact tags matching screenshot */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="inline-flex items-center rounded-lg bg-[#FFF4E5] px-2.5 py-0.5 text-[11px] font-bold text-[#D97706] tabular-nums">
                            {t('walletBalanceChip')} ৳{userBalanceBdt.toLocaleString('en-BD', { maximumFractionDigits: 0 })}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                              isAutoPayOn
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-[#EEF4FF] text-[#2563EB]'
                            }`}
                          >
                            <Gauge className="h-3 w-3" />
                            {limitBdt > 0
                              ? `${t('walletLimitChip')} ৳${limitBdt.toLocaleString('en-BD')}`
                              : t('walletLimitChip')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Status Dot: Online / Disabled */}
                    <div className="inline-flex shrink-0 items-center gap-1.5 pt-1 text-xs font-bold">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isDisabled ? 'bg-slate-400' : 'bg-emerald-500'
                        }`}
                      />
                      <span className={isDisabled ? 'text-slate-500' : 'text-emerald-600'}>
                        {isDisabled
                          ? t('walletDisabledStatusLabel')
                          : t('walletOnlineLabel')}
                      </span>
                    </div>
                  </div>

                  {/* Middle row: Disable toggle switch */}
                  <div className="flex items-center gap-3 px-0.5">
                    <span className="text-xs sm:text-sm font-semibold text-slate-500">
                      {t('walletDisableToggleLabel')}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDisabled}
                      aria-label={t('walletDisableToggleLabel')}
                      disabled={togglingId === acc.id}
                      onClick={() => handleToggleDisable(acc)}
                      className={`inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-50 ${
                        isDisabled
                          ? 'bg-red-500 justify-end'
                          : 'bg-slate-200 justify-start'
                      }`}
                    >
                      <span className="h-6 w-6 rounded-full bg-white shadow-sm flex items-center justify-center">
                        {togglingId === acc.id && (
                          <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
                        )}
                      </span>
                    </button>
                    {isDisabled && (
                      <span className="text-[11px] font-bold text-red-600">
                        {lang === 'bn' ? 'ওয়ালেট নিষ্ক্রিয়' : 'Inactive'}
                      </span>
                    )}
                  </div>

                  {/* Bottom row: Auto Pay (outlined) & Operation (amber-orange gradient) */}
                  <div className="grid grid-cols-2 gap-3 pt-0.5">
                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={() => openAutoPayModal(acc)}
                      className={`min-h-[48px] rounded-2xl border px-4 py-2.5 text-sm font-extrabold transition-all ${
                        isDisabled
                          ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'border-slate-200 bg-white text-[#0E2419] hover:border-emerald-300 hover:bg-emerald-50/40'
                      }`}
                    >
                      {t('walletAutoPayBtn')}
                      {isAutoPayOn && limitBdt > 0 && (
                        <span className="ml-1.5 text-[11px] font-bold text-emerald-600 tabular-nums">
                          (৳{limitBdt.toLocaleString('en-BD')})
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openOperationModal(acc)}
                      className="min-h-[48px] rounded-2xl bg-gradient-to-r from-[#FF9F1C] to-[#F5820D] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_8px_18px_rgba(245,130,13,0.3)] hover:brightness-105 active:scale-[0.99] transition-all"
                    >
                      {t('walletOperationBtn')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF8F2] text-[#009990] mb-4">
            <Wallet className="h-8 w-8" />
          </div>
          <p className="font-display text-base font-extrabold text-[#0E2419]">
            {t('noWalletAccountsYet')}
          </p>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
            {t('noWalletAccountsSub')}
          </p>
        </div>
      )}

      {/* 1. ADD WALLET ACCOUNT MODAL (4 Providers -> Number + Hashed PIN Form) */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062218]/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-emerald-100 overflow-hidden animate-fp-enter">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                {selectedProvider && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProvider(null);
                      setAddError(null);
                    }}
                    aria-label={t('back')}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold text-[#0E2419] truncate">
                    {activeMeta
                      ? lang === 'bn'
                        ? activeMeta.labelBn
                        : activeMeta.labelEn
                      : t('selectWalletProviderTitle')}
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    {activeMeta
                      ? lang === 'bn'
                        ? activeMeta.subBn
                        : activeMeta.subEn
                      : t('selectWalletProviderSub')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeAddModal}
                aria-label={t('close')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!selectedProvider ? (
              <div className="p-5 space-y-2.5">
                {PROVIDER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedProvider(opt.id);
                      setAddError(null);
                    }}
                    className={`w-full min-h-[64px] flex items-center justify-between gap-3 rounded-2xl border-2 border-slate-100 bg-white px-4 py-3 text-left transition-all ${opt.accentClass}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0">
                        <PaymentProviderLogo provider={opt.id} size="md" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-extrabold text-[#0E2419]">
                          {lang === 'bn' ? opt.labelBn : opt.labelEn}
                        </p>
                        <p className="text-xs text-slate-500">
                          {lang === 'bn' ? opt.subBn : opt.subEn}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4.5 w-4.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={handleAddSubmit} className="p-5 space-y-4">
                {activeMeta && (
                  <div className="flex items-center gap-3 rounded-2xl bg-[#EAF8F2] border border-[#CBEEDF] px-3.5 py-2.5">
                    <div className="shrink-0">
                      <PaymentProviderLogo provider={activeMeta.id} size="sm" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-extrabold text-[#064E3B]">
                        {lang === 'bn' ? activeMeta.labelBn : activeMeta.labelEn}
                      </p>
                      <p className="text-[11px] font-medium text-[#064E3B]/75">
                        {lang === 'bn' ? activeMeta.subBn : activeMeta.subEn}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="wallet-account-number"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    {t('accountNumberLabel')}
                  </label>
                  <input
                    id="wallet-account-number"
                    type="tel"
                    required
                    maxLength={24}
                    value={accountNumber}
                    onChange={(e) => {
                      setAccountNumber(e.target.value);
                      setAddError(null);
                    }}
                    placeholder="01XXXXXXXXX"
                    className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono font-bold text-[#0E2419] focus:border-[#009990] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009990]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wallet-account-password"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    {t('accountPasswordLabel')}
                  </label>
                  <div className="relative">
                    <input
                      id="wallet-account-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={4}
                      maxLength={64}
                      autoComplete="new-password"
                      value={accountPassword}
                      onChange={(e) => {
                        setAccountPassword(e.target.value);
                        setAddError(null);
                      }}
                      placeholder={t('accountPasswordPlaceholder')}
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-11 py-2.5 text-sm font-bold text-[#0E2419] focus:border-[#009990] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#009990]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label="Toggle password visibility"
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-[#F4FBF8] px-3 py-2.5 text-[11px] leading-relaxed text-[#064E3B]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#009990] mt-0.5" />
                  <span>{t('walletPinSecurityNote')}</span>
                </div>

                {addError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                    {addError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingAdd}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#009990] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#007D75] disabled:opacity-60 transition-colors"
                >
                  {savingAdd && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t('addAccountConfirmBtn')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 2. AUTO PAY LIMIT MODAL (increase/decrease withdrawal amount) */}
      {autoPayAccount && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062218]/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveAutoPay}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-emerald-100 overflow-hidden animate-fp-enter"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="min-w-0">
                <h2 className="font-display text-base font-extrabold text-[#0E2419]">
                  {t('autoPayModalTitle')}
                </h2>
                <p className="text-[11px] text-slate-500 truncate">
                  {autoPayAccount.accountNumber} · {t('autoPayModalSub')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !savingAutoPay && setAutoPayAccount(null)}
                aria-label={t('close')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Auto Pay ON/OFF Toggle */}
              <button
                type="button"
                onClick={() => setAutoPayEnabled((p) => !p)}
                className={`w-full flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                  autoPayEnabled
                    ? 'border-[#009990] bg-[#EAF8F2]'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div>
                  <p className="font-display text-sm font-extrabold text-[#0E2419]">
                    {t('autoPayStatusLabel')}
                  </p>
                  <p className="text-xs font-bold text-slate-500">
                    {autoPayEnabled ? t('activeLabel') : t('inactiveLabel')}
                  </p>
                </div>
                <span
                  className={`inline-flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${
                    autoPayEnabled ? 'bg-[#009990] justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
                </span>
              </button>

              {/* Amount Stepper (- / Input / +) */}
              <div className="space-y-2">
                <label
                  htmlFor="autopay-amount-input"
                  className="block text-xs font-bold text-slate-700"
                >
                  {t('autoPayAmountLabel')}
                </label>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAdjustAutoPay(-AUTOPAY_STEP)}
                    aria-label="Decrease amount"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0E2419] hover:bg-slate-100 active:scale-95"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <div className="flex-1 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 h-12 focus-within:border-[#009990] focus-within:ring-2 focus-within:ring-[#009990]/20">
                    <span className="text-sm font-extrabold text-[#064E3B]">৳</span>
                    <input
                      id="autopay-amount-input"
                      type="number"
                      min="0"
                      max="10000000"
                      step="1"
                      value={autoPayAmount}
                      onChange={(e) => {
                        setAutoPayAmount(e.target.value);
                        setAutoPayError(null);
                      }}
                      className="w-full bg-transparent text-center text-lg font-extrabold text-[#0E2419] tabular-nums focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdjustAutoPay(AUTOPAY_STEP)}
                    aria-label="Increase amount"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-[#EAF8F2] text-[#007971] hover:bg-emerald-100 active:scale-95"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Quick preset buttons */}
              <div className="grid grid-cols-3 gap-2">
                {AUTOPAY_PRESETS.map((amt) => {
                  const selected = Number(autoPayAmount) === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setAutoPayAmount(String(amt));
                        setAutoPayEnabled(true);
                        setAutoPayError(null);
                      }}
                      className={`min-h-[42px] rounded-xl border text-xs font-extrabold tabular-nums transition-all ${
                        selected
                          ? 'border-[#009990] bg-[#EAF8F2] text-[#007971]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-200'
                      }`}
                    >
                      ৳{amt.toLocaleString('en-BD')}
                    </button>
                  );
                })}
              </div>

              {autoPayError && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                  {autoPayError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingAutoPay}
                className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#009990] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#007D75] disabled:opacity-60"
              >
                {savingAutoPay && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('saveChanges')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. OPERATION MODAL (Edit account details & delete) */}
      {opAccount && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#062218]/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveOperation}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-amber-100 overflow-hidden animate-fp-enter"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="min-w-0">
                <h2 className="font-display text-base font-extrabold text-[#0E2419]">
                  {t('operationModalTitle')}
                </h2>
                <p className="text-[11px] text-slate-500 truncate">
                  {t('operationModalSub')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !savingOp && setOpAccount(null)}
                aria-label={t('close')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="op-account-number"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t('accountNumberLabel')}
                </label>
                <input
                  id="op-account-number"
                  type="tel"
                  required
                  maxLength={24}
                  value={opNumber}
                  onChange={(e) => {
                    setOpNumber(e.target.value);
                    setOpError(null);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono font-bold text-[#0E2419] focus:border-[#F5820D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
                />
              </div>

              <div>
                <label
                  htmlFor="op-account-label"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t('walletLabelInput')}
                </label>
                <input
                  id="op-account-label"
                  type="text"
                  maxLength={40}
                  value={opLabel}
                  onChange={(e) => setOpLabel(e.target.value)}
                  placeholder="e.g. Personal / Main"
                  className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-[#0E2419] focus:border-[#F5820D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
                />
              </div>

              <div>
                <label
                  htmlFor="op-new-password"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t('newPasswordOptionalLabel')}
                </label>
                <div className="relative">
                  <input
                    id="op-new-password"
                    type={showOpPassword ? 'text' : 'password'}
                    maxLength={64}
                    autoComplete="new-password"
                    value={opNewPassword}
                    onChange={(e) => {
                      setOpNewPassword(e.target.value);
                      setOpError(null);
                    }}
                    placeholder="••••"
                    className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-11 py-2.5 text-sm font-bold text-[#0E2419] focus:border-[#F5820D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOpPassword((p) => !p)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70"
                  >
                    {showOpPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {opError && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                  {opError}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={deletingId === opAccount.id || savingOp}
                  onClick={() => handleDeleteFromOp(opAccount.id)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-extrabold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  {deletingId === opAccount.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  {t('delete')}
                </button>
                <button
                  type="submit"
                  disabled={savingOp}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF9F1C] to-[#F5820D] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
                >
                  {savingOp && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t('saveChanges')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
