export type Lang = 'en' | 'bn' | 'zh' | 'ur' | 'ar';

export type AppPage =
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'buy'
  | 'sell'
  | 'earn'
  | 'team'
  | 'wallet'
  | 'profile'
  | 'history'
  | 'rewards'
  | 'tasks'
  | 'tutorials'
  | 'support'
  | 'adminLogin'
  | 'adminDashboard';

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type TxType = 'buy' | 'sell' | 'reward' | 'referral';
export type TxMethod = 'nagad' | 'bkash' | 'usdt' | 'reward';
export type TxStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  status: UserStatus;
  balanceBdt: number;
  usdtBalance: number;
  rewardPoints: number;
  chanceBalance: number;
  referralCode: string;
  referredBy?: string;
  phone?: string;
  nagadNumber?: string;
  bkashNumber?: string;
  dailyCheckInAt?: string;
  todayBuyBdt: number;
  todaySellBdt: number;
  todayRewardsPts: number;
  todayDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DepositRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amountUsdt: number;
  amountBdt: number;
  rateBdt: number;
  method: 'nagad' | 'bkash' | 'usdt';
  senderNumber: string;
  receiverNumber?: string;
  txRef: string;
  screenshotUrl?: string;
  hasProof?: boolean;
  status: TxStatus;
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amountUsdt: number;
  amountBdt: number;
  rateBdt: number;
  method: 'nagad' | 'bkash';
  receiveNumber: string;
  status: TxStatus;
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WalletRecord {
  userId: string;
  nagadNumber: string;
  bkashNumber: string;
  preferredMethod: 'nagad' | 'bkash';
  updatedAt?: unknown;
}

export type WalletAccountProvider = 'bkash' | 'nagad' | 'upay' | 'bkash_agent';

export interface WalletAccountRecord {
  id: string;
  userId: string;
  provider: WalletAccountProvider;
  accountNumber: string;
  label?: string;
  disabled?: boolean;
  autoPayEnabled?: boolean;
  autoPayLimitBdt?: number;
  pinSalt: string;
  pinHash: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: TxType;
  amountUsdt: number;
  amountBdt: number;
  rateBdt: number;
  method: TxMethod;
  accountNumber: string;
  txRef?: string;
  screenshotUrl?: string;
  status: TxStatus;
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referredId: string;
  referredName: string;
  referralCode: string;
  commissionBdt: number;
  rewardPts: number;
  status: 'pending' | 'credited';
  createdAt?: unknown;
}

export interface RewardClaimRecord {
  id: string;
  userId: string;
  kind: 'checkin' | 'task' | 'chance_open';
  taskId?: string;
  title: string;
  pointsDelta: number;
  chancesDelta: number;
  prizeLabel?: string;
  dateKey: string;
  createdAt?: unknown;
}

export interface EarnTask {
  id: string;
  title: string;
  description: string;
  points: number;
  chances: number;
  category: 'daily' | 'wallet' | 'trading' | 'social';
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface TutorialItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'usdt' | 'nagad' | 'bkash' | 'earn' | 'team';
  duration?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  slot?: number;
  steps: string[];
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface BannerItem {
  id: string;
  kicker: string;
  title: string;
  description: string;
  ctaLabel: string;
  targetPage: 'rewards' | 'earn' | 'team' | 'buy' | 'sell';
  theme: 'trophy' | 'bonus' | 'team';
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface AppSettings {
  buyRateBdt: number;
  sellRateBdt: number;
  minBuyUsdt: number;
  minSellUsdt: number;
  referralBonusPts: number;
  referralCommissionPct: number;
  dailyCheckInPts: number;
  chanceCostPts: number;
  merchantNagad: string;
  merchantBkash: string;
  merchantUpay?: string;
  bkashEnabled?: boolean;
  nagadEnabled?: boolean;
  upayEnabled?: boolean;
  minDepositBdt?: number;
  minWithdrawBdt?: number;
  depositInstructions?: string;
  buyComingSoon?: boolean;
  buyBonusPct?: number;
  minBuyBdt?: number;
  maxBuyBdt?: number;
  usdtBscAddress?: string;
  supportEmail: string;
  supportTelegram: string;
  siteTagline?: string;
  siteNotice?: string;
  inviteLinkUrl?: string;
  totalEarningBdt?: number;
  totalPoints?: number;
  updatedAt?: unknown;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  kind: 'promo' | 'rate' | 'reward' | 'system';
  active: boolean;
  createdAt?: unknown;
}

export interface AdminSessionUser {
  adminId: string;
  displayName: string;
  role: 'superadmin' | 'admin';
}

export interface AdminAccountRecord {
  id: string;
  adminId: string;
  displayName: string;
  role: 'superadmin' | 'admin';
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminEmailRecord {
  emailKey: string;
  email: string;
  displayName?: string;
  addedBy: string;
  createdAt?: unknown;
}

export interface AdminActivityLog {
  id: string;
  adminId: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface EarningReport {
  id: string;
  dateKey: string;
  previousTotalBdt: number;
  newTotalBdt: number;
  deltaBdt: number;
  note?: string;
  updatedBy: string;
  createdAt?: unknown;
}

export type PaymentProvider = 'bkash' | 'nagad' | 'upay';

export interface PaymentNumberItem {
  id: string;
  method: PaymentProvider;
  number: string;
  label?: string;
  instructions?: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export type SupportIconKey =
  | 'telegram'
  | 'telegram_group'
  | 'whatsapp'
  | 'facebook'
  | 'support'
  | 'email'
  | 'phone'
  | 'globe';

export interface SupportLinkItem {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  iconKey: SupportIconKey;
  iconDataUrl?: string;
  active: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export type MarketTaskCategory =
  | '1-199'
  | '200-1k'
  | '1k-4k'
  | '4k-10k'
  | '10k-25k'
  | '25k-50k';

export type TaskClaimStatus = 'pending' | 'completed' | 'rejected' | 'cancelled';

export interface MarketTaskItem {
  id: string;
  name: string;
  category: MarketTaskCategory;
  taskAmountBdt: number;
  rewardRatePct: number; // Always fixed at 4
  rewardAmountBdt: number; // Always taskAmountBdt * 4 / 100
  paymentProvider?: WalletAccountProvider;
  logoDataUrl?: string;
  targetUrl?: string;
  cancelLimit: number;
  cancellationCount: number;
  maxClaims: number; // 0 = unlimited
  active: boolean;
  available: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaskClaimRecord {
  id: string;
  taskId: string;
  taskName: string;
  category: MarketTaskCategory;
  userId: string;
  userName: string;
  userEmail: string;
  taskAmountBdt: number;
  rewardRatePct: number; // Always fixed at 4
  rewardAmountBdt: number; // Always taskAmountBdt * 4 / 100
  paymentMethod?: PaymentProvider;
  senderNumber?: string;
  receiverNumber?: string;
  txRef?: string;
  hasProof?: boolean;
  cancelCount: number;
  status: TaskClaimStatus;
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}
