import { getTodayDateKey } from '../firebase';
import type { TransactionRecord } from '../types';

export interface DailyEarningGroup {
  dateKey: string;
  totalBdt: number;
  items: TransactionRecord[];
}

export function getDateKeyFromTimestamp(ts: unknown): string | null {
  if (!ts) return null;
  let d: Date | null = null;
  if (typeof ts === 'string' || typeof ts === 'number') {
    d = new Date(ts);
  } else if (typeof ts === 'object' && ts !== null) {
    if ('toDate' in ts && typeof (ts as { toDate: unknown }).toDate === 'function') {
      d = (ts as { toDate: () => Date }).toDate();
    } else if ('seconds' in ts && typeof (ts as { seconds: unknown }).seconds === 'number') {
      d = new Date((ts as { seconds: number }).seconds * 1000);
    }
  }
  if (!d || Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isVerifiedEarningTx(tx: TransactionRecord): boolean {
  return tx.status === 'approved' && (tx.type === 'reward' || tx.type === 'referral');
}

export function getVerifiedDailyEarningTotal(
  transactions: TransactionRecord[],
  targetDateKey: string = getTodayDateKey()
): number {
  const total = transactions.reduce((sum, tx) => {
    if (!isVerifiedEarningTx(tx)) return sum;
    const key = getDateKeyFromTimestamp(tx.createdAt);
    if (key !== targetDateKey) return sum;
    return sum + (Number(tx.amountBdt) || 0);
  }, 0);
  return Number(total.toFixed(2));
}

export function getVerifiedTotalEarning(transactions: TransactionRecord[]): number {
  const total = transactions.reduce((sum, tx) => {
    if (!isVerifiedEarningTx(tx)) return sum;
    return sum + (Number(tx.amountBdt) || 0);
  }, 0);
  return Number(total.toFixed(2));
}

export function groupVerifiedDailyEarnings(
  transactions: TransactionRecord[]
): DailyEarningGroup[] {
  const map = new Map<string, DailyEarningGroup>();
  for (const tx of transactions) {
    if (!isVerifiedEarningTx(tx)) continue;
    const key = getDateKeyFromTimestamp(tx.createdAt) || getTodayDateKey();
    const existing = map.get(key);
    if (existing) {
      existing.totalBdt = Number((existing.totalBdt + (Number(tx.amountBdt) || 0)).toFixed(2));
      existing.items.push(tx);
    } else {
      map.set(key, {
        dateKey: key,
        totalBdt: Number((Number(tx.amountBdt) || 0).toFixed(2)),
        items: [tx],
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}
