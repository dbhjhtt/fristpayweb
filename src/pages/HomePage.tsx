import React from 'react';
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Megaphone,
  Play,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { TutorialThumb, WalletHeroArt } from '../components/FirstPayArt';
import { getTranslator } from '../i18n/translations';
import { isSafeHttpUrl } from '../router';
import { getDirectVideoUrl, getYouTubeThumbnailUrl } from '../utils/youtube';
import type {
  AppPage,
  AppSettings,
  Lang,
  TutorialItem,
  UserProfile,
} from '../types';

interface Props {
  lang: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  myTeamCount: number;
  myTotalEarningBdt: number;
  yourDailyEarningBdt: number;
  tutorials: TutorialItem[];
  balanceHidden: boolean;
  onToggleBalance: () => void;
  onNavigate: (page: AppPage) => void;
  onOpenTutorial: (tutorial: TutorialItem) => void;
  onOpenDailyEarning: () => void;
  onRequireAuth: () => void;
}

export const HomePage: React.FC<Props> = ({
  lang,
  profile,
  settings,
  myTeamCount,
  myTotalEarningBdt,
  yourDailyEarningBdt,
  tutorials,
  balanceHidden,
  onToggleBalance,
  onNavigate,
  onOpenTutorial,
  onOpenDailyEarning,
  onRequireAuth,
}) => {
  const t = getTranslator(lang);
  const activeTutorials = [...tutorials]
    .filter((tut) => tut.active)
    .sort((a, b) => (a.slot ?? 99) - (b.slot ?? 99) || a.sortOrder - b.sortOrder)
    .slice(0, 3);

  const balanceBdt = profile ? profile.balanceBdt ?? 0 : 0;
  const formattedBalance = balanceBdt.toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const displayBalance = balanceHidden
    ? '••••••'
    : balanceBdt === 0
      ? '00.00'
      : formattedBalance;

  const displayTeamCount = profile ? myTeamCount : 0;
  const displayTotalEarningBdt = profile ? myTotalEarningBdt : 0;
  const displayDailyEarningBdt = profile ? yourDailyEarningBdt : 0;

  return (
    <div className="animate-fp-enter space-y-5 lg:space-y-6">
      {settings.siteNotice ? (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200/70 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <Megaphone className="h-4 w-4 shrink-0 text-emerald-600" />
          <span className="truncate">{settings.siteNotice}</span>
        </div>
      ) : null}

      {/* Top Hero Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
        {/* Balance Card */}
        <section className="fp-balance-card relative overflow-hidden rounded-[24px] p-5 sm:p-6 text-white lg:col-span-7 flex flex-col justify-between min-h-[168px]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-300/20 blur-2xl" />
          <div className="pointer-events-none absolute bottom-0 left-1/3 h-24 w-64 rounded-t-full bg-emerald-950/20" />
          <div className="pointer-events-none absolute -bottom-10 -right-10 h-40 w-56 rounded-full bg-emerald-400/20" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-sm sm:text-[15px] font-medium text-emerald-50/95">
                  {t('currentBalance')}
                </span>
                <button
                  type="button"
                  onClick={onToggleBalance}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                  aria-label="Toggle balance visibility"
                >
                  {balanceHidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="mt-2 flex items-baseline gap-1.5 font-display tabular-nums">
                <span className="text-3xl sm:text-4xl font-bold text-emerald-100">৳</span>
                <span className="text-[2.15rem] sm:text-5xl font-extrabold tracking-tight text-white">
                  {displayBalance}
                </span>
              </div>

              <p className="mt-2 text-xs sm:text-sm font-medium text-emerald-50/90">
                {t('rewardsAtFingertips')}
              </p>

              {profile ? (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-emerald-100/90 tabular-nums">
                  <span>{profile.usdtBalance.toFixed(2)} USDT</span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.rewardPoints.toLocaleString()} PTS</span>
                </div>
              ) : (
                <div className="relative z-20 mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="min-h-[40px] rounded-full bg-white px-5 py-2 text-xs sm:text-sm font-extrabold text-[#064E3B] shadow-md hover:bg-emerald-50 active:scale-[0.98] transition cursor-pointer"
                  >
                    {t('navLogin')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="min-h-[40px] rounded-full bg-emerald-950/40 px-5 py-2 text-xs sm:text-sm font-extrabold text-white ring-1.5 ring-white/40 hover:bg-emerald-950/60 active:scale-[0.98] transition cursor-pointer"
                  >
                    {t('navRegister')}
                  </button>
                </div>
              )}
            </div>

            <div className="pointer-events-none shrink-0 -mr-2 sm:mr-0 animate-fp-float">
              <WalletHeroArt className="h-[112px] w-[134px] sm:h-[138px] sm:w-[174px]" />
            </div>
          </div>
        </section>

        {/* Today's Activity */}
        <div className="flex flex-col gap-4 lg:col-span-5 lg:justify-center">
          <section className="fp-surface-card p-4 sm:p-5 h-full flex flex-col justify-center">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock className="h-4.5 w-4.5 text-emerald-600" />
                <h2 className="font-display text-[15px] font-bold text-[#0E2419]">
                  {t('todaysActivity')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => (profile ? onNavigate('history') : onRequireAuth())}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
              >
                {t('viewHistory')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2 sm:gap-3">
              {/* MY TEAM (Strictly only members referred by this account; 0 before login) */}
              <button
                type="button"
                onClick={() => (profile ? onNavigate('team') : onRequireAuth())}
                className="min-w-0 rounded-2xl bg-emerald-50/70 hover:bg-emerald-100/80 border border-emerald-100 px-2 py-3 text-center transition-colors active:scale-[0.98]"
              >
                <div className="flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-bold text-emerald-800 tracking-wide">
                  <Users className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="truncate">{t('membersLabel')}</span>
                </div>
                <p className="mt-1.5 font-display text-sm sm:text-lg font-extrabold text-[#064E3B] tabular-nums truncate">
                  {displayTeamCount.toLocaleString('en-BD')}
                </p>
              </button>

              {/* TOTAL EARNING (Strictly this account's earnings; ৳0 before login) */}
              <div className="min-w-0 rounded-2xl bg-emerald-50/70 border border-emerald-100 px-2 py-3 text-center">
                <div className="flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-bold text-emerald-800 tracking-wide">
                  <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="truncate">{t('totalEarningLabel')}</span>
                </div>
                <p className="mt-1.5 font-display text-sm sm:text-lg font-extrabold text-emerald-700 tabular-nums truncate">
                  ৳{displayTotalEarningBdt.toLocaleString('en-BD', { maximumFractionDigits: 2 })}
                </p>
              </div>

              {/* YOUR DAILY EARNING (Strictly this account's daily earnings; ৳0 before login) */}
              <button
                type="button"
                onClick={() => (profile ? onOpenDailyEarning() : onRequireAuth())}
                className="min-w-0 rounded-2xl bg-emerald-50/70 hover:bg-emerald-100/75 border border-emerald-100 px-2 py-3 text-center transition-colors active:scale-[0.98]"
              >
                <div className="flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-bold text-emerald-800 tracking-wide">
                  <Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="truncate">{t('yourDailyEarningLabel')}</span>
                </div>
                <p className="mt-1.5 font-display text-sm sm:text-lg font-extrabold text-[#0E2419] tabular-nums truncate">
                  ৳{displayDailyEarningBdt.toLocaleString('en-BD', { maximumFractionDigits: 2 })}
                </p>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Tutorials Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-emerald-700" />
            <h2 className="font-display text-base font-extrabold text-[#0E2419]">
              {t('navTutorials')}
            </h2>
          </div>
          <button
            onClick={() => (profile ? onNavigate('tutorials') : onRequireAuth())}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
          >
            {t('viewAll')}
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {activeTutorials.length === 0 ? (
            <div className="fp-surface-card p-6 text-center text-xs font-medium text-slate-500 md:col-span-3">
              {t('noVideosYet')}
            </div>
          ) : (
            activeTutorials.map((tutorial) => {
              const customThumb =
                tutorial.thumbnailUrl && isSafeHttpUrl(tutorial.thumbnailUrl)
                  ? tutorial.thumbnailUrl
                  : null;
              const autoThumb = getYouTubeThumbnailUrl(tutorial.videoUrl);
              const thumbSrc = customThumb || autoThumb;
              const hasVideo = Boolean(autoThumb || getDirectVideoUrl(tutorial.videoUrl));

              return (
                <button
                  key={tutorial.id}
                  onClick={() => (profile ? onOpenTutorial(tutorial) : onRequireAuth())}
                  className="fp-surface-card group flex w-full items-center gap-3.5 p-3 text-left transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
                >
                  {thumbSrc ? (
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-emerald-950">
                      <img
                        src={thumbSrc}
                        alt={tutorial.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-emerald-950/25 flex items-center justify-center">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600/95 text-white shadow-md ring-2 ring-white/80">
                          <Play className="h-3.5 w-3.5 fill-white ml-0.5" />
                        </span>
                      </div>
                    </div>
                  ) : (
                    <TutorialThumb category={tutorial.category} />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[15px] font-bold text-[#0E2419] truncate">
                      {tutorial.title}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      {hasVideo ? t('playVideoBtn') : tutorial.subtitle}
                      {tutorial.duration ? ` · ${tutorial.duration}` : ''}
                    </p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                    {hasVideo ? (
                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                    ) : (
                      <ChevronRight className="h-4.5 w-4.5" />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
