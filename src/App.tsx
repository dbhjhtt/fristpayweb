import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  CreditCard,
  Crown,
  GraduationCap,
  Headphones,
  History,
  Home,
  LayoutDashboard,
  Lock,
  Sparkles,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import {
  inMemoryPersistence,
  onAuthStateChanged,
  sendEmailVerification,
  setPersistence,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  emailToKey,
  generateReferralCode,
  getTodayDateKey,
  googleProvider,
  handleFirestoreError,
  isQuotaError,
  makeSafeId,
  OperationType,
  testConnection,
} from './firebase';
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_BANNERS,
  DEFAULT_SETTINGS,
  DEFAULT_SUPPORT_LINKS,
  DEFAULT_TASKS,
  DEFAULT_TUTORIALS,
} from './data/defaults';
import { getTranslator } from './i18n/translations';
import { isAdminRoute, isSafeHttpUrl, PAGE_TO_PATH, pathToPage } from './router';
import type {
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
  ReferralRecord,
  RewardClaimRecord,
  SupportLinkItem,
  TaskClaimRecord,
  ToastMessage,
  TransactionRecord,
  TutorialItem,
  UserProfile,
  WalletAccountProvider,
  WalletAccountRecord,
  WithdrawalRecord,
} from './types';
import { hashWalletPin } from './utils/walletCrypto';
import { getVerifiedDailyEarningTotal, getVerifiedTotalEarning } from './utils/earnings';
import { normalizeTxRefKey } from './utils/imageUpload';
import {
  calculateTaskRewardBdt,
  DEFAULT_MARKET_TASKS,
  FIXED_TASK_REWARD_RATE_PCT,
  inferPaymentProvider,
} from './utils/taskReward';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirstPayLogoMark } from './components/FirstPayArt';
import { ToastHost } from './components/ToastHost';
import { AuthModal } from './components/AuthModal';
import { PremiumGateModal } from './components/PremiumGateModal';
import { ReferralGateModal } from './components/ReferralGateModal';
import { DailyEarningModal } from './components/DailyEarningModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { LanguageToggle } from './components/LanguageToggle';
import { OfflineIndicator } from './components/PWAInstallButton';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPages';
import { BuyPage } from './pages/BuyPage';
import { SellPage } from './pages/SellPage';
import { EarnPage } from './pages/EarnPage';
import { TeamPage } from './pages/TeamPage';
import { WalletPage } from './pages/WalletPage';
import { TasksPage } from './pages/TasksPage';
import { TutorialModal, TutorialsPage } from './pages/TutorialsPage';
import { HistoryPage } from './pages/HistoryPage';
import { MinePage } from './pages/MinePage';
import { SupportPage } from './pages/SupportPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const PUBLIC_PAGES = new Set<AppPage>([
  'home',
  'dashboard',
  'login',
  'register',
  'adminLogin',
  'adminDashboard',
]);

function FirstPayApp() {
  const [page, setPageState] = useState<AppPage>(() => pathToPage(window.location.pathname));
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('fp_lang');
      if (saved === 'bn' || saved === 'zh' || saved === 'ur' || saved === 'ar') {
        return saved;
      }
      return 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' || lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  const [balanceHidden, setBalanceHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fp_balance_hidden') === '1';
    } catch {
      return false;
    }
  });
  const [readNoticeCount, setReadNoticeCount] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('fp_notices_read') || '0');
    } catch {
      return 0;
    }
  });

  const t = getTranslator(lang);

  // Separate Admin Backend Session (held strictly in memory, never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);
  const [adminGateToken, setAdminGateToken] = useState<string | null>(null);
  const [premiumGateOpen, setPremiumGateOpen] = useState(false);
  const [sidebarPremiumRevealed, setSidebarPremiumRevealed] = useState(false);
  const sidebarTapCountRef = useRef(0);
  const sidebarTapTimerRef = useRef<number | null>(null);

  // Firebase User Auth State
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [emailVerifiedFlag, setEmailVerifiedFlag] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const pendingRefCodeRef = useRef<string | null>(null);

  // Public Catalogs & Live Stats
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [paymentNumbers, setPaymentNumbers] = useState<PaymentNumberItem[]>([]);
  const [supportLinks, setSupportLinks] = useState<SupportLinkItem[]>(DEFAULT_SUPPORT_LINKS);
  const [totalMembers, setTotalMembers] = useState<number>(0);
  const [banners, setBanners] = useState<BannerItem[]>(DEFAULT_BANNERS);
  const [tutorials, setTutorials] = useState<TutorialItem[]>(DEFAULT_TUTORIALS);
  const [tasks, setTasks] = useState<EarnTask[]>(DEFAULT_TASKS);
  const [marketTasks, setMarketTasks] = useState<MarketTaskItem[]>([]);
  const [marketTasksLoaded, setMarketTasksLoaded] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(DEFAULT_ANNOUNCEMENTS);

  // User Records
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [claims, setClaims] = useState<RewardClaimRecord[]>([]);
  const [myTaskClaims, setMyTaskClaims] = useState<TaskClaimRecord[]>([]);
  const [walletAccounts, setWalletAccounts] = useState<WalletAccountRecord[]>([]);

  // Admin Firestore Datasets
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allDeposits, setAllDeposits] = useState<DepositRecord[]>([]);
  const [allWithdrawals, setAllWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [allTransactions, setAllTransactions] = useState<TransactionRecord[]>([]);
  const [allTaskClaims, setAllTaskClaims] = useState<TaskClaimRecord[]>([]);
  const [earningReports, setEarningReports] = useState<EarningReport[]>([]);
  const [adminEmails, setAdminEmails] = useState<AdminEmailRecord[]>([]);
  const [adminUidRecords, setAdminUidRecords] = useState<Array<{ uid: string; email: string }>>([]);

  // UI Overlays
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [dailyEarningOpen, setDailyEarningOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [selectedTutorial, setSelectedTutorial] = useState<TutorialItem | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const adminTokenRef = useRef<string | null>(null);
  useEffect(() => {
    adminTokenRef.current = adminToken;
  }, [adminToken]);

  const clearAdminSession = useCallback(() => {
    const activeToken = adminTokenRef.current;
    adminTokenRef.current = null;
    if (activeToken) {
      void fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${activeToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminUser(null);
    setAdminGateToken(null);
  }, []);

  const navigate = useCallback(
    (nextPage: AppPage, replace = false) => {
      const target: AppPage =
        !firebaseUser && !PUBLIC_PAGES.has(nextPage) ? 'login' : nextPage;
      if (!isAdminRoute(target)) {
        clearAdminSession();
      }
      setPageState(target);
      const nextPath = PAGE_TO_PATH[target] || '/';
      if (window.location.pathname !== nextPath) {
        if (replace) {
          window.history.replaceState({ page: target }, '', nextPath);
        } else {
          window.history.pushState({ page: target }, '', nextPath);
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [firebaseUser, clearAdminSession]
  );

  useEffect(() => {
    const onPopState = () => {
      const nextPage = pathToPage(window.location.pathname);
      if (!isAdminRoute(nextPage)) {
        clearAdminSession();
      }
      setPageState(nextPage);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [clearAdminSession]);

  // Guard /admin/dashboard if no active in-memory admin session & gate
  useEffect(() => {
    if (page === 'adminDashboard' && (!adminToken || !adminUser || !adminGateToken)) {
      navigate('adminLogin', true);
    }
  }, [page, adminToken, adminUser, adminGateToken, navigate]);

  // Guard protected user pages before login, and leave auth pages once signed in
  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser && !PUBLIC_PAGES.has(page)) {
      navigate('login', true);
    } else if (firebaseUser && (page === 'login' || page === 'register')) {
      navigate('dashboard', true);
    }
  }, [authReady, firebaseUser, page, navigate]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem('fp_lang', next);
    } catch {
      // ignore
    }
  }, []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = makeSafeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const handleErrorToast = useCallback(
    (err: unknown, fallback: string) => {
      if (isQuotaError(err)) {
        pushToast('Daily database quota reached. Try again after midnight Pacific.', 'error');
        return;
      }
      pushToast(err instanceof Error ? err.message : fallback, 'error');
    },
    [pushToast]
  );

  // Startup connection check
  useEffect(() => {
    testConnection();
  }, []);

  // Load public non-PII catalogs
  const loadPublicCatalogs = useCallback(async () => {
    try {
      const [settingsSnap, bannerSnap, tutSnap, taskSnap, annSnap] = await Promise.all([
        getDoc(doc(db, 'settings', 'app')),
        getDocs(query(collection(db, 'banners'), limit(20))),
        getDocs(query(collection(db, 'tutorials'), limit(30))),
        getDocs(query(collection(db, 'tasks'), limit(30))),
        getDocs(query(collection(db, 'announcements'), limit(20))),
      ]);

      if (settingsSnap.exists()) {
        setSettings({ ...DEFAULT_SETTINGS, ...(settingsSnap.data() as AppSettings) });
      }
      if (!bannerSnap.empty) {
        setBanners(
          bannerSnap.docs
            .map((d) => d.data() as BannerItem)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        );
      }
      if (!tutSnap.empty) {
        setTutorials(
          tutSnap.docs
            .map((d) => d.data() as TutorialItem)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        );
      }
      if (!taskSnap.empty) {
        setTasks(
          taskSnap.docs
            .map((d) => d.data() as EarnTask)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        );
      }
      if (!annSnap.empty) {
        setAnnouncements(annSnap.docs.map((d) => d.data() as AnnouncementItem));
      }
    } catch {
      // Defaults remain visible if offline or unseeded
    }
  }, []);

  useEffect(() => {
    loadPublicCatalogs();
  }, [loadPublicCatalogs]);

  // Real-time listeners for global settings (Total Earning, Total Points, Rates) and live Member count
  useEffect(() => {
    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'app'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...(snap.data() as AppSettings) });
        }
      },
      () => {
        // Keep cached/default settings if offline or unseeded
      }
    );

    const unsubStats = onSnapshot(
      doc(db, 'stats', 'public'),
      (snap) => {
        if (snap.exists()) {
          const val = Number(snap.data()?.totalMembers ?? 0);
          setTotalMembers(Number.isFinite(val) && val >= 0 ? Math.round(val) : 0);
        }
      },
      () => {
        // Keep current count if offline or unseeded
      }
    );

    const unsubTutorials = onSnapshot(
      query(collection(db, 'tutorials'), limit(30)),
      (snap) => {
        if (!snap.empty) {
          setTutorials(
            snap.docs
              .map((d) => d.data() as TutorialItem)
              .sort((a, b) => (a.slot ?? 99) - (b.slot ?? 99) || a.sortOrder - b.sortOrder)
          );
        } else {
          setTutorials([]);
        }
      },
      () => {
        // Keep current tutorials if offline
      }
    );

    const unsubPaymentNumbers = onSnapshot(
      query(collection(db, 'paymentNumbers'), limit(30)),
      (snap) => {
        if (!snap.empty) {
          setPaymentNumbers(
            snap.docs
              .map((d) => d.data() as PaymentNumberItem)
              .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
          );
        } else {
          setPaymentNumbers([]);
        }
      },
      () => {
        // Keep current payment numbers if offline
      }
    );

    const unsubSupportLinks = onSnapshot(
      query(collection(db, 'supportLinks'), limit(30)),
      (snap) => {
        if (!snap.empty) {
          setSupportLinks(
            snap.docs
              .map((d) => d.data() as SupportLinkItem)
              .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
          );
        } else {
          setSupportLinks(DEFAULT_SUPPORT_LINKS);
        }
      },
      () => {
        // Keep current support links if offline
      }
    );

    const unsubMarketTasks = onSnapshot(
      query(collection(db, 'marketTasks'), limit(50)),
      (snap) => {
        setMarketTasks(
          snap.docs
            .map((d) => d.data() as MarketTaskItem)
            .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
        );
        setMarketTasksLoaded(true);
      },
      () => {
        setMarketTasksLoaded(true);
      }
    );

    return () => {
      unsubSettings();
      unsubStats();
      unsubTutorials();
      unsubPaymentNumbers();
      unsubSupportLinks();
      unsubMarketTasks();
    };
  }, []);

  // Apply referral code helper
  const applyReferralCodeInternal = useCallback(
    async (user: FirebaseUser, currentProfile: UserProfile, rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (currentProfile.referredBy) {
        return;
      }
      if (!code || code.length < 4 || code.length > 20 || !/^[A-Z0-9]+$/.test(code)) {
        throw new Error('Referral code must be at least 4 letters/numbers (A–Z, 0–9).');
      }
      if (code === currentProfile.referralCode.toUpperCase()) {
        throw new Error('You cannot use your own referral code.');
      }
      const lookupSnap = await getDoc(doc(db, 'referralCodes', code));
      if (!lookupSnap.exists()) {
        throw new Error('Referral code not found. Please check and try again.');
      }
      const lookup = lookupSnap.data() as { ownerId: string; ownerName: string; code: string };
      if (lookup.ownerId === user.uid) {
        throw new Error('You cannot use your own referral code.');
      }
      const refId = makeSafeId('ref');
      const batch = writeBatch(db);
      batch.set(doc(db, 'referrals', refId), {
        id: refId,
        referrerId: lookup.ownerId,
        referredId: user.uid,
        referredName: (currentProfile.displayName || 'First Pay User').slice(0, 80),
        referralCode: code,
        commissionBdt: 0,
        rewardPts: Math.max(0, Number(settings.referralBonusPts ?? 50)),
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', user.uid), {
        referredBy: code,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setProfile((prev) => (prev ? { ...prev, referredBy: code } : prev));
      pushToast(`Joined ${lookup.ownerName}'s team!`, 'success');
    },
    [settings.referralBonusPts, pushToast]
  );

  // Load user-specific private records
  const loadUserData = useCallback(
    async (user: FirebaseUser) => {
      const today = getTodayDateKey();
      const userRef = doc(db, 'users', user.uid);
      const isBootstrap =
        user.emailVerified && user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

      let adminFlag = isBootstrap;
      if (!adminFlag && user.emailVerified) {
        try {
          const admSnap = await getDoc(doc(db, 'admins', user.uid));
          if (admSnap.exists()) {
            adminFlag = true;
          } else if (user.email) {
            const key = emailToKey(user.email);
            if (key.length >= 3) {
              const emailSnap = await getDoc(doc(db, 'adminEmails', key));
              if (emailSnap.exists()) {
                await setDoc(doc(db, 'admins', user.uid), {
                  uid: user.uid,
                  email: user.email.toLowerCase(),
                  createdAt: serverTimestamp(),
                });
                adminFlag = true;
              }
            }
          }
        } catch {
          adminFlag = false;
        }
      }
      setIsFirebaseAdmin(adminFlag);

      let activeProfile: UserProfile | null = null;
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const existing = snap.data() as UserProfile;
          activeProfile =
            existing.todayDate !== today
              ? {
                  ...existing,
                  todayBuyBdt: 0,
                  todaySellBdt: 0,
                  todayRewardsPts: 0,
                  todayDate: today,
                }
              : existing;
          setProfile(activeProfile);
          // Backfill referralCodes lookup for older accounts so their code always works
          if (user.emailVerified && existing.referralCode && /^[A-Z0-9]{4,20}$/.test(existing.referralCode)) {
            void getDoc(doc(db, 'referralCodes', existing.referralCode))
              .then((refCodeSnap) => {
                if (!refCodeSnap.exists()) {
                  return setDoc(doc(db, 'referralCodes', existing.referralCode), {
                    code: existing.referralCode,
                    ownerId: user.uid,
                    ownerName: existing.displayName.slice(0, 80),
                    createdAt: serverTimestamp(),
                  });
                }
                return undefined;
              })
              .catch(() => {
                // ignore if offline or already exists
              });
          }
        } else if (user.emailVerified && user.email) {
          const referralCode = generateReferralCode(user.uid);
          const newProfile: Record<string, unknown> = {
            uid: user.uid,
            displayName: (user.displayName || user.email.split('@')[0] || 'First Pay User').slice(
              0,
              80
            ),
            email: user.email,
            photoURL: user.photoURL || '',
            role: isBootstrap ? 'admin' : 'user',
            status: 'active',
            balanceBdt: 0,
            usdtBalance: 0,
            rewardPoints: 0,
            chanceBalance: 1,
            referralCode,
            todayBuyBdt: 0,
            todaySellBdt: 0,
            todayRewardsPts: 0,
            todayDate: today,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          const statsRef = doc(db, 'stats', 'public');
          let statsExists = false;
          try {
            const statsSnap = await getDoc(statsRef);
            statsExists = statsSnap.exists();
          } catch {
            statsExists = false;
          }
          const regBatch = writeBatch(db);
          regBatch.set(userRef, newProfile);
          if (statsExists) {
            regBatch.update(statsRef, {
              totalMembers: increment(1),
              updatedAt: serverTimestamp(),
            });
          } else {
            regBatch.set(statsRef, {
              totalMembers: 1,
              updatedAt: serverTimestamp(),
            });
          }
          await regBatch.commit();
          try {
            await setDoc(doc(db, 'referralCodes', referralCode), {
              code: referralCode,
              ownerId: user.uid,
              ownerName: String(newProfile.displayName),
              createdAt: serverTimestamp(),
            });
          } catch {
            // ignore if already exists
          }
          const createdSnap = await getDoc(userRef);
          if (createdSnap.exists()) {
            activeProfile = createdSnap.data() as UserProfile;
            setProfile(activeProfile);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      // Apply optional referral code entered on /register
      if (pendingRefCodeRef.current && activeProfile && !activeProfile.referredBy) {
        const refToApply = pendingRefCodeRef.current;
        pendingRefCodeRef.current = null;
        try {
          await applyReferralCodeInternal(user, activeProfile, refToApply);
        } catch (err) {
          handleErrorToast(err, 'Could not apply referral code.');
        }
      } else {
        pendingRefCodeRef.current = null;
      }

      // Scoped private list queries (requires verified email per Firestore rules)
      if (user.emailVerified) {
        try {
          const [txSnap, rewardSnap, claimSnap, refSnap] = await Promise.all([
            getDocs(
              query(collection(db, 'transactions'), where('userId', '==', user.uid), limit(50))
            ),
            getDocs(query(collection(db, 'rewards'), where('userId', '==', user.uid), limit(50))),
            getDocs(
              query(collection(db, 'rewardClaims'), where('userId', '==', user.uid), limit(50))
            ),
            getDocs(
              query(collection(db, 'referrals'), where('referrerId', '==', user.uid), limit(50))
            ),
          ]);
          setTransactions(
            txSnap.docs
              .map((d) => d.data() as TransactionRecord)
              .sort((a, b) => String(b.id).localeCompare(String(a.id)))
          );
          const mergedMap = new Map<string, RewardClaimRecord>();
          claimSnap.docs.forEach((d) => {
            const item = d.data() as RewardClaimRecord;
            mergedMap.set(item.id, item);
          });
          rewardSnap.docs.forEach((d) => {
            const item = d.data() as RewardClaimRecord;
            mergedMap.set(item.id, item);
          });
          setClaims(
            Array.from(mergedMap.values()).sort((a, b) => String(b.id).localeCompare(String(a.id)))
          );
          setReferrals(refSnap.docs.map((d) => d.data() as ReferralRecord));
        } catch (err) {
          console.warn('Scoped user queries warning:', err);
        }
      }
    },
    [applyReferralCodeInternal, handleErrorToast]
  );

  const loadAdminData = useCallback(async () => {
    try {
      const [uSnap, dSnap, wSnap, tSnap, rSnap, tcSnap, aeSnap, aUidSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'deposits'), limit(100))),
        getDocs(query(collection(db, 'withdrawals'), limit(100))),
        getDocs(query(collection(db, 'transactions'), limit(100))),
        getDocs(query(collection(db, 'earningReports'), limit(50))),
        getDocs(query(collection(db, 'taskClaims'), limit(150))),
        getDocs(query(collection(db, 'adminEmails'), limit(50))),
        getDocs(query(collection(db, 'admins'), limit(50))),
      ]);
      setAllUsers(uSnap.docs.map((d) => d.data() as UserProfile));
      setAllDeposits(
        dSnap.docs
          .map((d) => d.data() as DepositRecord)
          .sort((a, b) => String(b.id).localeCompare(String(a.id)))
      );
      setAllWithdrawals(
        wSnap.docs
          .map((d) => d.data() as WithdrawalRecord)
          .sort((a, b) => String(b.id).localeCompare(String(a.id)))
      );
      setAllTransactions(
        tSnap.docs
          .map((d) => d.data() as TransactionRecord)
          .sort((a, b) => String(b.id).localeCompare(String(a.id)))
      );
      setEarningReports(
        rSnap.docs
          .map((d) => d.data() as EarningReport)
          .sort((a, b) => String(b.id).localeCompare(String(a.id)))
      );
      setAllTaskClaims(
        tcSnap.docs
          .map((d) => d.data() as TaskClaimRecord)
          .sort((a, b) => String(b.id).localeCompare(String(a.id)))
      );
      setAdminEmails(aeSnap.docs.map((d) => d.data() as AdminEmailRecord));
      setAdminUidRecords(
        aUidSnap.docs.map((d) => {
          const data = d.data() as { uid?: string; email?: string };
          return { uid: data.uid || d.id, email: String(data.email || '').toLowerCase() };
        })
      );
    } catch (err) {
      handleErrorToast(err, 'Unable to load admin records.');
    }
  }, [handleErrorToast]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setEmailVerifiedFlag(Boolean(user?.emailVerified));
      if (user) {
        try {
          await loadUserData(user);
        } catch (err) {
          handleErrorToast(err, 'Failed to sync user profile.');
        }
      } else {
        setProfile(null);
        setIsFirebaseAdmin(false);
        setTransactions([]);
        setReferrals([]);
        setClaims([]);
        setMyTaskClaims([]);
        setWalletAccounts([]);
        setAllUsers([]);
        setAllDeposits([]);
        setAllWithdrawals([]);
        setAllTransactions([]);
        setAllTaskClaims([]);
        setEarningReports([]);
        setAdminEmails([]);
        setAdminUidRecords([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [loadUserData, handleErrorToast]);

  // Real-time sync of the signed-in user's own balance & verified earning transactions
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !emailVerifiedFlag) return;
    const uid = firebaseUser.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const today = getTodayDateKey();
        const existing = snap.data() as UserProfile;
        setProfile(
          existing.todayDate !== today
            ? {
                ...existing,
                todayBuyBdt: 0,
                todaySellBdt: 0,
                todayRewardsPts: 0,
                todayDate: today,
              }
            : existing
        );
      },
      () => {
        // Keep last loaded profile if offline
      }
    );

    const unsubTx = onSnapshot(
      query(collection(db, 'transactions'), where('userId', '==', uid), limit(50)),
      (snap) => {
        setTransactions(
          snap.docs
            .map((d) => d.data() as TransactionRecord)
            .sort((a, b) => String(b.id).localeCompare(String(a.id)))
        );
      },
      () => {
        // Keep last loaded transactions if offline
      }
    );

    const unsubTaskClaims = onSnapshot(
      query(collection(db, 'taskClaims'), where('userId', '==', uid), limit(60)),
      (snap) => {
        setMyTaskClaims(
          snap.docs
            .map((d) => d.data() as TaskClaimRecord)
            .sort((a, b) => String(b.id).localeCompare(String(a.id)))
        );
      },
      () => {
        // Keep last loaded task claims if offline
      }
    );

    const unsubWalletAccounts = onSnapshot(
      query(collection(db, 'walletAccounts'), where('userId', '==', uid), limit(30)),
      (snap) => {
        setWalletAccounts(
          snap.docs
            .map((d) => d.data() as WalletAccountRecord)
            .sort((a, b) => String(b.id).localeCompare(String(a.id)))
        );
      },
      () => {
        // Keep last loaded wallet accounts if offline
      }
    );

    const unsubReferrals = onSnapshot(
      query(collection(db, 'referrals'), where('referrerId', '==', uid), limit(100)),
      (snap) => {
        setReferrals(
          snap.docs
            .map((d) => d.data() as ReferralRecord)
            .sort((a, b) => String(b.id).localeCompare(String(a.id)))
        );
      },
      () => {
        // Keep last loaded referrals if offline
      }
    );

    return () => {
      unsubProfile();
      unsubTx();
      unsubTaskClaims();
      unsubWalletAccounts();
      unsubReferrals();
    };
  }, [authReady, firebaseUser?.uid, emailVerifiedFlag]);

  // Auto-load Firestore admin datasets once both gates are active
  useEffect(() => {
    if (authReady && isFirebaseAdmin && adminToken && page === 'adminDashboard') {
      loadAdminData();
    }
  }, [authReady, isFirebaseAdmin, adminToken, page, loadAdminData]);

  // Persist balance visibility toggle
  const handleToggleBalance = () => {
    setBalanceHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('fp_balance_hidden', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleGoogleSignIn = async () => {
    pendingRefCodeRef.current = null;
    setAuthBusy(true);
    try {
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err || '');
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code || '')
            : '';
        if (msg.includes('DB_TIMEOUT') || code === 'auth/internal-error') {
          await setPersistence(auth, inMemoryPersistence).catch(() => {});
          await signInWithPopup(auth, googleProvider);
        } else {
          throw err;
        }
      }
      setAuthModalOpen(false);
      pushToast(
        lang === 'bn' ? 'ফার্স্ট পে-তে লগইন সফল হয়েছে।' : 'Signed in to First Pay.',
        'success'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    pushToast(
      lang === 'bn' ? 'ভেরিফিকেশন ইমেইল আবার পাঠানো হয়েছে।' : 'Verification email resent.',
      'info'
    );
  };

  const handleCheckVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    if (!auth.currentUser.emailVerified) {
      return false;
    }
    await auth.currentUser.getIdToken(true);
    setEmailVerifiedFlag(true);
    setFirebaseUser(auth.currentUser);
    await loadUserData(auth.currentUser);
    pushToast(
      lang === 'bn' ? 'জিমেইল ভেরিফাই সফল হয়েছে!' : 'Gmail verified!',
      'success'
    );
    return true;
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('home');
    pushToast('Signed out successfully.', 'info');
  };

  const handleCopy = (text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    pushToast(`${label} ${t('copied')}!`, 'success');
  };

  const handleMarkNoticesRead = () => {
    setReadNoticeCount(announcements.length);
    try {
      localStorage.setItem('fp_notices_read', String(announcements.length));
    } catch {
      // ignore
    }
    pushToast('All notifications marked read.', 'info');
  };

  // Actions: Submit Deposit / Buy Recharge Order (blocked when admin Coming Soon lock is ON)
  const handleSubmitDeposit = async (payload: {
    amountBdt: number;
    method: 'bkash' | 'nagad' | 'usdt';
    senderNumber: string;
    receiverNumber: string;
    txRef: string;
    screenshotDataUrl?: string;
  }) => {
    if (settings.buyComingSoon !== false) {
      throw new Error(t('comingSoonDesc'));
    }
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    if (
      (payload.method === 'bkash' && settings.bkashEnabled === false) ||
      (payload.method === 'nagad' && settings.nagadEnabled === false)
    ) {
      throw new Error(t('noMethodsEnabledNotice'));
    }
    const minBuy = Math.max(1, Number(settings.minBuyBdt ?? settings.minDepositBdt ?? 700));
    const maxBuy = Math.max(minBuy, Number(settings.maxBuyBdt ?? 999999));
    if (payload.amountBdt < minBuy) {
      throw new Error(`Minimum buy amount is ৳${minBuy}.`);
    }
    if (payload.amountBdt > maxBuy) {
      throw new Error(`Maximum buy amount is ৳${maxBuy}.`);
    }
    const refKey = normalizeTxRefKey(payload.txRef).slice(0, 100);
    if (refKey.length < 3) {
      throw new Error('Enter a valid Transaction ID / TxHash.');
    }

    // Duplicate TrxID pre-check
    const refSnap = await getDoc(doc(db, 'usedTxRefs', refKey));
    if (refSnap.exists()) {
      throw new Error(t('duplicateTxRefError'));
    }

    const id = makeSafeId('dep');
    const cleanBdt = Number(payload.amountBdt.toFixed(2));
    const rateBdt = 135;
    const bonusPct = 4;
    const totalBdtWithBonus = Number((cleanBdt * (1 + bonusPct / 100)).toFixed(2));
    const amountUsdt = Number((totalBdtWithBonus / rateBdt).toFixed(2));
    const hasProof = Boolean(payload.screenshotDataUrl);
    const cleanSender = payload.senderNumber.trim().slice(0, 120);
    const cleanReceiver = (payload.receiverNumber || '').trim().slice(0, 120);
    const cleanTxRef = payload.txRef.trim().toUpperCase().slice(0, 100);

    const depositDoc: Record<string, unknown> = {
      id,
      userId: firebaseUser.uid,
      userName: profile.displayName,
      userEmail: profile.email,
      amountUsdt,
      amountBdt: cleanBdt,
      rateBdt,
      method: payload.method,
      senderNumber: cleanSender,
      receiverNumber: cleanReceiver,
      txRef: cleanTxRef,
      hasProof,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const txDoc: Record<string, unknown> = {
      id,
      userId: firebaseUser.uid,
      userName: profile.displayName,
      userEmail: profile.email,
      type: 'buy',
      amountUsdt,
      amountBdt: cleanBdt,
      rateBdt,
      method: payload.method,
      accountNumber: cleanSender,
      txRef: cleanTxRef,
      status: 'pending',
      note: `USDT Recharge (USDT-BSC, 1 USDT ≈ ৳${rateBdt}, +${bonusPct}% bonus)`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'usedTxRefs', refKey), {
        refKey,
        userId: firebaseUser.uid,
        depositId: id,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'deposits', id), depositDoc);
      batch.set(doc(db, 'transactions', id), txDoc);
      if (hasProof && payload.screenshotDataUrl) {
        batch.set(doc(db, 'paymentProofs', id), {
          depositId: id,
          userId: firebaseUser.uid,
          dataUrl: payload.screenshotDataUrl,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();

      pushToast(`Deposit request for ৳${cleanBdt.toLocaleString('en-BD')} submitted for review.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `deposits/${id}`);
    }
  };

  // Actions: Submit Withdrawal (BDT-first, prevents overdraft)
  const handleSubmitWithdraw = async (payload: {
    amountBdt: number;
    method: 'bkash' | 'nagad';
    receiveNumber: string;
  }) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    const minWith = Math.max(1, Number(settings.minWithdrawBdt ?? 100));
    const cleanBdt = Number(payload.amountBdt.toFixed(2));
    if (cleanBdt < minWith) {
      throw new Error(`Minimum withdrawal is ৳${minWith}.`);
    }
    if (cleanBdt > profile.balanceBdt) {
      throw new Error(t('insufficientBalanceError'));
    }

    const id = makeSafeId('wdr');
    const withdrawalDoc = {
      id,
      userId: firebaseUser.uid,
      userName: profile.displayName,
      userEmail: profile.email,
      amountUsdt: 0,
      amountBdt: cleanBdt,
      rateBdt: 0,
      method: payload.method,
      receiveNumber: payload.receiveNumber,
      status: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const txDoc = {
      id,
      userId: firebaseUser.uid,
      userName: profile.displayName,
      userEmail: profile.email,
      type: 'sell' as const,
      amountUsdt: 0,
      amountBdt: cleanBdt,
      rateBdt: 0,
      method: payload.method,
      accountNumber: payload.receiveNumber,
      status: 'pending' as const,
      note: 'BDT Withdrawal Request',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'withdrawals', id), withdrawalDoc);
      batch.set(doc(db, 'transactions', id), txDoc);
      await batch.commit();

      pushToast(`Withdrawal request for ৳${cleanBdt.toLocaleString('en-BD')} submitted.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `withdrawals/${id}`);
    }
  };

  // Actions: Sell USDT (legacy USDT Sell page)
  const handleSubmitSell = async (payload: {
    amountUsdt: number;
    method: 'nagad' | 'bkash';
    accountNumber: string;
  }) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    const id = makeSafeId('sell');
    const amountBdt = Number((payload.amountUsdt * settings.sellRateBdt).toFixed(2));
    const withdrawalDoc = {
      id,
      userId: firebaseUser.uid,
      userName: profile.displayName,
      userEmail: profile.email,
      amountUsdt: payload.amountUsdt,
      amountBdt,
      rateBdt: settings.sellRateBdt,
      method: payload.method,
      receiveNumber: payload.accountNumber,
      status: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const txDoc = {
      id,
      userId: firebaseUser.uid,
      userName: profile.displayName,
      userEmail: profile.email,
      type: 'sell' as const,
      amountUsdt: payload.amountUsdt,
      amountBdt,
      rateBdt: settings.sellRateBdt,
      method: payload.method,
      accountNumber: payload.accountNumber,
      status: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'withdrawals', id), withdrawalDoc);
      batch.set(doc(db, 'transactions', id), txDoc);
      await batch.commit();

      pushToast(`Withdrawal request for ${payload.amountUsdt} USDT submitted.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `withdrawals/${id}`);
    }
  };

  // Actions: Save Wallet (writes wallets/{uid} + updates user payout fields)
  const handleSaveWallet = async (payload: {
    nagadNumber: string;
    bkashNumber: string;
    preferredMethod: 'nagad' | 'bkash';
  }) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'wallets', firebaseUser.uid), {
        userId: firebaseUser.uid,
        nagadNumber: payload.nagadNumber,
        bkashNumber: payload.bkashNumber,
        preferredMethod: payload.preferredMethod,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', firebaseUser.uid), {
        nagadNumber: payload.nagadNumber,
        bkashNumber: payload.bkashNumber,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setProfile({
        ...profile,
        nagadNumber: payload.nagadNumber,
        bkashNumber: payload.bkashNumber,
      });
      pushToast('Wallet numbers saved.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save wallet numbers.');
    }
  };

  // Actions: Add Linked Wallet Account (stores salted SHA-256 hash only — never plaintext password/PIN)
  const handleAddWalletAccount = async (payload: {
    provider: WalletAccountProvider;
    accountNumber: string;
    password: string;
  }) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    const cleanNum = payload.accountNumber.trim().slice(0, 24);
    if (cleanNum.length < 4) {
      throw new Error('Enter a valid account number.');
    }
    if (payload.password.trim().length < 4) {
      throw new Error('Password / PIN must be at least 4 characters.');
    }

    const { salt, hash } = await hashWalletPin(payload.password.trim());
    const id = makeSafeId('wal');

    try {
      await setDoc(doc(db, 'walletAccounts', id), {
        id,
        userId: firebaseUser.uid,
        provider: payload.provider,
        accountNumber: cleanNum,
        disabled: false,
        autoPayEnabled: false,
        autoPayLimitBdt: 0,
        pinSalt: salt,
        pinHash: hash,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast(t('walletAccountSavedMsg'), 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `walletAccounts/${id}`);
    }
  };

  const handleUpdateWalletAccount = async (
    account: WalletAccountRecord,
    updates: {
      accountNumber?: string;
      label?: string;
      disabled?: boolean;
      autoPayEnabled?: boolean;
      autoPayLimitBdt?: number;
      newPassword?: string;
    }
  ) => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.accountNumber !== undefined) {
      patch.accountNumber = updates.accountNumber.trim().slice(0, 24);
    }
    if (updates.label !== undefined) {
      patch.label = updates.label.trim().slice(0, 40);
    }
    if (updates.disabled !== undefined) {
      patch.disabled = Boolean(updates.disabled);
    }
    if (updates.autoPayEnabled !== undefined) {
      patch.autoPayEnabled = Boolean(updates.autoPayEnabled);
    }
    if (updates.autoPayLimitBdt !== undefined) {
      patch.autoPayLimitBdt = Math.max(0, Math.min(10000000, Number(updates.autoPayLimitBdt) || 0));
    }
    if (updates.newPassword && updates.newPassword.trim().length >= 4) {
      const { salt, hash } = await hashWalletPin(updates.newPassword.trim());
      patch.pinSalt = salt;
      patch.pinHash = hash;
    }

    try {
      await updateDoc(doc(db, 'walletAccounts', account.id), patch);
      if (updates.disabled !== undefined && Object.keys(updates).length <= 2) {
        pushToast(
          updates.disabled ? t('walletDisabledMsg') : t('walletEnabledMsg'),
          updates.disabled ? 'info' : 'success'
        );
      } else {
        pushToast(t('walletUpdatedMsg'), 'success');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `walletAccounts/${account.id}`);
    }
  };

  const handleDeleteWalletAccount = async (id: string) => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await deleteDoc(doc(db, 'walletAccounts', id));
      pushToast(t('walletAccountDeletedMsg'), 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to remove wallet account.');
    }
  };

  // Actions: Daily Check-In (writes rewards/{id} + users/{uid})
  const handleDailyCheckIn = async () => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    const today = getTodayDateKey();
    if (profile.dailyCheckInAt === today) {
      pushToast('Already checked in today!', 'info');
      return;
    }
    const pts = Math.min(settings.dailyCheckInPts, 500);
    const nextPts = profile.rewardPoints + pts;
    const baseTodayPts = profile.todayDate === today ? profile.todayRewardsPts : 0;
    const nextTodayPts = baseTodayPts + pts;
    const rewardId = makeSafeId('checkin');
    const rewardRecord = {
      id: rewardId,
      userId: firebaseUser.uid,
      kind: 'checkin' as const,
      title: 'Daily Check-In Bonus',
      pointsDelta: pts,
      chancesDelta: 0,
      dateKey: today,
      createdAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', firebaseUser.uid), {
        rewardPoints: nextPts,
        dailyCheckInAt: today,
        todayRewardsPts: nextTodayPts,
        todayDate: today,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'rewards', rewardId), rewardRecord);
      await batch.commit();

      setProfile({
        ...profile,
        rewardPoints: nextPts,
        dailyCheckInAt: today,
        todayRewardsPts: nextTodayPts,
        todayDate: today,
      });
      setClaims((prev) => [{ ...rewardRecord, createdAt: new Date().toISOString() }, ...prev]);
      pushToast(`Claimed +${pts} PTS daily bonus!`, 'success');
    } catch (err) {
      handleErrorToast(err, 'Could not complete daily check-in.');
    }
  };

  // Actions: Complete Earn Task
  const handleCompleteTask = async (task: EarnTask) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    const today = getTodayDateKey();
    const pts = Math.min(task.points, 500);
    const ch = Math.min(task.chances, 3);
    const nextPts = profile.rewardPoints + pts;
    const nextCh = profile.chanceBalance + ch;
    const baseTodayPts = profile.todayDate === today ? profile.todayRewardsPts : 0;
    const nextTodayPts = baseTodayPts + pts;
    const rewardId = makeSafeId('task');
    const rewardRecord = {
      id: rewardId,
      userId: firebaseUser.uid,
      kind: 'task' as const,
      taskId: task.id,
      title: task.title,
      pointsDelta: pts,
      chancesDelta: ch,
      dateKey: today,
      createdAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', firebaseUser.uid), {
        rewardPoints: nextPts,
        chanceBalance: nextCh,
        todayRewardsPts: nextTodayPts,
        todayDate: today,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'rewards', rewardId), rewardRecord);
      await batch.commit();

      setProfile({
        ...profile,
        rewardPoints: nextPts,
        chanceBalance: nextCh,
        todayRewardsPts: nextTodayPts,
        todayDate: today,
      });
      setClaims((prev) => [{ ...rewardRecord, createdAt: new Date().toISOString() }, ...prev]);
      pushToast(`Completed "${task.title}" (+${pts} PTS)!`, 'success');
    } catch (err) {
      handleErrorToast(err, 'Could not claim task reward.');
    }
  };

  // Actions: Apply Referral Code
  const handleApplyReferralCode = async (code: string) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    await applyReferralCodeInternal(firebaseUser, profile, code);
  };

  // Actions: Save Profile
  const handleSaveProfile = async (updates: {
    displayName: string;
    phone: string;
    nagadNumber: string;
    bkashNumber: string;
  }) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        displayName: updates.displayName,
        phone: updates.phone,
        updatedAt: serverTimestamp(),
      });
      setProfile({
        ...profile,
        displayName: updates.displayName,
        phone: updates.phone,
      });
      pushToast('Profile saved.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save profile.');
    }
  };

  // Admin Backend API Helpers
  const handleLogAdminActivity = useCallback(
    async (action: string, detail: string) => {
      if (!adminToken) return;
      try {
        await fetch('/api/admin/logs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ action, detail }),
        });
      } catch {
        // ignore non-critical log failure
      }
    },
    [adminToken]
  );

  const handleAdminLogout = async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // ignore
      }
    }
    setAdminToken(null);
    setAdminUser(null);
    setAdminGateToken(null);
    navigate('home', true);
    pushToast('Admin session closed.', 'info');
  };

  const handleOpenPremiumGate = () => {
    clearAdminSession();
    setPremiumGateOpen(true);
  };

  // Admin on-demand screenshot proof loader
  const handleLoadPaymentProof = async (depositId: string): Promise<string | null> => {
    try {
      const snap = await getDoc(doc(db, 'paymentProofs', depositId));
      if (!snap.exists()) return null;
      return String(snap.data()?.dataUrl || '') || null;
    } catch (err) {
      handleErrorToast(err, 'Unable to load payment screenshot.');
      return null;
    }
  };

  // Admin Firestore Review Deposit (atomic runTransaction prevents double processing)
  const handleReviewDeposit = async (dep: DepositRecord, decision: 'approved' | 'rejected') => {
    try {
      const today = getTodayDateKey();
      await runTransaction(db, async (tx) => {
        const depRef = doc(db, 'deposits', dep.id);
        const depSnap = await tx.get(depRef);
        if (!depSnap.exists()) {
          throw new Error('Deposit request no longer exists.');
        }
        const currentDep = depSnap.data() as DepositRecord;
        if (currentDep.status !== 'pending') {
          throw new Error('This deposit has already been processed.');
        }

        const txRef = doc(db, 'transactions', dep.id);
        const txSnap = await tx.get(txRef);
        const userRef = doc(db, 'users', currentDep.userId);
        const userSnap = decision === 'approved' ? await tx.get(userRef) : null;

        tx.update(depRef, {
          status: decision,
          updatedAt: serverTimestamp(),
        });
        if (txSnap.exists()) {
          tx.update(txRef, {
            status: decision,
            updatedAt: serverTimestamp(),
          });
        }

        if (decision === 'approved' && userSnap?.exists()) {
          const target = userSnap.data() as UserProfile;
          const nextBalanceBdt = Number((target.balanceBdt + currentDep.amountBdt).toFixed(2));
          const nextUsdtBalance = Number((target.usdtBalance + currentDep.amountUsdt).toFixed(2));
          const baseBuy = target.todayDate === today ? target.todayBuyBdt : 0;
          const nextTodayBuy = Number((baseBuy + currentDep.amountBdt).toFixed(2));
          tx.update(userRef, {
            balanceBdt: nextBalanceBdt,
            usdtBalance: nextUsdtBalance,
            todayBuyBdt: nextTodayBuy,
            todayDate: today,
            updatedAt: serverTimestamp(),
          });
        }
      });

      pushToast(`Deposit ${decision}.`, 'success');
      await loadAdminData();
    } catch (err) {
      handleErrorToast(err, 'Failed to review deposit.');
    }
  };

  // Admin Firestore Review Withdrawal (atomic runTransaction prevents double processing & negative balances)
  const handleReviewWithdrawal = async (w: WithdrawalRecord, decision: 'approved' | 'rejected') => {
    try {
      const today = getTodayDateKey();
      await runTransaction(db, async (tx) => {
        const wRef = doc(db, 'withdrawals', w.id);
        const wSnap = await tx.get(wRef);
        if (!wSnap.exists()) {
          throw new Error('Withdrawal request no longer exists.');
        }
        const currentW = wSnap.data() as WithdrawalRecord;
        if (currentW.status !== 'pending') {
          throw new Error('This withdrawal has already been processed.');
        }

        const txRef = doc(db, 'transactions', w.id);
        const txSnap = await tx.get(txRef);
        const userRef = doc(db, 'users', currentW.userId);
        const userSnap = decision === 'approved' ? await tx.get(userRef) : null;

        if (decision === 'approved' && userSnap?.exists()) {
          const target = userSnap.data() as UserProfile;
          if (currentW.amountUsdt > 0) {
            if (target.usdtBalance < currentW.amountUsdt) {
              throw new Error('Insufficient USDT balance. Cannot approve withdrawal.');
            }
          } else if (target.balanceBdt < currentW.amountBdt) {
            throw new Error(
              'Insufficient account balance. Cannot approve withdrawal (prevents negative balance).'
            );
          }

          const nextBalanceBdt =
            currentW.amountUsdt > 0
              ? target.balanceBdt
              : Number((target.balanceBdt - currentW.amountBdt).toFixed(2));
          const nextUsdtBalance =
            currentW.amountUsdt > 0
              ? Number((target.usdtBalance - currentW.amountUsdt).toFixed(2))
              : target.usdtBalance;
          const baseSell = target.todayDate === today ? target.todaySellBdt : 0;
          const nextTodaySell = Number((baseSell + currentW.amountBdt).toFixed(2));
          tx.update(userRef, {
            balanceBdt: nextBalanceBdt,
            usdtBalance: nextUsdtBalance,
            todaySellBdt: nextTodaySell,
            todayDate: today,
            updatedAt: serverTimestamp(),
          });
        }

        tx.update(wRef, {
          status: decision,
          updatedAt: serverTimestamp(),
        });
        if (txSnap.exists()) {
          tx.update(txRef, {
            status: decision,
            updatedAt: serverTimestamp(),
          });
        }
      });

      pushToast(`Withdrawal ${decision}.`, 'success');
      await loadAdminData();
    } catch (err) {
      handleErrorToast(err, 'Failed to review withdrawal.');
    }
  };

  const handleUpdateUser = async (userId: string, updates: Partial<UserProfile>) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      pushToast('User updated.', 'success');
      await loadAdminData();
      if (userId === firebaseUser?.uid && firebaseUser) {
        await loadUserData(firebaseUser);
      }
    } catch (err) {
      handleErrorToast(err, 'Unable to update user.');
    }
  };

  const handleAdminEditUserBalance = async (
    target: UserProfile,
    next: { balanceBdt: number; usdtBalance: number; rewardPoints: number },
    _mode: 'set' | 'add' | 'deduct',
    customNote?: string
  ) => {
    const curBdt = Number(target.balanceBdt ?? 0);
    const deltaBdt = Number((next.balanceBdt - curBdt).toFixed(2));
    const trimmedNote = (customNote || '').trim().slice(0, 180);

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', target.uid), {
        balanceBdt: next.balanceBdt,
        usdtBalance: next.usdtBalance,
        rewardPoints: next.rewardPoints,
        updatedAt: serverTimestamp(),
      });

      if (deltaBdt > 0) {
        const depId = makeSafeId('dep_adm');
        const noteText =
          trimmedNote ||
          (lang === 'bn'
            ? `অ্যাডমিন প্যানেল থেকে ৳${deltaBdt.toLocaleString('en-BD')} পেমেন্ট এড করা হয়েছে`
            : `Admin added payment: ৳${deltaBdt.toLocaleString('en-BD')}`);

        batch.set(doc(db, 'deposits', depId), {
          id: depId,
          userId: target.uid,
          userName: (target.displayName || 'User').slice(0, 80),
          userEmail: (target.email || '').slice(0, 120),
          amountUsdt: 0,
          amountBdt: deltaBdt,
          rateBdt: 0,
          method: 'bkash',
          senderNumber: 'Admin Panel',
          txRef: depId.toUpperCase().slice(0, 90),
          status: 'approved',
          note: noteText.slice(0, 240),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(doc(db, 'transactions', depId), {
          id: depId,
          userId: target.uid,
          userName: (target.displayName || 'User').slice(0, 80),
          userEmail: (target.email || '').slice(0, 120),
          type: 'buy',
          amountUsdt: 0,
          amountBdt: deltaBdt,
          rateBdt: 0,
          method: 'bkash',
          accountNumber: 'Admin Panel',
          txRef: depId.toUpperCase().slice(0, 90),
          status: 'approved',
          note: noteText.slice(0, 240),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (deltaBdt < 0) {
        const deductBdt = Number(Math.abs(deltaBdt).toFixed(2));
        const wId = makeSafeId('wd_adm');
        const noteText =
          trimmedNote ||
          (lang === 'bn'
            ? `অ্যাডমিন প্যানেল থেকে ৳${deductBdt.toLocaleString('en-BD')} ব্যালেন্স কাটা হয়েছে`
            : `Admin deducted balance: ৳${deductBdt.toLocaleString('en-BD')}`);

        batch.set(doc(db, 'withdrawals', wId), {
          id: wId,
          userId: target.uid,
          userName: (target.displayName || 'User').slice(0, 80),
          userEmail: (target.email || '').slice(0, 120),
          amountUsdt: 0,
          amountBdt: deductBdt,
          rateBdt: 0,
          method: 'bkash',
          receiveNumber: 'Admin Panel',
          status: 'approved',
          note: noteText.slice(0, 240),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(doc(db, 'transactions', wId), {
          id: wId,
          userId: target.uid,
          userName: (target.displayName || 'User').slice(0, 80),
          userEmail: (target.email || '').slice(0, 120),
          type: 'sell',
          amountUsdt: 0,
          amountBdt: deductBdt,
          rateBdt: 0,
          method: 'bkash',
          accountNumber: 'Admin Panel',
          status: 'approved',
          note: noteText.slice(0, 240),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      pushToast(
        deltaBdt > 0
          ? lang === 'bn'
            ? `৳${deltaBdt.toLocaleString('en-BD')} পেমেন্ট এড করা হয়েছে এবং ডিপোজিট হিস্ট্রিতে যুক্ত হয়েছে।`
            : `Added ৳${deltaBdt.toLocaleString('en-BD')} (logged in Deposit history).`
          : deltaBdt < 0
            ? lang === 'bn'
              ? `৳${Math.abs(deltaBdt).toLocaleString('en-BD')} ব্যালেন্স কাটা হয়েছে এবং উইথড্র হিস্ট্রিতে যুক্ত হয়েছে।`
              : `Deducted ৳${Math.abs(deltaBdt).toLocaleString('en-BD')} (logged in Withdraw history).`
            : lang === 'bn'
              ? 'ব্যালেন্স আপডেট হয়েছে।'
              : 'Balance updated.',
        'success'
      );
      await loadAdminData();
      if (target.uid === firebaseUser?.uid && firebaseUser) {
        await loadUserData(firebaseUser);
      }
    } catch (err) {
      handleErrorToast(err, 'Unable to update user balance.');
      throw err;
    }
  };

  const handleGrantAdminEmail = async (rawEmail: string, displayName?: string) => {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      pushToast(
        lang === 'bn' ? 'সঠিক ইমেইল ঠিকানা লিখুন।' : 'Please enter a valid email address.',
        'error'
      );
      return;
    }
    const key = emailToKey(email);
    if (key.length < 3) {
      pushToast('Invalid email address.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      const addedBy = (firebaseUser?.email || adminUser?.adminId || 'admin').slice(0, 120);
      batch.set(doc(db, 'adminEmails', key), {
        emailKey: key,
        email: email.slice(0, 120),
        displayName: (displayName || '').trim().slice(0, 80),
        addedBy,
        createdAt: serverTimestamp(),
      });

      const matchedUser = allUsers.find((u) => u.email.trim().toLowerCase() === email);
      if (matchedUser) {
        batch.set(doc(db, 'admins', matchedUser.uid), {
          uid: matchedUser.uid,
          email: email.slice(0, 120),
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      pushToast(
        lang === 'bn'
          ? `${email} কে অ্যাডমিন প্যানেল এক্সেস দেওয়া হয়েছে।`
          : `Granted Admin Panel access to ${email}.`,
        'success'
      );
      await loadAdminData();
    } catch (err) {
      handleErrorToast(err, 'Unable to grant admin email access.');
      throw err;
    }
  };

  const handleRevokeAdminEmail = async (record: AdminEmailRecord) => {
    const normalized = record.email.trim().toLowerCase();
    if (normalized === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      pushToast(
        lang === 'bn'
          ? 'প্রাইমারি অ্যাডমিন ইমেইল রিমুভ করা যাবে না।'
          : 'Primary bootstrap admin email cannot be removed.',
        'error'
      );
      return;
    }
    if (firebaseUser?.email?.toLowerCase() === normalized) {
      pushToast(
        lang === 'bn'
          ? 'নিজের বর্তমান অ্যাডমিন ইমেইল রিমুভ করা যাবে না।'
          : 'You cannot revoke your own active admin email.',
        'error'
      );
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'adminEmails', record.emailKey));
      adminUidRecords
        .filter((r) => r.email === normalized && r.uid !== firebaseUser?.uid)
        .forEach((r) => {
          batch.delete(doc(db, 'admins', r.uid));
        });
      await batch.commit();
      pushToast(
        lang === 'bn'
          ? `${normalized} এর অ্যাডমিন এক্সেস বাতিল করা হয়েছে।`
          : `Revoked Admin Panel access for ${normalized}.`,
        'info'
      );
      await loadAdminData();
    } catch (err) {
      handleErrorToast(err, 'Unable to revoke admin email access.');
      throw err;
    }
  };

  const handleCreditUserEarning = async (
    target: UserProfile,
    amountBdt: number,
    note: string
  ) => {
    const cleanAmount = Number(Math.max(0, amountBdt).toFixed(2));
    if (cleanAmount <= 0) return;
    const txId = makeSafeId('earn');
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', target.uid), {
        balanceBdt: Number((target.balanceBdt + cleanAmount).toFixed(2)),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'transactions', txId), {
        id: txId,
        userId: target.uid,
        userName: target.displayName,
        userEmail: target.email,
        type: 'reward',
        amountUsdt: 0,
        amountBdt: cleanAmount,
        rateBdt: 0,
        method: 'reward',
        accountNumber: 'Balance',
        status: 'approved',
        note: (note || 'Verified Earning').slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      pushToast(`Credited +৳${cleanAmount} earning to ${target.displayName}.`, 'success');
      await loadAdminData();
    } catch (err) {
      handleErrorToast(err, 'Unable to credit verified earning.');
    }
  };

  const handleSaveSettings = async (next: AppSettings) => {
    try {
      const trimmedInvite = (next.inviteLinkUrl || '').trim().slice(0, 500);
      if (trimmedInvite && !isSafeHttpUrl(trimmedInvite)) {
        pushToast('Invite link must start with http:// or https://', 'error');
        return;
      }
      const cleanNext: AppSettings = {
        ...next,
        inviteLinkUrl: trimmedInvite,
      };
      await setDoc(doc(db, 'settings', 'app'), {
        ...cleanNext,
        updatedAt: serverTimestamp(),
      });
      setSettings(cleanNext);
      pushToast('Settings saved.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save settings.');
    }
  };

  const handleUpdateTotalEarning = async (newTotalBdt: number, note: string) => {
    const cleanNew = Number(Math.max(0, Number(newTotalBdt) || 0).toFixed(2));
    const prevTotal = Number((settings.totalEarningBdt ?? 0).toFixed(2));
    const deltaBdt = Number((cleanNew - prevTotal).toFixed(2));
    const reportId = makeSafeId('rep');
    const dateKey = getTodayDateKey();
    const updatedBy = (adminUser?.adminId || 'admin').slice(0, 80);
    const cleanNote = note.trim().slice(0, 200);
    const nextSettings: AppSettings = { ...settings, totalEarningBdt: cleanNew };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'settings', 'app'), {
        ...nextSettings,
        updatedAt: serverTimestamp(),
      });
      const reportDoc: Record<string, unknown> = {
        id: reportId,
        dateKey,
        previousTotalBdt: prevTotal,
        newTotalBdt: cleanNew,
        deltaBdt,
        updatedBy,
        createdAt: serverTimestamp(),
      };
      if (cleanNote) {
        reportDoc.note = cleanNote;
      }
      batch.set(doc(db, 'earningReports', reportId), reportDoc);
      await batch.commit();

      setSettings(nextSettings);
      setEarningReports((prev) => [
        {
          id: reportId,
          dateKey,
          previousTotalBdt: prevTotal,
          newTotalBdt: cleanNew,
          deltaBdt,
          note: cleanNote || undefined,
          updatedBy,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      pushToast(`Total earning updated to ৳${cleanNew.toLocaleString('en-BD')}.`, 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to update total earning.');
    }
  };

  const handleSavePublicStats = async (nextMembers: number) => {
    const clean = Math.max(0, Math.round(Number(nextMembers) || 0));
    try {
      await setDoc(doc(db, 'stats', 'public'), {
        totalMembers: clean,
        updatedAt: serverTimestamp(),
      });
      setTotalMembers(clean);
      pushToast(`Member count synced (${clean}).`, 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to update member count.');
    }
  };

  const handleSaveTask = async (task: EarnTask) => {
    try {
      await setDoc(doc(db, 'tasks', task.id), {
        ...task,
        updatedAt: serverTimestamp(),
      });
      setTasks((prev) => [...prev.filter((item) => item.id !== task.id), task]);
      pushToast('Task saved.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save task.');
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', id));
      setTasks((prev) => prev.filter((item) => item.id !== id));
      pushToast('Task deleted.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to delete task.');
    }
  };

  const handleSaveBanner = async (banner: BannerItem) => {
    try {
      await setDoc(doc(db, 'banners', banner.id), {
        ...banner,
        updatedAt: serverTimestamp(),
      });
      setBanners((prev) => [...prev.filter((b) => b.id !== banner.id), banner]);
      pushToast('Banner published.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save banner.');
    }
  };

  const handleDeleteBanner = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'banners', id));
      setBanners((prev) => prev.filter((b) => b.id !== id));
      pushToast('Banner removed.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to delete banner.');
    }
  };

  const handleSaveTutorial = async (tutorial: TutorialItem) => {
    try {
      await setDoc(doc(db, 'tutorials', tutorial.id), {
        ...tutorial,
        updatedAt: serverTimestamp(),
      });
      setTutorials((prev) => [...prev.filter((item) => item.id !== tutorial.id), tutorial]);
      pushToast('Tutorial published.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save tutorial.');
    }
  };

  const handleDeleteTutorial = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tutorials', id));
      setTutorials((prev) => prev.filter((item) => item.id !== id));
      pushToast('Tutorial removed.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to delete tutorial.');
    }
  };

  const handleSavePaymentNumber = async (item: PaymentNumberItem) => {
    try {
      const cleanItem: PaymentNumberItem = {
        id: item.id,
        method: item.method,
        number: item.number.trim().slice(0, 24),
        label: (item.label || '').trim().slice(0, 40),
        instructions: (item.instructions || '').trim().slice(0, 400),
        active: Boolean(item.active),
        sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
      };
      await setDoc(doc(db, 'paymentNumbers', cleanItem.id), {
        ...cleanItem,
        updatedAt: serverTimestamp(),
      });
      setPaymentNumbers((prev) =>
        [...prev.filter((p) => p.id !== cleanItem.id), cleanItem].sort(
          (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
        )
      );
      pushToast('Payment number saved.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save payment number.');
    }
  };

  const handleDeletePaymentNumber = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'paymentNumbers', id));
      setPaymentNumbers((prev) => prev.filter((p) => p.id !== id));
      pushToast('Payment number deleted.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to delete payment number.');
    }
  };

  const handleSaveSupportLink = async (item: SupportLinkItem) => {
    try {
      const cleanItem: SupportLinkItem = {
        id: item.id,
        title: item.title.trim().slice(0, 80),
        subtitle: (item.subtitle || '').trim().slice(0, 140),
        url: item.url.trim().slice(0, 500),
        iconKey: item.iconKey,
        iconDataUrl: item.iconDataUrl && /^data:image\/(png|jpeg|webp);base64,/.test(item.iconDataUrl)
          ? item.iconDataUrl.slice(0, 60000)
          : '',
        active: Boolean(item.active),
        sortOrder: Math.max(0, Math.min(1000, Number(item.sortOrder) || 0)),
      };
      await setDoc(doc(db, 'supportLinks', cleanItem.id), {
        ...cleanItem,
        updatedAt: serverTimestamp(),
      });
      setSupportLinks((prev) =>
        [...prev.filter((s) => s.id !== cleanItem.id), cleanItem].sort(
          (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
        )
      );
      pushToast('Support link saved.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save support link.');
    }
  };

  const handleDeleteSupportLink = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'supportLinks', id));
      setSupportLinks((prev) => prev.filter((s) => s.id !== id));
      pushToast('Support link deleted.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to delete support link.');
    }
  };

  const handleReorderSupportLinks = async (items: SupportLinkItem[]) => {
    try {
      const batch = writeBatch(db);
      items.forEach((item, idx) => {
        batch.set(doc(db, 'supportLinks', item.id), {
          id: item.id,
          title: item.title.trim().slice(0, 80),
          subtitle: (item.subtitle || '').trim().slice(0, 140),
          url: item.url.trim().slice(0, 500),
          iconKey: item.iconKey,
          iconDataUrl: item.iconDataUrl || '',
          active: Boolean(item.active),
          sortOrder: idx + 1,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      setSupportLinks(items.map((it, idx) => ({ ...it, sortOrder: idx + 1 })));
      pushToast('Support order updated.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to reorder support links.');
    }
  };

  const handleSeedDefaultSupportLinks = async () => {
    try {
      const batch = writeBatch(db);
      DEFAULT_SUPPORT_LINKS.forEach((item) => {
        batch.set(doc(db, 'supportLinks', item.id), {
          ...item,
          subtitle: item.subtitle || '',
          iconDataUrl: '',
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      setSupportLinks(DEFAULT_SUPPORT_LINKS);
      pushToast('Default support channels loaded.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to load default support channels.');
    }
  };

  // YOUR EARNING Task Marketplace Handlers (Strictly fixed 4.00% reward rate)
  const handleSaveMarketTask = async (task: MarketTaskItem, isNew: boolean) => {
    try {
      const cleanAmount = Number(Math.max(1, Number(task.taskAmountBdt) || 1).toFixed(2));
      const verifiedReward = calculateTaskRewardBdt(cleanAmount);
      const taskDoc: Record<string, unknown> = {
        id: task.id,
        name: task.name.trim().slice(0, 100),
        category: task.category,
        taskAmountBdt: cleanAmount,
        rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
        rewardAmountBdt: verifiedReward,
        paymentProvider: inferPaymentProvider(task),
        logoDataUrl: '',
        targetUrl: (task.targetUrl || '').trim().slice(0, 500),
        cancelLimit: Math.max(0, Math.min(100, Math.round(Number(task.cancelLimit) || 0))),
        cancellationCount: Math.max(
          0,
          Math.min(100000, Math.round(Number(task.cancellationCount) || 0))
        ),
        maxClaims: Math.max(0, Math.min(100000, Math.round(Number(task.maxClaims) || 0))),
        active: Boolean(task.active),
        available: Boolean(task.available),
        sortOrder: Math.max(0, Math.min(1000, Number(task.sortOrder) || 0)),
        createdAt: isNew || !task.createdAt ? serverTimestamp() : task.createdAt,
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'marketTasks', task.id), taskDoc);
      pushToast(isNew ? 'Task created.' : 'Task updated.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to save task.');
      throw err;
    }
  };

  const handleSeedSampleMarketTasks = async () => {
    try {
      const batch = writeBatch(db);
      DEFAULT_MARKET_TASKS.forEach((task) => {
        const cleanAmount = Number(task.taskAmountBdt.toFixed(2));
        batch.set(doc(db, 'marketTasks', task.id), {
          id: task.id,
          name: task.name,
          category: task.category,
          taskAmountBdt: cleanAmount,
          rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
          rewardAmountBdt: calculateTaskRewardBdt(cleanAmount),
          paymentProvider: inferPaymentProvider(task),
          logoDataUrl: '',
          targetUrl: '',
          cancelLimit: task.cancelLimit,
          cancellationCount: 0,
          maxClaims: 0,
          active: true,
          available: true,
          sortOrder: task.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      pushToast('5 sample purchase order tasks loaded.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to load sample tasks.');
    }
  };

  const handleDeleteMarketTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'marketTasks', id));
      pushToast('Task deleted.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to delete task.');
    }
  };

  const handleSubmitPurchaseOrder = async (payload: {
    task: MarketTaskItem;
    paymentMethod: PaymentProvider;
    senderNumber: string;
    receiverNumber: string;
    txRef: string;
    screenshotDataUrl?: string;
  }) => {
    if (!firebaseUser || !profile) {
      setAuthModalOpen(true);
      throw new Error('Please sign in first to submit your purchase order.');
    }
    const { task, paymentMethod, senderNumber, receiverNumber, txRef, screenshotDataUrl } = payload;

    if (!task.active || !task.available) {
      throw new Error(t('taskUnavailableLabel'));
    }
    if (
      (paymentMethod === 'bkash' && settings.bkashEnabled === false) ||
      (paymentMethod === 'nagad' && settings.nagadEnabled === false) ||
      (paymentMethod === 'upay' && settings.upayEnabled === false)
    ) {
      throw new Error(t('noMethodsEnabledNotice'));
    }

    const refKey = normalizeTxRefKey(txRef);
    if (refKey.length < 3) {
      throw new Error('Enter a valid Transaction ID (letters & numbers).');
    }
    const cleanSender = senderNumber.trim().slice(0, 32);
    if (cleanSender.length < 4) {
      throw new Error('Enter your sender payment number.');
    }

    // Confirm the task exists in Firestore (blocks submitting unseeded preview tasks)
    const liveTaskSnap = await getDoc(doc(db, 'marketTasks', task.id));
    if (!liveTaskSnap.exists()) {
      throw new Error(
        "This sample task is in preview mode. Please ask Admin to click 'Load 5 Sample Tasks' in Task Market first."
      );
    }

    const liveTask = liveTaskSnap.data() as MarketTaskItem;
    if (!liveTask.active || !liveTask.available) {
      throw new Error(t('taskUnavailableLabel'));
    }

    // Duplicate TrxID guard
    const usedRefSnap = await getDoc(doc(db, 'usedTxRefs', refKey));
    if (usedRefSnap.exists()) {
      throw new Error(t('duplicateTxRefError'));
    }

    // Deterministic single-claim-per-user-per-task guard
    const claimId = `${liveTask.id}_${firebaseUser.uid}`;
    const existingSnap = await getDoc(doc(db, 'taskClaims', claimId));
    if (existingSnap.exists()) {
      throw new Error('You have already submitted an order for this task.');
    }

    const cleanAmount = Number(liveTask.taskAmountBdt.toFixed(2));
    const verifiedReward = calculateTaskRewardBdt(cleanAmount);
    const hasProof = Boolean(screenshotDataUrl);

    const claimDoc: Record<string, unknown> = {
      id: claimId,
      taskId: liveTask.id,
      taskName: liveTask.name.slice(0, 100),
      category: liveTask.category,
      userId: firebaseUser.uid,
      userName: profile.displayName.slice(0, 80),
      userEmail: profile.email.slice(0, 120),
      taskAmountBdt: cleanAmount,
      rewardRatePct: FIXED_TASK_REWARD_RATE_PCT,
      rewardAmountBdt: verifiedReward,
      paymentMethod,
      senderNumber: cleanSender,
      receiverNumber: (receiverNumber || '').trim().slice(0, 32),
      txRef: txRef.trim().toUpperCase().slice(0, 64),
      hasProof,
      cancelCount: 0,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'usedTxRefs', refKey), {
        refKey,
        userId: firebaseUser.uid,
        depositId: claimId,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'taskClaims', claimId), claimDoc);
      if (hasProof && screenshotDataUrl) {
        batch.set(doc(db, 'paymentProofs', claimId), {
          depositId: claimId,
          userId: firebaseUser.uid,
          dataUrl: screenshotDataUrl,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      pushToast(
        `Purchase order submitted via ${paymentMethod.toUpperCase()} (+৳${verifiedReward.toFixed(2)} pending review).`,
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `taskClaims/${claimId}`);
    }
  };

  const handleCancelTaskClaim = async (claim: TaskClaimRecord) => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await runTransaction(db, async (tx) => {
        const claimRef = doc(db, 'taskClaims', claim.id);
        const snap = await tx.get(claimRef);
        if (!snap.exists()) {
          throw new Error('Claim record not found.');
        }
        const current = snap.data() as TaskClaimRecord;
        if (current.status !== 'pending') {
          throw new Error('Only pending claims can be cancelled.');
        }
        tx.update(claimRef, {
          status: 'cancelled',
          cancelCount: (current.cancelCount ?? 0) + 1,
          updatedAt: serverTimestamp(),
        });
      });
      pushToast('Task claim cancelled.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Could not cancel task claim.');
    }
  };

  const handleReviewMarketTaskClaim = async (
    claim: TaskClaimRecord,
    decision: 'completed' | 'rejected'
  ) => {
    try {
      await runTransaction(db, async (tx) => {
        const claimRef = doc(db, 'taskClaims', claim.id);
        const claimSnap = await tx.get(claimRef);
        if (!claimSnap.exists()) {
          throw new Error('Task claim no longer exists.');
        }
        const currentClaim = claimSnap.data() as TaskClaimRecord;
        if (currentClaim.status !== 'pending') {
          throw new Error('This task claim has already been processed.');
        }

        const taskRef = doc(db, 'marketTasks', currentClaim.taskId);
        const taskSnap = await tx.get(taskRef);

        if (decision === 'completed') {
          const userRef = doc(db, 'users', currentClaim.userId);
          const userSnap = await tx.get(userRef);
          if (!userSnap.exists()) {
            throw new Error('Target user profile not found.');
          }
          // Re-verify authoritative amount from marketTasks when available
          const authoritativeAmount = taskSnap.exists()
            ? Number((taskSnap.data() as MarketTaskItem).taskAmountBdt)
            : Number(currentClaim.taskAmountBdt);
          const verifiedReward = calculateTaskRewardBdt(authoritativeAmount);
          const targetUser = userSnap.data() as UserProfile;
          const nextBalanceBdt = Number((targetUser.balanceBdt + verifiedReward).toFixed(2));
          const rewardTxId = makeSafeId('trw');

          tx.update(claimRef, {
            status: 'completed',
            updatedAt: serverTimestamp(),
          });
          tx.update(userRef, {
            balanceBdt: nextBalanceBdt,
            updatedAt: serverTimestamp(),
          });
          tx.set(doc(db, 'transactions', rewardTxId), {
            id: rewardTxId,
            userId: currentClaim.userId,
            userName: currentClaim.userName,
            userEmail: currentClaim.userEmail,
            type: 'reward',
            amountUsdt: 0,
            amountBdt: verifiedReward,
            rateBdt: 0,
            method: 'reward',
            accountNumber: 'Task Reward',
            status: 'approved',
            note: `Task Reward (4%): ${currentClaim.taskName}`.slice(0, 240),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(claimRef, {
            status: 'rejected',
            cancelCount: (currentClaim.cancelCount ?? 0) + 1,
            updatedAt: serverTimestamp(),
          });
          if (taskSnap.exists()) {
            const currentTask = taskSnap.data() as MarketTaskItem;
            tx.update(taskRef, {
              cancellationCount: (currentTask.cancellationCount ?? 0) + 1,
              updatedAt: serverTimestamp(),
            });
          }
        }
      });

      pushToast(
        decision === 'completed'
          ? 'Task verified & 4% reward credited!'
          : 'Task claim rejected.',
        'success'
      );
      await loadAdminData();
    } catch (err) {
      handleErrorToast(err, 'Failed to process task claim.');
    }
  };

  const handleSaveAnnouncement = async (item: AnnouncementItem) => {
    try {
      await setDoc(doc(db, 'announcements', item.id), {
        ...item,
        createdAt: serverTimestamp(),
      });
      setAnnouncements((prev) => [item, ...prev.filter((a) => a.id !== item.id)]);
      pushToast('Announcement published.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Unable to publish announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'announcements', id));
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      pushToast('Announcement deleted.', 'info');
    } catch (err) {
      handleErrorToast(err, 'Unable to delete announcement.');
    }
  };

  const handleSeedDefaults = async () => {
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'settings', 'app'), { ...DEFAULT_SETTINGS, updatedAt: serverTimestamp() });
      DEFAULT_BANNERS.forEach((b) =>
        batch.set(doc(db, 'banners', b.id), { ...b, updatedAt: serverTimestamp() })
      );
      DEFAULT_TUTORIALS.forEach((tut) =>
        batch.set(doc(db, 'tutorials', tut.id), { ...tut, updatedAt: serverTimestamp() })
      );
      DEFAULT_TASKS.forEach((tk) =>
        batch.set(doc(db, 'tasks', tk.id), { ...tk, updatedAt: serverTimestamp() })
      );
      DEFAULT_ANNOUNCEMENTS.forEach((a) =>
        batch.set(doc(db, 'announcements', a.id), { ...a, createdAt: serverTimestamp() })
      );
      await batch.commit();
      await loadPublicCatalogs();
      pushToast('Catalog synced to Firestore.', 'success');
    } catch (err) {
      handleErrorToast(err, 'Failed to sync catalog.');
    }
  };

  // =========================================================================
  // COMPLETELY SEPARATE ADMIN PORTAL SHELL (/admin & /admin/dashboard)
  // =========================================================================
  if (isAdminRoute(page)) {
    return (
      <>
        {page === 'adminLogin' || !adminToken || !adminUser || !adminGateToken ? (
          <AdminLoginPage
            lang={lang}
            gateToken={adminGateToken}
            onGateUnlocked={(token) => setAdminGateToken(token || null)}
            onChangeLang={setLang}
            onAuthenticated={(token, admin) => {
              setAdminToken(token);
              setAdminUser(admin);
              pushToast('Admin authenticated.', 'success');
            }}
            onNavigate={navigate}
          />
        ) : (
          <AdminDashboardPage
            lang={lang}
            onChangeLang={setLang}
            adminToken={adminToken}
            adminUser={adminUser}
            onAdminSessionUpdated={(nextToken, nextAdmin) => {
              setAdminToken(nextToken);
              setAdminUser(nextAdmin);
            }}
            firebaseAdminReady={isFirebaseAdmin}
            onConnectFirebaseAdmin={async () => {
              try {
                await handleGoogleSignIn();
              } catch (err) {
                handleErrorToast(err, 'Could not connect Google admin account.');
              }
            }}
            onAdminLogout={handleAdminLogout}
            settings={settings}
            paymentNumbers={paymentNumbers}
            supportLinks={supportLinks}
            totalMembers={totalMembers}
            users={allUsers}
            deposits={allDeposits}
            withdrawals={allWithdrawals}
            transactions={allTransactions}
            tasks={tasks}
            marketTasks={marketTasks}
            taskClaims={allTaskClaims}
            banners={banners}
            tutorials={tutorials}
            announcements={announcements}
            earningReports={earningReports}
            adminEmails={adminEmails}
            adminUidRecords={adminUidRecords}
            onGrantAdminEmail={handleGrantAdminEmail}
            onRevokeAdminEmail={handleRevokeAdminEmail}
            onRefreshFirestore={loadAdminData}
            onReviewDeposit={handleReviewDeposit}
            onReviewWithdrawal={handleReviewWithdrawal}
            onLoadPaymentProof={handleLoadPaymentProof}
            onUpdateUser={handleUpdateUser}
            onEditUserBalance={handleAdminEditUserBalance}
            onCreditUserEarning={handleCreditUserEarning}
            onSaveSettings={handleSaveSettings}
            onSavePaymentNumber={handleSavePaymentNumber}
            onDeletePaymentNumber={handleDeletePaymentNumber}
            onSaveSupportLink={handleSaveSupportLink}
            onDeleteSupportLink={handleDeleteSupportLink}
            onReorderSupportLinks={handleReorderSupportLinks}
            onSeedDefaultSupportLinks={handleSeedDefaultSupportLinks}
            onSaveMarketTask={handleSaveMarketTask}
            onDeleteMarketTask={handleDeleteMarketTask}
            onSeedSampleMarketTasks={handleSeedSampleMarketTasks}
            onReviewMarketTaskClaim={handleReviewMarketTaskClaim}
            onUpdateTotalEarning={handleUpdateTotalEarning}
            onSavePublicStats={handleSavePublicStats}
            onSaveTask={handleSaveTask}
            onDeleteTask={handleDeleteTask}
            onSaveBanner={handleSaveBanner}
            onDeleteBanner={handleDeleteBanner}
            onSaveTutorial={handleSaveTutorial}
            onDeleteTutorial={handleDeleteTutorial}
            onSaveAnnouncement={handleSaveAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onSeedDefaults={handleSeedDefaults}
            onLogActivity={handleLogAdminActivity}
            onNotify={pushToast}
            onNavigate={navigate}
          />
        )}
        <ToastHost
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
        />
      </>
    );
  }

  // =========================================================================
  // USER WEBSITE SHELL (/, /login, /register, /dashboard, /buy, /sell, etc.)
  // =========================================================================
  const unreadCount = firebaseUser ? Math.max(0, announcements.length - readNoticeCount) : 0;
  const isHomeLike = page === 'home' || page === 'dashboard';
  const isTasksPage = page === 'tasks' || page === 'rewards';
  const myTeamCount = profile
    ? referrals.filter((r) => r.referrerId === profile.uid).length
    : 0;
  const myTotalEarningBdt = profile ? getVerifiedTotalEarning(transactions) : 0;
  const yourDailyEarningBdt = profile
    ? getVerifiedDailyEarningTotal(transactions, getTodayDateKey())
    : 0;

  const sidebarLinks: { key: AppPage; label: string; icon: React.ReactNode }[] = [
    { key: 'home', label: t('navHome'), icon: <Home className="h-4.5 w-4.5" /> },
    { key: 'dashboard', label: t('navDashboard'), icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { key: 'buy', label: t('buyPageTitle'), icon: <CreditCard className="h-4.5 w-4.5" /> },
    { key: 'wallet', label: t('navWallet'), icon: <Wallet className="h-4.5 w-4.5" /> },
    { key: 'earn', label: t('navEarn'), icon: <Sparkles className="h-4.5 w-4.5" /> },
    { key: 'tasks', label: t('navTasks'), icon: <Briefcase className="h-4.5 w-4.5" /> },
    { key: 'team', label: t('navTeam'), icon: <Users className="h-4.5 w-4.5" /> },
    { key: 'tutorials', label: t('navTutorials'), icon: <GraduationCap className="h-4.5 w-4.5" /> },
    { key: 'history', label: t('navHistory'), icon: <History className="h-4.5 w-4.5" /> },
    { key: 'support', label: t('helpSupport'), icon: <Headphones className="h-4.5 w-4.5" /> },
    { key: 'profile', label: t('navProfile'), icon: <User className="h-4.5 w-4.5" /> },
  ];

  const pageTitle =
    page === 'home' || page === 'dashboard'
      ? t('navDashboard')
      : page === 'buy'
        ? t('buyPageTitle')
        : page === 'sell'
          ? t('navSellUsdt')
          : page === 'earn'
            ? t('navEarn')
            : isTasksPage
              ? t('navTasks')
              : page === 'team'
                ? t('navTeam')
                : page === 'wallet'
                  ? t('walletMgmtTitle')
                  : page === 'tutorials'
                    ? t('navTutorials')
                    : page === 'history'
                      ? t('navHistory')
                      : page === 'support'
                        ? t('helpSupport')
                        : page === 'profile'
                          ? t('navProfile')
                          : page === 'login'
                            ? t('navLogin')
                            : t('navRegister');

  return (
    <div className="relative min-h-screen bg-[#F4FAF6] text-[#0E2419] flex">
      {/* Subtle emerald wave ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-200/35 blur-3xl" />
        <div className="absolute -bottom-24 left-0 h-64 w-96 rounded-full bg-emerald-300/25 blur-3xl" />
        <div className="absolute -bottom-20 right-0 h-56 w-80 rounded-full bg-teal-200/30 blur-3xl" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 sticky top-0 h-screen border-r border-emerald-100/80 bg-white/85 backdrop-blur-md z-30 p-5">
        <button
          onClick={() => navigate('home')}
          className="flex items-center gap-2.5 text-left mb-7"
        >
          <FirstPayLogoMark className="h-10 w-10 shrink-0" />
          <div>
            <p className="font-display text-xl font-extrabold tracking-tight text-[#064E3B] leading-none">
              {t('brand')}
            </p>
            <p className="mt-1 text-[11px] font-medium text-emerald-700">
              {settings.siteTagline || t('tagline')}
            </p>
          </div>
        </button>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {sidebarLinks.map((link) => {
            const active = page === link.key || (link.key === 'tasks' && isTasksPage);
            return (
              <button
                key={link.key}
                onClick={() => navigate(link.key)}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0E2419]'
                }`}
              >
                {link.icon}
                <span>{link.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          {!firebaseUser ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigate('login')}
                className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                {t('navLogin')}
              </button>
              <button
                type="button"
                onClick={() => navigate('register')}
                className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                {t('navRegister')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                sidebarTapCountRef.current += 1;
                if (sidebarTapTimerRef.current) {
                  window.clearTimeout(sidebarTapTimerRef.current);
                }
                if (sidebarTapCountRef.current >= 5) {
                  sidebarTapCountRef.current = 0;
                  setSidebarPremiumRevealed(true);
                  return;
                }
                sidebarTapTimerRef.current = window.setTimeout(() => {
                  sidebarTapCountRef.current = 0;
                }, 4000);
                navigate('profile');
              }}
              className="flex w-full items-center gap-2.5 rounded-2xl bg-emerald-50/70 p-2.5 text-left hover:bg-emerald-50 cursor-pointer select-none"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                {(profile?.displayName || 'U').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#0E2419]">
                  {profile?.displayName || firebaseUser.email}
                </p>
                <p className="truncate text-[10px] text-emerald-700">
                  {profile?.referralCode || 'Member'}
                </p>
              </div>
            </button>
          )}
          {sidebarPremiumRevealed && (
            <button
              type="button"
              onClick={() => {
                setSidebarPremiumRevealed(false);
                handleOpenPremiumGate();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-50 hover:text-amber-800 transition-colors cursor-pointer"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>{t('premiumSubTitle')}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2.5 px-4 py-3 sm:px-6 lg:px-8 bg-[#F4FAF6]/85 backdrop-blur-md">
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2 text-left lg:hidden min-w-0"
          >
            <FirstPayLogoMark className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-lg font-extrabold tracking-tight text-[#064E3B] leading-none truncate">
                {t('brand')}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-emerald-800/80 truncate">
                {settings.siteTagline || t('tagline')}
              </p>
            </div>
          </button>

          <div className="hidden lg:block">
            <p className="font-display text-lg font-extrabold text-[#064E3B]">{pageTitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle lang={lang} onChange={setLang} />

            {!firebaseUser && (
              <button
                type="button"
                onClick={() => navigate('login')}
                className="lg:hidden inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition whitespace-nowrap"
              >
                {t('navLogin')}
              </button>
            )}

            <button
              type="button"
              onClick={() => (firebaseUser ? setNotifOpen(true) : navigate('login'))}
              className="relative flex h-9.5 w-9.5 items-center justify-center rounded-full bg-white text-[#0E2419] shadow-sm hover:bg-emerald-50 transition-colors"
              aria-label={t('notifications')}
            >
              <Bell className="h-4.5 w-4.5 stroke-[2.1]" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => (firebaseUser ? navigate('profile') : navigate('login'))}
              className="flex h-9.5 w-9.5 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm ring-2 ring-white hover:brightness-105 transition"
              aria-label={firebaseUser ? t('navProfile') : t('navLogin')}
            >
              {profile?.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-1 pb-28 lg:pb-10">
          {isHomeLike && (
            <HomePage
              lang={lang}
              profile={profile}
              settings={settings}
              myTeamCount={myTeamCount}
              myTotalEarningBdt={myTotalEarningBdt}
              yourDailyEarningBdt={yourDailyEarningBdt}
              tutorials={tutorials}
              balanceHidden={balanceHidden}
              onToggleBalance={handleToggleBalance}
              onNavigate={navigate}
              onOpenTutorial={(tut) =>
                firebaseUser ? setSelectedTutorial(tut) : navigate('login')
              }
              onOpenDailyEarning={() =>
                firebaseUser ? setDailyEarningOpen(true) : navigate('login')
              }
              onRequireAuth={() => navigate('login')}
            />
          )}

          {isTasksPage && (
            <TasksPage
              lang={lang}
              profile={profile}
              settings={settings}
              paymentNumbers={paymentNumbers}
              marketTasks={marketTasks}
              marketTasksLoaded={marketTasksLoaded}
              myTaskClaims={myTaskClaims}
              onSubmitOrder={handleSubmitPurchaseOrder}
              onCancelClaim={handleCancelTaskClaim}
              onRequireAuth={() => setAuthModalOpen(true)}
              onCopy={handleCopy}
            />
          )}

          {(page === 'login' || page === 'register') && (
            <AuthPage
              mode={page}
              lang={lang}
              loading={authBusy}
              onGoogleAuth={handleGoogleSignIn}
              onNavigate={navigate}
            />
          )}

          {page === 'buy' && (
            <BuyPage
              lang={lang}
              profile={profile}
              settings={settings}
              transactions={transactions}
              onSubmitDeposit={handleSubmitDeposit}
              onNavigate={navigate}
              onRequireAuth={() => setAuthModalOpen(true)}
              onCopy={handleCopy}
            />
          )}

          {page === 'sell' && (
            <SellPage
              lang={lang}
              profile={profile}
              settings={settings}
              transactions={transactions}
              onSubmitSell={handleSubmitSell}
              onNavigate={navigate}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}

          {page === 'earn' && (
            <EarnPage
              lang={lang}
              profile={profile}
              settings={settings}
              tasks={tasks}
              claims={claims}
              onDailyCheckIn={handleDailyCheckIn}
              onCompleteTask={handleCompleteTask}
              onNavigate={navigate}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}

          {page === 'team' && (
            <TeamPage
              lang={lang}
              profile={profile}
              settings={settings}
              referrals={referrals}
              unreadCount={unreadCount}
              onOpenNotifications={() => setNotifOpen(true)}
              onApplyReferralCode={handleApplyReferralCode}
              onNavigate={navigate}
              onRequireAuth={() => setAuthModalOpen(true)}
              onCopy={handleCopy}
            />
          )}

          {page === 'wallet' && (
            <WalletPage
              lang={lang}
              profile={profile}
              walletAccounts={walletAccounts}
              unreadCount={unreadCount}
              onOpenNotifications={() => setNotifOpen(true)}
              onAddWalletAccount={handleAddWalletAccount}
              onUpdateWalletAccount={handleUpdateWalletAccount}
              onDeleteWalletAccount={handleDeleteWalletAccount}
              onNavigate={navigate}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}

          {page === 'tutorials' && (
            <TutorialsPage
              lang={lang}
              tutorials={tutorials}
              onOpenTutorial={setSelectedTutorial}
              onNavigate={navigate}
            />
          )}

          {page === 'history' && (
            <HistoryPage
              lang={lang}
              transactions={transactions}
              claims={claims}
              onNavigate={navigate}
            />
          )}

          {page === 'support' && (
            <SupportPage
              lang={lang}
              supportLinks={supportLinks}
              settings={settings}
              onNavigate={navigate}
            />
          )}

          {page === 'profile' && (
            <MinePage
              lang={lang}
              profile={profile}
              settings={settings}
              transactions={transactions}
              taskClaims={myTaskClaims}
              onSaveProfile={handleSaveProfile}
              onCopy={handleCopy}
              onNavigate={navigate}
              onOpenPremiumGate={handleOpenPremiumGate}
              onRequireAuth={() => navigate('login')}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 pb-safe bg-white/95 backdrop-blur-md rounded-t-[26px] fp-nav-shadow border-t border-emerald-100/70"
      >
        <div className="grid grid-cols-5 items-end px-2 pt-2 pb-1.5">
          <button
            onClick={() => navigate('dashboard')}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5"
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-2xl transition-colors ${
                isHomeLike ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Home className={`h-5 w-5 ${isHomeLike ? 'fill-emerald-600 text-emerald-600' : ''}`} />
            </span>
            <span
              className={`text-[11px] font-bold ${isHomeLike ? 'text-emerald-700' : 'text-slate-500'}`}
            >
              {t('navHome')}
            </span>
          </button>

          <button
            onClick={() => navigate('buy')}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-0.5"
          >
            <span
              className={`flex h-7 w-11 items-center justify-center rounded-2xl transition-colors ${
                page === 'buy' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'
              }`}
            >
              <CreditCard className="h-5 w-5" />
            </span>
            <span
              className={`text-[9.5px] leading-tight text-center font-bold max-w-[74px] line-clamp-2 ${page === 'buy' ? 'text-emerald-700' : 'text-slate-500'}`}
            >
              {t('navBuy')}
            </span>
          </button>

          <div className="flex flex-col items-center justify-center -mt-6 gap-0.5">
            <button
              onClick={() => navigate('tasks')}
              aria-label={t('navTasks')}
              className={`fp-center-fab flex h-14 w-14 items-center justify-center rounded-full transition-transform active:scale-95 ${
                isTasksPage ? 'ring-2 ring-emerald-500 scale-105' : ''
              }`}
            >
              <FirstPayLogoMark className="h-8.5 w-8.5" />
            </button>
            <span
              className={`text-[10.5px] font-bold ${isTasksPage ? 'text-emerald-700' : 'text-slate-600'}`}
            >
              {t('navTasks')}
            </span>
          </div>

          <button
            onClick={() => navigate('wallet')}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5"
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-2xl transition-colors ${
                page === 'wallet' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Wallet className="h-5 w-5" />
            </span>
            <span
              className={`text-[11px] font-bold ${page === 'wallet' ? 'text-emerald-700' : 'text-slate-500'}`}
            >
              {t('navWallet')}
            </span>
          </button>

          <button
            onClick={() => navigate('profile')}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5"
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-2xl transition-colors ${
                page === 'profile'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-500'
              }`}
            >
              <User className="h-5 w-5" />
            </span>
            <span
              className={`text-[11px] font-bold ${
                page === 'profile' ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {t('navProfile')}
            </span>
          </button>
        </div>
      </nav>

      {/* Modals, Drawers, Toasts & Offline Banner */}
      <AuthModal
        open={authModalOpen}
        lang={lang}
        loading={authBusy}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
      />

      <PremiumGateModal
        open={premiumGateOpen}
        lang={lang}
        onClose={() => setPremiumGateOpen(false)}
        onUnlocked={(gateToken) => {
          clearAdminSession();
          setAdminGateToken(gateToken);
          setPremiumGateOpen(false);
          navigate('adminLogin');
        }}
      />

      <ReferralGateModal
        open={Boolean(
          firebaseUser &&
            !isAdminRoute(page) &&
            !isFirebaseAdmin &&
            firebaseUser.email?.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
            (!emailVerifiedFlag || !profile || (profile.role !== 'admin' && !profile.referredBy))
        )}
        lang={lang}
        email={firebaseUser?.email || ''}
        emailVerified={emailVerifiedFlag}
        profile={profile}
        onSubmitCode={handleApplyReferralCode}
        onCheckVerification={handleCheckVerification}
        onResendVerification={handleResendVerification}
        onRetryLoad={async () => {
          if (firebaseUser) await loadUserData(firebaseUser);
        }}
        onSignOut={handleLogout}
      />

      <NotificationDrawer
        lang={lang}
        open={notifOpen}
        announcements={announcements}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={handleMarkNoticesRead}
      />

      <TutorialModal
        lang={lang}
        tutorial={selectedTutorial}
        onClose={() => setSelectedTutorial(null)}
        onNavigate={navigate}
      />

      <DailyEarningModal
        lang={lang}
        open={dailyEarningOpen}
        transactions={transactions}
        onClose={() => setDailyEarningOpen(false)}
      />

      <OfflineIndicator />
      <ToastHost
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirstPayApp />
    </ErrorBoundary>
  );
}
