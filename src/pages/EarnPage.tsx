import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Gift,
  Loader2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import type {
  AppPage,
  AppSettings,
  EarnTask,
  Lang,
  RewardClaimRecord,
  UserProfile,
} from '../types';
import { formatTimestamp, getTodayDateKey } from '../firebase';

interface Props {
  lang?: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  tasks: EarnTask[];
  claims: RewardClaimRecord[];
  onDailyCheckIn: () => Promise<void>;
  onCompleteTask: (task: EarnTask) => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onRequireAuth: () => void;
}

export const EarnPage: React.FC<Props> = ({
  lang = 'en',
  profile,
  settings,
  tasks,
  claims,
  onDailyCheckIn,
  onCompleteTask,
  onNavigate,
  onRequireAuth,
}) => {
  const t = getTranslator(lang);
  const [busyId, setBusyId] = useState<string | null>(null);
  const today = getTodayDateKey();
  const checkedInToday = profile?.dailyCheckInAt === today;

  const completedTaskIds = new Set(
    claims.filter((c) => c.kind === 'task' && c.taskId).map((c) => c.taskId as string)
  );
  const activeTasks = tasks.filter((item) => item.active);

  const handleCheckIn = async () => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (checkedInToday) return;
    setBusyId('checkin');
    try {
      await onDailyCheckIn();
    } finally {
      setBusyId(null);
    }
  };

  const handleTask = async (task: EarnTask) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (completedTaskIds.has(task.id)) return;
    setBusyId(task.id);
    try {
      await onCompleteTask(task);
    } finally {
      setBusyId(null);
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
          <h1 className="font-display text-xl font-extrabold text-[#0E2419]">{t('earnTitle')}</h1>
          <p className="text-xs text-slate-500">{t('earnSub')}</p>
        </div>
      </div>

      {/* Points Summary & Daily Check-In */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="fp-balance-card rounded-[24px] p-5 text-white lg:col-span-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-100">{t('totalPoints')}</p>
            <p className="mt-1 font-display text-4xl font-extrabold tabular-nums">
              {(profile?.rewardPoints ?? 0).toLocaleString('en-BD')}
              <span className="ml-1.5 text-base font-bold text-emerald-100">PTS</span>
            </p>
            <p className="mt-2 text-xs text-emerald-50/90 tabular-nums">
              {profile?.chanceBalance ?? 0} {t('chancesAvailable')}
            </p>
          </div>
          <button
            onClick={() => onNavigate('rewards')}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-[#064E3B] shadow-md hover:bg-emerald-50"
          >
            <Gift className="h-4 w-4 text-emerald-600" />
            {t('rewardsLabel')}
          </button>
        </div>

        <div className="fp-surface-card p-5 lg:col-span-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <CalendarCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0E2419]">
                {t('dailyCheckIn')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                +{settings.dailyCheckInPts} PTS {lang === 'bn' ? 'প্রতিদিন' : 'every day'}
              </p>
            </div>
          </div>
          <button
            onClick={handleCheckIn}
            disabled={checkedInToday || busyId === 'checkin'}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold transition ${
              checkedInToday
                ? 'bg-emerald-50 text-emerald-700 cursor-default'
                : 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700'
            }`}
          >
            {busyId === 'checkin' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : checkedInToday ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {checkedInToday ? t('claimed') : t('checkInBtn')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="fp-surface-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-bold text-[#0E2419]">
              {t('availableTasks')}
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {completedTaskIds.size}/{activeTasks.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {activeTasks.map((task) => {
              const done = completedTaskIds.has(task.id);
              const busy = busyId === task.id;
              return (
                <div key={task.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#0E2419]">{task.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                      {task.description}
                    </p>
                    <p className="mt-1 text-xs font-bold text-emerald-700 tabular-nums">
                      +{task.points} PTS
                      {task.chances > 0 ? ` · +${task.chances} Chance` : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => handleTask(task)}
                    disabled={done || busy}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      done
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : done ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : null}
                    {done ? t('done') : t('claim')}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="fp-surface-card p-5 lg:col-span-5">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="h-4.5 w-4.5 text-amber-500" />
            <h2 className="font-display text-base font-bold text-[#0E2419]">
              {t('earningHistory')}
            </h2>
          </div>
          {claims.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">{t('noRecords')}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {claims.slice(0, 10).map((claim) => (
                <div key={claim.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0E2419] truncate">{claim.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {claim.prizeLabel ? `${claim.prizeLabel} · ` : ''}
                      {formatTimestamp(claim.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-display text-sm font-extrabold tabular-nums ${
                      claim.pointsDelta >= 0 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {claim.pointsDelta >= 0 ? `+${claim.pointsDelta}` : claim.pointsDelta} PTS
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
