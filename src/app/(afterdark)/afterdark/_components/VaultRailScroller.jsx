'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function VaultRailScroller({
  title,
  subtitle = '',
  moreHref = '',
  children,
}) {
  const scrollerRef = useRef(null);

  const scrollByAmount = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <section className="vault-below-fold mb-11">
      {/* Minimal Editorial Rail Header */}
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-white sm:text-[24px]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[14.5px] text-white/45">{subtitle}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {moreHref && (
            <Link
              href={moreHref}
              className="text-[14.5px] font-medium text-white/55 transition-colors hover:text-white"
            >
              Xem tất cả
            </Link>
          )}

          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label={`Cuộn trái ${title}`}
              className="vault-control flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label={`Cuộn phải ${title}`}
              className="vault-control flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scroller */}
      <div
        ref={scrollerRef}
        className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3"
      >
        {children}
      </div>
    </section>
  );
}
