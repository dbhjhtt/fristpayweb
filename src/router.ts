import type { AppPage } from './types';

export const PAGE_TO_PATH: Record<AppPage, string> = {
  home: '/',
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  buy: '/buy',
  sell: '/sell',
  earn: '/earn',
  team: '/team',
  wallet: '/wallet',
  profile: '/profile',
  history: '/history',
  rewards: '/rewards',
  tasks: '/tasks',
  tutorials: '/tutorials',
  support: '/support',
  adminLogin: '/admin',
  adminDashboard: '/admin/dashboard',
};

export function pathToPage(pathname: string): AppPage {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
      return 'home';
    case '/login':
      return 'login';
    case '/register':
      return 'register';
    case '/dashboard':
      return 'dashboard';
    case '/buy':
      return 'buy';
    case '/sell':
      return 'sell';
    case '/earn':
      return 'earn';
    case '/team':
      return 'team';
    case '/wallet':
      return 'wallet';
    case '/profile':
      return 'profile';
    case '/history':
      return 'history';
    case '/rewards':
      return 'tasks';
    case '/tasks':
      return 'tasks';
    case '/tutorials':
      return 'tutorials';
    case '/support':
      return 'support';
    case '/admin':
      return 'adminLogin';
    case '/admin/dashboard':
      return 'adminDashboard';
    default:
      return 'home';
  }
}

export function isAdminRoute(page: AppPage): boolean {
  return page === 'adminLogin' || page === 'adminDashboard';
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
