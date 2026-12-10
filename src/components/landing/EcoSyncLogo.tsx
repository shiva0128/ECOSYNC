import React from 'react';

interface EcoSyncLogoProps {
  variant?: 'light' | 'dark' | 'iconOnly';
  size?: number;
  className?: string;
}

export const EcoSyncLogo: React.FC<EcoSyncLogoProps> = ({
  variant = 'light',
  size = 34,
  className = '',
}) => {
  const icon = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Left curved deep-emerald leaf arc */}
      <path
        d="M23.5 6C13.2 6.8 6 15.2 6 25.2C6 33.4 11.1 40.3 18.6 42.6C16.2 38.4 14.8 33.2 15.1 27.6C15.5 19.6 19.3 12.1 23.5 6Z"
        fill="#059669"
      />
      <path
        d="M15.4 39.2C18.2 41.2 21.5 42.2 25 42"
        stroke="#059669"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Right fluid bright-lime circular recycling arrow */}
      <path
        d="M27.8 7.5C35.8 9.2 41.8 16.3 41.8 24.8C41.8 33.6 35.2 41 26.5 42.1"
        stroke="#92e269"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M31.6 37.8L24.5 42.3L29.7 46.2"
        stroke="#92e269"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Softly rounded centered emerald lightning bolt */}
      <path
        d="M26.6 14.5L19.4 24.4C18.9 25.1 19.4 26 20.3 26H24.2L22.2 33.8C22 34.7 23.1 35.2 23.7 34.5L30.9 24.6C31.4 23.9 30.9 23 30 23H26.1L28.1 15.2C28.3 14.3 27.2 13.8 26.6 14.5Z"
        fill="#059669"
      />
    </svg>
  );

  if (variant === 'iconOnly') {
    return <span className={`inline-flex items-center ${className}`}>{icon}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {icon}
      <span
        className="text-xl tracking-tight leading-none"
        style={{ fontFamily: 'ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif' }}
      >
        <span className={variant === 'dark' ? 'font-normal text-white' : 'font-normal text-slate-900'}>
          Eco
        </span>
        <span className="font-extrabold text-emerald-600">Sync</span>
      </span>
    </span>
  );
};
