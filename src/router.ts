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

export function shouldUseHashRouting(): boolean {
  if (typeof window === 'undefined') return false;
  const { hostname, protocol, hash } = window.location;
  if (protocol === 'file:' || hostname.endsWith('.github.io')) return true;
  if (hash.startsWith('#/')) return true;
  return false;
}

export function getCurrentPage(): AppPage {
  if (typeof window === 'undefined') return 'home';
  if (window.location.hash.startsWith('#/')) {
    return pathToPage(window.location.hash.slice(1));
  }
  return pathToPage(window.location.pathname);
}

export function syncBrowserUrl(target: AppPage, replace = false): void {
  if (typeof window === 'undefined') return;
  const nextPath = PAGE_TO_PATH[target] || '/';
  if (shouldUseHashRouting()) {
    const nextHash = `#${nextPath}`;
    if (window.location.hash !== nextHash) {
      if (replace) {
        window.history.replaceState({ page: target }, '', nextHash);
      } else {
        window.history.pushState({ page: target }, '', nextHash);
      }
    }
    return;
  }
  if (window.location.pathname !== nextPath) {
    if (replace) {
      window.history.replaceState({ page: target }, '', nextPath);
    } else {
      window.history.pushState({ page: target }, '', nextPath);
    }
  }
}

export function resolveAssetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || './';
  if (base.endsWith('/')) {
    return `${base}${clean}`;
  }
  return `${base}/${clean}`;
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
