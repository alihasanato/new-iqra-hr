import React from 'react';

interface IqraLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  lightBackground?: boolean;
}

export const IqraLogo: React.FC<IqraLogoProps> = ({
  className = '',
  size = 'md',
  showWordmark = true,
  lightBackground = false,
}) => {
  const sizeMap = {
    sm: { box: 28, text: 'text-sm' },
    md: { box: 36, text: 'text-lg' },
    lg: { box: 48, text: 'text-xl' },
    xl: { box: 64, text: 'text-2xl' },
  };

  const { box } = sizeMap[size];

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Precision Geometric Kufic Emblem "إقرأ" */}
      <svg
        width={box}
        height={box * 1.25}
        viewBox="0 0 100 125"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-label="IQRA Geometric Logo"
      >
        <defs>
          <linearGradient id="iqraCyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="50%" stopColor="#00B4D8" />
            <stop offset="100%" stopColor="#0077B6" />
          </linearGradient>
        </defs>

        {/* Top Hamza dot / Alif mark */}
        <rect x="15" y="6" width="14" height="14" fill="url(#iqraCyanGrad)" rx="1" />

        {/* Outer Frame - Top and Right Bar */}
        <path
          d="M37 6 H88 V90 H74 V20 H37 V6 Z"
          fill="url(#iqraCyanGrad)"
        />

        {/* Left Vertical Alif Bar */}
        <rect x="15" y="26" width="14" height="60" fill="url(#iqraCyanGrad)" rx="1" />

        {/* Two Qaf square dots */}
        <rect x="40" y="26" width="14" height="14" fill="url(#iqraCyanGrad)" rx="1" />
        <rect x="60" y="26" width="14" height="14" fill="url(#iqraCyanGrad)" rx="1" />

        {/* Inner Qaf / Ra Kufic block */}
        <path
          d="M40 46 H74 V72 H40 Z"
          fill="url(#iqraCyanGrad)"
        />
        {/* Inner negative space cutout */}
        <rect x="49" y="55" width="13" height="9" fill={lightBackground ? '#FFFFFF' : '#0F172A'} rx="0.5" />

        {/* Bottom connecting base and Ra foot */}
        <path
          d="M15 88 H40 V98 H15 Z"
          fill="url(#iqraCyanGrad)"
        />
        <path
          d="M40 76 H57 V90 H74 V102 H40 Z"
          fill="url(#iqraCyanGrad)"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center tracking-wider font-extrabold text-cyan-400 font-sans" style={{ letterSpacing: '0.12em' }}>
            <span className="text-cyan-400 font-bold">IQ</span>
            <span className="relative text-cyan-400 font-bold">
              R
              <span className="absolute -bottom-1 left-0 w-full h-0.5 bg-cyan-400 rounded-full opacity-60"></span>
            </span>
            <span className="text-cyan-400 font-bold">A</span>
          </div>
          <span className={`text-[10px] uppercase font-semibold tracking-widest ${lightBackground ? 'text-slate-600' : 'text-slate-400'}`}>
            HR Portal
          </span>
        </div>
      )}
    </div>
  );
};
