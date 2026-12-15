'use client';

import { useEffect, useState } from 'react';
import { getAvatarFrameById } from '@/lib/gamification';
import AvatarFrameOverlay, { CUSTOM_SVG_FRAME_IDS } from './AvatarFrameOverlay';

const SIZE_MAP = {
  xs: {
    outer: 'size-7 p-[2.5px]',
    inner: 'text-[10px]',
    badge: '-top-1.5 text-[9px]',
    bottomBadge: '-bottom-1 -right-0.5 text-[8px]',
    dot: 'size-2 border',
  },
  sm: {
    outer: 'size-8 p-[2.5px]',
    inner: 'text-xs',
    badge: '-top-2 text-[10px]',
    bottomBadge: '-bottom-1 -right-0.5 text-[9px]',
    dot: 'size-2 border',
  },
  md: {
    outer: 'size-10 p-[3px]',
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
    outer: 'size-16 p-[4px]',
    inner: 'text-2xl',
    badge: '-top-3 text-base',
    bottomBadge: '-bottom-1 -right-0.5 text-sm',
    dot: 'size-3.5 border-2',
  },
};

const CLOUDINARY_SIZE_MAP = {
  xs: 64,
  sm: 64,
  md: 96,
  lg: 160,
  xl: 160,
};

function optimizeAvatarUrlForSize(url, size) {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) return url;
  const px = CLOUDINARY_SIZE_MAP[size] || 160;
  if (url.includes('/image/upload/c_fill,g_face,w_160,h_160,')) {
    return url.replace('/image/upload/c_fill,g_face,w_160,h_160,', `/image/upload/c_fill,g_face,w_${px},h_${px},`);
  }
  return url;
}

export default function UserAvatar({
  name = 'U',
  avatarUrl = null,
  frameId = null,
  size = 'md',
  isAdmin = false,
  online = false,
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const frame = getAvatarFrameById(frameId);
  const hasSvgOverlay = Boolean(frame && CUSTOM_SVG_FRAME_IDS.has(frame.id));
  const s = SIZE_MAP[size] || SIZE_MAP.md;
  const initial = String(name || 'U').trim().charAt(0).toUpperCase() || 'U';
  const showImage = Boolean(avatarUrl && !imgFailed);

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
      {/* Spinning GPU-composited gradient ring layer (keeps inner avatar upright) */}
      {frame && (
        <span
          aria-hidden="true"
          className="uyn-avatar-ring pointer-events-none absolute inset-0 rounded-full"
        />
      )}

      <div
        className={`relative z-10 flex size-full items-center justify-center overflow-hidden rounded-full bg-[#0b0b0e] font-bold uppercase font-mono text-white select-none ${s.inner}`}
      >
        {showImage ? (
          <img
            src={optimizeAvatarUrlForSize(avatarUrl, size)}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="size-full rounded-full object-cover"
          />
        ) : (
          initial
        )}
      </div>

      {frame && (
        <AvatarFrameOverlay frameId={frame.id} size={size} />
      )}

      {frame?.badge && !hasSvgOverlay && (
        <span
          aria-hidden="true"
          className={`uyn-frame-badge pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] ${s.badge}`}
        >
          {frame.badge}
        </span>
      )}

      {frame?.bottomBadge && !hasSvgOverlay && !online && (
        <span
          aria-hidden="true"
          className={`uyn-frame-bottom-badge pointer-events-none absolute z-20 leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] ${s.bottomBadge}`}
        >
          {frame.bottomBadge}
        </span>
      )}

      {online && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 right-0 z-30 rounded-full bg-emerald-500 border-[#0b0b0e] animate-pulse ${s.dot}`}
        />
      )}
    </div>
  );
}
