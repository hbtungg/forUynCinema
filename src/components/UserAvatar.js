'use client';

import { getAvatarFrameById } from '@/lib/gamification';

const SIZE_MAP = {
  xs: {
    outer: 'size-7 p-[2px]',
    inner: 'text-[10px]',
    badge: '-top-1.5 text-[9px]',
    bottomBadge: '-bottom-1 -right-0.5 text-[8px]',
    dot: 'size-2 border',
  },
  sm: {
    outer: 'size-8 p-[2px]',
    inner: 'text-xs',
    badge: '-top-2 text-[10px]',
    bottomBadge: '-bottom-1 -right-0.5 text-[9px]',
    dot: 'size-2 border',
  },
  md: {
    outer: 'size-10 p-[2.5px]',
    inner: 'text-xs',
    badge: '-top-2.5 text-xs',
    bottomBadge: '-bottom-1 -right-0.5 text-[10px]',
    dot: 'size-2.5 border-2',
  },
  lg: {
    outer: 'size-12 p-[3px]',
    inner: 'text-base',
    badge: '-top-2.5 text-sm',
    bottomBadge: '-bottom-1 -right-0.5 text-xs',
    dot: 'size-3 border-2',
  },
  xl: {
    outer: 'size-16 p-[3.5px]',
    inner: 'text-2xl',
    badge: '-top-3 text-base',
    bottomBadge: '-bottom-1 -right-0.5 text-sm',
    dot: 'size-3.5 border-2',
  },
};

export default function UserAvatar({
  name = 'U',
  frameId = null,
  size = 'md',
  isAdmin = false,
  online = false,
  className = '',
}) {
  const frame = getAvatarFrameById(frameId);
  const s = SIZE_MAP[size] || SIZE_MAP.md;
  const initial = String(name || 'U').trim().charAt(0).toUpperCase() || 'U';

  const defaultRing = isAdmin
    ? 'bg-gradient-to-br from-[#e8e8e8] via-[#ffffff] to-neutral-700'
    : 'bg-gradient-to-br from-white/35 via-white/10 to-neutral-800';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${s.outer} ${
        frame ? `uyn-avatar-frame ${frame.effectClass}` : defaultRing
      } ${className}`}
      title={frame ? `${name} • Khung: ${frame.label}` : name}
    >
      <div
        className={`flex size-full items-center justify-center rounded-full bg-[#0b0b0e] font-bold uppercase font-mono text-white select-none ${s.inner}`}
      >
        {initial}
      </div>

      {frame?.badge && (
        <span
          aria-hidden="true"
          className={`uyn-frame-badge pointer-events-none absolute left-1/2 -translate-x-1/2 leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] ${s.badge}`}
        >
          {frame.badge}
        </span>
      )}

      {frame?.bottomBadge && !online && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] ${s.bottomBadge}`}
        >
          {frame.bottomBadge}
        </span>
      )}

      {online && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 right-0 rounded-full bg-emerald-500 border-[#0b0b0e] animate-pulse ${s.dot}`}
        />
      )}
    </div>
  );
}
