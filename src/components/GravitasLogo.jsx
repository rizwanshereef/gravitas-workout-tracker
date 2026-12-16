import React from 'react';

export function GravitasIcon({ className = 'w-10 h-10' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-label="Gravitas"
    >
      <defs>
        <linearGradient id="gravitasBgGrad" x1="12" y1="8" x2="116" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="55%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id="gravitasGGrad" x1="26" y1="24" x2="104" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="gravitasSparkGrad" x1="88" y1="30" x2="104" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="120" height="120" rx="28" fill="url(#gravitasBgGrad)" stroke="#312E81" strokeWidth="2.5" />
      <path d="M 48 80 A 22 22 0 0 1 48 48" stroke="#6366F1" strokeOpacity="0.38" strokeWidth="4" strokeLinecap="round" />
      <path d="M 81.8 30.4 A 38 38 0 1 0 102 64 L 68 64" stroke="url(#gravitasGGrad)" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="96" cy="39" r="6.5" fill="url(#gravitasSparkGrad)" />
    </svg>
  );
}

export function GravitasMark({ className = 'w-7 h-7' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-label="Gravitas"
    >
      <defs>
        <linearGradient id="gravitasMarkGrad" x1="22" y1="22" x2="106" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <path d="M 48 80 A 22 22 0 0 1 48 48" stroke="rgba(99,102,241,0.4)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M 81.8 30.4 A 38 38 0 1 0 102 64 L 68 64" stroke="url(#gravitasMarkGrad)" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="96" cy="39" r="7" fill="#10B981" />
    </svg>
  );
}
