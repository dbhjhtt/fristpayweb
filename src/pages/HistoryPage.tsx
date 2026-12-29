import React, { useState } from 'react';
import { ArrowLeft, ShoppingCart, Upload, Trophy, Users } from 'lucide-react';
import { getTranslator } from '../i18n/translations';
import type { AppPage, Lang, RewardClaimRecord, TransactionRecord } from '../types';
import { formatTimestamp } from '../firebase';

interface Props {
  lang?: Lang;
  transactions: TransactionRecord[];
  claims: RewardClaimRecord[];
  onNavigate: (page: AppPage) => void;
}

export const HistoryPage: React.FC<Props> = ({
  lang = 'en',
  transactions,
  claims,
  onNavigate,
}) => {
  const t = getTranslator(lang);
  const [filter, setFilter] = useState<'all' | 'buy' | 'sell' | 'rewards'>('all');

  const combined = [
    ...transactions.map((tx) => {
      const isBdtAdjustment =
        tx.id.startsWith('dep_adm_') ||
        tx.id.startsWith('wd_adm_') ||
        tx.accountNumber === 'Admin Panel' ||
        tx.amountUsdt <= 0;
      return {
        id: `tx-${tx.id}`,
        category: tx.type,
        title:
          tx.type === 'buy'
            ? isBdtAdjustment
              ? tx.note || (lang === 'bn' ? 'পেমেন্ট এড করা হয়েছে (BDT)' : 'Payment Added (BDT)')
              : `${t('buyLabel')} ${tx.amountUsdt.toFixed(2)} USDT`
            : tx.type === 'sell'
              ? isBdtAdjustment
                ? tx.note || (lang === 'bn' ? 'ব্যালেন্স কাটা হয়েছে (BDT)' : 'Balance Deducted (BDT)')
                : `${t('sellLabel')} ${tx.amountUsdt.toFixed(2)} USDT`
              : tx.type === 'referral'
                ? 'Referral Bonus'
                : 'Reward Credit',
        subtitle: `${isBdtAdjustment ? 'BDT' : tx.method.toUpperCase()} · ${tx.accountNumber || 'Wallet'}${tx.note && !isBdtAdjustment ? ` · ${tx.note}` : ''} · ${formatTimestamp(tx.createdAt)}`,
        valueLabel: `${tx.type === 'sell' ? '-' : '+'}৳${tx.amountBdt.toLocaleString('en-BD')} BDT`,
        status: tx.status,
        statusLabel: t(tx.status),
        tone: tx.type === 'sell' ? 'text-[#0E2419]' : 'text-emerald-700',
      };
    }),
    ...claims.map((c) => ({
      id: `cl-${c.id}`,
      category: 'rewards' as const,
      title: c.title,
      subtitle: `${c.prizeLabel || c.kind} · ${formatTimestamp(c.createdAt)}`,
      valueLabel: `${c.pointsDelta >= 0 ? '+' : ''}${c.pointsDelta} PTS`,
      status: 'approved' as const,
      statusLabel: t('claimed'),
      tone: c.pointsDelta >= 0 ? 'text-emerald-700' : 'text-amber-600',
    })),
  ];

  const filtered = combined.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'rewards') return item.category === 'rewards' || item.category === 'reward';
    return item.category === filter;
  });

  return (
    <div className="animate-fp-enter space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm text-[#0E2419] hover:bg-emerald-50"
          aria-label={t('back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-xl font-extrabold text-[#0E2419]">
            {t('historyTitle')}
          </h1>
          <p className="text-xs text-slate-500">{t('historySub')}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 rounded-2xl bg-white p-1.5 shadow-sm">
        {(
          [
            ['all', t('filterAll')],
            ['buy', t('filterBuy')],
            ['sell', t('filterSell')],
            ['rewards', t('filterRewards')],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
              filter === key
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="fp-surface-card p-4 sm:p-5">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">{t('noRecords')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const Icon =
                item.category === 'buy'
                  ? ShoppingCart
                  : item.category === 'sell'
                    ? Upload
                    : item.category === 'referral'
                      ? Users
                      : Trophy;
              const iconBg =
                item.category === 'buy'
                  ? 'bg-emerald-50 text-emerald-600'
                  : item.category === 'sell'
                    ? 'bg-blue-50 text-blue-600'
                    : 'bg-amber-50 text-amber-600';

              return (
                <div key={item.id} className="py-3.5 flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconBg}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#0E2419] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`font-display text-sm font-extrabold tabular-nums ${item.tone}`}>
                      {item.valueLabel}
                    </p>
                    <p
                      className={`text-[11px] font-semibold ${
                        item.status === 'approved'
                          ? 'text-emerald-600'
                          : item.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {item.statusLabel}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
