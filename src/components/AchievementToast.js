'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, X } from 'lucide-react';
import TitleBadge from './TitleBadge';
import { useTheme } from '@/components/theme';

export default function AchievementToast() {
  const { theme } = useTheme();
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    const onUnlock = (event) => {
      const items = Array.isArray(event?.detail) ? event.detail : [];
      if (items.length === 0) return;
      setQueue((prev) => [...prev, ...items]);
    };

    window.addEventListener('uyn:achievement-unlocked', onUnlock);
    return () => window.removeEventListener('uyn:achievement-unlocked', onUnlock);
  }, []);

  const current = queue[0] || null;

  useEffect(() => {
    if (!current) return undefined;
    const timer = window.setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [current]);

  if (!current) return null;

  const isTetGift = current.kind === 'tet_gift';
  const isLimitedGrant = current.kind === 'limited_title' || current.kind === 'noel_gift' || isTetGift;
  const surfaceClass = theme === 'netflix' ? 'cinema-panel' : 'glass-popover-surface';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-[min(92vw,360px)] rounded-[var(--theme-radius-popover)] p-4 animate-in fade-in slide-in-from-bottom-4 duration-300 ${surfaceClass} ${
        isTetGift
          ? 'ring-1 ring-amber-400/55'
          : isLimitedGrant
            ? 'ring-1 ring-pink-400/50'
            : 'ring-1 ring-amber-300/35'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${
            isTetGift
              ? 'bg-red-500/20 border-amber-400/45 text-amber-300'
              : isLimitedGrant
                ? 'bg-pink-500/20 border-pink-300/45 text-pink-200'
                : 'bg-amber-400/15 border-amber-300/35 text-amber-300'
          }`}
        >
          <Trophy className="size-5" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p
              className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
                isTetGift ? 'text-amber-300' : isLimitedGrant ? 'text-pink-300' : 'text-amber-300'
              }`}
            >
              {current.badgeHeading || (isLimitedGrant ? 'Quà tặng Danh Hiệu Limited!' : 'Mở khóa thành tựu mới!')}
            </p>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => setQueue((prev) => prev.slice(1))}
              className="rounded-lg p-1 text-[var(--theme-text-muted)] outline-none hover:bg-white/10 hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <p className="text-sm font-bold text-[var(--theme-text)] leading-snug">
            {current.name}
            {typeof current.xp === 'number' && current.xp > 0 && (
              <span className="ml-2 text-xs font-mono text-emerald-300">+{current.xp} XP</span>
            )}
          </p>

          {current.description && (
            <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">{current.description}</p>
          )}

          {current.titleId && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-[var(--theme-text-muted)]">Danh hiệu:</span>
              <TitleBadge titleId={current.titleId} size="xs" />
            </div>
          )}

          <div className="pt-1">
            <Link
              href="/account"
              className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4"
            >
              Vào Hồ sơ để đeo danh hiệu →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
