import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  Check,
  Coins,
  CreditCard,
  Globe,
  Headphones,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { FirstPayLogoMark } from '../components/FirstPayArt';
import { LanguageToggle } from '../components/LanguageToggle';
import { SupportIconBadge, isSafeSupportIconDataUrl } from '../components/SupportIconBadge';
import { PaymentProviderBadge, PaymentProviderLogo } from '../components/PaymentProviderLogo';
import { AdminTaskManager } from '../components/AdminTaskManager';
import { getTranslator } from '../i18n/translations';
import { BOOTSTRAP_ADMIN_EMAIL, formatTimestamp, makeSafeId } from '../firebase';
import { isSafeHttpUrl } from '../router';
import { compressSupportIcon } from '../utils/imageUpload';
import {
  getDirectVideoUrl,
  getYouTubeThumbnailUrl,
  isValidTutorialVideoUrl,
} from '../utils/youtube';
import type {
  AdminAccountRecord,
  AdminActivityLog,
  AdminEmailRecord,
  AdminSessionUser,
  AnnouncementItem,
  AppPage,
  AppSettings,
  BannerItem,
  DepositRecord,
  EarningReport,
  EarnTask,
  Lang,
  MarketTaskItem,
  PaymentNumberItem,
  PaymentProvider,
  SupportIconKey,
  SupportLinkItem,
  TaskClaimRecord,
  TransactionRecord,
  TutorialItem,
  UserProfile,
  WithdrawalRecord,
} from '../types';

type TabKey =
  | 'overview'
  | 'users'
  | 'deposits'
  | 'withdrawals'
  | 'payments'
  | 'usdt'
  | 'earning'
  | 'tasks'
  | 'website'
  | 'support'
  | 'settings';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  adminToken: string;
  adminUser: AdminSessionUser;
  onAdminSessionUpdated?: (token: string, admin: AdminSessionUser) => void;
  firebaseAdminReady: boolean;
  onConnectFirebaseAdmin: () => Promise<void>;
  onAdminLogout: () => Promise<void>;
  settings: AppSettings;
  paymentNumbers: PaymentNumberItem[];
  supportLinks: SupportLinkItem[];
  totalMembers: number;
  users: UserProfile[];
  deposits: DepositRecord[];
  withdrawals: WithdrawalRecord[];
  transactions: TransactionRecord[];
  tasks: EarnTask[];
  marketTasks: MarketTaskItem[];
  taskClaims: TaskClaimRecord[];
  banners: BannerItem[];
  tutorials: TutorialItem[];
  announcements: AnnouncementItem[];
  earningReports: EarningReport[];
  adminEmails: AdminEmailRecord[];
  adminUidRecords: Array<{ uid: string; email: string }>;
  onGrantAdminEmail: (email: string, displayName?: string) => Promise<void>;
  onRevokeAdminEmail: (record: AdminEmailRecord) => Promise<void>;
  onRefreshFirestore: () => Promise<void>;
  onReviewDeposit: (dep: DepositRecord, decision: 'approved' | 'rejected') => Promise<void>;
  onReviewWithdrawal: (w: WithdrawalRecord, decision: 'approved' | 'rejected') => Promise<void>;
  onLoadPaymentProof: (depositId: string) => Promise<string | null>;
  onUpdateUser: (uid: string, updates: Partial<UserProfile>) => Promise<void>;
  onEditUserBalance: (
    user: UserProfile,
    next: { balanceBdt: number; usdtBalance: number; rewardPoints: number },
    mode: 'set' | 'add' | 'deduct',
    note?: string
  ) => Promise<void>;
  onCreditUserEarning: (user: UserProfile, amountBdt: number, note: string) => Promise<void>;
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onSavePaymentNumber: (item: PaymentNumberItem) => Promise<void>;
  onDeletePaymentNumber: (id: string) => Promise<void>;
  onSaveSupportLink: (item: SupportLinkItem) => Promise<void>;
  onDeleteSupportLink: (id: string) => Promise<void>;
  onReorderSupportLinks: (items: SupportLinkItem[]) => Promise<void>;
  onSeedDefaultSupportLinks: () => Promise<void>;
  onSaveMarketTask: (task: MarketTaskItem, isNew: boolean) => Promise<void>;
  onDeleteMarketTask: (id: string) => Promise<void>;
  onSeedSampleMarketTasks: () => Promise<void>;
  onReviewMarketTaskClaim: (claim: TaskClaimRecord, decision: 'completed' | 'rejected') => Promise<void>;
  onUpdateTotalEarning: (newTotalBdt: number, note: string) => Promise<void>;
  onSavePublicStats: (totalMembers: number) => Promise<void>;
  onSaveTask: (task: EarnTask) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onSaveBanner: (b: BannerItem) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
  onSaveTutorial: (t: TutorialItem) => Promise<void>;
  onDeleteTutorial: (id: string) => Promise<void>;
  onSaveAnnouncement: (a: AnnouncementItem) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onSeedDefaults: () => Promise<void>;
  onLogActivity: (action: string, detail: string) => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  onNavigate: (page: AppPage) => void;
}

export const AdminDashboardPage: React.FC<Props> = ({
  lang,
  onChangeLang,
  adminToken,
  adminUser,
  onAdminSessionUpdated,
  firebaseAdminReady,
  onConnectFirebaseAdmin,
  onAdminLogout,
  settings,
  paymentNumbers,
  supportLinks,
  totalMembers,
  users,
  deposits,
  withdrawals,
  transactions,
  tasks,
  marketTasks,
  taskClaims,
  banners,
  tutorials,
  announcements,
  earningReports,
  adminEmails,
  adminUidRecords,
  onGrantAdminEmail,
  onRevokeAdminEmail,
  onRefreshFirestore,
  onReviewDeposit,
  onReviewWithdrawal,
  onLoadPaymentProof,
  onUpdateUser,
  onEditUserBalance,
  onCreditUserEarning,
  onSaveSettings,
  onSavePaymentNumber,
  onDeletePaymentNumber,
  onSaveSupportLink,
  onDeleteSupportLink,
  onReorderSupportLinks,
  onSeedDefaultSupportLinks,
  onSaveMarketTask,
  onDeleteMarketTask,
  onSeedSampleMarketTasks,
  onReviewMarketTaskClaim,
  onUpdateTotalEarning,
  onSavePublicStats,
  onSaveTask,
  onDeleteTask,
  onSaveBanner,
  onDeleteBanner,
  onSaveTutorial,
  onDeleteTutorial,
  onSaveAnnouncement,
  onDeleteAnnouncement,
  onSeedDefaults,
  onLogActivity,
  onNotify,
  onNavigate,
}) => {
  const t = getTranslator(lang);
  const [tab, setTab] = useState<TabKey>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [depFilter, setDepFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [withFilter, setWithFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [inspectUser, setInspectUser] = useState<UserProfile | null>(null);
  const [editingBalanceUser, setEditingBalanceUser] = useState<UserProfile | null>(null);
  const [balanceMode, setBalanceMode] = useState<'set' | 'add' | 'deduct'>('set');
  const [editBdtInput, setEditBdtInput] = useState('');
  const [editUsdtInput, setEditUsdtInput] = useState('');
  const [editPtsInput, setEditPtsInput] = useState('');
  const [editBalanceNote, setEditBalanceNote] = useState('');
  const [grantEmailInput, setGrantEmailInput] = useState('');
  const [grantNameInput, setGrantNameInput] = useState('');
  const [proofModal, setProofModal] = useState<{
    title: string;
    txRef: string;
    url: string | null;
    loading: boolean;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draftSettings, setDraftSettings] = useState<AppSettings>(settings);
  const [draftMembers, setDraftMembers] = useState<number>(totalMembers);
  const [earningNote, setEarningNote] = useState('');

  // Support Links CRUD state
  const [editingSupId, setEditingSupId] = useState<string | null>(null);
  const [supTitle, setSupTitle] = useState('');
  const [supSubtitle, setSupSubtitle] = useState('');
  const [supUrl, setSupUrl] = useState('');
  const [supIconKey, setSupIconKey] = useState<SupportIconKey>('telegram');
  const [supIconDataUrl, setSupIconDataUrl] = useState('');
  const [supActive, setSupActive] = useState(true);
  const [supUploading, setSupUploading] = useState(false);

  // Payment Numbers CRUD state
  const [editingPayId, setEditingPayId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentProvider>('bkash');
  const [payNumber, setPayNumber] = useState('');
  const [payLabel, setPayLabel] = useState('');
  const [payInstructions, setPayInstructions] = useState('');
  const [payActive, setPayActive] = useState(true);
  const [payMethodFilter, setPayMethodFilter] = useState<'all' | PaymentProvider>('all');

  useEffect(() => {
    setDraftMembers(totalMembers);
  }, [totalMembers]);

  // Admin backend state
  const [adminAccounts, setAdminAccounts] = useState<AdminAccountRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>([]);
  const [newAdminIdInput, setNewAdminIdInput] = useState(adminUser.adminId);
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');

  useEffect(() => {
    setNewAdminIdInput(adminUser.adminId);
  }, [adminUser.adminId]);
  const [newAdmId, setNewAdmId] = useState('');
  const [newAdmName, setNewAdmName] = useState('');
  const [newAdmPass, setNewAdmPass] = useState('');

  // Content & Task forms
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPts, setTaskPts] = useState('100');
  const [taskChances, setTaskChances] = useState('1');
  const [banTitle, setBanTitle] = useState('');
  const [banDesc, setBanDesc] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');

  // Fixed 3-Slot Tutorial Video Manager
  type SlotDraft = {
    title: string;
    videoUrl: string;
    thumbnailUrl: string;
    active: boolean;
    exists: boolean;
  };
  const [slotDrafts, setSlotDrafts] = useState<Record<number, SlotDraft>>({
    1: { title: '', videoUrl: '', thumbnailUrl: '', active: true, exists: false },
    2: { title: '', videoUrl: '', thumbnailUrl: '', active: true, exists: false },
    3: { title: '', videoUrl: '', thumbnailUrl: '', active: true, exists: false },
  });

  useEffect(() => {
    const next: Record<number, SlotDraft> = {
      1: { title: '', videoUrl: '', thumbnailUrl: '', active: true, exists: false },
      2: { title: '', videoUrl: '', thumbnailUrl: '', active: true, exists: false },
      3: { title: '', videoUrl: '', thumbnailUrl: '', active: true, exists: false },
    };
    [1, 2, 3].forEach((slotNum) => {
      const slotId = `tut_slot_${slotNum}`;
      const match = tutorials.find((item) => item.id === slotId || item.slot === slotNum);
      if (match) {
        next[slotNum] = {
          title: match.title || '',
          videoUrl: match.videoUrl || '',
          thumbnailUrl: match.thumbnailUrl || '',
          active: match.active !== false,
          exists: true,
        };
      }
    });
    setSlotDrafts(next);
  }, [tutorials]);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const loadBackendAdminData = async (overrideToken?: string) => {
    const activeToken = overrideToken || adminToken;
    const headers = { Authorization: `Bearer ${activeToken}` };
    try {
      const [accRes, logRes] = await Promise.all([
        fetch('/api/admin/accounts', { headers }),
        fetch('/api/admin/logs', { headers }),
      ]);
      if (accRes.ok) {
        const d = await accRes.json();
        setAdminAccounts(d.accounts || []);
      }
      if (logRes.ok) {
        const d = await logRes.json();
        setActivityLogs(d.logs || []);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (tab === 'settings' || tab === 'overview') {
      loadBackendAdminData();
    }
  }, [tab, adminToken]);

  // Derived Overview Metrics
  const approvedDeposits = deposits.filter((d) => d.status === 'approved');
  const approvedWithdrawals = withdrawals.filter((w) => w.status === 'approved');
  const totalDepositBdt = approvedDeposits.reduce((s, d) => s + d.amountBdt, 0);
  const totalWithdrawalBdt = approvedWithdrawals.reduce((s, w) => s + w.amountBdt, 0);
  const totalUsdtPurchased = approvedDeposits
    .filter((d) => !d.id.startsWith('dep_adm_') && d.senderNumber !== 'Admin Panel')
    .reduce((s, d) => s + d.amountUsdt, 0);
  const totalUsdtSold = approvedWithdrawals
    .filter((w) => !w.id.startsWith('wd_adm_') && w.receiveNumber !== 'Admin Panel')
    .reduce((s, w) => s + w.amountUsdt, 0);
  const spreadRate = Math.max(0, settings.buyRateBdt - settings.sellRateBdt);
  const estimatedEarningsBdt = Number((Math.min(totalUsdtPurchased, totalUsdtSold) * spreadRate).toFixed(2));

  const pendingDepCount = deposits.filter((d) => d.status === 'pending').length;
  const pendingWithCount = withdrawals.filter((w) => w.status === 'pending').length;

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.referralCode.toLowerCase().includes(q)
    );
  });

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedId = newAdminIdInput.trim().toLowerCase();
    const changingId = cleanedId !== adminUser.adminId.toLowerCase();
    const changingPass = newPass.length > 0 || confirmNewPass.length > 0;

    if (!currPass) {
      onNotify(
        lang === 'bn' ? 'বর্তমান পাসওয়ার্ড দিন।' : 'Please enter your current password.',
        'error'
      );
      return;
    }
    if (!changingId && !changingPass) {
      onNotify(
        lang === 'bn'
          ? 'নতুন অ্যাডমিন আইডি অথবা নতুন পাসওয়ার্ড লিখুন।'
          : 'Enter a new Admin ID or a new password to update.',
        'error'
      );
      return;
    }
    if (changingId && !/^[a-z0-9._@+-]{3,64}$/.test(cleanedId)) {
      onNotify(
        lang === 'bn'
          ? 'অ্যাডমিন আইডি ৩–৬৪ অক্ষরের হতে হবে (ইংরেজি অক্ষর, সংখ্যা, @, ., _, +, -)।'
          : 'Admin ID must be 3–64 characters (letters, numbers, @, ., _, +, -).',
        'error'
      );
      return;
    }
    if (changingPass) {
      if (newPass.length < 6) {
        onNotify(
          lang === 'bn'
            ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
            : 'New password must be at least 6 characters.',
          'error'
        );
        return;
      }
      if (newPass !== confirmNewPass) {
        onNotify(
          lang === 'bn'
            ? 'নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মিলছে না।'
            : 'New password and confirm password do not match.',
          'error'
        );
        return;
      }
    }

    setBusyId('pw');
    try {
      const res = await fetch('/api/admin/update-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          currentPassword: currPass,
          newAdminId: cleanedId,
          newPassword: newPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data?.error || 'Could not update credentials.', 'error');
        return;
      }
      if (data?.token && data?.admin && onAdminSessionUpdated) {
        onAdminSessionUpdated(data.token, data.admin);
      }
      setCurrPass('');
      setNewPass('');
      setConfirmNewPass('');
      onNotify(
        lang === 'bn'
          ? 'অ্যাডমিন আইডি ও পাসওয়ার্ড সফলভাবে আপডেট হয়েছে।'
          : 'Admin ID & password updated successfully.',
        'success'
      );
      await loadBackendAdminData(data?.token);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddAdminAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('add-adm');
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          adminId: newAdmId.trim(),
          displayName: newAdmName.trim(),
          password: newAdmPass,
          role: 'admin',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data?.error || 'Failed to add admin.', 'error');
        return;
      }
      setNewAdmId('');
      setNewAdmName('');
      setNewAdmPass('');
      onNotify('New admin account added.', 'success');
      await loadBackendAdminData();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAdminAccount = async (id: string) => {
    const res = await fetch(`/api/admin/accounts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data?.error || 'Cannot delete admin account.', 'error');
      return;
    }
    onNotify('Admin account removed.', 'info');
    await loadBackendAdminData();
  };

  const navItems: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'overview', label: t('adminTabOverview'), icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { key: 'users', label: t('adminTabUsers'), icon: <Users className="h-4.5 w-4.5" /> },
    { key: 'deposits', label: t('adminTabDeposits'), icon: <ArrowDownLeft className="h-4.5 w-4.5" />, badge: pendingDepCount },
    { key: 'withdrawals', label: t('adminTabWithdrawals'), icon: <ArrowUpRight className="h-4.5 w-4.5" />, badge: pendingWithCount },
    { key: 'payments', label: t('adminTabPayments'), icon: <CreditCard className="h-4.5 w-4.5" /> },
    { key: 'usdt', label: t('adminTabUsdt'), icon: <Coins className="h-4.5 w-4.5" /> },
    { key: 'earning', label: t('adminTabEarning'), icon: <Sparkles className="h-4.5 w-4.5" /> },
    {
      key: 'tasks',
      label: t('adminTabTasks'),
      icon: <Briefcase className="h-4.5 w-4.5" />,
      badge: taskClaims.filter((c) => c.status === 'pending').length,
    },
    { key: 'website', label: t('adminTabWebsite'), icon: <Globe className="h-4.5 w-4.5" /> },
    { key: 'support', label: t('adminTabSupport'), icon: <Headphones className="h-4.5 w-4.5" /> },
    { key: 'settings', label: t('adminTabSettings'), icon: <Settings className="h-4.5 w-4.5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F1F6F3] text-[#0E2419] flex flex-col lg:flex-row">
      {/* Separate Executive Admin Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 bg-[#042318] text-white lg:sticky lg:top-0 lg:h-screen flex flex-col">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-emerald-900/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-1">
              <FirstPayLogoMark className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold truncate">{t('adminPortalTitle')}</p>
              <p className="text-[10px] text-emerald-300 truncate">{adminUser.adminId}</p>
            </div>
          </div>
          <button
            onClick={onAdminLogout}
            className="lg:hidden inline-flex items-center gap-1 rounded-lg bg-emerald-900 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto px-3 py-3 flex-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                tab === item.key
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.badge && item.badge > 0 ? (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-950">
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="hidden lg:block p-4 border-t border-emerald-900/80 space-y-2">
          <button
            onClick={() => onNavigate('home')}
            className="w-full rounded-xl bg-emerald-900/70 px-3 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-800"
          >
            {t('adminBackToSite')}
          </button>
          <button
            onClick={onAdminLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500/15 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-500/25"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t('navLogout')}
          </button>
        </div>
      </aside>

      {/* Admin Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-white border-b border-emerald-100 px-4 sm:px-6 py-3.5">
          <div>
            <h1 className="font-display text-lg font-extrabold text-[#064E3B]">
              {navItems.find((n) => n.key === tab)?.label}
            </h1>
            <p className="text-[11px] text-slate-500">
              {adminUser.displayName} · {adminUser.role}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle lang={lang} onChange={onChangeLang} />
            {firebaseAdminReady && (
              <>
                <button
                  onClick={onSeedDefaults}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('syncCatalog')}
                </button>
                <button
                  onClick={onRefreshFirestore}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-[#0E2419] hover:bg-slate-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t('refresh')}
                </button>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {/* Firebase Admin DB Link Gate (preserves strict Firestore rules) */}
          {!firebaseAdminReady && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-display text-sm font-bold text-amber-950">
                    {t('adminFirebaseGateTitle')}
                  </p>
                  <p className="text-xs text-amber-900/90 mt-0.5">{t('adminFirebaseGateDesc')}</p>
                </div>
              </div>
              <button
                onClick={onConnectFirebaseAdmin}
                className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                {t('continueGoogle')}
              </button>
            </div>
          )}

          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: t('kpiTotalUsers'), value: users.length.toLocaleString(), tone: 'text-[#0E2419]' },
                  { label: t('kpiTotalDeposits'), value: `৳${totalDepositBdt.toLocaleString('en-BD')}`, tone: 'text-emerald-700' },
                  { label: t('kpiTotalWithdrawals'), value: `৳${totalWithdrawalBdt.toLocaleString('en-BD')}`, tone: 'text-blue-700' },
                  { label: t('kpiUsdtPurchased'), value: `${totalUsdtPurchased.toFixed(2)} USDT`, tone: 'text-emerald-700' },
                  { label: t('kpiUsdtSold'), value: `${totalUsdtSold.toFixed(2)} USDT`, tone: 'text-amber-700' },
                  { label: t('kpiPlatformEarnings'), value: `৳${estimatedEarningsBdt.toLocaleString('en-BD')}`, tone: 'text-[#064E3B]' },
                ].map((card) => (
                  <div key={card.label} className="fp-surface-card p-5">
                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                    <p className={`mt-2 font-display text-2xl sm:text-3xl font-extrabold tabular-nums ${card.tone}`}>
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Homepage Live Activity Stats & Total Earning Manager */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusyId('home-stats');
                  try {
                    const cleanEarning = Math.max(0, Number(draftSettings.totalEarningBdt) || 0);
                    const cleanMembers = Math.max(0, Math.round(Number(draftMembers) || 0));
                    await onUpdateTotalEarning(cleanEarning, earningNote.trim());
                    if (cleanMembers !== totalMembers) {
                      await onSavePublicStats(cleanMembers);
                    }
                    await onLogActivity(
                      'total_earning_updated',
                      `Members ${cleanMembers}, Total Earning ৳${cleanEarning}${earningNote.trim() ? ` (${earningNote.trim()})` : ''}`
                    );
                    setEarningNote('');
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="fp-surface-card p-5 space-y-4 border border-emerald-100"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#064E3B]">
                      {t('platformStatsTitle')}
                    </h2>
                    <p className="text-xs text-slate-500">{t('platformStatsSub')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setBusyId('sync-members');
                      try {
                        setDraftMembers(users.length);
                        await onSavePublicStats(users.length);
                        await onLogActivity('members_synced', `Synced real count: ${users.length}`);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    disabled={busyId === 'sync-members' || !firebaseAdminReady}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {busyId === 'sync-members' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    {t('syncMembersBtn')} ({users.length})
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('totalMembersLabel')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={draftMembers}
                      onChange={(e) => setDraftMembers(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('totalEarningInputLabel')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draftSettings.totalEarningBdt ?? 0}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, totalEarningBdt: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('updateNotePlaceholder')}
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={earningNote}
                      onChange={(e) => setEarningNote(e.target.value)}
                      placeholder={t('updateNotePlaceholder')}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'home-stats' || !firebaseAdminReady}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busyId === 'home-stats' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t('saveStatsBtn')}
                </button>
              </form>

              {/* Daily Earning Update Reports */}
              <div className="fp-surface-card p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4.5 w-4.5 text-emerald-600" />
                  <h2 className="font-display text-base font-bold text-[#064E3B]">
                    {t('earningReportsTitle')}
                  </h2>
                </div>
                {earningReports.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">{t('noRecords')}</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {earningReports.map((rep) => {
                      const positive = rep.deltaBdt >= 0;
                      return (
                        <div
                          key={rep.id}
                          className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#0E2419] tabular-nums">
                              {rep.dateKey} · ৳{rep.previousTotalBdt.toLocaleString('en-BD')} → ৳
                              {rep.newTotalBdt.toLocaleString('en-BD')}
                            </p>
                            <p className="text-slate-500 truncate">
                              {rep.updatedBy}
                              {rep.note ? ` · ${rep.note}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                                positive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {positive ? '+' : ''}৳{rep.deltaBdt.toLocaleString('en-BD')}
                            </span>
                            <span className="text-slate-400 tabular-nums">
                              {formatTimestamp(rep.createdAt)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="fp-surface-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <BarChart3 className="h-4.5 w-4.5 text-emerald-600" />
                  <h2 className="font-display text-base font-bold text-[#0E2419]">
                    Recent Activity Logs
                  </h2>
                </div>
                {activityLogs.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">{t('noRecords')}</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {activityLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <span className="font-bold text-[#0E2419]">{log.action}</span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className="text-slate-600">{log.detail}</span>
                        </div>
                        <span className="text-slate-400 shrink-0 tabular-nums">
                          {formatTimestamp(log.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. USER MANAGEMENT */}
          {tab === 'users' && (
            <div className="fp-surface-card p-5 space-y-4">
              <div className="relative max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('searchUsers')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              {filteredUsers.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">{t('noRecords')}</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <div
                      key={u.uid}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-[#0E2419]">
                          {u.displayName}{' '}
                          <span className="text-xs font-medium text-emerald-700">· {u.referralCode}</span>
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {u.email} · {t(u.status)}
                        </p>
                        <p className="text-xs font-semibold text-slate-700 tabular-nums mt-0.5">
                          ৳{u.balanceBdt.toLocaleString('en-BD')} · {u.usdtBalance.toFixed(2)} USDT ·{' '}
                          {u.rewardPoints} PTS
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBalanceUser(u);
                            setBalanceMode('set');
                            setEditBdtInput(String(u.balanceBdt ?? 0));
                            setEditUsdtInput(String(u.usdtBalance ?? 0));
                            setEditPtsInput(String(u.rewardPoints ?? 0));
                            setEditBalanceNote('');
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          {lang === 'bn' ? 'ব্যালেন্স এডিট' : 'Edit Balance'}
                        </button>
                        <button
                          onClick={() => setInspectUser(u)}
                          className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                        >
                          {t('navHistory')}
                        </button>
                        <button
                          onClick={async () => {
                            setBusyId(u.uid);
                            try {
                              await onCreditUserEarning(u, 100, 'Admin verified earning');
                              await onLogActivity('earning_credit', `Credited +৳100 earning to ${u.email}`);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          disabled={busyId === u.uid}
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          {t('creditEarningBtn')}
                        </button>
                        <button
                          onClick={async () => {
                            setBusyId(u.uid);
                            try {
                              await onUpdateUser(u.uid, {
                                balanceBdt: Number((u.balanceBdt + settings.buyRateBdt * 10).toFixed(2)),
                                usdtBalance: Number((u.usdtBalance + 10).toFixed(2)),
                              });
                              await onLogActivity('demo_credit', `Credited +10 USDT to ${u.email}`);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          disabled={busyId === u.uid}
                          className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          +10 USDT
                        </button>
                        <button
                          onClick={async () => {
                            setBusyId(u.uid);
                            try {
                              await onUpdateUser(u.uid, {
                                rewardPoints: u.rewardPoints + 100,
                              });
                              await onLogActivity('points_credit', `Added +100 PTS to ${u.email}`);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          disabled={busyId === u.uid}
                          className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
                        >
                          +100 PTS
                        </button>
                        <button
                          onClick={async () => {
                            setBusyId(u.uid);
                            const nextStatus = u.status === 'active' ? 'suspended' : 'active';
                            try {
                              await onUpdateUser(u.uid, { status: nextStatus });
                              await onLogActivity('user_status', `Set ${u.email} to ${nextStatus}`);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          disabled={busyId === u.uid}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                            u.status === 'active'
                              ? 'bg-red-50 text-red-700 hover:bg-red-100'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {u.status === 'active' ? t('block') : t('unblock')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. DEPOSIT MANAGEMENT */}
          {tab === 'deposits' && (
            <div className="space-y-5">
              {/* Admin Deposit & Payment Number Settings */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusyId('dep-settings');
                  try {
                    const cleanSettings: AppSettings = {
                      ...draftSettings,
                      merchantBkash: draftSettings.merchantBkash.trim(),
                      merchantNagad: draftSettings.merchantNagad.trim(),
                      minDepositBdt: Math.max(1, Number(draftSettings.minDepositBdt ?? 100) || 100),
                      depositInstructions: (draftSettings.depositInstructions || '').trim().slice(0, 600),
                    };
                    await onSaveSettings(cleanSettings);
                    await onLogActivity(
                      'deposit_settings_updated',
                      `bKash ${cleanSettings.merchantBkash}, Nagad ${cleanSettings.merchantNagad}, Min ৳${cleanSettings.minDepositBdt}`
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="fp-surface-card p-5 space-y-4 border border-emerald-100"
              >
                <div>
                  <h2 className="font-display text-base font-bold text-[#064E3B]">
                    {t('depositSettingsTitle')}
                  </h2>
                  <p className="text-xs text-slate-500">{t('buyPageSub')}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                      <PaymentProviderLogo provider="bkash" size="xs" />
                      <span>{t('bkashPaymentNumberLabel')}</span>
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={draftSettings.merchantBkash}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, merchantBkash: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                      <PaymentProviderLogo provider="nagad" size="xs" />
                      <span>{t('nagadPaymentNumberLabel')}</span>
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={draftSettings.merchantNagad}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, merchantNagad: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('minDepositLabel')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={draftSettings.minDepositBdt ?? 100}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, minDepositBdt: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('depositInstructionsLabel')}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={draftSettings.depositInstructions || ''}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, depositInstructions: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'dep-settings' || !firebaseAdminReady}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busyId === 'dep-settings' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t('savePaymentSettingsBtn')}
                </button>
              </form>

              {/* Deposit Requests */}
              {(() => {
                const filteredDeposits =
                  depFilter === 'all' ? deposits : deposits.filter((d) => d.status === depFilter);
                const counts = {
                  all: deposits.length,
                  pending: deposits.filter((d) => d.status === 'pending').length,
                  approved: deposits.filter((d) => d.status === 'approved').length,
                  rejected: deposits.filter((d) => d.status === 'rejected').length,
                };
                return (
                  <div className="fp-surface-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <h2 className="font-display text-base font-bold text-[#0E2419]">
                        {t('adminTabDeposits')} ({filteredDeposits.length})
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setDepFilter(st)}
                            className={`rounded-xl px-3 py-1.5 text-[11px] font-bold capitalize transition-colors ${
                              depFilter === st
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {st === 'all' ? t('allMethodsLabel') : t(st)} ({counts[st]})
                          </button>
                        ))}
                      </div>
                    </div>
                    {filteredDeposits.length === 0 ? (
                      <p className="py-10 text-center text-sm text-slate-500">{t('noRecords')}</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {filteredDeposits.map((dep) => (
                          <div
                            key={dep.id}
                            className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-display text-base font-extrabold text-[#064E3B] tabular-nums">
                                  +৳{dep.amountBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })} BDT
                                </p>
                                {dep.id.startsWith('dep_adm_') || dep.senderNumber === 'Admin Panel' ? (
                                  <span className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                    BDT
                                  </span>
                                ) : dep.method === 'bkash' || dep.method === 'nagad' ? (
                                  <PaymentProviderBadge provider={dep.method} />
                                ) : (
                                  <span className="rounded-lg bg-[#009990] px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                    USDT-BSC
                                  </span>
                                )}
                                <span
                                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold capitalize ${
                                    dep.status === 'approved'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : dep.status === 'rejected'
                                        ? 'bg-red-50 text-red-700'
                                        : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {t(dep.status)}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-slate-600">
                                <p className="truncate">
                                  <span className="font-bold text-slate-700">{dep.userName}</span>{' '}
                                  <span className="text-slate-400">({dep.userEmail})</span>
                                </p>
                                <p className="font-mono text-[11px] truncate">
                                  <span className="font-sans font-bold text-slate-700">
                                    {t('userIdLabel')}:
                                  </span>{' '}
                                  {dep.userId}
                                </p>
                                <p className="font-mono">
                                  <span className="font-sans font-bold text-slate-700">
                                    {t('senderNumberLabel')}:
                                  </span>{' '}
                                  {dep.senderNumber}
                                </p>
                                <p className="font-mono">
                                  <span className="font-sans font-bold text-slate-700">
                                    {t('receiverNumberLabel')}:
                                  </span>{' '}
                                  {dep.receiverNumber ||
                                    (dep.method === 'bkash'
                                      ? settings.merchantBkash
                                      : dep.method === 'usdt'
                                        ? settings.usdtBscAddress || ''
                                        : settings.merchantNagad)}
                                </p>
                                <p className="font-mono">
                                  <span className="font-sans font-bold text-slate-700">TrxID:</span>{' '}
                                  <span className="font-bold text-[#0E2419]">{dep.txRef}</span>
                                </p>
                                <p className="text-slate-500">{formatTimestamp(dep.createdAt)}</p>
                              </div>
                              {dep.note && (
                                <p className="rounded-lg bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 inline-block">
                                  {dep.note}
                                </p>
                              )}
                              {(dep.hasProof || (dep.screenshotUrl && isSafeHttpUrl(dep.screenshotUrl))) && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (dep.hasProof) {
                                      setProofModal({
                                        title: `${dep.userName} · ৳${dep.amountBdt.toLocaleString('en-BD')}`,
                                        txRef: dep.txRef,
                                        url: null,
                                        loading: true,
                                      });
                                      const dataUrl = await onLoadPaymentProof(dep.id);
                                      setProofModal({
                                        title: `${dep.userName} · ৳${dep.amountBdt.toLocaleString('en-BD')}`,
                                        txRef: dep.txRef,
                                        url: dataUrl,
                                        loading: false,
                                      });
                                    } else if (dep.screenshotUrl && isSafeHttpUrl(dep.screenshotUrl)) {
                                      setProofModal({
                                        title: `${dep.userName} · ৳${dep.amountBdt.toLocaleString('en-BD')}`,
                                        txRef: dep.txRef,
                                        url: dep.screenshotUrl,
                                        loading: false,
                                      });
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 mt-1"
                                >
                                  <ImageIcon className="h-3.5 w-3.5" />
                                  {t('viewScreenshotBtn')}
                                </button>
                              )}
                            </div>
                            {dep.status === 'pending' && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  onClick={async () => {
                                    setBusyId(dep.id);
                                    try {
                                      await onReviewDeposit(dep, 'approved');
                                      await onLogActivity(
                                        'deposit_approved',
                                        `Approved ৳${dep.amountBdt} (${dep.txRef})`
                                      );
                                    } finally {
                                      setBusyId(null);
                                    }
                                  }}
                                  disabled={busyId === dep.id}
                                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  {t('approve')}
                                </button>
                                <button
                                  onClick={async () => {
                                    setBusyId(dep.id);
                                    try {
                                      await onReviewDeposit(dep, 'rejected');
                                      await onLogActivity('deposit_rejected', `Rejected ${dep.id}`);
                                    } finally {
                                      setBusyId(null);
                                    }
                                  }}
                                  disabled={busyId === dep.id}
                                  className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  {t('reject')}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Complete Transaction Audit History */}
              <div className="fp-surface-card p-5 space-y-2">
                <h2 className="font-display text-base font-bold text-[#0E2419]">
                  {t('auditHistoryTitle')}
                </h2>
                {transactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">{t('noRecords')}</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {transactions.slice(0, 40).map((tx) => (
                      <div
                        key={tx.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#0E2419] truncate flex items-center gap-1.5">
                            <span className="uppercase">{tx.type}</span>
                            <span className="text-slate-300">·</span>
                            <span className="truncate">{tx.userName}</span>
                            <span className="text-slate-300">·</span>
                            {tx.method === 'bkash' || tx.method === 'nagad' ? (
                              <span className="inline-flex items-center gap-1 uppercase text-slate-600 shrink-0">
                                <PaymentProviderLogo provider={tx.method} size="xs" />
                                {tx.method}
                              </span>
                            ) : (
                              <span className="uppercase text-slate-500 shrink-0">{tx.method}</span>
                            )}
                          </div>
                          <p className="text-slate-500 font-mono truncate">
                            {tx.txRef ? `TrxID: ${tx.txRef} · ` : `${tx.accountNumber} · `}
                            {formatTimestamp(tx.createdAt)}
                          </p>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <p className="font-bold text-[#0E2419]">
                            ৳{tx.amountBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                          </p>
                          <p className="capitalize font-bold text-emerald-700">{t(tx.status)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. WITHDRAWAL MANAGEMENT */}
          {tab === 'withdrawals' && (
            <div className="space-y-5">
              {/* Admin Withdrawal Settings */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusyId('with-settings');
                  try {
                    const cleanSettings: AppSettings = {
                      ...draftSettings,
                      minWithdrawBdt: Math.max(1, Number(draftSettings.minWithdrawBdt ?? 100) || 100),
                    };
                    await onSaveSettings(cleanSettings);
                    await onLogActivity(
                      'withdrawal_settings_updated',
                      `Min Withdraw ৳${cleanSettings.minWithdrawBdt}`
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="fp-surface-card p-5 space-y-4 border border-emerald-100"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#064E3B]">
                      {t('withdrawSettingsTitle')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      bKash: {paymentNumbers.filter((n) => n.method === 'bkash' && n.active).length} active · Nagad:{' '}
                      {paymentNumbers.filter((n) => n.method === 'nagad' && n.active).length} active
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('payments')}
                    className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                  >
                    {t('adminTabPayments')}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="max-w-xs w-full">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('minWithdrawLabel')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={draftSettings.minWithdrawBdt ?? 100}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, minWithdrawBdt: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busyId === 'with-settings' || !firebaseAdminReady}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busyId === 'with-settings' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {t('savePaymentSettingsBtn')}
                  </button>
                </div>
              </form>

              {/* Withdrawal Requests */}
              {(() => {
                const filteredWithdrawals =
                  withFilter === 'all' ? withdrawals : withdrawals.filter((w) => w.status === withFilter);
                const counts = {
                  all: withdrawals.length,
                  pending: withdrawals.filter((w) => w.status === 'pending').length,
                  approved: withdrawals.filter((w) => w.status === 'approved').length,
                  rejected: withdrawals.filter((w) => w.status === 'rejected').length,
                };
                return (
                  <div className="fp-surface-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <h2 className="font-display text-base font-bold text-[#0E2419]">
                        {t('adminTabWithdrawals')} ({filteredWithdrawals.length})
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setWithFilter(st)}
                            className={`rounded-xl px-3 py-1.5 text-[11px] font-bold capitalize transition-colors ${
                              withFilter === st
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {st === 'all' ? t('allMethodsLabel') : t(st)} ({counts[st]})
                          </button>
                        ))}
                      </div>
                    </div>
                    {filteredWithdrawals.length === 0 ? (
                      <p className="py-10 text-center text-sm text-slate-500">{t('noRecords')}</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {filteredWithdrawals.map((w) => (
                          <div
                            key={w.id}
                            className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-display text-base font-extrabold text-[#0E2419] tabular-nums">
                                  -৳{w.amountBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })} BDT
                                </p>
                                {w.id.startsWith('wd_adm_') || w.receiveNumber === 'Admin Panel' ? (
                                  <span className="rounded-lg bg-amber-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                    BDT
                                  </span>
                                ) : (
                                  <PaymentProviderBadge provider={w.method} />
                                )}
                                <span
                                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold capitalize ${
                                    w.status === 'approved'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : w.status === 'rejected'
                                        ? 'bg-red-50 text-red-700'
                                        : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {t(w.status)}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-slate-600">
                                <p className="truncate">
                                  <span className="font-bold text-slate-700">{w.userName}</span>{' '}
                                  <span className="text-slate-400">({w.userEmail})</span>
                                </p>
                                <p className="font-mono text-[11px] truncate">
                                  <span className="font-sans font-bold text-slate-700">
                                    {t('userIdLabel')}:
                                  </span>{' '}
                                  {w.userId}
                                </p>
                                <p className="font-mono">
                                  <span className="font-sans font-bold text-slate-700">
                                    {t('personalWalletLabel')}:
                                  </span>{' '}
                                  <span className="font-bold text-[#0E2419]">{w.receiveNumber}</span>
                                </p>
                                <p className="text-slate-500">{formatTimestamp(w.createdAt)}</p>
                              </div>
                              {w.note && (
                                <p className="rounded-lg bg-amber-50 border border-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 inline-block">
                                  {w.note}
                                </p>
                              )}
                            </div>
                            {w.status === 'pending' && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  onClick={async () => {
                                    setBusyId(w.id);
                                    try {
                                      await onReviewWithdrawal(w, 'approved');
                                      await onLogActivity(
                                        'withdrawal_approved',
                                        `Approved ৳${w.amountBdt} (${w.id})`
                                      );
                                    } finally {
                                      setBusyId(null);
                                    }
                                  }}
                                  disabled={busyId === w.id}
                                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  {t('approve')}
                                </button>
                                <button
                                  onClick={async () => {
                                    setBusyId(w.id);
                                    try {
                                      await onReviewWithdrawal(w, 'rejected');
                                      await onLogActivity('withdrawal_rejected', `Rejected ${w.id}`);
                                    } finally {
                                      setBusyId(null);
                                    }
                                  }}
                                  disabled={busyId === w.id}
                                  className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  {t('reject')}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Complete Transaction Audit History */}
              <div className="fp-surface-card p-5 space-y-2">
                <h2 className="font-display text-base font-bold text-[#0E2419]">
                  {t('auditHistoryTitle')}
                </h2>
                {transactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">{t('noRecords')}</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {transactions.slice(0, 40).map((tx) => (
                      <div
                        key={tx.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#0E2419] truncate flex items-center gap-1.5">
                            <span className="uppercase">{tx.type}</span>
                            <span className="text-slate-300">·</span>
                            <span className="truncate">{tx.userName}</span>
                            <span className="text-slate-300">·</span>
                            {tx.method === 'bkash' || tx.method === 'nagad' ? (
                              <span className="inline-flex items-center gap-1 uppercase text-slate-600 shrink-0">
                                <PaymentProviderLogo provider={tx.method} size="xs" />
                                {tx.method}
                              </span>
                            ) : (
                              <span className="uppercase text-slate-500 shrink-0">{tx.method}</span>
                            )}
                          </div>
                          <p className="text-slate-500 font-mono truncate">
                            {tx.txRef ? `TrxID: ${tx.txRef} · ` : `${tx.accountNumber} · `}
                            {formatTimestamp(tx.createdAt)}
                          </p>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <p className="font-bold text-[#0E2419]">
                            ৳{tx.amountBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                          </p>
                          <p className="capitalize font-bold text-emerald-700">{t(tx.status)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4B. PAYMENT SETTINGS & ADMIN-CONTROLLED PAYMENT NUMBERS */}
          {tab === 'payments' && (
            <div className="space-y-5">
              {/* Method Availability & Limits */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusyId('pay-global');
                  try {
                    const cleanSettings: AppSettings = {
                      ...draftSettings,
                      buyComingSoon: draftSettings.buyComingSoon !== false,
                      buyBonusPct: Math.max(0, Math.min(100, Number(draftSettings.buyBonusPct ?? 4))),
                      minBuyBdt: Math.max(1, Number(draftSettings.minBuyBdt ?? 700) || 700),
                      maxBuyBdt: Math.max(1, Number(draftSettings.maxBuyBdt ?? 999999) || 999999),
                      usdtBscAddress: (draftSettings.usdtBscAddress || '').trim().slice(0, 120),
                      bkashEnabled: draftSettings.bkashEnabled !== false,
                      nagadEnabled: draftSettings.nagadEnabled !== false,
                      upayEnabled: draftSettings.upayEnabled !== false,
                      merchantBkash: draftSettings.merchantBkash.trim(),
                      merchantNagad: draftSettings.merchantNagad.trim(),
                      merchantUpay: (draftSettings.merchantUpay || '').trim().slice(0, 24),
                      minDepositBdt: Math.max(1, Number(draftSettings.minDepositBdt ?? 100) || 100),
                      minWithdrawBdt: Math.max(1, Number(draftSettings.minWithdrawBdt ?? 100) || 100),
                      depositInstructions: (draftSettings.depositInstructions || '').trim().slice(0, 600),
                    };
                    await onSaveSettings(cleanSettings);
                    await onLogActivity(
                      'payment_settings_updated',
                      `BuyComingSoon:${cleanSettings.buyComingSoon ? 'ON' : 'OFF'}, bKash:${cleanSettings.bkashEnabled ? 'ON' : 'OFF'}, Nagad:${cleanSettings.nagadEnabled ? 'ON' : 'OFF'}, Upay:${cleanSettings.upayEnabled ? 'ON' : 'OFF'}`
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="fp-surface-card p-5 space-y-4 border border-emerald-100"
              >
                <div>
                  <h2 className="font-display text-base font-bold text-[#064E3B]">
                    {t('adminTabPayments')}
                  </h2>
                  <p className="text-xs text-slate-500">{t('buyPageSub')}</p>
                </div>

                {/* Buy Page Coming Soon Lock Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setDraftSettings((p) => ({
                      ...p,
                      buyComingSoon: p.buyComingSoon === false,
                    }))
                  }
                  className={`w-full flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all ${
                    draftSettings.buyComingSoon !== false
                      ? 'border-amber-400 bg-amber-50/70'
                      : 'border-emerald-500 bg-emerald-50/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        draftSettings.buyComingSoon !== false
                          ? 'bg-amber-500 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      <Lock className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-extrabold text-[#0E2419]">
                        {t('buyComingSoonToggleLabel')}
                      </p>
                      <p
                        className={`text-xs font-bold ${
                          draftSettings.buyComingSoon !== false
                            ? 'text-amber-800'
                            : 'text-emerald-800'
                        }`}
                      >
                        {draftSettings.buyComingSoon !== false
                          ? t('buyComingSoonOnLabel')
                          : t('buyComingSoonOffLabel')}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      draftSettings.buyComingSoon !== false
                        ? 'bg-amber-500 justify-end'
                        : 'bg-emerald-600 justify-start'
                    }`}
                  >
                    <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
                  </span>
                </button>

                {/* Method ON/OFF toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftSettings((p) => ({
                        ...p,
                        bkashEnabled: p.bkashEnabled === false,
                      }))
                    }
                    className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                      draftSettings.bkashEnabled !== false
                        ? 'border-[#E2136E] bg-pink-50/60'
                        : 'border-slate-200 bg-slate-50 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PaymentProviderLogo provider="bkash" size="sm" />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-extrabold text-[#E2136E]">
                          {t('bkashToggleLabel')}
                        </p>
                        <p className="text-[11px] font-bold text-slate-600">
                          {draftSettings.bkashEnabled !== false
                            ? t('methodEnabledLabel')
                            : t('methodDisabledLabel')}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                        draftSettings.bkashEnabled !== false ? 'bg-[#E2136E] justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDraftSettings((p) => ({
                        ...p,
                        nagadEnabled: p.nagadEnabled === false,
                      }))
                    }
                    className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                      draftSettings.nagadEnabled !== false
                        ? 'border-[#F7941D] bg-orange-50/60'
                        : 'border-slate-200 bg-slate-50 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PaymentProviderLogo provider="nagad" size="sm" />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-extrabold text-[#D97706]">
                          {t('nagadToggleLabel')}
                        </p>
                        <p className="text-[11px] font-bold text-slate-600">
                          {draftSettings.nagadEnabled !== false
                            ? t('methodEnabledLabel')
                            : t('methodDisabledLabel')}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                        draftSettings.nagadEnabled !== false ? 'bg-[#F7941D] justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDraftSettings((p) => ({
                        ...p,
                        upayEnabled: p.upayEnabled === false,
                      }))
                    }
                    className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                      draftSettings.upayEnabled !== false
                        ? 'border-[#005BAA] bg-sky-50/70'
                        : 'border-slate-200 bg-slate-50 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PaymentProviderLogo provider="upay" size="sm" />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-extrabold text-[#005BAA]">
                          {t('upayToggleLabel')}
                        </p>
                        <p className="text-[11px] font-bold text-slate-600">
                          {draftSettings.upayEnabled !== false
                            ? t('methodEnabledLabel')
                            : t('methodDisabledLabel')}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                        draftSettings.upayEnabled !== false ? 'bg-[#005BAA] justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>
                </div>

                {/* Thresholds & Fallback numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('minDepositLabel')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={draftSettings.minDepositBdt ?? 100}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, minDepositBdt: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('minWithdrawLabel')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={draftSettings.minWithdrawBdt ?? 100}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, minWithdrawBdt: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                      <PaymentProviderLogo provider="bkash" size="xs" />
                      <span>{t('bkashPaymentNumberLabel')}</span>
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={draftSettings.merchantBkash}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, merchantBkash: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                      <PaymentProviderLogo provider="nagad" size="xs" />
                      <span>{t('nagadPaymentNumberLabel')}</span>
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={draftSettings.merchantNagad}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, merchantNagad: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                      <PaymentProviderLogo provider="upay" size="xs" />
                      <span>{t('upayPaymentNumberLabel')}</span>
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={draftSettings.merchantUpay || ''}
                      onChange={(e) =>
                        setDraftSettings((p) => ({ ...p, merchantUpay: e.target.value }))
                      }
                      placeholder="01XXXXXXXXX"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('depositInstructionsLabel')}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={draftSettings.depositInstructions || ''}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, depositInstructions: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'pay-global' || !firebaseAdminReady}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busyId === 'pay-global' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t('savePaymentSettingsBtn')}
                </button>
              </form>

              {/* Add / Edit Receiving Payment Number */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanNum = payNumber.trim();
                  if (cleanNum.length < 4) {
                    onNotify('Enter a valid payment number.', 'error');
                    return;
                  }
                  const targetId = editingPayId || makeSafeId('pay');
                  setBusyId('pay-save');
                  try {
                    const existing = editingPayId
                      ? paymentNumbers.find((p) => p.id === editingPayId)
                      : undefined;
                    const item: PaymentNumberItem = {
                      id: targetId,
                      method: payMethod,
                      number: cleanNum.slice(0, 24),
                      label: payLabel.trim().slice(0, 40),
                      instructions: payInstructions.trim().slice(0, 400),
                      active: payActive,
                      sortOrder: existing ? existing.sortOrder : paymentNumbers.length + 1,
                    };
                    await onSavePaymentNumber(item);
                    await onLogActivity(
                      editingPayId ? 'payment_number_updated' : 'payment_number_added',
                      `${item.method.toUpperCase()} ${item.number}`
                    );
                    setEditingPayId(null);
                    setPayNumber('');
                    setPayLabel('');
                    setPayInstructions('');
                    setPayActive(true);
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="fp-surface-card p-5 space-y-4 border border-emerald-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#0E2419]">
                    {editingPayId ? t('updatePaymentNumberBtn') : t('addPaymentNumberBtn')}
                  </h3>
                  {editingPayId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPayId(null);
                        setPayNumber('');
                        setPayLabel('');
                        setPayInstructions('');
                        setPayActive(true);
                      }}
                      className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                    >
                      {t('cancelEditBtn')}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('paymentMethod')}
                    </label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentProvider)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    >
                      <option value="bkash">bKash</option>
                      <option value="nagad">Nagad</option>
                      <option value="upay">Upay</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('paymentNumberLabel')}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={24}
                      value={payNumber}
                      onChange={(e) => setPayNumber(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('accountTypeLabel')}
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={payLabel}
                      onChange={(e) => setPayLabel(e.target.value)}
                      placeholder="Personal / Agent / Merchant"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('depositInstructionsLabel')}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={payInstructions}
                    onChange={(e) => setPayInstructions(e.target.value)}
                    placeholder="Send Money to this number and enter TrxID..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={payActive}
                      onChange={(e) => setPayActive(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600 rounded"
                    />
                    {payActive ? t('methodEnabledLabel') : t('methodDisabledLabel')}
                  </label>
                  <button
                    type="submit"
                    disabled={busyId === 'pay-save' || !firebaseAdminReady}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busyId === 'pay-save' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {editingPayId ? t('updatePaymentNumberBtn') : t('addPaymentNumberBtn')}
                  </button>
                </div>
              </form>

              {/* Saved Payment Numbers List */}
              <div className="fp-surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-[#0E2419]">
                    {t('paymentNumberLabel')} ({paymentNumbers.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'bkash', 'nagad', 'upay'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPayMethodFilter(m)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold uppercase transition-colors ${
                          payMethodFilter === m
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {m !== 'all' && <PaymentProviderLogo provider={m} size="xs" />}
                        <span>{m === 'all' ? t('allMethodsLabel') : m}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentNumbers.filter((n) => payMethodFilter === 'all' || n.method === payMethodFilter)
                  .length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    {t('noPaymentNumbersYet')}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {paymentNumbers
                      .filter((n) => payMethodFilter === 'all' || n.method === payMethodFilter)
                      .map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-2xl border p-4 space-y-2 transition-opacity ${
                            item.active ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-70'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <PaymentProviderBadge provider={item.method} />
                                {item.label && (
                                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                    {item.label}
                                  </span>
                                )}
                                <span
                                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                                    item.active
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {item.active ? t('methodEnabledLabel') : t('methodDisabledLabel')}
                                </span>
                              </div>
                              <p className="font-mono text-lg font-extrabold text-[#0E2419] mt-1 tracking-wide">
                                {item.number}
                              </p>
                            </div>
                          </div>

                          {item.instructions && (
                            <p className="text-xs text-slate-600 leading-relaxed">{item.instructions}</p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={!firebaseAdminReady || busyId === item.id}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await onSavePaymentNumber({ ...item, active: !item.active });
                                  await onLogActivity(
                                    'payment_number_toggled',
                                    `${item.method.toUpperCase()} ${item.number} -> ${!item.active ? 'ON' : 'OFF'}`
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                            >
                              {item.active ? t('methodDisabledLabel') : t('methodEnabledLabel')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPayId(item.id);
                                setPayMethod(item.method);
                                setPayNumber(item.number);
                                setPayLabel(item.label || '');
                                setPayInstructions(item.instructions || '');
                                setPayActive(item.active);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={!firebaseAdminReady || busyId === item.id}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await onDeletePaymentNumber(item.id);
                                  await onLogActivity(
                                    'payment_number_deleted',
                                    `${item.method.toUpperCase()} ${item.number}`
                                  );
                                  if (editingPayId === item.id) {
                                    setEditingPayId(null);
                                    setPayNumber('');
                                    setPayLabel('');
                                    setPayInstructions('');
                                    setPayActive(true);
                                  }
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 ml-auto"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. USDT RATES MANAGEMENT */}
          {tab === 'usdt' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusyId('usdt');
                try {
                  const cleanSettings: AppSettings = {
                    ...draftSettings,
                    buyComingSoon: draftSettings.buyComingSoon !== false,
                    buyBonusPct: Math.max(0, Math.min(100, Number(draftSettings.buyBonusPct ?? 4))),
                    minBuyBdt: Math.max(1, Number(draftSettings.minBuyBdt ?? 700) || 700),
                    maxBuyBdt: Math.max(1, Number(draftSettings.maxBuyBdt ?? 999999) || 999999),
                    usdtBscAddress: (draftSettings.usdtBscAddress || '').trim().slice(0, 120),
                  };
                  await onSaveSettings(cleanSettings);
                  await onLogActivity(
                    'rates_updated',
                    `Buy ৳${cleanSettings.buyRateBdt}, Sell ৳${cleanSettings.sellRateBdt}, ComingSoon:${cleanSettings.buyComingSoon ? 'ON' : 'OFF'}`
                  );
                } finally {
                  setBusyId(null);
                }
              }}
              className="fp-surface-card p-5 space-y-4 max-w-3xl"
            >
              {/* Buy Page Coming Soon Lock Toggle */}
              <button
                type="button"
                onClick={() =>
                  setDraftSettings((p) => ({
                    ...p,
                    buyComingSoon: p.buyComingSoon === false,
                  }))
                }
                className={`w-full flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all ${
                  draftSettings.buyComingSoon !== false
                    ? 'border-amber-400 bg-amber-50/70'
                    : 'border-emerald-500 bg-emerald-50/70'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      draftSettings.buyComingSoon !== false
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    <Lock className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[#0E2419]">
                      {t('buyComingSoonToggleLabel')}
                    </p>
                    <p
                      className={`text-xs font-bold ${
                        draftSettings.buyComingSoon !== false
                          ? 'text-amber-800'
                          : 'text-emerald-800'
                      }`}
                    >
                      {draftSettings.buyComingSoon !== false
                        ? t('buyComingSoonOnLabel')
                        : t('buyComingSoonOffLabel')}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                    draftSettings.buyComingSoon !== false
                      ? 'bg-amber-500 justify-end'
                      : 'bg-emerald-600 justify-start'
                  }`}
                >
                  <span className="h-6 w-6 rounded-full bg-white shadow-sm" />
                </span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    ['buyRateBdt', 'USDT Buy Rate (BDT)'],
                    ['sellRateBdt', 'USDT Sell Rate (BDT)'],
                    ['minBuyUsdt', 'Min Buy (USDT)'],
                    ['minSellUsdt', 'Min Sell (USDT)'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{label}</label>
                    <input
                      type="number"
                      step="0.01"
                      value={draftSettings[field]}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, [field]: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('buyBonusPctLabel')}</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={draftSettings.buyBonusPct ?? 4}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, buyBonusPct: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('minBuyBdtLabel')}</label>
                  <input
                    type="number"
                    min="1"
                    value={draftSettings.minBuyBdt ?? 700}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, minBuyBdt: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('maxBuyBdtLabel')}</label>
                  <input
                    type="number"
                    min="1"
                    value={draftSettings.maxBuyBdt ?? 999999}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, maxBuyBdt: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                    <PaymentProviderLogo provider="nagad" size="xs" />
                    <span>Merchant Nagad</span>
                  </label>
                  <input
                    type="text"
                    value={draftSettings.merchantNagad}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, merchantNagad: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                    <PaymentProviderLogo provider="bkash" size="xs" />
                    <span>Merchant bKash</span>
                  </label>
                  <input
                    type="text"
                    value={draftSettings.merchantBkash}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, merchantBkash: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('usdtBscAddressLabel')}</label>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="0x..."
                    value={draftSettings.usdtBscAddress || ''}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, usdtBscAddress: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busyId === 'usdt'}
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {busyId === 'usdt' && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('save')}
              </button>
            </form>
          )}

          {/* 6. EARNING MANAGEMENT */}
          {tab === 'earning' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanInvite = (draftSettings.inviteLinkUrl || '').trim().slice(0, 500);
                  if (cleanInvite && !isSafeHttpUrl(cleanInvite)) {
                    onNotify(t('inviteLinkInvalidError'), 'error');
                    return;
                  }
                  const nextSettings: AppSettings = {
                    ...draftSettings,
                    inviteLinkUrl: cleanInvite,
                  };
                  await onSaveSettings(nextSettings);
                  await onLogActivity(
                    'rewards_updated',
                    `Check-in ${nextSettings.dailyCheckInPts} PTS, Ref ${nextSettings.referralCommissionPct}%, InviteLink updated`
                  );
                }}
                className="fp-surface-card p-5 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Daily Check-In (PTS)</label>
                    <input
                      type="number"
                      value={draftSettings.dailyCheckInPts}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, dailyCheckInPts: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Referral Bonus (PTS)</label>
                    <input
                      type="number"
                      value={draftSettings.referralBonusPts}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, referralBonusPts: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Commission (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={draftSettings.referralCommissionPct}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, referralCommissionPct: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold tabular-nums"
                    />
                  </div>
                  <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700">
                    {t('save')}
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('inviteLinkAdminLabel')}
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={draftSettings.inviteLinkUrl || ''}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, inviteLinkUrl: e.target.value }))}
                    placeholder={t('inviteLinkAdminPlaceholder')}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs sm:text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">{t('inviteLinkAdminHint')}</p>
                </div>
              </form>

              <div className="fp-surface-card p-5 space-y-3">
                <h2 className="font-display text-base font-bold text-[#0E2419]">{t('availableTasks')}</h2>
                <div className="space-y-2">
                  {tasks.map((tk) => (
                    <div key={tk.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                      <div>
                        <p className="text-sm font-bold">{tk.title}</p>
                        <p className="text-xs text-slate-500">+{tk.points} PTS · +{tk.chances} Chance</p>
                      </div>
                      <button
                        onClick={() => onDeleteTask(tk.id)}
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                  <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task title" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                  <input value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} placeholder="Description" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                  <div className="flex gap-2">
                    <input type="number" value={taskPts} onChange={(e) => setTaskPts(e.target.value)} placeholder="PTS" className="w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs" />
                    <input type="number" value={taskChances} onChange={(e) => setTaskChances(e.target.value)} placeholder="Ch" className="w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs" />
                  </div>
                  <button
                    onClick={async () => {
                      if (!taskTitle.trim() || !taskDesc.trim()) return;
                      await onSaveTask({
                        id: `task_${Date.now()}`,
                        title: taskTitle.trim(),
                        description: taskDesc.trim(),
                        points: Number(taskPts) || 50,
                        chances: Number(taskChances) || 0,
                        category: 'daily',
                        active: true,
                        sortOrder: tasks.length + 1,
                      });
                      await onLogActivity('task_created', `Created task "${taskTitle.trim()}"`);
                      setTaskTitle('');
                      setTaskDesc('');
                    }}
                    className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                  >
                    {t('add')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 7. WEBSITE MANAGEMENT */}
          {tab === 'website' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanInvite = (draftSettings.inviteLinkUrl || '').trim().slice(0, 500);
                  if (cleanInvite && !isSafeHttpUrl(cleanInvite)) {
                    onNotify(t('inviteLinkInvalidError'), 'error');
                    return;
                  }
                  const nextSettings: AppSettings = {
                    ...draftSettings,
                    inviteLinkUrl: cleanInvite,
                  };
                  await onSaveSettings(nextSettings);
                  await onLogActivity('website_content_updated', 'Updated tagline / global notice / invite link.');
                }}
                className="fp-surface-card p-5 space-y-3"
              >
                <h2 className="font-display text-base font-bold text-[#0E2419]">Website Content &amp; Global Notice</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Site Tagline</label>
                    <input
                      type="text"
                      value={draftSettings.siteTagline || ''}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, siteTagline: e.target.value }))}
                      maxLength={80}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Top Notice Banner</label>
                    <input
                      type="text"
                      value={draftSettings.siteNotice || ''}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, siteNotice: e.target.value }))}
                      placeholder="Optional notice displayed on Home..."
                      maxLength={220}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('inviteLinkAdminLabel')}
                    </label>
                    <input
                      type="url"
                      maxLength={500}
                      value={draftSettings.inviteLinkUrl || ''}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, inviteLinkUrl: e.target.value }))}
                      placeholder={t('inviteLinkAdminPlaceholder')}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs sm:text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">{t('inviteLinkAdminHint')}</p>
                  </div>
                </div>
                <button type="submit" className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white">
                  {t('save')}
                </button>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section className="fp-surface-card p-5 space-y-3">
                  <h2 className="font-display text-base font-bold">Banners</h2>
                  {banners.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{b.title}</p>
                        <p className="text-xs text-slate-500 truncate">{b.description}</p>
                      </div>
                      <button onClick={() => onDeleteBanner(b.id)} className="p-2 text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <input value={banTitle} onChange={(e) => setBanTitle(e.target.value)} placeholder="Banner title" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                    <input value={banDesc} onChange={(e) => setBanDesc(e.target.value)} placeholder="Banner description" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                    <button
                      onClick={async () => {
                        if (!banTitle.trim() || !banDesc.trim()) return;
                        await onSaveBanner({
                          id: `ban_${Date.now()}`,
                          kicker: 'First Pay',
                          title: banTitle.trim(),
                          description: banDesc.trim(),
                          ctaLabel: 'Explore',
                          targetPage: 'earn',
                          theme: 'bonus',
                          active: true,
                          sortOrder: banners.length + 1,
                        });
                        setBanTitle('');
                        setBanDesc('');
                      }}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      {t('add')}
                    </button>
                  </div>
                </section>

                <section className="fp-surface-card p-5 space-y-4 lg:col-span-2 border border-emerald-100">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Video className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-[#064E3B]">
                        {t('tutorialSlotsTitle')}
                      </h2>
                      <p className="text-xs text-slate-500">{t('tutorialSlotsSub')}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((slotNum) => {
                      const draft = slotDrafts[slotNum] || {
                        title: '',
                        videoUrl: '',
                        thumbnailUrl: '',
                        active: true,
                        exists: false,
                      };
                      const slotId = `tut_slot_${slotNum}`;
                      const autoThumb = getYouTubeThumbnailUrl(draft.videoUrl);
                      const customThumb =
                        draft.thumbnailUrl.trim() && isSafeHttpUrl(draft.thumbnailUrl.trim())
                          ? draft.thumbnailUrl.trim()
                          : null;
                      const previewThumb = customThumb || autoThumb;

                      return (
                        <div
                          key={slotId}
                          className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 flex flex-col"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                              {t('tutorialSlotLabel')} {slotNum}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSlotDrafts((prev) => ({
                                  ...prev,
                                  [slotNum]: { ...draft, active: !draft.active },
                                }))
                              }
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                                draft.active
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {draft.active ? t('activeLabel') : t('inactiveLabel')}
                            </button>
                          </div>

                          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-emerald-950/90 flex items-center justify-center">
                            {previewThumb ? (
                              <>
                                <img
                                  src={previewThumb}
                                  alt={draft.title || `Slot ${slotNum}`}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                                {autoThumb && (
                                  <span className="absolute flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600/90 text-white ring-2 ring-white/80">
                                    <Play className="h-4 w-4 fill-white ml-0.5" />
                                  </span>
                                )}
                              </>
                            ) : getDirectVideoUrl(draft.videoUrl) ? (
                              <div className="flex flex-col items-center gap-1 text-emerald-200">
                                <Play className="h-7 w-7 fill-emerald-300/80 text-emerald-300" />
                                <span className="text-[10px] font-bold">Direct Video Ready</span>
                              </div>
                            ) : (
                              <Video className="h-7 w-7 text-emerald-300/60" />
                            )}
                          </div>

                          <div className="space-y-2 flex-1">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                {t('videoTitleLabel')}
                              </label>
                              <input
                                type="text"
                                maxLength={100}
                                value={draft.title}
                                onChange={(e) =>
                                  setSlotDrafts((prev) => ({
                                    ...prev,
                                    [slotNum]: { ...draft, title: e.target.value },
                                  }))
                                }
                                placeholder="e.g. How to Buy USDT"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                {t('youtubeUrlLabel')}
                              </label>
                              <input
                                type="url"
                                maxLength={500}
                                value={draft.videoUrl}
                                onChange={(e) =>
                                  setSlotDrafts((prev) => ({
                                    ...prev,
                                    [slotNum]: { ...draft, videoUrl: e.target.value },
                                  }))
                                }
                                placeholder="https://www.youtube.com/watch?v=..."
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                {t('thumbnailUrlLabel')}
                              </label>
                              <input
                                type="url"
                                maxLength={500}
                                value={draft.thumbnailUrl}
                                onChange={(e) =>
                                  setSlotDrafts((prev) => ({
                                    ...prev,
                                    [slotNum]: { ...draft, thumbnailUrl: e.target.value },
                                  }))
                                }
                                placeholder="https://... (optional)"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={busyId === slotId || !firebaseAdminReady}
                              onClick={async () => {
                                const cleanVideo = draft.videoUrl.trim();
                                const cleanTitle =
                                  draft.title.trim() || `Tutorial Video ${slotNum}`;
                                const cleanThumb = draft.thumbnailUrl.trim();
                                if (!cleanVideo) {
                                  onNotify('Please paste a video link.', 'error');
                                  return;
                                }
                                if (!isValidTutorialVideoUrl(cleanVideo)) {
                                  onNotify(
                                    'Enter a valid YouTube link or direct video URL (.mp4 / .webm).',
                                    'error'
                                  );
                                  return;
                                }
                                if (cleanThumb && !isSafeHttpUrl(cleanThumb)) {
                                  onNotify('Thumbnail URL must start with https:// or http://.', 'error');
                                  return;
                                }
                                setBusyId(slotId);
                                try {
                                  const payload: TutorialItem = {
                                    id: slotId,
                                    title: cleanTitle,
                                    subtitle: 'Video Tutorial',
                                    category: slotNum === 2 ? 'nagad' : slotNum === 3 ? 'bkash' : 'usdt',
                                    slot: slotNum,
                                    steps: [cleanTitle],
                                    active: draft.active,
                                    sortOrder: slotNum,
                                    ...(cleanVideo ? { videoUrl: cleanVideo } : {}),
                                    ...(cleanThumb ? { thumbnailUrl: cleanThumb } : {}),
                                  };
                                  await onSaveTutorial(payload);
                                  await onLogActivity(
                                    'tutorial_slot_saved',
                                    `Slot ${slotNum}: "${cleanTitle}" (${draft.active ? 'active' : 'inactive'})`
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {busyId === slotId && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                              {t('saveUpdateBtn')}
                            </button>
                            {draft.exists && (
                              <button
                                type="button"
                                disabled={busyId === slotId || !firebaseAdminReady}
                                onClick={async () => {
                                  setBusyId(slotId);
                                  try {
                                    await onDeleteTutorial(slotId);
                                    await onLogActivity('tutorial_slot_deleted', `Cleared Slot ${slotNum}`);
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                title={t('deleteSlotBtn')}
                                className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="fp-surface-card p-5 space-y-3 lg:col-span-2">
                  <h2 className="font-display text-base font-bold">{t('notifications')}</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {announcements.map((a) => (
                      <div key={a.id} className="flex items-start justify-between rounded-xl bg-slate-50 p-3">
                        <div>
                          <p className="text-sm font-bold">{a.title}</p>
                          <p className="text-xs text-slate-500">{a.message}</p>
                        </div>
                        <button onClick={() => onDeleteAnnouncement(a.id)} className="p-1.5 text-red-600"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                    <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Title" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:w-1/3" />
                    <input value={annMsg} onChange={(e) => setAnnMsg(e.target.value)} placeholder="Message" className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                    <button
                      onClick={async () => {
                        if (!annTitle.trim() || !annMsg.trim()) return;
                        await onSaveAnnouncement({
                          id: `ann_${Date.now()}`,
                          title: annTitle.trim(),
                          message: annMsg.trim(),
                          kind: 'promo',
                          active: true,
                        });
                        setAnnTitle('');
                        setAnnMsg('');
                      }}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      {t('add')}
                    </button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 7B. SUPPORT MANAGEMENT */}
          {tab === 'support' && (
            <div className="space-y-5">
              {/* Add / Edit Support Link Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanTitle = supTitle.trim().slice(0, 80);
                  const cleanUrl = supUrl.trim();
                  if (!cleanTitle) {
                    onNotify('Enter a support title.', 'error');
                    return;
                  }
                  if (!cleanUrl || !isSafeHttpUrl(cleanUrl) || !/^https?:\/\//i.test(cleanUrl)) {
                    onNotify('Enter a valid external URL starting with https:// or http://.', 'error');
                    return;
                  }
                  const targetId = editingSupId || makeSafeId('sup');
                  const existing = editingSupId
                    ? supportLinks.find((item) => item.id === editingSupId)
                    : undefined;
                  setBusyId('sup-save');
                  try {
                    const item: SupportLinkItem = {
                      id: targetId,
                      title: cleanTitle,
                      subtitle: supSubtitle.trim().slice(0, 140),
                      url: cleanUrl.slice(0, 500),
                      iconKey: supIconKey,
                      iconDataUrl: isSafeSupportIconDataUrl(supIconDataUrl) ? supIconDataUrl : '',
                      active: supActive,
                      sortOrder: existing ? existing.sortOrder : supportLinks.length + 1,
                    };
                    await onSaveSupportLink(item);
                    await onLogActivity(
                      editingSupId ? 'support_link_updated' : 'support_link_added',
                      `${item.title} (${item.url})`
                    );
                    setEditingSupId(null);
                    setSupTitle('');
                    setSupSubtitle('');
                    setSupUrl('');
                    setSupIconKey('telegram');
                    setSupIconDataUrl('');
                    setSupActive(true);
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="fp-surface-card p-5 space-y-4 border border-emerald-100"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#064E3B]">
                      {editingSupId ? t('updateSupportLinkBtn') : t('addSupportLinkBtn')}
                    </h2>
                    <p className="text-xs text-slate-500">{t('helpSupportSub')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {editingSupId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSupId(null);
                          setSupTitle('');
                          setSupSubtitle('');
                          setSupUrl('');
                          setSupIconKey('telegram');
                          setSupIconDataUrl('');
                          setSupActive(true);
                        }}
                        className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                      >
                        {t('cancelEditBtn')}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!firebaseAdminReady || busyId === 'sup-seed'}
                      onClick={async () => {
                        setBusyId('sup-seed');
                        try {
                          await onSeedDefaultSupportLinks();
                          await onLogActivity('support_defaults_loaded', 'Loaded 5 default support links');
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      {t('loadDefaultSupportBtn')}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('supportTitleLabel')}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={supTitle}
                      onChange={(e) => setSupTitle(e.target.value)}
                      placeholder="Telegram Support"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('supportUrlLabel')}
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={500}
                      value={supUrl}
                      onChange={(e) => setSupUrl(e.target.value)}
                      placeholder="https://t.me/firstpay_support"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('supportSubtitleLabel')}
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={supSubtitle}
                      onChange={(e) => setSupSubtitle(e.target.value)}
                      placeholder="Fast live assistance on Telegram"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('supportIconLabel')}
                    </label>
                    <select
                      value={supIconKey}
                      onChange={(e) => setSupIconKey(e.target.value as SupportIconKey)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold focus:border-emerald-500 focus:bg-white focus:outline-none"
                    >
                      <option value="telegram">Telegram Support</option>
                      <option value="telegram_group">Telegram Group</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="facebook">Facebook Page</option>
                      <option value="support">Customer Support</option>
                      <option value="email">Email</option>
                      <option value="phone">Phone</option>
                      <option value="globe">Website</option>
                    </select>
                  </div>
                </div>

                {/* Custom Icon Upload + Preview */}
                <div className="flex flex-wrap items-center gap-3.5 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80">
                  <SupportIconBadge
                    iconKey={supIconKey}
                    iconDataUrl={supIconDataUrl}
                    sizeClass="h-12 w-12"
                  />
                  <div className="flex-1 min-w-[200px]">
                    <p className="text-xs font-bold text-slate-700">
                      {t('supportUploadIconLabel')}
                    </p>
                    <p className="text-[11px] text-slate-500">PNG, JPG, or WebP</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 shadow-sm ring-1 ring-emerald-200 hover:bg-emerald-50">
                      {supUploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setSupUploading(true);
                          try {
                            const compressed = await compressSupportIcon(file);
                            setSupIconDataUrl(compressed);
                          } catch (err) {
                            onNotify(
                              err instanceof Error ? err.message : 'Unable to process icon.',
                              'error'
                            );
                          } finally {
                            setSupUploading(false);
                          }
                        }}
                      />
                    </label>
                    {supIconDataUrl && (
                      <button
                        type="button"
                        onClick={() => setSupIconDataUrl('')}
                        className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        {t('removeCustomIconBtn')}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={supActive}
                      onChange={(e) => setSupActive(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600 rounded"
                    />
                    {supActive ? t('methodEnabledLabel') : t('methodDisabledLabel')}
                  </label>
                  <button
                    type="submit"
                    disabled={busyId === 'sup-save' || supUploading || !firebaseAdminReady}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busyId === 'sup-save' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {editingSupId ? t('updateSupportLinkBtn') : t('addSupportLinkBtn')}
                  </button>
                </div>
              </form>

              {/* Saved Support Links List with Reorder */}
              <div className="fp-surface-card p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-[#0E2419]">
                  {t('helpSupport')} ({supportLinks.length})
                </h3>
                {supportLinks.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    {t('noSupportLinksYet')}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {[...supportLinks]
                      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
                      .map((item, idx, arr) => (
                        <div
                          key={item.id}
                          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 transition-opacity ${
                            item.active
                              ? 'border-slate-200 bg-white'
                              : 'border-slate-200 bg-slate-50 opacity-70'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <SupportIconBadge
                              iconKey={item.iconKey}
                              iconDataUrl={item.iconDataUrl}
                              sizeClass="h-11 w-11"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-display text-sm font-extrabold text-[#0E2419] truncate">
                                  {item.title}
                                </p>
                                <span
                                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                                    item.active
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {item.active ? t('methodEnabledLabel') : t('methodDisabledLabel')}
                                </span>
                              </div>
                              {item.subtitle && (
                                <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                              )}
                              <p className="text-[11px] font-mono text-emerald-700 truncate">
                                {item.url}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              aria-label={t('moveUpLabel')}
                              disabled={!firebaseAdminReady || idx === 0 || busyId === 'sup-order'}
                              onClick={async () => {
                                const reordered = [...arr];
                                const [moved] = reordered.splice(idx, 1);
                                reordered.splice(idx - 1, 0, moved);
                                setBusyId('sup-order');
                                try {
                                  await onReorderSupportLinks(
                                    reordered.map((it, i) => ({ ...it, sortOrder: i + 1 }))
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={t('moveDownLabel')}
                              disabled={!firebaseAdminReady || idx === arr.length - 1 || busyId === 'sup-order'}
                              onClick={async () => {
                                const reordered = [...arr];
                                const [moved] = reordered.splice(idx, 1);
                                reordered.splice(idx + 1, 0, moved);
                                setBusyId('sup-order');
                                try {
                                  await onReorderSupportLinks(
                                    reordered.map((it, i) => ({ ...it, sortOrder: i + 1 }))
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!firebaseAdminReady || busyId === item.id}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await onSaveSupportLink({ ...item, active: !item.active });
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                            >
                              {item.active ? t('methodDisabledLabel') : t('methodEnabledLabel')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSupId(item.id);
                                setSupTitle(item.title);
                                setSupSubtitle(item.subtitle || '');
                                setSupUrl(item.url);
                                setSupIconKey(item.iconKey);
                                setSupIconDataUrl(item.iconDataUrl || '');
                                setSupActive(item.active);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={!firebaseAdminReady || busyId === item.id}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await onDeleteSupportLink(item.id);
                                  await onLogActivity('support_link_deleted', item.title);
                                  if (editingSupId === item.id) {
                                    setEditingSupId(null);
                                    setSupTitle('');
                                    setSupSubtitle('');
                                    setSupUrl('');
                                    setSupIconDataUrl('');
                                  }
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3 w-3" />
                              {t('delete')}
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TASK MARKETPLACE MANAGEMENT & REPORTS (Fixed 4% Reward Rate) */}
          {tab === 'tasks' && (
            <AdminTaskManager
              lang={lang}
              firebaseAdminReady={firebaseAdminReady}
              marketTasks={marketTasks}
              taskClaims={taskClaims}
              onSaveTask={onSaveMarketTask}
              onDeleteTask={onDeleteMarketTask}
              onSeedSampleTasks={onSeedSampleMarketTasks}
              onLoadPaymentProof={onLoadPaymentProof}
              onReviewClaim={onReviewMarketTaskClaim}
              onLogActivity={onLogActivity}
              onNotify={onNotify}
            />
          )}

          {/* 8. ADMIN SETTINGS (Password, Accounts, Activity Logs) */}
          {tab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Email-Based Full Admin Panel Access Manager */}
              <section className="fp-surface-card p-5 space-y-4 lg:col-span-2 border border-emerald-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-extrabold text-[#064E3B]">
                        {lang === 'bn'
                          ? 'ইমেইল অ্যাডমিন এক্সেস (Full Control)'
                          : 'Email Admin Panel Access'}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {lang === 'bn'
                          ? 'এখানে যেকোনো ইমেইল যোগ করলে উনি ওই ইমেইল দিয়ে অ্যাডমিন প্যানেলে লগইন করে সবকিছু কন্ট্রোল করতে পারবেন।'
                          : 'Grant full Admin Panel access to an email address. They can sign in using that verified email and control everything.'}
                      </p>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!grantEmailInput.trim()) return;
                    setBusyId('grant-email');
                    try {
                      await onGrantAdminEmail(grantEmailInput, grantNameInput);
                      await onLogActivity(
                        'admin_email_granted',
                        `Granted Admin Panel access to ${grantEmailInput.trim().toLowerCase()}`
                      );
                      setGrantEmailInput('');
                      setGrantNameInput('');
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                >
                  <input
                    type="email"
                    required
                    value={grantEmailInput}
                    onChange={(e) => setGrantEmailInput(e.target.value)}
                    placeholder={lang === 'bn' ? 'example@gmail.com' : 'admin@example.com'}
                    className="sm:col-span-5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                  <input
                    type="text"
                    value={grantNameInput}
                    onChange={(e) => setGrantNameInput(e.target.value)}
                    placeholder={lang === 'bn' ? 'নাম (ঐচ্ছিক)' : 'Name (optional)'}
                    maxLength={80}
                    className="sm:col-span-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                  <button
                    type="submit"
                    disabled={busyId === 'grant-email' || !firebaseAdminReady}
                    className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                  >
                    {busyId === 'grant-email' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    {lang === 'bn' ? 'এক্সেস দিন' : 'Grant Access'}
                  </button>
                </form>

                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/50">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-[#0E2419] truncate">{BOOTSTRAP_ADMIN_EMAIL}</p>
                      <p className="text-[11px] text-emerald-700 font-semibold">
                        {lang === 'bn' ? 'প্রাইমারি ওনার (Primary Admin)' : 'Primary Owner Admin'}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
                      {lang === 'bn' ? 'অ্যাক্টিভ' : 'Active'}
                    </span>
                  </div>

                  {adminEmails
                    .filter((item) => item.email.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase())
                    .map((item) => {
                      const isLinked = adminUidRecords.some(
                        (r) => r.email === item.email.toLowerCase()
                      );
                      const isSelf =
                        adminUser.adminId.toLowerCase() === item.email.toLowerCase();
                      return (
                        <div
                          key={item.emailKey}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#0E2419] truncate">
                              {item.email}
                              {item.displayName ? ` · ${item.displayName}` : ''}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {isLinked
                                ? lang === 'bn'
                                  ? 'অ্যাক্টিভ — এই ইমেইল দিয়ে সম্পূর্ণ কন্ট্রোল চালু আছে'
                                  : 'Active — Full Admin Panel control linked'
                                : lang === 'bn'
                                  ? 'অনুমোদিত — প্রথমবার লগইন করলেই এক্সেস অ্যাক্টিভ হবে'
                                  : 'Authorized — Activates automatically on first verified login'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                                isLinked
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {isLinked
                                ? lang === 'bn'
                                  ? 'অ্যাক্টিভ'
                                  : 'Active'
                                : lang === 'bn'
                                  ? 'অপেক্ষমাণ'
                                  : 'Pending'}
                            </span>
                            {!isSelf && (
                              <button
                                type="button"
                                disabled={busyId === `rev-${item.emailKey}` || !firebaseAdminReady}
                                onClick={async () => {
                                  setBusyId(`rev-${item.emailKey}`);
                                  try {
                                    await onRevokeAdminEmail(item);
                                    await onLogActivity(
                                      'admin_email_revoked',
                                      `Revoked Admin Panel access for ${item.email}`
                                    );
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {lang === 'bn' ? 'বাতিল' : 'Revoke'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </section>

              <form onSubmit={handlePasswordChange} className="fp-surface-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4.5 w-4.5 text-emerald-600" />
                    <h2 className="font-display text-base font-bold">
                      {lang === 'bn'
                        ? 'অ্যাডমিন আইডি ও পাসওয়ার্ড পরিবর্তন'
                        : 'Change Admin ID & Password'}
                    </h2>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'আপনি শুধু আইডি, শুধু পাসওয়ার্ড অথবা দুটোই একসাথে পরিবর্তন করতে পারবেন। সেভ করার পর পরবর্তী লগইন থেকে নতুন তথ্য কাজ করবে।'
                    : 'Update your Admin ID, password, or both. Your current password is required to confirm.'}
                </p>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {lang === 'bn' ? 'অ্যাডমিন আইডি (Admin ID)' : 'Admin ID'}
                  </label>
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder="admin_id"
                    value={newAdminIdInput}
                    onChange={(e) => setNewAdminIdInput(e.target.value)}
                    maxLength={64}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {lang === 'bn' ? 'বর্তমান পাসওয়ার্ড (আবশ্যক)' : 'Current Password (Required)'}
                  </label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    placeholder={lang === 'bn' ? 'বর্তমান পাসওয়ার্ড দিন' : 'Current password'}
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {lang === 'bn'
                      ? 'নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে)'
                      : 'New Password (optional if only changing ID)'}
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder={
                      lang === 'bn' ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'New password (min 6 chars)'
                    }
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder={
                    lang === 'bn' ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm new password'
                  }
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
                <button
                  type="submit"
                  disabled={busyId === 'pw'}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {lang === 'bn' ? 'আইডি ও পাসওয়ার্ড আপডেট করুন' : 'Save Admin Credentials'}
                </button>
              </form>

              <form onSubmit={handleAddAdminAccount} className="fp-surface-card p-5 space-y-3">
                <h2 className="font-display text-base font-bold">Administrator Accounts</h2>
                <div className="space-y-2">
                  {adminAccounts.map((acc) => (
                    <div key={acc.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                      <div>
                        <p className="font-bold text-[#0E2419]">{acc.adminId} ({acc.role})</p>
                        <p className="text-slate-500">{acc.displayName}</p>
                      </div>
                      {acc.adminId !== adminUser.adminId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAdminAccount(acc.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                  <input value={newAdmId} onChange={(e) => setNewAdmId(e.target.value)} placeholder="new_admin_id" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                  <input value={newAdmName} onChange={(e) => setNewAdmName(e.target.value)} placeholder="Name" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                  <input type="password" value={newAdmPass} onChange={(e) => setNewAdmPass(e.target.value)} placeholder="Password (8+)" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs" />
                </div>
                <button type="submit" disabled={busyId === 'add-adm'} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
                  Add Admin
                </button>
              </form>

              <section className="fp-surface-card p-5 lg:col-span-2">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="h-4.5 w-4.5 text-emerald-600" />
                  <h2 className="font-display text-base font-bold">Admin Activity Logs</h2>
                </div>
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-emerald-800">{log.adminId}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-semibold text-[#0E2419]">{log.action}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-600">{log.detail}</span>
                      </div>
                      <span className="text-slate-400 shrink-0 tabular-nums">
                        {formatTimestamp(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Inspect User Transactions Modal */}
      {inspectUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setInspectUser(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl max-h-[82vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0E2419]">{inspectUser.displayName}</h3>
                <p className="text-xs text-slate-500">{inspectUser.email}</p>
              </div>
              <button onClick={() => setInspectUser(null)} className="p-2 rounded-full bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 mt-2">
              {transactions.filter((tx) => tx.userId === inspectUser.uid).length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">{t('noRecords')}</p>
              ) : (
                transactions
                  .filter((tx) => tx.userId === inspectUser.uid)
                  .map((tx) => {
                    const isBdtAdjustment =
                      tx.id.startsWith('dep_adm_') ||
                      tx.id.startsWith('wd_adm_') ||
                      tx.accountNumber === 'Admin Panel' ||
                      tx.amountUsdt <= 0;
                    return (
                    <div key={tx.id} className="py-3 flex items-center justify-between text-xs gap-2">
                      <div className="min-w-0">
                        <p className="font-bold uppercase truncate">
                          {isBdtAdjustment
                            ? `${tx.type === 'sell' ? 'WITHDRAW' : 'DEPOSIT'} · BDT`
                            : `${tx.type} · ${tx.amountUsdt.toFixed(2)} USDT`}
                        </p>
                        {tx.note && (
                          <p className="text-[11px] text-emerald-700 truncate">{tx.note}</p>
                        )}
                        <p className="text-slate-500">{formatTimestamp(tx.createdAt)}</p>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <p className="font-bold">৳{tx.amountBdt.toLocaleString('en-BD')} BDT</p>
                        <p className="capitalize text-emerald-700">{t(tx.status)}</p>
                      </div>
                    </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}
      {/* Payment Screenshot Lightbox Modal */}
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
              <div>
                <h3 className="font-display text-base font-bold text-[#0E2419]">
                  {proofModal.title}
                </h3>
                <p className="text-xs font-mono text-slate-500">TrxID: {proofModal.txRef}</p>
              </div>
              <button
                onClick={() => setProofModal(null)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200"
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
                  alt="Deposit payment screenshot"
                  className="max-h-[60vh] w-auto rounded-xl object-contain"
                />
              ) : (
                <p className="text-xs text-slate-500">{t('noScreenshotUploaded')}</p>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Edit User Balance Modal */}
      {editingBalanceUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setEditingBalanceUser(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const inputBdt = Math.max(0, Number(editBdtInput) || 0);
              const inputUsdt = Math.max(0, Number(editUsdtInput) || 0);
              const inputPts = Math.max(0, Math.round(Number(editPtsInput) || 0));

              const clamp = (val: number, max: number) =>
                Number(Math.min(max, Math.max(0, val)).toFixed(2));

              const curBdt = editingBalanceUser.balanceBdt ?? 0;
              const curUsdt = editingBalanceUser.usdtBalance ?? 0;
              const curPts = editingBalanceUser.rewardPoints ?? 0;

              const nextBdt =
                balanceMode === 'set'
                  ? clamp(inputBdt, 100000000)
                  : balanceMode === 'add'
                    ? clamp(curBdt + inputBdt, 100000000)
                    : clamp(curBdt - inputBdt, 100000000);

              const nextUsdt =
                balanceMode === 'set'
                  ? clamp(inputUsdt, 10000000)
                  : balanceMode === 'add'
                    ? clamp(curUsdt + inputUsdt, 10000000)
                    : clamp(curUsdt - inputUsdt, 10000000);

              const nextPts =
                balanceMode === 'set'
                  ? Math.min(10000000, Math.max(0, inputPts))
                  : balanceMode === 'add'
                    ? Math.min(10000000, Math.max(0, curPts + inputPts))
                    : Math.min(10000000, Math.max(0, curPts - inputPts));

              setBusyId(`bal-${editingBalanceUser.uid}`);
              try {
                await onEditUserBalance(
                  editingBalanceUser,
                  {
                    balanceBdt: nextBdt,
                    usdtBalance: nextUsdt,
                    rewardPoints: nextPts,
                  },
                  balanceMode,
                  editBalanceNote
                );
                await onLogActivity(
                  'balance_edit',
                  `${balanceMode} balance for ${editingBalanceUser.email}: ৳${curBdt}->৳${nextBdt}, ${curUsdt}->${nextUsdt} USDT, ${curPts}->${nextPts} PTS`
                );
                setEditingBalanceUser(null);
                setEditBalanceNote('');
              } finally {
                setBusyId(null);
              }
            }}
            className="w-full max-w-md rounded-3xl bg-white p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-extrabold text-[#064E3B]">
                  {lang === 'bn' ? 'ব্যালেন্স এডিট করুন' : 'Edit User Balance'}
                </h3>
                <p className="text-xs font-semibold text-slate-600 truncate">
                  {editingBalanceUser.displayName} ({editingBalanceUser.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingBalanceUser(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                aria-label={t('close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 px-3.5 py-2.5 text-xs tabular-nums flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-emerald-900">
                {lang === 'bn' ? 'বর্তমান ব্যালেন্স:' : 'Current:'}
              </span>
              <span className="font-bold text-[#064E3B]">
                ৳{(editingBalanceUser.balanceBdt ?? 0).toLocaleString('en-BD')} ·{' '}
                {(editingBalanceUser.usdtBalance ?? 0).toFixed(2)} USDT ·{' '}
                {editingBalanceUser.rewardPoints ?? 0} PTS
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1">
              {(
                [
                  { id: 'set', label: lang === 'bn' ? 'নতুন সেট' : 'Set Exact' },
                  { id: 'add', label: lang === 'bn' ? 'যোগ (+)' : 'Add (+)' },
                  { id: 'deduct', label: lang === 'bn' ? 'বিয়োগ (-)' : 'Deduct (-)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setBalanceMode(m.id);
                    if (m.id === 'set') {
                      setEditBdtInput(String(editingBalanceUser.balanceBdt ?? 0));
                      setEditUsdtInput(String(editingBalanceUser.usdtBalance ?? 0));
                      setEditPtsInput(String(editingBalanceUser.rewardPoints ?? 0));
                    } else {
                      setEditBdtInput('0');
                      setEditUsdtInput('0');
                      setEditPtsInput('0');
                    }
                  }}
                  className={`rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                    balanceMode === m.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white/70'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'BDT ব্যালেন্স (৳)' : 'BDT Balance (৳)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000000}
                  step="0.01"
                  value={editBdtInput}
                  onChange={(e) => setEditBdtInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    USDT Balance
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000000}
                    step="0.01"
                    value={editUsdtInput}
                    onChange={(e) => setEditUsdtInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Reward Points
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000000}
                    step="1"
                    value={editPtsInput}
                    onChange={(e) => setEditPtsInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'bn' ? 'নোট / কারণ (ঐচ্ছিক)' : 'Note / Reason (optional)'}
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={editBalanceNote}
                  onChange={(e) => setEditBalanceNote(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'যেমন: পেমেন্ট এড / ব্যালেন্স অ্যাডজাস্টমেন্ট'
                      : 'e.g. Payment added / Balance adjustment'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              {(() => {
                const inputBdt = Math.max(0, Number(editBdtInput) || 0);
                const curBdt = editingBalanceUser.balanceBdt ?? 0;
                const previewNext =
                  balanceMode === 'set'
                    ? Math.min(100000000, Math.max(0, inputBdt))
                    : balanceMode === 'add'
                      ? Math.min(100000000, Math.max(0, curBdt + inputBdt))
                      : Math.min(100000000, Math.max(0, curBdt - inputBdt));
                const diff = Number((previewNext - curBdt).toFixed(2));
                if (diff === 0) return null;
                return diff > 0 ? (
                  <p className="rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 text-[11px] font-bold text-emerald-800">
                    {lang === 'bn'
                      ? `ডিপোজিট অপশনে শো করবে: ৳${diff.toLocaleString('en-BD')} পেমেন্ট এড করা হয়েছে`
                      : `Will record in Deposit history: +৳${diff.toLocaleString('en-BD')} payment added`}
                  </p>
                ) : (
                  <p className="rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-[11px] font-bold text-amber-800">
                    {lang === 'bn'
                      ? `উইথড্র অপশনে শো করবে: ৳${Math.abs(diff).toLocaleString('en-BD')} ব্যালেন্স কাটা হয়েছে`
                      : `Will record in Withdraw history: -৳${Math.abs(diff).toLocaleString('en-BD')} deducted`}
                  </p>
                );
              })()}
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingBalanceUser(null)}
                className="flex-1 rounded-2xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busyId === `bal-${editingBalanceUser.uid}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                {busyId === `bal-${editingBalanceUser.uid}` && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                {lang === 'bn' ? 'ব্যালেন্স সেভ করুন' : 'Save Balance'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
