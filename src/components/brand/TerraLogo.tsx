import React from 'react';
import { cn } from '@/lib/utils';

interface TerraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  theme?: 'dark' | 'light';
  showTagline?: boolean;
  className?: string;
}

export function TerraLogo({ size = 'md', theme = 'light', showTagline = false, className }: TerraLogoProps) {
  const iconSizes = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-12 w-12' };
  const textSizes = { sm: 'text-base', md: 'text-xl', lg: 'text-2xl' };

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={cn(iconSizes[size], 'shrink-0')}
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill={theme === 'dark' ? '#14532D' : '#0D3B26'} />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="13"
          stroke="#4ADE80"
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />
        <path d="M16 43C22 43 27 41 32 38C37 41 42 43 48 43" stroke="#EAB308" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M32 45V24" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M32 30C32 21 40 15 49 16C48 25 41 31 32 30Z" fill="#22C55E" />
        <path d="M32 34C32 26 24 20 15 21C16 29 23 35 32 34Z" fill="#16A34A" />
        <circle cx="32" cy="18" r="3.2" fill="#EAB308" />
        <circle cx="22" cy="48.5" r="2" fill="#4ADE80" />
        <circle cx="42" cy="48.5" r="2" fill="#4ADE80" />
        <path d="M24 48.5H40" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
      </svg>
      <div className="leading-tight">
        <div
          className={cn(
            'font-extrabold tracking-tight',
            textSizes[size],
            theme === 'dark' ? 'text-white' : 'text-[#0D3B26]'
          )}
        >
          Terra<span className={theme === 'dark' ? 'text-[#4ADE80]' : 'text-[#16A34A]'}>Kisanix</span>
        </div>
        {showTagline && (
          <div className={cn('text-[11px] font-medium', theme === 'dark' ? 'text-emerald-100/80' : 'text-[#4A5D52]')}>
            Intelligence Rooted in Agriculture.
          </div>
        )}
      </div>
    </div>
  );
}
