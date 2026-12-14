'use client';

import { memo } from 'react';

const DESKTOP_LANES = [5, 17, 29, 41, 53, 65];
const MOBILE_PORTRAIT_LANES = [6, 21, 36];
const MOBILE_FULLSCREEN_LANES = [6, 20, 34, 48];

export const DANMAKU_LANE_COUNT = DESKTOP_LANES.length;
export const DANMAKU_MOBILE_LANE_COUNT = MOBILE_PORTRAIT_LANES.length;

const SPEED_MULTIPLIER = {
  slow: 1.32,
  normal: 1,
  fast: 0.72,
};

function getSizeClasses(size, isMobile, isReaction) {
  if (isReaction) return 'px-3 py-1 text-base sm:text-xl';
  if (size === 'sm') {
    return isMobile ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px] sm:text-xs';
  }
  if (size === 'lg') {
    return isMobile ? 'px-3 py-1 text-[13px]' : 'px-3.5 py-1 text-sm sm:text-base';
  }
  return isMobile ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs sm:text-sm';
}

function DanmakuOverlay({
  items,
  enabled,
  currentUserId,
  isMobile = false,
  isFullscreen = false,
  viewerOpacity = 0.95,
  viewerSpeed = 'normal',
  onComplete,
}) {
  if (!enabled || !items.length) return null;

  const lanes = isMobile
    ? (isFullscreen ? MOBILE_FULLSCREEN_LANES : MOBILE_PORTRAIT_LANES)
    : DESKTOP_LANES;
  const laneCount = lanes.length;
  const speedMul = SPEED_MULTIPLIER[viewerSpeed] || 1;
  const safeOpacity = Math.max(0.35, Math.min(1, Number(viewerOpacity) || 0.95));

  return (
    <div
      aria-hidden="true"
      className="danmaku-stage pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
      style={{ opacity: safeOpacity }}
    >
      {items.map((item) => {
        const laneIndex = ((item.lane % laneCount) + laneCount) % laneCount;
        const top = `${lanes[laneIndex]}%`;
        const isSelf = Boolean(currentUserId && item.userId === currentUserId);
        const baseDuration = item.durationSec || (isMobile ? 8.2 : 9.5);
        const duration = `${(baseDuration * speedMul).toFixed(2)}s`;

        const styleObj = item.danmakuStyle || {};
        const customColor = styleObj.color || '#ffffff';
        const customSize = styleObj.size || 'md';
        const customMode = styleObj.mode || 'pill';
        const isCleanMode = customMode === 'clean';
        const isReaction = /^[\p{Emoji}\p{Extended_Pictographic}\s]{1,6}$/u.test(item.content || '');
        const sizeCls = getSizeClasses(customSize, isMobile, isReaction);

        const surfaceCls = isCleanMode
          ? 'bg-transparent border-transparent shadow-none'
          : isSelf
            ? 'bg-white/24 border border-white/50 shadow-[0_4px_18px_rgba(0,0,0,0.55)]'
            : 'bg-black/62 border border-white/22 shadow-[0_4px_18px_rgba(0,0,0,0.55)]';

        return (
          <div
            key={item.renderKey}
            onAnimationEnd={() => onComplete?.(item.renderKey)}
            style={{
              top,
              animationDuration: duration,
              borderColor: !isCleanMode && customColor !== '#ffffff' ? `${customColor}88` : undefined,
            }}
            className={`danmaku-item absolute inline-flex max-w-[82%] sm:max-w-[75%] items-center gap-1.5 whitespace-nowrap rounded-full ${
              !isCleanMode ? (isMobile ? 'backdrop-blur-sm' : 'backdrop-blur-md') : ''
            } ${sizeCls} font-semibold tracking-[0.01em] ${surfaceCls}`}
          >
            <span
              className={`${isMobile ? 'text-[10px]' : 'text-[11px] sm:text-xs'} font-bold opacity-80`}
              style={{
                color: isCleanMode ? customColor : isSelf ? '#ffffff' : 'rgba(255,255,255,0.78)',
                textShadow: '0 1px 3px rgba(0,0,0,0.95)',
              }}
            >
              {item.userName}:
            </span>
            <span
              className="truncate"
              style={{
                color: customColor,
                textShadow: isCleanMode
                  ? '0 1px 3px rgba(0,0,0,0.98), 0 0 8px rgba(0,0,0,0.9), 1px 0 2px rgba(0,0,0,0.9)'
                  : '0 1px 2px rgba(0,0,0,0.95), 0 2px 8px rgba(0,0,0,0.85)',
              }}
            >
              {item.content}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default memo(DanmakuOverlay);
