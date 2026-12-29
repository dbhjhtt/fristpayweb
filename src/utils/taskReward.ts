import type {
  MarketTaskCategory,
  MarketTaskItem,
  PaymentProvider,
  WalletAccountProvider,
} from '../types';

/** Fixed reward rate for every task in YOUR EARNING Marketplace (4.00%). */
export const FIXED_TASK_REWARD_RATE_PCT = 4;

export const MARKET_TASK_CATEGORIES: ReadonlyArray<{
  key: MarketTaskCategory;
  label: string;
  min: number;
  max: number;
}> = [
  { key: '1-199', label: '1–199', min: 1, max: 199 },
  { key: '200-1k', label: '200–1K', min: 200, max: 1000 },
  { key: '1k-4k', label: '1K–4K', min: 1001, max: 4000 },
  { key: '4k-10k', label: '4K–10K', min: 4001, max: 10000 },
  { key: '10k-25k', label: '10K–25K', min: 10001, max: 25000 },
  { key: '25k-50k', label: '25K–50K', min: 25001, max: 50000 },
];

/**
 * Exact 4% reward calculation rounded to 2 decimal places:
 * Reward Amount = Task Amount * 4 / 100
 */
export function calculateTaskRewardBdt(taskAmountBdt: number): number {
  const clean = Math.max(0, Number(taskAmountBdt) || 0);
  return Math.round(clean * FIXED_TASK_REWARD_RATE_PCT) / 100;
}

export function getCategoryLabel(key: MarketTaskCategory): string {
  return MARKET_TASK_CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

export function isSafeTaskLogoDataUrl(val?: string): boolean {
  if (!val) return false;
  return val.length <= 60000 && /^data:image\/(png|jpeg|webp);base64,/.test(val);
}

export function suggestCategoryForAmount(amountBdt: number): MarketTaskCategory {
  if (amountBdt <= 199) return '1-199';
  if (amountBdt <= 1000) return '200-1k';
  if (amountBdt <= 4000) return '1k-4k';
  if (amountBdt <= 10000) return '4k-10k';
  if (amountBdt <= 25000) return '10k-25k';
  return '25k-50k';
}

export function inferPaymentProvider(
  task: Pick<MarketTaskItem, 'paymentProvider' | 'name'>
): WalletAccountProvider {
  if (
    task.paymentProvider === 'bkash' ||
    task.paymentProvider === 'bkash_agent' ||
    task.paymentProvider === 'nagad' ||
    task.paymentProvider === 'upay'
  ) {
    return task.paymentProvider;
  }
  const lower = task.name.toLowerCase();
  if (
    (lower.includes('bkash') || lower.includes('বিকাশ')) &&
    (lower.includes('agent') || lower.includes('এজেন্ট'))
  ) {
    return 'bkash_agent';
  }
  if (lower.includes('nagad') || lower.includes('নগদ')) return 'nagad';
  if (lower.includes('upay') || lower.includes('উপায়') || lower.includes('উপায়')) return 'upay';
  return 'bkash';
}

export function toBasePaymentMethod(provider: WalletAccountProvider): PaymentProvider {
  return provider === 'bkash_agent' ? 'bkash' : provider;
}

export const PAYMENT_PROVIDERS: ReadonlyArray<{
  key: PaymentProvider;
  name: string;
  nameBn: string;
  color: string;
  softBg: string;
  border: string;
}> = [
  {
    key: 'bkash',
    name: 'bKash',
    nameBn: 'বিকাশ',
    color: '#E2136E',
    softBg: 'bg-pink-50/70',
    border: 'border-[#E2136E]',
  },
  {
    key: 'nagad',
    name: 'Nagad',
    nameBn: 'নগদ',
    color: '#F7941D',
    softBg: 'bg-orange-50/70',
    border: 'border-[#F7941D]',
  },
  {
    key: 'upay',
    name: 'Upay',
    nameBn: 'উপায়',
    color: '#005BAA',
    softBg: 'bg-sky-50/70',
    border: 'border-[#005BAA]',
  },
];

export const TASK_LOGO_PROVIDERS: ReadonlyArray<{
  key: WalletAccountProvider;
  name: string;
  nameBn: string;
  color: string;
  softBg: string;
  border: string;
}> = [
  {
    key: 'bkash',
    name: 'bKash',
    nameBn: 'বিকাশ',
    color: '#E2136E',
    softBg: 'bg-pink-50/80',
    border: 'border-[#E2136E]',
  },
  {
    key: 'bkash_agent',
    name: 'bKash Agent',
    nameBn: 'বিকাশ এজেন্ট',
    color: '#00A8A8',
    softBg: 'bg-teal-50/80',
    border: 'border-[#00A8A8]',
  },
  {
    key: 'upay',
    name: 'Upay',
    nameBn: 'উপায়',
    color: '#005BAA',
    softBg: 'bg-sky-50/80',
    border: 'border-[#005BAA]',
  },
  {
    key: 'nagad',
    name: 'Nagad',
    nameBn: 'নগদ',
    color: '#F7941D',
    softBg: 'bg-orange-50/80',
    border: 'border-[#F7941D]',
  },
];

export const DEFAULT_MARKET_TASKS: MarketTaskItem[] = [
  {
    id: 'sample_nagad_3635',
    name: 'Nagad – ৳3,635',
    category: '1k-4k',
    taskAmountBdt: 3635,
    rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
    rewardAmountBdt: calculateTaskRewardBdt(3635),
    paymentProvider: 'nagad',
    logoDataUrl: '',
    targetUrl: '',
    cancelLimit: 3,
    cancellationCount: 0,
    maxClaims: 0,
    active: true,
    available: true,
    sortOrder: 1,
  },
  {
    id: 'sample_nagad_2700',
    name: 'Nagad – ৳2,700',
    category: '1k-4k',
    taskAmountBdt: 2700,
    rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
    rewardAmountBdt: calculateTaskRewardBdt(2700),
    paymentProvider: 'nagad',
    logoDataUrl: '',
    targetUrl: '',
    cancelLimit: 3,
    cancellationCount: 0,
    maxClaims: 0,
    active: true,
    available: true,
    sortOrder: 2,
  },
  {
    id: 'sample_bkash_2100',
    name: 'bKash – ৳2,100',
    category: '1k-4k',
    taskAmountBdt: 2100,
    rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
    rewardAmountBdt: calculateTaskRewardBdt(2100),
    paymentProvider: 'bkash',
    logoDataUrl: '',
    targetUrl: '',
    cancelLimit: 3,
    cancellationCount: 0,
    maxClaims: 0,
    active: true,
    available: true,
    sortOrder: 3,
  },
  {
    id: 'sample_upay_3000',
    name: 'Upay – ৳3,000',
    category: '1k-4k',
    taskAmountBdt: 3000,
    rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
    rewardAmountBdt: calculateTaskRewardBdt(3000),
    paymentProvider: 'upay',
    logoDataUrl: '',
    targetUrl: '',
    cancelLimit: 3,
    cancellationCount: 0,
    maxClaims: 0,
    active: true,
    available: true,
    sortOrder: 4,
  },
  {
    id: 'sample_bkash_1500',
    name: 'bKash – ৳1,500',
    category: '1k-4k',
    taskAmountBdt: 1500,
    rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
    rewardAmountBdt: calculateTaskRewardBdt(1500),
    paymentProvider: 'bkash',
    logoDataUrl: '',
    targetUrl: '',
    cancelLimit: 3,
    cancellationCount: 0,
    maxClaims: 0,
    active: true,
    available: true,
    sortOrder: 5,
  },
];

