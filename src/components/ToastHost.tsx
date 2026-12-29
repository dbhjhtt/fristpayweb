import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface Props {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastHost: React.FC<Props> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-emerald-950 text-white border border-emerald-500/40'
            : toast.tone === 'error'
              ? 'bg-red-950 text-white border border-red-400/40'
              : 'bg-slate-900 text-white border border-slate-600/40';

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error'
              ? AlertCircle
              : Info;

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-fp-enter flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl ${toneClasses}`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0 text-emerald-300" />
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
