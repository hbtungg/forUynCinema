'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, X } from 'lucide-react';
import TitleBadge from './TitleBadge';

export default function AchievementToast() {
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

  const isLimitedGrant = current.kind === 'limited_title' || current.kind === 'noel_gift';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-[min(92vw,360px)] rounded-2xl border p-4 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-300 ${
        isLimitedGrant
          ? 'border-pink-400/55 bg-[#1a0b18]/95 shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_28px_rgba(244,114,182,0.32)]'
          : 'border-amber-300/35 bg-[#0e0e12]/95 shadow-[0_12px_40px_rgba(0,0,0,0.75),0_0_24px_rgba(250,204,21,0.18)]'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${
            isLimitedGrant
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
                isLimitedGrant ? 'text-pink-300' : 'text-amber-300'
              }`}
            >
              {current.badgeHeading || (isLimitedGrant ? 'Quà tặng Danh Hiệu Limited!' : 'Mở khóa thành tựu mới!')}
            </p>
            <button
              type="button"
              aria-label="Đóng thông báo"
              onClick={() => setQueue((prev) => prev.slice(1))}
              className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <p className="text-sm font-bold text-white leading-snug">
            {current.name}
            {typeof current.xp === 'number' && current.xp > 0 && (
              <span className="ml-2 text-xs font-mono text-emerald-300">+{current.xp} XP</span>
            )}
          </p>

          {current.description && (
            <p className="text-xs text-white/65 leading-relaxed">{current.description}</p>
          )}

          {current.titleId && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-white/60">Danh hiệu:</span>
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
