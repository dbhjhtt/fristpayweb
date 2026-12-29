import React from 'react';
import { resolveAssetUrl } from '../router';
import type { WalletAccountProvider } from '../types';

export const PAYMENT_PROVIDER_LOGO_URLS: Record<WalletAccountProvider, string> = {
  bkash: resolveAssetUrl('assets/aistudio/image_90578cd2.png'),
  nagad: resolveAssetUrl('assets/aistudio/image_55103345.png'),
  upay: resolveAssetUrl('assets/aistudio/image_c78d9948.png'),
  bkash_agent: resolveAssetUrl('assets/aistudio/image_c3db51ab.png'),
};

export const PAYMENT_PROVIDER_LABELS: Record<WalletAccountProvider, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  upay: 'Upay',
  bkash_agent: 'bKash Agent',
};

interface Props {
  provider: WalletAccountProvider;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

/**
 * Official user-provided brand logos for bKash, Nagad, Upay, and bKash Agent
 * shared across the user website and Admin Panel.
 */
export const PaymentProviderLogo: React.FC<Props> = ({
  provider,
  size = 'md',
  showWordmark = false,
  className = '',
}) => {
  const dim =
    size === 'xs'
      ? 'h-5 w-5 rounded-md'
      : size === 'sm'
        ? 'h-9 w-9 rounded-xl'
        : size === 'lg'
          ? 'h-14 w-14 rounded-2xl'
          : 'h-11 w-11 rounded-2xl';

  const frameClass =
    provider === 'bkash'
      ? 'bg-[#E2136E] ring-1 ring-[#E2136E]/15'
      : provider === 'bkash_agent'
        ? 'bg-white ring-1 ring-slate-200/90'
        : provider === 'nagad'
          ? 'bg-white ring-1 ring-slate-200/90'
          : 'bg-[#EDEDED] ring-1 ring-slate-200/90';

  const imgFit =
    provider === 'nagad'
      ? 'object-contain p-[2px]'
      : provider === 'upay'
        ? 'object-contain'
        : 'object-cover';

  const label = PAYMENT_PROVIDER_LABELS[provider];

  const mark = (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden shadow-sm ${dim} ${frameClass}`}
    >
      <img
        src={PAYMENT_PROVIDER_LOGO_URLS[provider]}
        alt={label}
        draggable={false}
        className={`h-full w-full select-none ${imgFit}`}
      />
    </span>
  );

  if (!showWordmark) {
    return <span className={`inline-flex shrink-0 ${className}`}>{mark}</span>;
  }

  const color =
    provider === 'bkash'
      ? 'text-[#E2136E]'
      : provider === 'bkash_agent'
        ? 'text-[#00A8A8]'
        : provider === 'nagad'
          ? 'text-[#D95700]'
          : 'text-[#005BAA]';

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {mark}
      <span className={`font-display font-extrabold tracking-tight ${color}`}>{label}</span>
    </span>
  );
};

export const PaymentProviderBadge: React.FC<{
  provider: WalletAccountProvider;
  className?: string;
}> = ({ provider, className = '' }) => {
  const styles =
    provider === 'bkash'
      ? 'bg-[#E2136E] text-white'
      : provider === 'bkash_agent'
        ? 'bg-[#00A8A8] text-white'
        : provider === 'nagad'
          ? 'bg-[#F25C19] text-white'
          : 'bg-[#005BAA] text-[#FFD600]';
  const label = PAYMENT_PROVIDER_LABELS[provider];
  const imgBg = provider === 'upay' ? 'bg-[#EDEDED]' : 'bg-white';
  const imgFit = provider === 'nagad' || provider === 'upay' ? 'object-contain' : 'object-cover';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg pl-1 pr-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${styles} ${className}`}
    >
      <img
        src={PAYMENT_PROVIDER_LOGO_URLS[provider]}
        alt={label}
        draggable={false}
        className={`h-4 w-4 shrink-0 rounded-[4px] select-none ${imgBg} ${imgFit}`}
      />
      <span>{label}</span>
    </span>
  );
};
