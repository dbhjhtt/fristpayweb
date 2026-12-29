import React from 'react';
import type { TutorialItem } from '../types';
import { resolveAssetUrl } from '../router';
import { PaymentProviderLogo } from './PaymentProviderLogo';

export const FIRST_PAY_LOGO_URL = resolveAssetUrl('assets/aistudio/20261227_014953_47933e99.png');

export const FirstPayLogoMark: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <img
    src={FIRST_PAY_LOGO_URL}
    alt="First Pay"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

export const UsdtGlyph: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M9.5 7.5H22.5V11H17.8V14.2C21.8 14.4 24.8 15.4 24.8 16.6C24.8 17.8 21.8 18.8 17.8 19V25H14.2V19C10.2 18.8 7.2 17.8 7.2 16.6C7.2 15.4 10.2 14.4 14.2 14.2V11H9.5V7.5ZM16 17.9C20 17.9 23.1 17.3 23.1 16.5C23.1 15.8 20.6 15.2 17.8 15.1V17.1C17.2 17.1 16.6 17.1 16 17.1C15.4 17.1 14.8 17.1 14.2 17.1V15.1C11.4 15.2 8.9 15.8 8.9 16.5C8.9 17.3 12 17.9 16 17.9Z"
      fill="currentColor"
    />
  </svg>
);

export const WalletHeroArt: React.FC<{ className?: string }> = ({ className = 'w-44 h-36' }) => (
  <svg viewBox="0 0 210 155" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="wh-glow" cx="55%" cy="48%" r="55%">
        <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#059669" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="wh-body" x1="48" y1="54" x2="148" y2="142" gradientUnits="userSpaceOnUse">
        <stop stopColor="#4ADE80" />
        <stop offset="0.45" stopColor="#16A34A" />
        <stop offset="1" stopColor="#065F46" />
      </linearGradient>
      <linearGradient id="wh-flap" x1="42" y1="42" x2="140" y2="76" gradientUnits="userSpaceOnUse">
        <stop stopColor="#22C55E" />
        <stop offset="1" stopColor="#047857" />
      </linearGradient>
      <linearGradient id="wh-card" x1="78" y1="36" x2="142" y2="62" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="1" stopColor="#EAB308" />
      </linearGradient>
      <linearGradient id="wh-coin" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#FEF08A" />
        <stop offset="0.5" stopColor="#FACC15" />
        <stop offset="1" stopColor="#CA8A04" />
      </linearGradient>
      <linearGradient id="wh-arrow" x1="115" y1="58" x2="195" y2="12" gradientUnits="userSpaceOnUse">
        <stop stopColor="#6EE7B7" stopOpacity="0.65" />
        <stop offset="1" stopColor="#FFFFFF" />
      </linearGradient>
    </defs>

    <circle cx="122" cy="82" r="72" fill="url(#wh-glow)" />

    {/* Upward growth arrow */}
    <path
      d="M114 68L142 46L154 55L176 30L166 23L196 18L192 48L182 40L156 71L142 60L120 77Z"
      fill="url(#wh-arrow)"
      opacity="0.92"
    />

    {/* Ambient sparkles */}
    <path d="M52 38L54.5 44.5L61 47L54.5 49.5L52 56L49.5 49.5L43 47L49.5 44.5L52 38Z" fill="#FEF9C3" opacity="0.88" />
    <circle cx="34" cy="70" r="3" fill="#A7F3D0" opacity="0.7" />
    <circle cx="192" cy="74" r="2.5" fill="#FEF08A" opacity="0.85" />

    {/* Card peeking out */}
    <rect x="70" y="42" width="66" height="32" rx="7" transform="rotate(-10 70 42)" fill="url(#wh-card)" />
    <rect x="75" y="49" width="52" height="5" rx="2.5" transform="rotate(-10 75 49)" fill="#CA8A04" opacity="0.45" />

    {/* Wallet body shadow */}
    <ellipse cx="118" cy="140" rx="68" ry="11" fill="#022C22" opacity="0.42" />

    {/* Wallet back lip */}
    <rect x="44" y="48" width="98" height="36" rx="14" fill="url(#wh-flap)" />

    {/* Wallet main pouch */}
    <rect x="40" y="60" width="106" height="76" rx="18" fill="url(#wh-body)" />
    <rect x="42" y="62" width="102" height="72" rx="17" stroke="#BBF7D0" strokeOpacity="0.42" strokeWidth="1.5" />

    {/* Wallet side clasp */}
    <rect x="122" y="86" width="28" height="26" rx="9" fill="#059669" stroke="#86EFAC" strokeOpacity="0.6" strokeWidth="1.5" />
    <circle cx="134" cy="99" r="5" fill="#FDE047" />

    {/* Embossed F on wallet */}
    <path
      d="M78 82C78.4 80.7 79.6 79.8 81 79.8H98.5C100.3 79.8 101.5 81.6 100.8 83.3L99.3 87C98.8 88.2 97.7 88.9 96.4 88.9H83.5L81.2 94.8H93.2C94.9 94.8 96 96.5 95.3 98.1L93.9 101.6C93.4 102.7 92.3 103.4 91.1 103.4H81.6L78.4 111.5C77.9 112.6 76.9 113.3 75.7 113.3H71.4C69.6 113.3 68.5 111.5 69.2 109.9L78 82Z"
      fill="#F0FDF4"
    />

    {/* Gold coin stack */}
    {[126, 117, 108, 99, 90, 81].map((y, idx) => (
      <g key={y}>
        <ellipse cx="170" cy={y + 4} rx="22" ry="7.5" fill="#A16207" />
        <ellipse cx="170" cy={y} rx="22" ry="7.5" fill="url(#wh-coin)" />
        {idx === 5 && (
          <ellipse cx="170" cy={y} rx="16.5" ry="4.8" stroke="#FEF9C3" strokeWidth="1.2" opacity="0.8" />
        )}
      </g>
    ))}

    {/* Front tilted Taka coin */}
    <g transform="translate(128, 100)">
      <circle cx="20" cy="21" r="20" fill="#B45309" />
      <circle cx="20" cy="19" r="20" fill="url(#wh-coin)" />
      <circle cx="20" cy="19" r="15.5" stroke="#FEF9C3" strokeWidth="1.8" opacity="0.82" />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fill="#92400E"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontSize="19"
        fontWeight="800"
      >
        ৳
      </text>
    </g>
  </svg>
);

export const TrophyBannerArt: React.FC<{ className?: string }> = ({ className = 'w-40 h-36' }) => (
  <svg viewBox="0 0 180 155" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="tr-glow" cx="50%" cy="42%" r="52%">
        <stop offset="0%" stopColor="#FDE047" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#059669" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="tr-gold" x1="56" y1="22" x2="128" y2="112" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FEF08A" />
        <stop offset="0.42" stopColor="#FACC15" />
        <stop offset="0.85" stopColor="#D97706" />
        <stop offset="1" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="tr-base" x1="60" y1="114" x2="120" y2="136" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="1" stopColor="#92400E" />
      </linearGradient>
    </defs>

    <circle cx="90" cy="70" r="64" fill="url(#tr-glow)" />

    {/* Laurel wreaths left */}
    <g fill="#FACC15" opacity="0.92">
      <ellipse cx="44" cy="96" rx="9" ry="4.5" transform="rotate(-38 44 96)" />
      <ellipse cx="37" cy="84" rx="9" ry="4.5" transform="rotate(-62 37 84)" />
      <ellipse cx="36" cy="70" rx="9" ry="4.5" transform="rotate(-82 36 70)" />
      <ellipse cx="40" cy="56" rx="9" ry="4.5" transform="rotate(-106 40 56)" />
      <ellipse cx="49" cy="44" rx="8.5" ry="4" transform="rotate(-132 49 44)" />
      <ellipse cx="56" cy="106" rx="8.5" ry="4" transform="rotate(-18 56 106)" />
    </g>

    {/* Laurel wreaths right */}
    <g fill="#FACC15" opacity="0.92">
      <ellipse cx="136" cy="96" rx="9" ry="4.5" transform="rotate(38 136 96)" />
      <ellipse cx="143" cy="84" rx="9" ry="4.5" transform="rotate(62 143 84)" />
      <ellipse cx="144" cy="70" rx="9" ry="4.5" transform="rotate(82 144 70)" />
      <ellipse cx="140" cy="56" rx="9" ry="4.5" transform="rotate(106 140 56)" />
      <ellipse cx="131" cy="44" rx="8.5" ry="4" transform="rotate(132 131 44)" />
      <ellipse cx="124" cy="106" rx="8.5" ry="4" transform="rotate(18 124 106)" />
    </g>

    {/* Trophy handles */}
    <path
      d="M61 38C45 38 44 68 64 74"
      stroke="url(#tr-gold)"
      strokeWidth="6.5"
      strokeLinecap="round"
    />
    <path
      d="M119 38C135 38 136 68 116 74"
      stroke="url(#tr-gold)"
      strokeWidth="6.5"
      strokeLinecap="round"
    />

    {/* Trophy cup */}
    <path
      d="M58 26H122L116 69C113.5 85 103 95 90 95C77 95 66.5 85 64 69L58 26Z"
      fill="url(#tr-gold)"
    />
    <ellipse cx="90" cy="26" rx="32" ry="6" fill="#FEF08A" />
    <ellipse cx="90" cy="26" rx="26" ry="3.5" fill="#CA8A04" opacity="0.45" />

    {/* Star on cup */}
    <path
      d="M90 42L94.8 52.2L106 53.6L97.7 61.3L99.9 72.4L90 66.9L80.1 72.4L82.3 61.3L74 53.6L85.2 52.2L90 42Z"
      fill="#FEF9C3"
      stroke="#B45309"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />

    {/* Stem & pedestal */}
    <rect x="83" y="93" width="14" height="22" rx="4" fill="url(#tr-gold)" />
    <rect x="68" y="114" width="44" height="9" rx="4" fill="url(#tr-base)" />
    <rect x="60" y="123" width="60" height="12" rx="4" fill="#78350F" />
    <rect x="62" y="124" width="56" height="4" rx="2" fill="#FDE047" opacity="0.35" />

    {/* Shadow */}
    <ellipse cx="90" cy="142" rx="42" ry="6.5" fill="#022C22" opacity="0.52" />
  </svg>
);

export const BonusBannerArt: React.FC<{ className?: string }> = ({ className = 'w-40 h-36' }) => (
  <svg viewBox="0 0 180 155" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="bn-glow" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#059669" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="bn-box" x1="48" y1="62" x2="132" y2="128" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <circle cx="92" cy="78" r="62" fill="url(#bn-glow)" />
    <ellipse cx="92" cy="134" rx="44" ry="8" fill="#022C22" opacity="0.45" />
    <rect x="52" y="66" width="80" height="62" rx="14" fill="url(#bn-box)" />
    <rect x="44" y="48" width="96" height="24" rx="8" fill="#FEF08A" />
    <rect x="84" y="48" width="16" height="80" fill="#059669" />
    <path d="M92 48C78 24 54 30 62 48H92Z" fill="#34D399" />
    <path d="M92 48C106 24 130 30 122 48H92Z" fill="#10B981" />
    <circle cx="138" cy="36" r="14" fill="#FACC15" />
    <text x="138" y="42" textAnchor="middle" fill="#78350F" fontSize="14" fontWeight="800">
      ৳
    </text>
    <circle cx="46" cy="40" r="4" fill="#FEF9C3" />
    <circle cx="152" cy="96" r="5" fill="#A7F3D0" opacity="0.85" />
  </svg>
);

export const TeamBannerArt: React.FC<{ className?: string }> = ({ className = 'w-40 h-36' }) => (
  <svg viewBox="0 0 180 155" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="tm-glow" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#047857" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="92" cy="78" r="62" fill="url(#tm-glow)" />
    <ellipse cx="92" cy="132" rx="50" ry="8" fill="#022C22" opacity="0.45" />
    {/* Left friend */}
    <circle cx="56" cy="68" r="15" fill="#A7F3D0" />
    <path d="M36 116C36 99 45 89 56 89C67 89 76 99 76 116" fill="#34D399" />
    {/* Right friend */}
    <circle cx="128" cy="68" r="15" fill="#FDE68A" />
    <path d="M108 116C108 99 117 89 128 89C139 89 148 99 148 116" fill="#F59E0B" />
    {/* Center leader */}
    <circle cx="92" cy="54" r="20" fill="#FFFFFF" />
    <path d="M64 122C64 98 76 84 92 84C108 84 120 98 120 122" fill="#10B981" stroke="#ECFDF5" strokeWidth="2.5" />
    <circle cx="92" cy="24" r="10" fill="#FACC15" />
    <text x="92" y="28" textAnchor="middle" fill="#78350F" fontSize="11" fontWeight="800">
      +
    </text>
  </svg>
);

export const TutorialThumb: React.FC<{ category: TutorialItem['category'] }> = ({ category }) => {
  if (category === 'usdt') {
    return (
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0EA5E9] via-[#2563EB] to-[#059669] shadow-sm">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-300 to-emerald-600 ring-2 ring-amber-300">
          <UsdtGlyph className="h-5 w-5 text-white" />
        </div>
        <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-amber-300 ring-2 ring-white" />
      </div>
    );
  }
  if (category === 'nagad') {
    return (
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF8C1A] via-[#F25C19] to-[#D91E2A] p-1 shadow-sm">
        <PaymentProviderLogo provider="nagad" size="sm" />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-bold text-white ring-2 ring-white">
          +
        </span>
      </div>
    );
  }
  if (category === 'bkash') {
    return (
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F21878] to-[#C80B5C] p-1 shadow-sm">
        <PaymentProviderLogo provider="bkash" size="sm" />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-bold text-white ring-2 ring-white">
          +
        </span>
      </div>
    );
  }
  if (category === 'earn') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-sm">
        <span className="font-display text-lg font-extrabold text-white">★</span>
      </div>
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm">
      <span className="font-display text-base font-extrabold text-white">FP</span>
    </div>
  );
};
