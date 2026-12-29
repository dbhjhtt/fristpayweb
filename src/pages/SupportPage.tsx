import React from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Headphones,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { SupportIconBadge } from '../components/SupportIconBadge';
import { getTranslator } from '../i18n/translations';
import { isSafeHttpUrl } from '../router';
import type { AppPage, AppSettings, Lang, SupportLinkItem } from '../types';

interface Props {
  lang: Lang;
  supportLinks: SupportLinkItem[];
  settings: AppSettings;
  onNavigate: (page: AppPage) => void;
}

export const SupportPage: React.FC<Props> = ({
  lang,
  supportLinks,
  settings,
  onNavigate,
}) => {
  const t = getTranslator(lang);
  const activeLinks = supportLinks
    .filter((item) => item.active && isSafeHttpUrl(item.url) && item.url.trim().length > 0)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

  return (
    <div className="animate-fp-enter space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#064E3B] shadow-sm hover:bg-emerald-50 transition-colors"
          aria-label={t('back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#064E3B] leading-tight">
            {t('helpSupport')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">{t('helpSupportSub')}</p>
        </div>
      </div>

      {/* Hero Support Banner */}
      <div className="fp-balance-card rounded-[24px] p-5 sm:p-6 text-white relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1 text-[11px] font-bold text-emerald-50 backdrop-blur-sm">
              <Headphones className="h-3.5 w-3.5" />
              <span>{t('brand')}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold leading-snug">
              {t('helpSupport')}
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
              {t('helpSupportSub')}
            </p>
          </div>
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <ShieldCheck className="h-8 w-8 text-emerald-100" />
          </div>
        </div>
      </div>

      {/* Live Admin-Configured Support Channels */}
      {activeLinks.length === 0 ? (
        <div className="fp-surface-card p-8 text-center space-y-2">
          <Headphones className="h-8 w-8 text-emerald-600/60 mx-auto" />
          <p className="text-sm font-semibold text-slate-600">{t('supportEmptyText')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {activeLinks.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group fp-surface-card flex items-center gap-4 p-4 sm:p-5 border border-emerald-50 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-950/6 hover:-translate-y-0.5 transition-all"
            >
              <SupportIconBadge
                iconKey={item.iconKey}
                iconDataUrl={item.iconDataUrl}
                sizeClass="h-13 w-13"
              />
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-extrabold text-[#0E2419] group-hover:text-emerald-700 transition-colors truncate">
                  {item.title}
                </p>
                {item.subtitle && (
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.subtitle}</p>
                )}
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <ExternalLink className="h-4 w-4" />
              </span>
            </a>
          ))}
        </div>
      )}

      {/* Official Fallback Contact Info */}
      {(settings.supportEmail || settings.supportTelegram) && (
        <div className="fp-surface-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {settings.supportEmail && (
            <a
              href={`mailto:${settings.supportEmail}`}
              className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 hover:bg-emerald-50/70 transition-colors"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-500">Email</p>
                <p className="text-sm font-semibold text-[#0E2419] truncate">
                  {settings.supportEmail}
                </p>
              </div>
            </a>
          )}
          {settings.supportTelegram && (
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Send className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-500">Telegram</p>
                <p className="text-sm font-semibold text-[#0E2419] truncate">
                  {settings.supportTelegram}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
