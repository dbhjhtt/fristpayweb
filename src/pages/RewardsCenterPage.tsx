import React, { useState } from 'react';
import { ArrowLeft, Gift, Loader2, Sparkles, Trophy } from 'lucide-react';
import { TrophyBannerArt } from '../components/FirstPayArt';
import { REWARD_PRIZES } from '../data/defaults';
import { getTranslator } from '../i18n/translations';
import type { AppPage, AppSettings, Lang, RewardClaimRecord, UserProfile } from '../types';
import { formatTimestamp } from '../firebase';

interface Props {
  lang?: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  claims: RewardClaimRecord[];
  onOpenChance: () => Promise<{ label: string; points: number }>;
  onBuyChance: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onRequireAuth: () => void;
}

export const RewardsCenterPage: React.FC<Props> = ({
  lang = 'en',
  profile,
  settings,
  claims,
  onOpenChance,
  onBuyChance,
  onNavigate,
  onRequireAuth,
}) => {
  const t = getTranslator(lang);
  const [opening, setOpening] = useState(false);
  const [buying, setBuying] = useState(false);
  const [lastWin, setLastWin] = useState<{ label: string; points: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const chanceBalance = profile?.chanceBalance ?? 0;
  const rewardPoints = profile?.rewardPoints ?? 0;
  const recentWins = claims.filter((c) => c.kind === 'chance_open').slice(0, 8);

  const handleOpen = async () => {
    setError(null);
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (chanceBalance < 1) {
      setError(`Need 1 chance (${settings.chanceCostPts} PTS).`);
      return;
    }
    setOpening(true);
    try {
      await new Promise((r) => setTimeout(r, 650));
      const prize = await onOpenChance();
      setLastWin(prize);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open reward chance.');
    } finally {
      setOpening(false);
    }
  };

  const handleBuyChance = async () => {
    setError(null);
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (rewardPoints < settings.chanceCostPts) {
      setError(`Need ${settings.chanceCostPts} PTS.`);
      return;
    }
    setBuying(true);
    try {
      await onBuyChance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to redeem chance.');
    } finally {
      setBuying(false);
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
          <h1 className="font-display text-xl font-extrabold text-[#0E2419]">
            {t('rewardsTitle')}
          </h1>
          <p className="text-xs text-slate-500">{t('rewardsSub')}</p>
        </div>
      </div>

      <div className="fp-banner-card relative overflow-hidden rounded-[26px] p-5 sm:p-7 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/35 px-3 py-1 text-xs font-semibold text-emerald-50 ring-1 ring-emerald-300/30">
              <Gift className="h-3.5 w-3.5 text-amber-300" />
              <span>{t('rewardsTitle')}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-6 tabular-nums">
              <div>
                <p className="text-xs text-emerald-100/80">Chances</p>
                <p className="font-display text-4xl font-extrabold">{chanceBalance}</p>
              </div>
              <div>
                <p className="text-xs text-emerald-100/80">{t('totalPoints')}</p>
                <p className="font-display text-2xl font-bold text-amber-300">
                  {rewardPoints.toLocaleString('en-BD')} PTS
                </p>
              </div>
            </div>

            {lastWin && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-amber-400/20 px-3.5 py-2 text-xs font-bold text-amber-200 ring-1 ring-amber-300/40">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>
                  {lastWin.label} (+{lastWin.points} PTS)!
                </span>
              </div>
            )}

            {error && (
              <p className="mt-3 rounded-xl bg-red-500/20 px-3 py-2 text-xs font-medium text-red-100">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                onClick={handleOpen}
                disabled={opening}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#064E3B] shadow-lg hover:bg-emerald-50 active:scale-95 transition disabled:opacity-70"
              >
                {opening ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <Trophy className="h-4.5 w-4.5 text-amber-500" />
                )}
                {opening ? t('opening') : t('openChance')}
              </button>

              <button
                onClick={handleBuyChance}
                disabled={buying}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-950/45 px-4 py-3 text-xs font-bold text-white ring-1 ring-white/25 hover:bg-emerald-950/65 transition disabled:opacity-60"
              >
                {buying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t('redeemChance')} ({settings.chanceCostPts} PTS)
              </button>
            </div>
          </div>

          <div
            className={`mx-auto sm:mx-0 shrink-0 ${opening ? 'animate-bounce' : 'animate-fp-float'}`}
          >
            <TrophyBannerArt className="h-40 w-44" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="fp-surface-card p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[#0E2419] mb-3">
            {t('prizePreview')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {REWARD_PRIZES.map((prize) => (
              <div
                key={prize.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5 text-center"
              >
                <div
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl text-white font-display text-sm font-extrabold"
                  style={{ backgroundColor: prize.color }}
                >
                  ★
                </div>
                <p className="mt-2 font-display text-sm font-bold text-[#0E2419]">{prize.label}</p>
                <p className="text-[11px] font-medium text-slate-500 tabular-nums">
                  +{prize.points} PTS · {prize.weight}%
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="fp-surface-card p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[#0E2419] mb-3">
            {t('recentRewards')}
          </h2>
          {recentWins.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">{t('noRecords')}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentWins.map((win) => (
                <div key={win.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#0E2419] truncate">
                      {win.prizeLabel || win.title}
                    </p>
                    <p className="text-[11px] text-slate-500">{formatTimestamp(win.createdAt)}</p>
                  </div>
                  <span className="shrink-0 font-display text-sm font-extrabold text-emerald-600 tabular-nums">
                    +{win.pointsDelta} PTS
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
