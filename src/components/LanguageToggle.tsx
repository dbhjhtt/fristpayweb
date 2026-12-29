import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import type { Lang } from '../types';

interface Props {
  lang: Lang;
  onChange: (lang: Lang) => void;
  variant?: 'light' | 'dark';
}

const LANGUAGE_OPTIONS: { code: Lang; label: string; short: string }[] = [
  { code: 'bn', label: 'বাংলা (Bengali)', short: 'বাংলা' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'zh', label: '中文 (Chinese)', short: '中文' },
  { code: 'ur', label: 'اردو (Pakistan)', short: 'اردو' },
  { code: 'ar', label: 'العربية (Arabic)', short: 'العربية' },
];

export const LanguageToggle: React.FC<Props> = ({ lang, onChange, variant = 'light' }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const current = LANGUAGE_OPTIONS.find((item) => item.code === lang) || LANGUAGE_OPTIONS[1];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const btnClass =
    variant === 'dark'
      ? 'bg-emerald-900/80 border border-emerald-700/70 text-emerald-50 hover:bg-emerald-800/80'
      : 'bg-white border border-emerald-100 text-[#0E2419] shadow-xs hover:bg-emerald-50/70';

  const menuClass =
    variant === 'dark'
      ? 'bg-[#073122] border border-emerald-700/70 text-emerald-50'
      : 'bg-white border border-emerald-100 text-[#0E2419]';

  return (
    <div ref={rootRef} className="relative shrink-0" dir="ltr">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Language switcher"
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${btnClass}`}
      >
        <Globe className="h-3.5 w-3.5 opacity-80 shrink-0" />
        <span>{current.short}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 opacity-70 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select language"
          className={`absolute right-0 mt-2 w-48 rounded-2xl p-1.5 shadow-xl z-50 animate-fp-enter ${menuClass}`}
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = opt.code === lang;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? variant === 'dark'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-emerald-600 text-white'
                    : variant === 'dark'
                      ? 'text-emerald-100 hover:bg-emerald-800/70'
                      : 'text-[#0E2419] hover:bg-emerald-50'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
