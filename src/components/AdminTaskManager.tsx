import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { formatTimestamp, makeSafeId } from '../firebase';
import { getTranslator } from '../i18n/translations';
import { isSafeHttpUrl } from '../router';
import {
  calculateTaskRewardBdt,
  FIXED_TASK_REWARD_RATE_PCT,
  getCategoryLabel,
  inferPaymentProvider,
  MARKET_TASK_CATEGORIES,
  suggestCategoryForAmount,
  TASK_LOGO_PROVIDERS,
} from '../utils/taskReward';
import { PaymentProviderBadge, PaymentProviderLogo } from './PaymentProviderLogo';
import type {
  Lang,
  MarketTaskCategory,
  MarketTaskItem,
  TaskClaimRecord,
  TaskClaimStatus,
  WalletAccountProvider,
} from '../types';

interface Props {
  lang: Lang;
  firebaseAdminReady: boolean;
  marketTasks: MarketTaskItem[];
  taskClaims: TaskClaimRecord[];
  onSaveTask: (task: MarketTaskItem, isNew: boolean) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onSeedSampleTasks: () => Promise<void>;
  onLoadPaymentProof: (claimId: string) => Promise<string | null>;
  onReviewClaim: (claim: TaskClaimRecord, decision: 'completed' | 'rejected') => Promise<void>;
  onLogActivity: (action: string, detail: string) => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export const AdminTaskManager: React.FC<Props> = ({
  lang,
  firebaseAdminReady,
  marketTasks,
  taskClaims,
  onSaveTask,
  onDeleteTask,
  onSeedSampleTasks,
  onLoadPaymentProof,
  onReviewClaim,
  onLogActivity,
  onNotify,
}) => {
  const t = getTranslator(lang);

  const getLogoTaskName = (key: WalletAccountProvider): string => {
    const found = TASK_LOGO_PROVIDERS.find((p) => p.key === key);
    if (!found) return 'bKash';
    return lang === 'bn' ? found.nameBn : found.name;
  };

  // Task CRUD Form State
  const [editingTask, setEditingTask] = useState<MarketTaskItem | null>(null);
  const [paymentProvider, setPaymentProvider] = useState<WalletAccountProvider>('bkash');
  const [name, setName] = useState(() => getLogoTaskName('bkash'));
  const [category, setCategory] = useState<MarketTaskCategory>('1k-4k');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [taskAmountInput, setTaskAmountInput] = useState('1000');
  const [cancelLimitInput, setCancelLimitInput] = useState('3');
  const [maxClaimsInput, setMaxClaimsInput] = useState('0');
  const [targetUrl, setTargetUrl] = useState('');
  const [active, setActive] = useState(true);
  const [available, setAvailable] = useState(true);
  const [savingTask, setSavingTask] = useState(false);
  const [seedingSamples, setSeedingSamples] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Claims Review Filter & Screenshot Proof Modal
  const [claimFilter, setClaimFilter] = useState<'all' | TaskClaimStatus>('all');
  const [proofModal, setProofModal] = useState<{
    title: string;
    txRef: string;
    url: string | null;
    loading: boolean;
  } | null>(null);

  const parsedAmount = Math.max(0, Number(taskAmountInput) || 0);
  const calculatedRewardBdt = calculateTaskRewardBdt(parsedAmount);

  // Reports & Analytics
  const stats = useMemo(() => {
    const totalTasks = marketTasks.length;
    const activeTasks = marketTasks.filter((tk) => tk.active && tk.available).length;
    const totalClaims = taskClaims.length;
    const completedClaims = taskClaims.filter((c) => c.status === 'completed');
    const pendingClaims = taskClaims.filter((c) => c.status === 'pending').length;
    const totalPaidRewardBdt = completedClaims.reduce(
      (sum, c) => sum + calculateTaskRewardBdt(c.taskAmountBdt),
      0
    );
    return {
      totalTasks,
      activeTasks,
      totalClaims,
      completedCount: completedClaims.length,
      pendingClaims,
      totalPaidRewardBdt: Number(totalPaidRewardBdt.toFixed(2)),
    };
  }, [marketTasks, taskClaims]);

  const userWiseEarnings = useMemo(() => {
    const map = new Map<
      string,
      { userId: string; userName: string; userEmail: string; completedCount: number; earnedBdt: number }
    >();
    taskClaims
      .filter((c) => c.status === 'completed')
      .forEach((c) => {
        const reward = calculateTaskRewardBdt(c.taskAmountBdt);
        const existing = map.get(c.userId);
        if (existing) {
          existing.completedCount += 1;
          existing.earnedBdt = Number((existing.earnedBdt + reward).toFixed(2));
        } else {
          map.set(c.userId, {
            userId: c.userId,
            userName: c.userName,
            userEmail: c.userEmail,
            completedCount: 1,
            earnedBdt: reward,
          });
        }
      });
    return Array.from(map.values()).sort((a, b) => b.earnedBdt - a.earnedBdt);
  }, [taskClaims]);

  const filteredClaims = useMemo(() => {
    if (claimFilter === 'all') return taskClaims;
    return taskClaims.filter((c) => c.status === claimFilter);
  }, [taskClaims, claimFilter]);

  const handleSelectLogo = (key: WalletAccountProvider) => {
    setPaymentProvider(key);
    setName(getLogoTaskName(key));
  };

  const resetForm = () => {
    setEditingTask(null);
    setPaymentProvider('bkash');
    setName(getLogoTaskName('bkash'));
    setCategory('1k-4k');
    setCategoryTouched(false);
    setTaskAmountInput('1000');
    setCancelLimitInput('3');
    setMaxClaimsInput('0');
    setTargetUrl('');
    setActive(true);
    setAvailable(true);
  };

  const startEdit = (task: MarketTaskItem) => {
    setEditingTask(task);
    setName(task.name);
    setPaymentProvider(inferPaymentProvider(task));
    setCategory(task.category);
    setCategoryTouched(true);
    setTaskAmountInput(String(task.taskAmountBdt));
    setCancelLimitInput(String(task.cancelLimit));
    setMaxClaimsInput(String(task.maxClaims));
    setTargetUrl(task.targetUrl || '');
    setActive(task.active);
    setAvailable(task.available);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAmountChange = (value: string) => {
    setTaskAmountInput(value);
    const num = Number(value);
    if (!categoryTouched && Number.isFinite(num) && num > 0) {
      setCategory(suggestCategoryForAmount(num));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseAdminReady) {
      onNotify('Connect verified Firebase Admin account first.', 'error');
      return;
    }
    const cleanName = (name.trim() || getLogoTaskName(paymentProvider)).slice(0, 100);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 1000000) {
      onNotify('Enter a valid task amount (1 – 1,000,000 BDT).', 'error');
      return;
    }
    const cleanUrl = targetUrl.trim().slice(0, 500);
    if (cleanUrl && !isSafeHttpUrl(cleanUrl)) {
      onNotify('Destination URL must start with https:// or http://', 'error');
      return;
    }

    const cleanCancelLimit = Math.max(0, Math.min(100, Math.round(Number(cancelLimitInput) || 0)));
    const cleanMaxClaims = Math.max(0, Math.min(100000, Math.round(Number(maxClaimsInput) || 0)));
    const isNew = !editingTask;

    const payload: MarketTaskItem = {
      id: editingTask ? editingTask.id : makeSafeId('mtk').slice(0, 48),
      name: cleanName,
      category,
      taskAmountBdt: Number(parsedAmount.toFixed(2)),
      // Strictly fixed 4.00% reward rate
      rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
      rewardAmountBdt: calculateTaskRewardBdt(parsedAmount),
      paymentProvider,
      logoDataUrl: '',
      targetUrl: cleanUrl,
      cancelLimit: cleanCancelLimit,
      cancellationCount: editingTask ? editingTask.cancellationCount : 0,
      maxClaims: cleanMaxClaims,
      active,
      available,
      sortOrder: editingTask ? editingTask.sortOrder : marketTasks.length + 1,
      createdAt: editingTask?.createdAt,
    };

    setSavingTask(true);
    try {
      await onSaveTask(payload, isNew);
      await onLogActivity(
        isNew ? 'task_create' : 'task_update',
        `${payload.name} (৳${payload.taskAmountBdt} · 4% = ৳${payload.rewardAmountBdt})`
      );
      resetForm();
    } finally {
      setSavingTask(false);
    }
  };

  const handleToggleField = async (task: MarketTaskItem, field: 'active' | 'available') => {
    setBusyId(`${task.id}-${field}`);
    try {
      const updated: MarketTaskItem = {
        ...task,
        [field]: !task[field],
        rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
        rewardAmountBdt: calculateTaskRewardBdt(task.taskAmountBdt),
      };
      await onSaveTask(updated, false);
      await onLogActivity('task_toggle', `${task.name} ${field}=${String(updated[field])}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveTask = async (task: MarketTaskItem) => {
    setBusyId(`del-${task.id}`);
    try {
      await onDeleteTask(task.id);
      await onLogActivity('task_delete', task.name);
      if (editingTask?.id === task.id) resetForm();
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimAction = async (claim: TaskClaimRecord, decision: 'completed' | 'rejected') => {
    setBusyId(claim.id);
    try {
      await onReviewClaim(claim, decision);
      await onLogActivity(
        decision === 'completed' ? 'task_claim_complete' : 'task_claim_reject',
        `${claim.taskName} · ${claim.userName} (৳${calculateTaskRewardBdt(claim.taskAmountBdt)})`
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Reports KPI Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4.5 w-4.5 text-emerald-600" />
          <h2 className="font-display text-base font-bold text-[#064E3B]">
            {t('taskReportsTitle')}
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 tabular-nums">
          <div className="fp-surface-card p-4">
            <p className="text-[11px] font-bold text-slate-500">{t('totalTasksLabel')}</p>
            <p className="font-display text-2xl font-extrabold text-[#0E2419] mt-1">
              {stats.totalTasks}
            </p>
          </div>
          <div className="fp-surface-card p-4">
            <p className="text-[11px] font-bold text-slate-500">{t('activeTasksLabel')}</p>
            <p className="font-display text-2xl font-extrabold text-emerald-700 mt-1">
              {stats.activeTasks}
            </p>
          </div>
          <div className="fp-surface-card p-4">
            <p className="text-[11px] font-bold text-slate-500">{t('totalClaimsLabel')}</p>
            <p className="font-display text-2xl font-extrabold text-[#0E2419] mt-1">
              {stats.totalClaims}
            </p>
          </div>
          <div className="fp-surface-card p-4">
            <p className="text-[11px] font-bold text-slate-500">{t('completedTasksLabel')}</p>
            <p className="font-display text-2xl font-extrabold text-emerald-700 mt-1">
              {stats.completedCount}
            </p>
          </div>
          <div className="fp-surface-card p-4">
            <p className="text-[11px] font-bold text-slate-500">{t('pendingClaimsLabel')}</p>
            <p className="font-display text-2xl font-extrabold text-amber-600 mt-1">
              {stats.pendingClaims}
            </p>
          </div>
          <div className="fp-surface-card p-4">
            <p className="text-[11px] font-bold text-slate-500">{t('totalUserTaskEarningsLabel')}</p>
            <p className="font-display text-xl font-extrabold text-emerald-700 mt-1">
              ৳{stats.totalPaidRewardBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* Create / Edit Task Form */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSubmit} className="fp-surface-card p-5 space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Briefcase className="h-4 w-4" />
              </div>
              <h3 className="font-display text-base font-bold text-[#0E2419]">
                {editingTask ? t('updateTaskBtn') : t('createTaskBtn')}
              </h3>
            </div>
            {editingTask && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-slate-500 hover:text-slate-700"
              >
                {t('cancelEditBtn')}
              </button>
            )}
          </div>

          {/* Fixed 4% Rule Notice */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-900">
            <Lock className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-semibold">{t('fixedRateLockedNote')}</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t('paymentProviderLabel')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TASK_LOGO_PROVIDERS.map((prov) => {
                const selected = paymentProvider === prov.key;
                return (
                  <button
                    key={prov.key}
                    type="button"
                    onClick={() => handleSelectLogo(prov.key)}
                    className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-[11px] font-extrabold transition-all cursor-pointer ${
                      selected
                        ? `${prov.border} ${prov.softBg} text-[#0E2419] shadow-sm`
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {selected && (
                      <span
                        className="absolute right-1.5 top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full text-white shadow-xs"
                        style={{ backgroundColor: prov.color }}
                      >
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                    <PaymentProviderLogo provider={prov.key} size="md" />
                    <span className="truncate max-w-full">
                      {lang === 'bn' ? prov.nameBn : prov.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t('taskNameLabel')}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={getLogoTaskName(paymentProvider)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('taskAmountLabel')} (BDT)
              </label>
              <input
                type="number"
                required
                min={1}
                max={1000000}
                step="0.01"
                value={taskAmountInput}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('taskCategoryLabel')}
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value as MarketTaskCategory);
                  setCategoryTouched(true);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                {MARKET_TASK_CATEGORIES.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Read-Only Fixed 4% Rate & Live Auto-Calculated Reward */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#042318] p-3.5 text-white tabular-nums">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                <Lock className="h-3 w-3" />
                {t('rewardRateLabel')}
              </p>
              <p className="font-display text-lg font-extrabold mt-0.5">
                {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                {t('rewardAmountLabel')} (Auto)
              </p>
              <p className="font-display text-lg font-extrabold text-emerald-300 mt-0.5">
                +৳{calculatedRewardBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('taskCancelLimitLabel')}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={cancelLimitInput}
                onChange={(e) => setCancelLimitInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('taskMaxClaimsLabel')}
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={maxClaimsInput}
                onChange={(e) => setMaxClaimsInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t('taskTargetUrlLabel')}
            </label>
            <input
              type="url"
              maxLength={500}
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-600"
              />
              {t('active')}
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-600"
              />
              {t('taskAvailableLabel')}
            </label>
          </div>

          <button
            type="submit"
            disabled={savingTask || !firebaseAdminReady}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
          >
            {savingTask ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingTask ? t('updateTaskBtn') : t('createTaskBtn')}
          </button>
        </form>

        {/* Task List */}
        <div className="fp-surface-card p-5 space-y-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#0E2419]">
              {t('adminTabTasks')} ({marketTasks.length})
            </h3>
            <button
              type="button"
              disabled={!firebaseAdminReady || seedingSamples}
              onClick={async () => {
                setSeedingSamples(true);
                try {
                  await onSeedSampleTasks();
                  await onLogActivity('tasks_seed_samples', 'Loaded 5 sample purchase order tasks');
                } finally {
                  setSeedingSamples(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 disabled:opacity-50"
            >
              {seedingSamples ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {t('loadSampleTasksBtn')}
            </button>
          </div>

          {marketTasks.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">{t('noRecords')}</p>
          ) : (
            <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
              {marketTasks.map((task) => {
                const reward = calculateTaskRewardBdt(task.taskAmountBdt);
                const prov = inferPaymentProvider(task);
                return (
                  <div
                    key={task.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <PaymentProviderLogo provider={prov} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-display text-sm font-bold text-[#0E2419] truncate">
                            {task.name}
                          </p>
                          <PaymentProviderBadge provider={prov} />
                          <span className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                            {getCategoryLabel(task.category)}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums">
                          <span className="font-bold text-slate-700">
                            ৳{task.taskAmountBdt.toLocaleString('en-BD')}
                          </span>
                          <span className="font-bold text-emerald-700">
                            {FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%
                          </span>
                          <span className="font-extrabold text-emerald-600">
                            +৳{reward.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                          </span>
                          <span className="text-slate-500">
                            Cancel: {task.cancellationCount}/{task.cancelLimit}
                          </span>
                          {task.maxClaims > 0 && (
                            <span className="text-slate-500">Max: {task.maxClaims}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === `${task.id}-active`}
                        onClick={() => handleToggleField(task, 'active')}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                          task.active
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {task.active ? t('active') : t('methodDisabledLabel')}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `${task.id}-available`}
                        onClick={() => handleToggleField(task, 'available')}
                        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                          task.available
                            ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100'
                            : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {task.available ? 'Open' : t('taskUnavailableLabel')}
                      </button>
                      {task.targetUrl && isSafeHttpUrl(task.targetUrl) && (
                        <a
                          href={task.targetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl bg-white p-1.5 text-slate-600 ring-1 ring-slate-200 hover:text-emerald-700"
                          aria-label="Open task link"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        className="rounded-xl bg-white p-1.5 text-emerald-700 ring-1 ring-slate-200 hover:bg-emerald-50"
                        aria-label="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `del-${task.id}`}
                        onClick={() => handleRemoveTask(task)}
                        className="rounded-xl bg-white p-1.5 text-red-600 ring-1 ring-slate-200 hover:bg-red-50"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Claims Verification & Review */}
      <div className="fp-surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4.5 w-4.5 text-emerald-600" />
            <h3 className="font-display text-base font-bold text-[#0E2419]">
              Task Claim Submissions ({filteredClaims.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'pending', 'completed', 'rejected', 'cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setClaimFilter(status)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                  claimFilter === status
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status === 'all'
                  ? t('filterAll')
                  : status === 'pending'
                    ? t('taskClaimedPending')
                    : status === 'completed'
                      ? t('taskClaimedCompleted')
                      : status === 'rejected'
                        ? t('taskClaimedRejected')
                        : t('taskClaimedCancelled')}
              </button>
            ))}
          </div>
        </div>

        {filteredClaims.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">{t('noTaskClaimsYet')}</p>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-3">User / ID</th>
                  <th className="py-2.5 px-3">Task / ID</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Reward (4%)</th>
                  <th className="py-2.5 px-3">Payment / TrxID</th>
                  <th className="py-2.5 px-3">Proof</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">{t('statusLabel')}</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClaims.map((claim) => {
                  const reward = calculateTaskRewardBdt(claim.taskAmountBdt);
                  return (
                    <tr key={claim.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3">
                        <p className="font-bold text-[#0E2419]">{claim.userName}</p>
                        <p className="text-[10px] font-mono text-slate-500 truncate max-w-[140px]">
                          {claim.userId}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-[#0E2419]">{claim.taskName}</p>
                        <p className="text-[10px] font-mono text-slate-500 truncate max-w-[140px]">
                          {claim.taskId} · {getCategoryLabel(claim.category)}
                        </p>
                      </td>
                      <td className="py-3 px-3 font-bold tabular-nums whitespace-nowrap">
                        ৳{claim.taskAmountBdt.toLocaleString('en-BD')}
                      </td>
                      <td className="py-3 px-3 tabular-nums whitespace-nowrap">
                        <span className="font-bold text-emerald-700">
                          +৳{reward.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                        </span>
                        <span className="ml-1 text-[10px] font-semibold text-slate-500">
                          ({FIXED_TASK_REWARD_RATE_PCT.toFixed(2)}%)
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {claim.paymentMethod ? (
                          <div className="space-y-0.5">
                            <PaymentProviderBadge provider={claim.paymentMethod} />
                            {claim.senderNumber && (
                              <p className="font-mono text-[10px] text-slate-600">
                                From: {claim.senderNumber}
                              </p>
                            )}
                            {claim.txRef && (
                              <p className="font-mono text-[10px] font-bold text-[#0E2419]">
                                TrxID: {claim.txRef}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {claim.hasProof ? (
                          <button
                            type="button"
                            onClick={async () => {
                              setProofModal({
                                title: `${claim.userName} · ${claim.taskName}`,
                                txRef: claim.txRef || claim.id,
                                url: null,
                                loading: true,
                              });
                              const dataUrl = await onLoadPaymentProof(claim.id);
                              setProofModal({
                                title: `${claim.userName} · ${claim.taskName}`,
                                txRef: claim.txRef || claim.id,
                                url: dataUrl,
                                loading: false,
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            {t('viewScreenshotBtn')}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                        {formatTimestamp(claim.createdAt)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                            claim.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : claim.status === 'pending'
                                ? 'bg-amber-50 text-amber-700'
                                : claim.status === 'rejected'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {claim.status === 'completed' && <CheckCircle2 className="h-3 w-3" />}
                          {claim.status === 'rejected' && <XCircle className="h-3 w-3" />}
                          {claim.status === 'pending'
                            ? t('taskClaimedPending')
                            : claim.status === 'completed'
                              ? t('taskClaimedCompleted')
                              : claim.status === 'rejected'
                                ? t('taskClaimedRejected')
                                : t('taskClaimedCancelled')}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        {claim.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === claim.id || !firebaseAdminReady}
                              onClick={() => handleClaimAction(claim, 'completed')}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {busyId === claim.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                              {t('markCompletedBtn')}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === claim.id || !firebaseAdminReady}
                              onClick={() => handleClaimAction(claim, 'rejected')}
                              className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <X className="h-3 w-3" />
                              {t('rejectClaimBtn')}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User-wise Task Earnings Report */}
      <div className="fp-surface-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Users className="h-4.5 w-4.5 text-emerald-600" />
          <h3 className="font-display text-base font-bold text-[#0E2419]">
            {t('userWiseEarningsLabel')}
          </h3>
        </div>

        {userWiseEarnings.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">{t('noRecords')}</p>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 px-3">{t('userIdLabel')}</th>
                  <th className="py-2 px-3 text-right">{t('completedTasksLabel')}</th>
                  <th className="py-2 pl-3 text-right">Total Earned (4%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {userWiseEarnings.map((row) => (
                  <tr key={row.userId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <p className="font-bold text-[#0E2419]">{row.userName}</p>
                      <p className="text-[10px] text-slate-500">{row.userEmail}</p>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                      {row.userId}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold">{row.completedCount}</td>
                    <td className="py-2.5 pl-3 text-right font-display font-extrabold text-emerald-700">
                      +৳{row.earnedBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Purchase Order Payment Screenshot Lightbox Modal */}
      {proofModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          onClick={() => setProofModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="min-w-0 pr-3">
                <h3 className="font-display text-base font-bold text-[#0E2419] truncate">
                  {proofModal.title}
                </h3>
                <p className="text-xs font-mono text-slate-500 truncate">TrxID: {proofModal.txRef}</p>
              </div>
              <button
                type="button"
                onClick={() => setProofModal(null)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-center rounded-2xl bg-slate-50 min-h-[220px] max-h-[65vh] overflow-auto p-2">
              {proofModal.loading ? (
                <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
              ) : proofModal.url ? (
                <img
                  src={proofModal.url}
                  alt="Purchase order payment screenshot"
                  className="max-h-[60vh] w-auto rounded-xl object-contain"
                />
              ) : (
                <p className="text-xs text-slate-500">{t('noScreenshotUploaded')}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
