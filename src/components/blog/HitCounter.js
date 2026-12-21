'use client';

import { Eye } from 'lucide-react';

/**
 * Refined minimal visit counter with tabular numerals synced with active theme tokens.
 */
export function HitCounterBadge({ count = 0 }) {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));

  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] px-3 py-1 text-xs text-[var(--theme-text-muted)]"
      aria-label={`Lượt ghé thăm: ${safeCount}`}
    >
      <Eye className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
      <span className="font-semibold text-[var(--theme-text)] tabular-nums">
        {safeCount.toLocaleString('vi-VN')}
      </span>
      <span>lượt ghé thăm</span>
    </div>
  );
}

export default HitCounterBadge;
