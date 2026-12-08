import { useState } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-9 h-9 rounded-xl';

  if (imgFailed) {
    return (
      <div
        className={`${dims} bg-gradient-to-br from-cyan-400 via-sky-500 to-violet-600 flex items-center justify-center shadow-sm shrink-0 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5 text-white" fill="none">
          <path
            d="M9 7v18M9 17l10-8M14 13l9 12"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="25" r="2.2" fill="currentColor" />
          <circle cx="20" cy="8" r="2.2" fill="currentColor" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src="/src/assets/images/kortex_logo_mark_1796458406027.jpg"
      alt="Kortex Workspace logo"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${dims} object-cover shrink-0 shadow-sm ${className}`}
    />
  );
}
