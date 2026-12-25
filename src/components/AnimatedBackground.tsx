import { memo } from 'react';

const FLOATING_SUITS = [
  { symbol: '♠', right: '6%', size: 'text-3xl', delay: '0s', duration: '24s', red: false },
  { symbol: '♥', right: '16%', size: 'text-2xl', delay: '4s', duration: '28s', red: true },
  { symbol: '♦', right: '29%', size: 'text-4xl', delay: '8s', duration: '26s', red: true },
  { symbol: '♣', right: '44%', size: 'text-2xl', delay: '2s', duration: '31s', red: false },
  { symbol: '♠', right: '58%', size: 'text-3xl', delay: '11s', duration: '25s', red: false },
  { symbol: '♥', right: '72%', size: 'text-3xl', delay: '6s', duration: '29s', red: true },
  { symbol: '♦', right: '85%', size: 'text-2xl', delay: '14s', duration: '27s', red: true },
  { symbol: '♣', right: '93%', size: 'text-4xl', delay: '9s', duration: '32s', red: false },
] as const;

export const AnimatedBackground = memo(function AnimatedBackground() {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Subtle architectural dot grid */}
      <div
        className="absolute inset-0 opacity-[0.045] dark:opacity-[0.08]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Ambient drifting crimson and monochrome light orbs */}
      <div className="animate-magic-orb-1 absolute -top-28 -right-28 w-[420px] h-[420px] rounded-full bg-red-600/10 dark:bg-red-600/15 blur-3xl" />
      <div className="animate-magic-orb-2 absolute top-[38%] -left-32 w-[480px] h-[480px] rounded-full bg-zinc-900/6 dark:bg-red-900/12 blur-3xl" />
      <div className="animate-magic-orb-1 absolute -bottom-24 right-[28%] w-[360px] h-[360px] rounded-full bg-red-500/8 dark:bg-zinc-700/20 blur-3xl" />

      {/* Rotating geometric magician rings */}
      <svg
        className="animate-orbit-slow absolute top-24 left-12 w-72 h-72 text-zinc-900/[0.04] dark:text-white/[0.04]"
        viewBox="0 0 200 200"
        fill="none"
      >
        <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" />
        <circle cx="100" cy="100" r="64" stroke="currentColor" strokeWidth="0.75" />
        <polygon points="100,22 168,140 32,140" stroke="currentColor" strokeWidth="0.75" />
      </svg>

      {/* Rising playing card suits */}
      {FLOATING_SUITS.map((item, idx) => (
        <span
          key={idx}
          className={`animate-magic-suit absolute bottom-0 font-display ${item.size} ${
            item.red
              ? 'text-red-600/70 dark:text-red-500/65'
              : 'text-zinc-900/60 dark:text-zinc-100/50'
          }`}
          style={{
            right: item.right,
            animationDelay: item.delay,
            animationDuration: item.duration,
          }}
        >
          {item.symbol}
        </span>
      ))}
    </div>
  );
});
