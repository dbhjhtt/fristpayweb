import React, { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Lock } from 'lucide-react';
import { YourEarningMarketplace } from '../components/YourEarningMarketplace';
import { PurchaseOrderPaymentView } from '../components/PurchaseOrderPaymentView';
import { getTranslator } from '../i18n/translations';
import {
  calculateTaskRewardBdt,
  DEFAULT_MARKET_TASKS,
  FIXED_TASK_REWARD_RATE_PCT,
} from '../utils/taskReward';
import type {
  AppSettings,
  Lang,
  MarketTaskItem,
  PaymentNumberItem,
  PaymentProvider,
  TaskClaimRecord,
  UserProfile,
} from '../types';

interface Props {
  lang: Lang;
  profile: UserProfile | null;
  settings: AppSettings;
  paymentNumbers: PaymentNumberItem[];
  marketTasks: MarketTaskItem[];
  marketTasksLoaded: boolean;
  myTaskClaims: TaskClaimRecord[];
  onSubmitOrder: (payload: {
    task: MarketTaskItem;
    paymentMethod: PaymentProvider;
    senderNumber: string;
    receiverNumber: string;
    txRef: string;
    screenshotDataUrl?: string;
  }) => Promise<void>;
  onCancelClaim: (claim: TaskClaimRecord) => Promise<void>;
  onRequireAuth: () => void;
  onCopy: (text: string, label: string) => void;
}

export const TasksPage: React.FC<Props> = ({
  lang,
  profile,
  settings,
  paymentNumbers,
  marketTasks,
  marketTasksLoaded,
  myTaskClaims,
  onSubmitOrder,
  onCancelClaim,
  onRequireAuth,
  onCopy,
}) => {
  const t = getTranslator(lang);
  const [selectedTask, setSelectedTask] = useState<MarketTaskItem | null>(null);

  const isSamplePreview = marketTasksLoaded && marketTasks.length === 0;
  const displayedTasks = isSamplePreview ? DEFAULT_MARKET_TASKS : marketTasks;

  const summary = useMemo(() => {
    const ownClaims = profile ? myTaskClaims.filter((c) => c.userId === profile.uid) : [];
    const pendingCount = ownClaims.filter((c) => c.status === 'pending').length;
    const completedCount = ownClaims.filter((c) => c.status === 'completed').length;
    return {
      pendingCount,
      completedCount,
    };
  }, [myTaskClaims, profile]);

  if (selectedTask) {
    return (
      <PurchaseOrderPaymentView
        lang={lang}
        task={selectedTask}
        settings={settings}
        paymentNumbers={paymentNumbers}
        onBack={() => setSelectedTask(null)}
        onCopy={onCopy}
        onSubmitOrder={async (payload) => {
          await onSubmitOrder(payload);
          setSelectedTask(null);
        }}
      />
    );
  }

  return (
    <div className="animate-fp-enter space-y-5">
      {/* Dedicated Task Page Hero */}
      <section className="fp-balance-card relative overflow-hidden rounded-[24px] p-5 sm:p-6 text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-300/20 blur-2xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <Briefcase className="h-6 w-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight leading-tight">
                {t('yourEarningSectionTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/95 truncate">
                {t('yourEarningSectionSub')}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-extrabold text-white ring-1 ring-white/25 backdrop-blur-sm shrink-0">
            <Lock className="h-3.5 w-3.5 text-emerald-200" />
            <span>
              {t('rewardRateLabel')}: {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%
            </span>
          </div>
        </div>

        {/* Live Task Summary */}
        <div className="relative z-10 mt-5 grid grid-cols-2 gap-2.5 border-t border-white/15 pt-4 tabular-nums">
          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-100 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {t('taskClaimedPending')}
            </p>
            <p className="mt-0.5 font-display text-lg font-extrabold">{summary.pendingCount}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-100 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              {t('completedTasksLabel')}
            </p>
            <p className="mt-0.5 font-display text-lg font-extrabold">{summary.completedCount}</p>
          </div>
        </div>
      </section>

      {/* Full YOUR EARNING Task Marketplace */}
      <YourEarningMarketplace
        lang={lang}
        profile={profile}
        tasks={displayedTasks}
        isSamplePreview={isSamplePreview}
        myClaims={myTaskClaims}
        onSelectTaskForOrder={(task) => setSelectedTask(task)}
        onCancelClaim={onCancelClaim}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );
};
