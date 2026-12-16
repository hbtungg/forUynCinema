'use client';

/**
 * Compact retro digital hit counter synced with Uynflix global theme tokens.
 */
export function HitCounterBadge({ count = 0 }) {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  const digits = String(safeCount).padStart(6, '0').split('');

  return (
    <div
      className="inline-flex flex-col items-end gap-1 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-container)] px-2.5 py-1.5 border border-[var(--theme-border)]"
      aria-label={`Lượt ghé thăm: ${safeCount}`}
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--theme-text-muted)] leading-none">
        Lượt ghé thăm
      </span>
      <div className="inline-flex items-center gap-[2px] px-1 py-0.5 rounded-[var(--theme-radius-badge)] bg-[var(--theme-bg)] border border-[var(--theme-border)]">
        {digits.map((digit, idx) => (
          <span
            key={idx}
            className="inline-flex items-center justify-center w-[15px] h-[20px] font-mono text-[12px] font-bold text-[var(--theme-text)] bg-[var(--theme-surface-elevated)]/80 border border-[var(--theme-border)] leading-none"
          >
            {digit}
          </span>
        ))}
      </div>
    </div>
  );
}

export default HitCounterBadge;
