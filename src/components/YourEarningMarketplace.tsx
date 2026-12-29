import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { PaymentProviderLogo } from './PaymentProviderLogo';
import { getTranslator } from '../i18n/translations';
import { isSafeHttpUrl } from '../router';
import {
  calculateTaskRewardBdt,
  FIXED_TASK_REWARD_RATE_PCT,
  getCategoryLabel,
  inferPaymentProvider,
  MARKET_TASK_CATEGORIES,
} from '../utils/taskReward';
import type {
  Lang,
  MarketTaskCategory,
  MarketTaskItem,
  TaskClaimRecord,
  UserProfile,
} from '../types';

interface Props {
  lang: Lang;
  profile: UserProfile | null;
  tasks: MarketTaskItem[];
  isSamplePreview?: boolean;
  myClaims: TaskClaimRecord[];
  onSelectTaskForOrder: (task: MarketTaskItem) => void;
  onCancelClaim: (claim: TaskClaimRecord) => Promise<void>;
  onRequireAuth: () => void;
}

export const YourEarningMarketplace: React.FC<Props> = ({
  lang,
  profile,
  tasks,
  isSamplePreview = false,
  myClaims,
  onSelectTaskForOrder,
  onCancelClaim,
  onRequireAuth,
}) => {
  const t = getTranslator(lang);
  const [selectedCat, setSelectedCat] = useState<'all' | MarketTaskCategory>('all');
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  const claimByTaskId = useMemo(() => {
    const map = new Map<string, TaskClaimRecord>();
    myClaims.forEach((claim) => {
      if (!profile || claim.userId === profile.uid) {
        map.set(claim.taskId, claim);
      }
    });
    return map;
  }, [myClaims, profile]);

  const activeTasks = useMemo(
    () =>
      tasks
        .filter((item) => item.active)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
    [tasks]
  );

  const visibleTasks = useMemo(() => {
    if (selectedCat === 'all') return activeTasks;
    return activeTasks.filter((item) => item.category === selectedCat);
  }, [activeTasks, selectedCat]);

  return (
    <section id="your-earning" className="scroll-mt-20 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-md shadow-emerald-600/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-xl font-extrabold tracking-tight text-[#064E3B] leading-tight">
              {t('yourEarningSectionTitle')}
            </h2>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              {t('yourEarningSectionSub')}
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800 shrink-0 shadow-xs">
          <Lock className="h-3 w-3 text-emerald-600" />
          <span>
            {t('rewardRateLabel')}: {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%
          </span>
        </div>
      </div>

      {isSamplePreview && (
        <div className="flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200/80 px-4 py-2.5 text-xs font-semibold text-amber-900">
          <Info className="h-4 w-4 shrink-0 text-amber-600" />
          <span>{t('sampleTasksPreviewNotice')}</span>
        </div>
      )}

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        <button
          type="button"
          onClick={() => setSelectedCat('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
            selectedCat === 'all'
              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
              : 'bg-white text-slate-600 border border-slate-200/80 hover:border-emerald-300 hover:text-emerald-700'
          }`}
        >
          {t('filterAll')} ({activeTasks.length})
        </button>
        {MARKET_TASK_CATEGORIES.map((cat) => {
          const count = activeTasks.filter((item) => item.category === cat.key).length;
          const active = selectedCat === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCat(cat.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-all tabular-nums ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                  : 'bg-white text-slate-600 border border-slate-200/80 hover:border-emerald-300 hover:text-emerald-700'
              }`}
            >
              {cat.label}
              {count > 0 ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      {/* Task Cards Grid */}
      {visibleTasks.length === 0 ? (
        <div className="fp-surface-card p-8 text-center space-y-2 border border-emerald-50">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Briefcase className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-slate-600">{t('noTasksInCategory')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleTasks.map((task) => {
            const rewardBdt = calculateTaskRewardBdt(task.taskAmountBdt);
            const provider = inferPaymentProvider(task);
            const claim = claimByTaskId.get(task.id);
            const isBusy = busyTaskId === task.id;
            const hasSafeUrl = Boolean(task.targetUrl && isSafeHttpUrl(task.targetUrl));
            const isAvailable = Boolean(task.available);

            return (
              <article
                key={task.id}
                className="fp-surface-card p-4 sm:p-5 border border-emerald-100/70 hover:border-emerald-300/80 hover:shadow-lg hover:shadow-emerald-950/6 transition-all flex flex-col justify-between gap-4"
              >
                {/* Top: Provider Logo + Task Name + Category */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <PaymentProviderLogo provider={provider} size="md" />
                    <div className="min-w-0">
                      <h3 className="font-display text-[15px] font-extrabold text-[#0E2419] leading-snug truncate">
                        {task.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 tabular-nums">
                          {getCategoryLabel(task.category)}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            isAvailable
                              ? 'bg-emerald-100/80 text-emerald-800'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {isAvailable ? t('active') : t('taskUnavailableLabel')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Middle: Task Amount | Fixed 4.00% Rate | Calculated Reward */}
                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F4FAF6] border border-emerald-100/80 p-3 text-center tabular-nums">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-slate-500 truncate">
                      {t('taskAmountLabel')}
                    </p>
                    <p className="mt-0.5 font-display text-sm sm:text-base font-extrabold text-[#0E2419] truncate">
                      ৳{task.taskAmountBdt.toLocaleString('en-BD')}
                    </p>
                  </div>
                  <div className="min-w-0 border-x border-emerald-200/60 px-1">
                    <p className="text-[10px] font-bold text-slate-500 truncate">
                      {t('rewardRateLabel')}
                    </p>
                    <p className="mt-0.5 font-display text-sm sm:text-base font-extrabold text-emerald-700 truncate">
                      {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-slate-500 truncate">
                      {t('rewardAmountLabel')}
                    </p>
                    <p className="mt-0.5 font-display text-sm sm:text-base font-extrabold text-emerald-600 truncate">
                      +৳{rewardBdt.toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                {/* Bottom: Cancellation Count + Claim Purchase Order Button */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                  <div className="text-[11px] font-bold text-slate-500 tabular-nums">
                    {t('cancellationCountLabel')}:{' '}
                    <span className="text-[#0E2419]">
                      {task.cancellationCount} / {task.cancelLimit}
                    </span>
                  </div>

                  {!claim ? (
                    <button
                      type="button"
                      disabled={!isAvailable || isBusy}
                      onClick={() => {
                        if (!profile) {
                          onRequireAuth();
                          return;
                        }
                        onSelectTaskForOrder(task);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none transition-all"
                    >
                      {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {isAvailable ? t('claimTaskBtn') : t('taskUnavailableLabel')}
                    </button>
                  ) : claim.status === 'pending' ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {hasSafeUrl && (
                        <a
                          href={task.targetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {t('openTaskLinkBtn')}
                        </a>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700">
                        <Clock className="h-3 w-3" />
                        {t('taskClaimedPending')}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyTaskId(task.id);
                          try {
                            await onCancelClaim(claim);
                          } finally {
                            setBusyTaskId(null);
                          }
                        }}
                        className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        {t('cancelClaimBtn')}
                      </button>
                    </div>
                  ) : claim.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t('taskClaimedCompleted')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                      <XCircle className="h-3.5 w-3.5" />
                      {claim.status === 'rejected'
                        ? t('taskClaimedRejected')
                        : t('taskClaimedCancelled')}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
