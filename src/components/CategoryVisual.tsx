import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { CategoryId } from '../shared/types.ts';

interface CategoryVisualProps {
  src?: string;
  alt: string;
  visualType: 'photo' | 'cards-svg' | 'accessories-svg';
  categoryId?: CategoryId;
  className?: string;
  imgClassName?: string;
}

export function CategoryVisual({
  src,
  alt,
  visualType,
  className = '',
  imgClassName = '',
}: CategoryVisualProps) {
  const [failed, setFailed] = useState(false);

  if (visualType === 'cards-svg') {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${className}`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white via-zinc-100 to-red-50 dark:from-zinc-900 dark:via-zinc-950 dark:to-red-950/30" />
        <svg viewBox="0 0 320 240" className="relative w-full h-full max-w-[300px]" aria-label={alt}>
          {/* Subtle ring */}
          <circle cx="160" cy="120" r="82" className="stroke-zinc-300/70 dark:stroke-zinc-700/70" strokeWidth="1" strokeDasharray="4 6" fill="none" />
          {/* Left tilted dark card */}
          <g transform="translate(88 46) rotate(-14)">
            <rect width="78" height="114" rx="10" className="fill-zinc-950 stroke-zinc-700" strokeWidth="1.5" />
            <rect x="7" y="7" width="64" height="100" rx="6" fill="none" className="stroke-red-500/70" strokeWidth="1" />
            <text x="39" y="66" textAnchor="middle" className="fill-white font-display" fontSize="34">♠</text>
            <text x="16" y="25" className="fill-red-500 font-display" fontSize="14" fontWeight="700">A</text>
          </g>
          {/* Right tilted crimson card */}
          <g transform="translate(166 56) rotate(14)">
            <rect width="78" height="114" rx="10" className="fill-red-600 stroke-red-400" strokeWidth="1.5" />
            <rect x="7" y="7" width="64" height="100" rx="6" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
            <text x="39" y="66" textAnchor="middle" fill="#ffffff" className="font-display" fontSize="34">♥</text>
            <text x="16" y="25" fill="#ffffff" className="font-display" fontSize="14" fontWeight="700">Q</text>
          </g>
          {/* Center crisp white collector card */}
          <g transform="translate(121 38)">
            <rect width="84" height="124" rx="11" fill="#ffffff" className="stroke-zinc-200 dark:stroke-zinc-600" strokeWidth="2" />
            <rect x="7" y="7" width="70" height="110" rx="7" fill="none" className="stroke-zinc-200" strokeWidth="1" />
            <text x="17" y="27" className="fill-red-600 font-display" fontSize="15" fontWeight="800">K</text>
            <text x="42" y="71" textAnchor="middle" className="fill-red-600 font-display" fontSize="38">♦</text>
            <text x="67" y="109" textAnchor="end" className="fill-zinc-900 font-display" fontSize="15" fontWeight="800">K</text>
          </g>
        </svg>
      </div>
    );
  }

  if (visualType === 'accessories-svg') {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${className}`}
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-zinc-100 via-white to-red-50/70 dark:from-zinc-950 dark:via-zinc-900 dark:to-red-950/25" />
        <svg viewBox="0 0 320 240" className="relative w-full h-full max-w-[300px]" aria-label={alt}>
          <circle cx="160" cy="120" r="80" className="fill-zinc-200/40 dark:fill-zinc-800/40" />
          {/* Sleek metallic spinner emblem */}
          <g transform="translate(160 112)">
            <circle r="44" fill="none" className="stroke-zinc-900 dark:stroke-zinc-200" strokeWidth="3" strokeDasharray="16 8" />
            <circle r="22" className="fill-red-600" />
            <circle r="9" fill="#ffffff" />
            <circle cx="0" cy="-42" r="14" className="fill-zinc-950 dark:fill-white" />
            <circle cx="0" cy="-42" r="6" className="fill-red-500" />
            <circle cx="-36" cy="21" r="14" className="fill-zinc-950 dark:fill-white" />
            <circle cx="-36" cy="21" r="6" className="fill-red-500" />
            <circle cx="36" cy="21" r="14" className="fill-zinc-950 dark:fill-white" />
            <circle cx="36" cy="21" r="6" className="fill-red-500" />
          </g>
          {/* Floating mini die */}
          <g transform="translate(56 48) rotate(-18)">
            <rect width="38" height="38" rx="8" className="fill-zinc-950 stroke-zinc-700" strokeWidth="1.5" />
            <circle cx="11" cy="11" r="3" fill="#fff" />
            <circle cx="27" cy="27" r="3" fill="#fff" />
            <circle cx="19" cy="19" r="3" className="fill-red-500" />
          </g>
          {/* Floating keychain coin */}
          <g transform="translate(226 146) rotate(12)">
            <circle cx="22" cy="22" r="21" className="fill-white stroke-zinc-900 dark:stroke-zinc-400" strokeWidth="2" />
            <circle cx="22" cy="22" r="13" fill="none" className="stroke-red-600" strokeWidth="1.5" />
            <text x="22" y="27" textAnchor="middle" className="fill-zinc-900 font-display" fontSize="14" fontWeight="800">★</text>
          </g>
        </svg>
      </div>
    );
  }

  if (!src || failed) {
    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center gap-2 bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 ${className}`}
      >
        <Sparkles className="w-8 h-8 text-red-600" />
        <span className="text-xs font-medium px-3 text-center">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-transform duration-500 ease-out ${imgClassName}`}
      />
    </div>
  );
}
