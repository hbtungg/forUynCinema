'use client';

/**
 * Compact retro green LED digital hit counter designed to sit inside the Blog Header Banner.
 */
export function HitCounterBadge({ count = 0 }) {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  const digits = String(safeCount).padStart(6, '0').split('');

  return (
    <div
      className="inline-flex flex-col items-end gap-1 rounded-[4px] bg-black/55 backdrop-blur-xs px-2.5 py-1.5 border border-white/25"
      aria-label={`Lượt ghé thăm: ${safeCount}`}
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/80 leading-none">
        Lượt ghé thăm
      </span>
      <div className="inline-flex items-center gap-[2px] px-1 py-0.5 rounded-[2px] bg-[#0c1014] border border-[#4a5568]">
        {digits.map((digit, idx) => (
          <span
            key={idx}
            className="inline-flex items-center justify-center w-[15px] h-[20px] font-mono text-[12px] font-bold text-[#7CFF6B] bg-[#161e24] border border-[#2d3748] leading-none"
          >
            {digit}
          </span>
        ))}
      </div>
    </div>
  );
}

export default HitCounterBadge;
