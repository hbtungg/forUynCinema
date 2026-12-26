'use client';

import { useState } from 'react';

// Pure, distraction-free 16:9 iframe player for Eporner embed URL.
// - Edge-to-edge on mobile (< 768px), crisp 14px frame on desktop (>= 768px)
// - Locked 16:9 aspect ratio (padding-bottom: 56.25%) with polite dark skeleton while loading
// - Zero backdrop-filter around/over the iframe for smooth video playback

export default function VaultPlayer({
  embedUrl,
  title,
  isVr = false,
}) {
  const [loaded, setLoaded] = useState(false);

  if (!embedUrl) {
    return (
      <div className="vault-surface flex aspect-video w-full items-center justify-center rounded-none text-[14.5px] text-white/55 md:rounded-[14px]">
        Không có đường dẫn phát video hợp lệ.
      </div>
    );
  }

  const allowValue = isVr
    ? 'autoplay; fullscreen; picture-in-picture; xr-spatial-tracking'
    : 'autoplay; fullscreen; picture-in-picture';

  return (
    <div
      className="relative h-0 w-full max-w-full overflow-hidden border-y border-white/[0.08] bg-black md:rounded-[14px] md:border"
      style={{ paddingBottom: '56.25%' }}
    >
      {/* Polite dark loading skeleton to prevent white flash / CLS while iframe loads */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#090a0d]"
        >
          <div className="h-full w-full animate-pulse bg-white/[0.03]" />
          <span className="absolute text-[13px] font-medium text-white/40">
            Đang tải trình phát…
          </span>
        </div>
      )}

      <iframe
        src={embedUrl}
        title={title || 'Video player'}
        width="100%"
        height="100%"
        scrolling="no"
        frameBorder="0"
        allowFullScreen
        allow={allowValue}
        referrerPolicy="no-referrer-when-downgrade"
        onLoad={() => setLoaded(true)}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          border: 0,
          backgroundColor: '#000000',
        }}
      />
    </div>
  );
}
