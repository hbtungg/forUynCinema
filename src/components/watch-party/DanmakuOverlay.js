'use client';

import { memo } from 'react';

const LANE_TOP_PERCENT = [6, 18.5, 31, 43.5, 56, 68.5];

export const DANMAKU_LANE_COUNT = LANE_TOP_PERCENT.length;

function DanmakuOverlay({ items, enabled, currentUserId, onComplete }) {
  if (!enabled || !items.length) return null;

  return (
    <div
      aria-hidden="true"
      className="danmaku-stage pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
    >
      {items.map((item) => {
        const laneIndex = ((item.lane % DANMAKU_LANE_COUNT) + DANMAKU_LANE_COUNT) % DANMAKU_LANE_COUNT;
        const top = `${LANE_TOP_PERCENT[laneIndex]}%`;
        const isSelf = Boolean(currentUserId && item.userId === currentUserId);
        const duration = `${item.durationSec || 9.5}s`;

        return (
          <div
            key={item.renderKey}
            onAnimationEnd={() => onComplete?.(item.renderKey)}
            style={{ top, animationDuration: duration }}
            className={`danmaku-item absolute inline-flex max-w-[78%] items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs sm:text-sm font-medium tracking-[0.01em] backdrop-blur-md ${
              isSelf
                ? 'bg-white/22 border border-white/45 text-white shadow-[0_4px_16px_rgba(0,0,0,0.45)]'
                : 'bg-black/48 border border-white/18 text-white/95 shadow-[0_4px_16px_rgba(0,0,0,0.45)]'
            }`}
          >
            <span className={`text-[11px] sm:text-xs font-semibold ${isSelf ? 'text-white' : 'text-white/70'}`}>
              {item.userName}:
            </span>
            <span className="truncate [text-shadow:0_1px_4px_rgba(0,0,0,0.85)]">{item.content}</span>
          </div>
        );
      })}
    </div>
  );
}

export default memo(DanmakuOverlay);
