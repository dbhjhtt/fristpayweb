import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Copy,
  Landmark,
  TrendingUp,
  Users,
} from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import { isSafeHttpUrl } from '../router';
import { formatTimestamp } from '../firebase';
import type { AppPage, AppSettings, Lang, ReferralRecord, UserProfile } from '../types';

interface Props {
  lang?: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  referrals: ReferralRecord[];
  unreadCount?: number;
  onOpenNotifications?: () => void;
  onApplyReferralCode?: (code: string) => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onRequireAuth?: () => void;
  onCopy: (text: string, label: string) => void;
}

function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function extractCreatedDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'object' && value !== null) {
    const maybe = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === 'function') {
      const dt = maybe.toDate();
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
    if (typeof maybe.seconds === 'number') {
      const dt = new Date(maybe.seconds * 1000);
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const dt = new Date(value);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  return null;
}

function formatBdt(amount: number): string {
  const clean = Number.isFinite(amount) ? amount : 0;
  if (clean === 0) return '৳0';
  return `৳${clean.toLocaleString('en-BD', {
    minimumFractionDigits: clean % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export const TeamPage: React.FC<Props> = ({
  lang = 'en',
  profile,
  settings,
  referrals,
  unreadCount = 0,
  onOpenNotifications,
  onNavigate,
  onCopy,
}) => {
  const t = getTranslator(lang);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const myCode = profile?.referralCode || 'FIRSTPAY';
  const myTeam = useMemo(
    () => (profile ? referrals.filter((r) => r.referrerId === profile.uid) : []),
    [referrals, profile]
  );

  const stats = useMemo(() => {
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayKey = getLocalDateKey(yesterday);

    let totalEarnings = 0;
    let todayEarnings = 0;
    let yesterdayEarnings = 0;
    let todayCount = 0;
    let yesterdayCount = 0;

    for (const r of myTeam) {
      const commission = Number(r.commissionBdt || 0);
      totalEarnings += commission;
      const dt = extractCreatedDate(r.createdAt);
      if (!dt) continue;
      const key = getLocalDateKey(dt);
      if (key === todayKey) {
        todayCount += 1;
        todayEarnings += commission;
      } else if (key === yesterdayKey) {
        yesterdayCount += 1;
        yesterdayEarnings += commission;
      }
    }

    return {
      totalEarnings,
      todayEarnings,
      yesterdayEarnings,
      todayCount,
      yesterdayCount,
      totalMembers: myTeam.length,
    };
  }, [myTeam]);

  const adminInviteLink =
    settings.inviteLinkUrl && isSafeHttpUrl(settings.inviteLinkUrl.trim())
      ? settings.inviteLinkUrl.trim()
      : '';

  const fallbackInviteLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/register?ref=${myCode}`
      : `https://firstpay.app/register?ref=${myCode}`;

  const shareInviteLink = adminInviteLink || fallbackInviteLink;

  const handleCopyInviteLink = () => {
    onCopy(shareInviteLink, t('shareInviteLinkLabel'));
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleCopyCode = () => {
    onCopy(myCode, t('yourReferralCode'));
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="animate-fp-enter space-y-4 sm:space-y-5 max-w-2xl mx-auto pb-4">
      {/* Top Bar matching reference screenshot */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/90 px-3.5 py-2.5 shadow-[0_6px_24px_rgba(15,23,42,0.05)] border border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            aria-label={t('back')}
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white shadow-[0_6px_16px_rgba(37,99,235,0.32)]">
            <Users className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-lg font-extrabold text-[#0E2419] leading-tight truncate">
              {t('teamTitle')}
            </h1>
            <p className="text-[11px] font-medium text-slate-500 truncate hidden sm:block">
              {t('teamSub')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenNotifications?.()}
          aria-label="Notifications"
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[20px] rounded-full bg-gradient-to-r from-[#FF9F1C] to-[#F5820D] px-1 py-0.5 text-center text-[9px] font-extrabold leading-none text-white ring-2 ring-white tabular-nums">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Hero Card: TOTAL TEAM EARNINGS + Today/Total Team Members */}
      <section className="rounded-[26px] bg-white p-5 sm:p-6 shadow-[0_14px_38px_rgba(15,23,42,0.06)] border border-slate-100/90 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <span className="inline-flex items-center rounded-lg bg-[#EEF4FF] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB]">
              {t('totalTeamEarningsCaps')}
            </span>
            <p className="font-display text-4xl sm:text-[42px] font-extrabold tracking-tight text-[#0F172A] tabular-nums leading-none">
              {formatBdt(stats.totalEarnings)}
            </p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF9F1C] to-[#F5820D] text-white shadow-[0_10px_22px_rgba(245,130,13,0.35)]">
            <Users className="h-6 w-6" />
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#F6F8FB] px-4 py-3.5 border border-slate-100">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-400">
              {t('todayTeamMembersCaps')}
            </p>
            <p className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums">
              +{stats.todayCount}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F6F8FB] px-4 py-3.5 border border-slate-100">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-400">
              {t('totalTeamMembersCaps')}
            </p>
            <p className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {stats.totalMembers}
            </p>
          </div>
        </div>
      </section>

      {/* Team Deposits Card */}
      <section className="rounded-[26px] bg-white shadow-[0_14px_38px_rgba(15,23,42,0.06)] border border-slate-100/90 overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#F5820D]">
              <Landmark className="h-4.5 w-4.5" />
            </span>
            <h2 className="font-display text-base font-extrabold text-[#0F172A]">
              {t('teamDepositsTitle')}
            </h2>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {t('todayCaps')}
          </span>
        </div>

        <div className="px-5 py-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            {t('todayL1TotalDepositCaps')}
          </p>
          <p className="mt-1.5 font-display text-xl font-extrabold text-[#0F172A] tabular-nums">
            ৳0
          </p>
        </div>

        <div className="px-5 py-4 bg-[#F8FAFC] border-t border-slate-100">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            {t('yesterdayL1TotalDepositCaps')}
          </p>
          <p className="mt-1.5 font-display text-xl font-extrabold text-[#0F172A] tabular-nums">
            ৳0
          </p>
        </div>
      </section>

      {/* 3-Column Stats Row */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="rounded-3xl bg-white px-2.5 py-4 sm:py-5 text-center shadow-[0_12px_30px_rgba(15,23,42,0.05)] border border-slate-100/90 flex flex-col justify-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 leading-tight">
            {t('todayCountCaps')}
          </p>
          <p className="mt-2 font-display text-lg sm:text-xl font-extrabold text-[#0F172A] tabular-nums">
            {stats.todayCount}
          </p>
        </div>
        <div className="rounded-3xl bg-white px-2.5 py-4 sm:py-5 text-center shadow-[0_12px_30px_rgba(15,23,42,0.05)] border border-slate-100/90 flex flex-col justify-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 leading-tight">
            {t('yesterdayTeamEarningsCaps')}
          </p>
          <p className="mt-2 font-display text-lg sm:text-xl font-extrabold text-[#0F172A] tabular-nums">
            {formatBdt(stats.yesterdayEarnings)}
          </p>
        </div>
        <div className="rounded-3xl bg-white px-2.5 py-4 sm:py-5 text-center shadow-[0_12px_30px_rgba(15,23,42,0.05)] border border-slate-100/90 flex flex-col justify-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 leading-tight">
            {t('yesterdayCountCaps')}
          </p>
          <p className="mt-2 font-display text-lg sm:text-xl font-extrabold text-[#0F172A] tabular-nums">
            {stats.yesterdayCount}
          </p>
        </div>
      </div>

      {/* 2-Column Row: TODAY TEAM EARNINGS + RATE */}
      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-8 rounded-3xl bg-white px-5 py-4 text-center shadow-[0_12px_30px_rgba(15,23,42,0.05)] border border-slate-100/90">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-400">
            {t('todayTeamEarningsCaps')}
          </p>
          <p className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums">
            {formatBdt(stats.todayEarnings)}
          </p>
        </div>
        <div className="col-span-4 rounded-3xl bg-white px-3 py-4 text-center shadow-[0_12px_30px_rgba(15,23,42,0.05)] border border-slate-100/90 flex flex-col items-center justify-center">
          <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide text-[#F5820D]">
            {t('rateCaps')}
          </p>
          <div className="mt-1.5 inline-flex items-center gap-1 text-[#F5820D]">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* INVITE FRIENDS Section */}
      <section className="space-y-2.5 pt-1">
        <h2 className="px-1 text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {t('inviteFriendsCaps')}
        </h2>

        <div className="rounded-[26px] bg-white p-5 shadow-[0_14px_38px_rgba(15,23,42,0.06)] border border-slate-100/90 space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
            {t('shareInviteLinkLabel')}
          </p>

          <div className="flex items-center gap-2 rounded-2xl bg-[#F6F8FB] border border-slate-100 pl-3.5 pr-1.5 py-1.5">
            <p className="min-w-0 flex-1 truncate font-mono text-xs sm:text-sm font-bold text-[#0F172A]">
              {shareInviteLink}
            </p>
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-extrabold text-white transition-all active:scale-[0.98] ${
                copiedLink
                  ? 'bg-emerald-600 shadow-[0_8px_20px_rgba(5,150,105,0.3)]'
                  : 'bg-gradient-to-r from-[#FF9F1C] to-[#F5820D] shadow-[0_8px_20px_rgba(245,130,13,0.32)] hover:brightness-105'
              }`}
            >
              {copiedLink ? <Check className="h-4 w-4" /> : null}
              {copiedLink ? t('copied') : t('copyShort')}
            </button>
          </div>

          {profile && (
            <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-500">
              <span className="truncate">
                {t('yourReferralCode')}:{' '}
                <strong className="font-mono text-[#0F172A] tracking-wider">{myCode}</strong>
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
              >
                {copiedCode ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                {copiedCode ? t('copied') : t('copyCode')}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Team Members List */}
      <div className="grid grid-cols-1 gap-4 pt-1">
        <section className="rounded-[26px] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)] border border-slate-100/90">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4.5 w-4.5 text-[#2563EB]" />
              <h2 className="font-display text-sm font-extrabold text-[#0F172A]">
                {t('teamMembers')}
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-400 tabular-nums">
              {myTeam.length}
            </span>
          </div>

          {myTeam.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">{t('noRecords')}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {myTeam.map((ref) => (
                <div key={ref.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display text-sm font-bold text-[#0F172A] truncate">
                      {ref.referredName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatTimestamp(ref.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="font-display text-sm font-bold text-emerald-700">
                      +{ref.rewardPts} PTS
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatBdt(ref.commissionBdt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
