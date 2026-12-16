'use client';

import { BlogModuleBox } from './BlogShell';

export default function HitCounter({ count = 0 }) {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  const digits = String(safeCount).padStart(6, '0').split('');

  return (
    <BlogModuleBox title="Thống kê ghé thăm">
      <div className="flex flex-col items-center gap-1.5 py-1 text-center">
        <span className="text-[11px] opacity-75">Lượt ghé thăm:</span>
        <div
          className="inline-flex items-center gap-[2px] px-1.5 py-1 rounded-[2px] bg-[#111418] border border-[#555c66]"
          aria-label={`Lượt ghé thăm: ${safeCount}`}
        >
          {digits.map((digit, idx) => (
            <span
              key={idx}
              className="inline-flex items-center justify-center w-[18px] h-[24px] font-mono text-[14px] font-bold text-[#7CFF6B] bg-[#1c2228] border border-[#323a44] leading-none"
            >
              {digit}
            </span>
          ))}
        </div>
      </div>
    </BlogModuleBox>
  );
}
