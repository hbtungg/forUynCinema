'use client';

import { memo } from 'react';

const DESKTOP_LANES = [5, 17, 29, 41, 53, 65];
const MOBILE_PORTRAIT_LANES = [6, 21, 36];
const MOBILE_FULLSCREEN_LANES = [6, 20, 34, 48];

export const DANMAKU_LANE_COUNT = DESKTOP_LANES.length;
export const DANMAKU_MOBILE_LANE_COUNT = MOBILE_PORTRAIT_LANES.length;

function DanmakuOverlay({ items, enabled, currentUserId, isMobile = false, isFullscreen = false, onComplete }) {
  if (!enabled || !items.length) return null;

  const lanes = isMobile
    ? (isFullscreen ? MOBILE_FULLSCREEN_LANES : MOBILE_PORTRAIT_LANES)
    : DESKTOP_LANES;
  const laneCount = lanes.length;

  return (
    <div
      aria-hidden="true"
      className="danmaku-stage pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
    >
      {items.map((item) => {
        const laneIndex = ((item.lane % laneCount) + laneCount) % laneCount;
        const top = `${lanes[laneIndex]}%`;
        const isSelf = Boolean(currentUserId && item.userId === currentUserId);
        const duration = `${item.durationSec || (isMobile ? 8.2 : 9.5)}s`;

        const isReaction = /^[\p{Emoji}\p{Extended_Pictographic}\s]{1,6}$/u.test(item.content || '');

        return (
          <div
            key={item.renderKey}
            onAnimationEnd={() => onComplete?.(item.renderKey)}
            style={{ top, animationDuration: duration }}
            className={`danmaku-item absolute inline-flex max-w-[82%] sm:max-w-[75%] items-center gap-1.5 whitespace-nowrap rounded-full ${
              isMobile ? 'backdrop-blur-sm' : 'backdrop-blur-md'
            } ${
              isReaction
                ? 'px-3 py-1 text-base sm:text-lg'
                : isMobile
                  ? 'px-2.5 py-0.5 text-[11px]'
                  : 'px-3 py-1 text-xs sm:text-sm'
            } font-medium tracking-[0.01em] ${
              isSelf
                ? 'bg-white/24 border border-white/50 text-white shadow-[0_4px_18px_rgba(0,0,0,0.55)]'
                : 'bg-black/60 border border-white/22 text-white shadow-[0_4px_18px_rgba(0,0,0,0.55)]'
            }`}
          >
            <span className={`${isMobile ? 'text-[10px]' : 'text-[11px] sm:text-xs'} font-semibold ${isSelf ? 'text-white' : 'text-white/75'}`}>
              {item.userName}:
            </span>
            <span className="truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.95),0_2px_8px_rgba(0,0,0,0.85)]">
              {item.content}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default memo(DanmakuOverlay);
