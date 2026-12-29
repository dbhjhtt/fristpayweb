import React from 'react';
import { CalendarDays, TrendingUp, X } from 'lucide-react';
import { formatTimestamp, getTodayDateKey } from '../firebase';
import { getTranslator } from '../i18n/translations';
import { groupVerifiedDailyEarnings } from '../utils/earnings';
import type { Lang, TransactionRecord } from '../types';

interface Props {
  lang: Lang;
  open: boolean;
  transactions: TransactionRecord[];
  onClose: () => void;
}

export const DailyEarningModal: React.FC<Props> = ({ lang, open, transactions, onClose }) => {
  const t = getTranslator(lang);
  if (!open) return null;

  const todayKey = getTodayDateKey();
  const groups = groupVerifiedDailyEarnings(transactions);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-emerald-950/45 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-fp-enter flex max-h-[84vh] w-full sm:max-w-lg flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#0E2419]">
                {t('dailyEarningHistoryTitle')}
              </h2>
              <p className="text-xs text-slate-500">{t('dailyEarningHistorySub')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
            aria-label={t('close')}
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {groups.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CalendarDays className="mx-auto h-8 w-8 text-emerald-200" />
              <p className="text-sm font-medium text-slate-500">{t('noEarningHistoryYet')}</p>
            </div>
          ) : (
            groups.map((group) => (
              <div
                key={group.dateKey}
                className="rounded-2xl border border-emerald-100 bg-emerald-50/40 overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50 border-b border-emerald-100">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E3B]">
                    <CalendarDays className="h-3.5 w-3.5 text-emerald-600" />
                    {group.dateKey === todayKey ? `${t('todayLabel')} (${group.dateKey})` : group.dateKey}
                  </span>
                  <span className="font-display text-sm font-extrabold text-emerald-700 tabular-nums">
                    +৳{group.totalBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="divide-y divide-emerald-100/60 bg-white">
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0E2419] truncate">
                          {item.note || (item.type === 'referral' ? 'Referral Earning' : 'Verified Earning')}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatTimestamp(item.createdAt)}
                        </p>
                      </div>
                      <span className="shrink-0 font-display text-xs font-extrabold text-emerald-700 tabular-nums">
                        +৳{item.amountBdt.toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-100 p-4">
          <button
            onClick={onClose}
            className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
