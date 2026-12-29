import React from 'react';
import {
  Globe,
  Headphones,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Share2,
  Users,
} from 'lucide-react';
import type { SupportIconKey } from '../types';

export function isSafeSupportIconDataUrl(val?: string): boolean {
  if (!val) return false;
  return val.length <= 60000 && /^data:image\/(png|jpeg|webp);base64,/.test(val);
}

interface Props {
  iconKey: SupportIconKey;
  iconDataUrl?: string;
  sizeClass?: string;
}

const STYLE_MAP: Record<SupportIconKey, { bg: string; icon: React.ReactNode }> = {
  telegram: {
    bg: 'bg-sky-500 text-white shadow-sky-200',
    icon: <Send className="h-5 w-5" />,
  },
  telegram_group: {
    bg: 'bg-blue-600 text-white shadow-blue-200',
    icon: <Users className="h-5 w-5" />,
  },
  whatsapp: {
    bg: 'bg-emerald-500 text-white shadow-emerald-200',
    icon: <MessageCircle className="h-5 w-5" />,
  },
  facebook: {
    bg: 'bg-[#1877F2] text-white shadow-blue-200',
    icon: <Share2 className="h-5 w-5" />,
  },
  support: {
    bg: 'bg-teal-600 text-white shadow-teal-200',
    icon: <Headphones className="h-5 w-5" />,
  },
  email: {
    bg: 'bg-amber-500 text-white shadow-amber-200',
    icon: <Mail className="h-5 w-5" />,
  },
  phone: {
    bg: 'bg-emerald-700 text-white shadow-emerald-200',
    icon: <Phone className="h-5 w-5" />,
  },
  globe: {
    bg: 'bg-slate-700 text-white shadow-slate-200',
    icon: <Globe className="h-5 w-5" />,
  },
};

export const SupportIconBadge: React.FC<Props> = ({
  iconKey,
  iconDataUrl,
  sizeClass = 'h-12 w-12',
}) => {
  if (isSafeSupportIconDataUrl(iconDataUrl)) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 ring-1 ring-slate-200/80 shadow-sm overflow-hidden ${sizeClass}`}
      >
        <img
          src={iconDataUrl}
          alt=""
          className="h-full w-full object-contain rounded-lg"
          draggable={false}
        />
      </div>
    );
  }

  const entry = STYLE_MAP[iconKey] || STYLE_MAP.support;
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-2xl shadow-md ${entry.bg} ${sizeClass}`}
    >
      {entry.icon}
    </div>
  );
};
