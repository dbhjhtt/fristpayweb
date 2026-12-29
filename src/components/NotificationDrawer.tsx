import React from 'react';
import { Bell, Gift, TrendingUp, Info, ShieldAlert, X } from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import type { AnnouncementItem, Lang } from '../types';
import { formatTimestamp } from '../firebase';

interface Props {
  lang?: Lang;
  open: boolean;
  announcements: AnnouncementItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export const NotificationDrawer: React.FC<Props> = ({
  lang = 'en',
  open,
  announcements,
  onClose,
  onMarkAllRead,
}) => {
  const t = getTranslator(lang);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end bg-emerald-950/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-fp-enter flex max-h-[82vh] w-full sm:h-full sm:max-h-screen sm:max-w-sm flex-col rounded-t-3xl sm:rounded-none bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Bell className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0E2419]">
                {t('notifications')}
              </h2>
              <p className="text-xs text-slate-500">{announcements.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              {t('markRead')}
            </button>
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              aria-label={t('close')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {announcements.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-500">{t('noRecords')}</p>
            </div>
          ) : (
            announcements.map((item) => {
              const Icon =
                item.kind === 'reward' || item.kind === 'promo'
                  ? Gift
                  : item.kind === 'rate'
                    ? TrendingUp
                    : item.kind === 'system'
                      ? ShieldAlert
                      : Info;
              const iconBg =
                item.kind === 'reward' || item.kind === 'promo'
                  ? 'bg-amber-50 text-amber-600'
                  : item.kind === 'rate'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-sky-50 text-sky-600';

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#0E2419]">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{item.message}</p>
                    {item.createdAt ? (
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        {formatTimestamp(item.createdAt)}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
