import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Briefcase,
  ChevronRight,
  Copy,
  Crown,
  Headphones,
  LogIn,
  LogOut,
  Power,
  ReceiptText,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import { formatTimestamp, getShortUserId } from '../firebase';
import {
  calculateTaskRewardBdt,
  FIXED_TASK_REWARD_RATE_PCT,
  getCategoryLabel,
} from '../utils/taskReward';
import type {
  AppPage,
  AppSettings,
  Lang,
  TaskClaimRecord,
  TransactionRecord,
  UserProfile,
} from '../types';

interface Props {
  lang?: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  transactions: TransactionRecord[];
  taskClaims: TaskClaimRecord[];
  onSaveProfile: (updates: {
    displayName: string;
    phone: string;
    nagadNumber: string;
    bkashNumber: string;
  }) => Promise<void>;
  onCopy: (text: string, label: string) => void;
  onNavigate: (page: AppPage) => void;
  onOpenPremiumGate: () => void;
  onRequireAuth: () => void;
  onLogout: () => Promise<void>;
}

export const MinePage: React.FC<Props> = ({
  lang = 'en',
  profile,
  transactions,
  taskClaims,
  onCopy,
  onNavigate,
  onOpenPremiumGate,
  onRequireAuth,
  onLogout,
}) => {
  const t = getTranslator(lang);
  const [txFilter, setTxFilter] = useState<'all' | 'buy' | 'sell'>('all');
  const [premiumRevealed, setPremiumRevealed] = useState(false);
  const uidTapCountRef = useRef(0);
  const uidTapTimerRef = useRef<number | null>(null);

  const shortUserId = profile ? getShortUserId(profile.uid) : '';

  const handleUserIdTap = () => {
    if (profile && shortUserId) {
      onCopy(shortUserId, t('userIdLabel'));
    }
    uidTapCountRef.current += 1;
    if (uidTapTimerRef.current) {
      window.clearTimeout(uidTapTimerRef.current);
    }
    if (uidTapCountRef.current >= 5) {
      uidTapCountRef.current = 0;
      setPremiumRevealed(true);
      return;
    }
    uidTapTimerRef.current = window.setTimeout(() => {
      uidTapCountRef.current = 0;
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (uidTapTimerRef.current) {
        window.clearTimeout(uidTapTimerRef.current);
      }
    };
  }, []);

  // Strictly show only the signed-in user's own deposit & withdrawal transactions
  const myTransactions = useMemo(() => {
    if (!profile) return [];
    const own = transactions.filter((tx) => tx.userId === profile.uid);
    if (txFilter === 'buy') return own.filter((tx) => tx.type === 'buy');
    if (txFilter === 'sell') return own.filter((tx) => tx.type === 'sell');
    return own.filter((tx) => tx.type === 'buy' || tx.type === 'sell');
  }, [transactions, profile, txFilter]);

  const myTaskClaims = useMemo(() => {
    if (!profile) return [];
    return taskClaims.filter((c) => c.userId === profile.uid);
  }, [taskClaims, profile]);

  return (
    <div className="animate-fp-enter space-y-5">
      {/* Premium Profile Header & Balance Card */}
      <div className="fp-balance-card rounded-[24px] p-5 sm:p-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="h-15 w-15 rounded-2xl object-cover ring-2 ring-white/40 shrink-0"
              />
            ) : (
              <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-2 ring-white/30">
                <User className="h-7 w-7" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-extrabold truncate">
                {profile ? profile.displayName : t('profileTitle')}
              </h1>
              <p className="text-xs text-emerald-100 truncate">
                {profile ? profile.email : t('loginSubtitle')}
              </p>
              {profile && (
                <button
                  type="button"
                  onClick={handleUserIdTap}
                  className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-950/35 px-2.5 py-1 text-[11px] font-mono text-emerald-100 hover:bg-emerald-950/55 transition-colors max-w-full cursor-pointer select-none"
                >
                  <span className="truncate">
                    {t('userIdLabel')}: {shortUserId}
                  </span>
                  <Copy className="h-3 w-3 shrink-0" />
                </button>
              )}
            </div>
          </div>

          {!profile ? (
            <button
              onClick={() => onNavigate('login')}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-[#064E3B] shadow-md hover:bg-emerald-50"
            >
              <LogIn className="h-4 w-4" />
              {t('navLogin')}
            </button>
          ) : (
            <button
              onClick={onLogout}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-2xl bg-emerald-950/45 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-white/25 hover:bg-emerald-950/65"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('navLogout')}
            </button>
          )}
        </div>

        {/* Current Balance Summary */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-white/15 pt-4 tabular-nums">
          <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
            <p className="text-[11px] font-semibold text-emerald-100">{t('currentBalance')}</p>
            <p className="font-display text-2xl font-extrabold mt-0.5">
              ৳{(profile?.balanceBdt ?? 0).toLocaleString('en-BD', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
            <p className="text-[11px] font-semibold text-emerald-100">{t('usdt')}</p>
            <p className="font-display text-xl font-extrabold mt-0.5">
              {(profile?.usdtBalance ?? 0).toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
            <p className="text-[11px] font-semibold text-emerald-100">{t('yourReferralCode')}</p>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <p className="font-mono text-base font-extrabold truncate">
                {profile?.referralCode || '—'}
              </p>
              {profile?.referralCode && (
                <button
                  type="button"
                  onClick={() => onCopy(profile.referralCode, t('yourReferralCode'))}
                  className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25"
                  aria-label="Copy referral code"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile Menu Options */}
      <div className="space-y-3.5">
        <div className="rounded-[22px] bg-[#ECF8F3] border border-[#D8EFE5] divide-y divide-[#D5ECE2] overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="flex w-full items-center gap-4 px-5 py-4.5 text-left hover:bg-[#E2F3EC] transition-colors cursor-pointer"
          >
            <ReceiptText className="h-6 w-6 shrink-0 text-[#0D8A7B]" strokeWidth={1.9} />
            <span className="flex-1 text-[15px] font-semibold text-[#112A22]">
              {lang === 'bn' ? 'অর্ডার হিস্ট্রি' : 'Order History'}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wallet')}
            className="flex w-full items-center gap-4 px-5 py-4.5 text-left hover:bg-[#E2F3EC] transition-colors cursor-pointer"
          >
            <Wallet className="h-6 w-6 shrink-0 text-[#0D8A7B]" strokeWidth={1.9} />
            <span className="flex-1 text-[15px] font-semibold text-[#112A22]">
              {lang === 'bn' ? 'আরও পেমেন্ট অপশন' : 'More Payment Options'}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('support')}
            className="flex w-full items-center gap-4 px-5 py-4.5 text-left hover:bg-[#E2F3EC] transition-colors cursor-pointer"
          >
            <Headphones className="h-6 w-6 shrink-0 text-[#0D8A7B]" strokeWidth={1.9} />
            <span className="flex-1 text-[15px] font-semibold text-[#112A22]">
              {lang === 'bn' ? 'লাইভ সাপোর্ট' : 'Live Support'}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
          </button>

          {premiumRevealed && (
            <button
              type="button"
              onClick={() => {
                setPremiumRevealed(false);
                onOpenPremiumGate();
              }}
              className="flex w-full items-center gap-4 px-5 py-4.5 text-left hover:bg-amber-50/70 transition-colors cursor-pointer"
            >
              <Crown className="h-6 w-6 shrink-0 text-amber-500" strokeWidth={1.9} />
              <span className="flex-1 text-[15px] font-semibold text-[#112A22]">
                {t('premiumSubTitle')}
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
            </button>
          )}
        </div>

        <div className="rounded-[22px] bg-[#ECF8F3] border border-[#D8EFE5] overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigate('team')}
            className="flex w-full items-center gap-4 px-5 py-4.5 text-left hover:bg-[#E2F3EC] transition-colors cursor-pointer"
          >
            <Users className="h-6 w-6 shrink-0 text-[#0D8A7B]" strokeWidth={1.9} />
            <span className="flex-1 text-[15px] font-semibold text-[#112A22]">
              {lang === 'bn' ? 'মাই টিম' : 'MyTeam'}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
          </button>
        </div>

        <div className="rounded-[22px] bg-[#ECF8F3] border border-[#D8EFE5] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              if (profile) {
                void onLogout();
              } else {
                onNavigate('login');
              }
            }}
            className="flex w-full items-center gap-4 px-5 py-4.5 text-left hover:bg-[#E2F3EC] transition-colors cursor-pointer"
          >
            <Power className="h-6 w-6 shrink-0 text-[#0D8A7B]" strokeWidth={1.9} />
            <span className="flex-1 text-[15px] font-semibold text-[#112A22]">
              {profile ? (lang === 'bn' ? 'লগ আউট' : 'Log out') : t('navLogin')}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
          </button>
        </div>
      </div>

          {/* Embedded Deposit & Withdrawal Transaction History */}
          <div className="fp-surface-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#064E3B]">
                  {t('historyTitle')}
                </h2>
                <p className="text-xs text-slate-500">{t('historySub')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'buy', 'sell'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTxFilter(key)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                      txFilter === key
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {key === 'all'
                      ? t('filterAll')
                      : key === 'buy'
                        ? t('filterBuy')
                        : t('filterSell')}
                  </button>
                ))}
              </div>
            </div>

            {!profile ? (
              <div className="rounded-2xl bg-slate-50 p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">{t('signInRequired')}</p>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <LogIn className="h-4 w-4" />
                  {t('navLogin')}
                </button>
              </div>
            ) : myTransactions.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">{t('noRecords')}</p>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full min-w-[620px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      <th className="py-2.5 pr-3">{t('txIdLabel')}</th>
                      <th className="py-2.5 px-3">{t('txTypeLabel')}</th>
                      <th className="py-2.5 px-3">{t('txAmountLabel')}</th>
                      <th className="py-2.5 px-3">{t('txMethodLabel')}</th>
                      <th className="py-2.5 px-3">{t('txDateLabel')}</th>
                      <th className="py-2.5 pl-3 text-right">{t('statusLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myTransactions.map((tx) => {
                      const isDeposit = tx.type === 'buy';
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 pr-3 font-mono font-semibold text-[#0E2419]">
                            {tx.txRef || tx.id}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                                isDeposit
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-orange-50 text-orange-700'
                              }`}
                            >
                              {isDeposit ? (
                                <ArrowDownLeft className="h-3 w-3" />
                              ) : (
                                <ArrowUpRight className="h-3 w-3" />
                              )}
                              {isDeposit ? t('filterBuy') : t('filterSell')}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-display font-extrabold tabular-nums text-[#0E2419]">
                            {isDeposit ? '+' : '-'}৳
                            {tx.amountBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex rounded-lg px-2 py-0.5 text-[10px] font-extrabold uppercase text-white ${
                                tx.method === 'bkash'
                                  ? 'bg-[#E2136E]'
                                  : tx.method === 'nagad'
                                    ? 'bg-[#F7941D]'
                                    : 'bg-emerald-600'
                              }`}
                            >
                              {tx.method}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                            {formatTimestamp(tx.createdAt)}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <span
                              className={`inline-flex rounded-lg px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                                tx.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : tx.status === 'rejected'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {t(tx.status)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Embedded Task History (YOUR EARNING 4% Marketplace) */}
          <div className="fp-surface-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Briefcase className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#064E3B]">
                    {t('taskHistoryTitle')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t('rewardRateLabel')}: {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%
                  </p>
                </div>
              </div>
            </div>

            {!profile ? (
              <div className="rounded-2xl bg-slate-50 p-6 text-center">
                <p className="text-sm text-slate-600">{t('signInRequired')}</p>
              </div>
            ) : myTaskClaims.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">{t('noTaskClaimsYet')}</p>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      <th className="py-2.5 pr-3">{t('taskNameLabel')}</th>
                      <th className="py-2.5 px-3">{t('taskCategoryLabel')}</th>
                      <th className="py-2.5 px-3">{t('taskAmountLabel')}</th>
                      <th className="py-2.5 px-3">{t('rewardRateLabel')}</th>
                      <th className="py-2.5 px-3">{t('rewardAmountLabel')}</th>
                      <th className="py-2.5 px-3">{t('txDateLabel')}</th>
                      <th className="py-2.5 pl-3 text-right">{t('statusLabel')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myTaskClaims.map((claim) => {
                      const reward = calculateTaskRewardBdt(claim.taskAmountBdt);
                      return (
                        <tr key={claim.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 pr-3 font-bold text-[#0E2419]">{claim.taskName}</td>
                          <td className="py-3 px-3 text-slate-600">
                            {getCategoryLabel(claim.category)}
                          </td>
                          <td className="py-3 px-3 font-bold tabular-nums text-[#0E2419]">
                            ৳{claim.taskAmountBdt.toLocaleString('en-BD')}
                          </td>
                          <td className="py-3 px-3 font-bold tabular-nums text-emerald-700">
                            {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%
                          </td>
                          <td className="py-3 px-3 font-display font-extrabold tabular-nums text-emerald-600">
                            +৳{reward.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                            {formatTimestamp(claim.createdAt)}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <span
                              className={`inline-flex rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
                                claim.status === 'completed'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : claim.status === 'pending'
                                    ? 'bg-amber-50 text-amber-700'
                                    : claim.status === 'rejected'
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {claim.status === 'pending'
                                ? t('taskClaimedPending')
                                : claim.status === 'completed'
                                  ? t('taskClaimedCompleted')
                                  : claim.status === 'rejected'
                                    ? t('taskClaimedRejected')
                                    : t('taskClaimedCancelled')}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
    </div>
  );
};
