'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import MovieArtwork from './MovieArtwork';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeButtonGroup as GlassButtonGroup,
  ThemeButtonGroupItem as GlassButtonGroupItem,
} from '@/components/theme';

export default function GroupWatchingSection({ items }) {
  const titleId = useId();
  const scrollRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const [scrollState, setScrollState] = useState({ canScrollLeft: false, canScrollRight: false });

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const canScrollLeft = el.scrollLeft > 4;
    const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setScrollState((prev) =>
      prev.canScrollLeft === canScrollLeft && prev.canScrollRight === canScrollRight
        ? prev
        : { canScrollLeft, canScrollRight }
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    updateScrollState();
    const onScroll = () => updateScrollState();
    el.addEventListener('scroll', onScroll, { passive: true });
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
    } else {
      window.addEventListener('resize', updateScrollState);
    }
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', updateScrollState);
    };
  }, [items?.length, updateScrollState]);

  if (!items?.length) return null;

  const { canScrollLeft, canScrollRight } = scrollState;
  const scrollRail = (direction) => {
    scrollRef.current?.scrollBy({ left: direction * scrollRef.current.clientWidth, behavior: 'smooth' });
  };

  return (
    <section data-glass-lite="" aria-labelledby={titleId} className="min-w-0 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Flame className="size-4 md:size-5 text-white/75 shrink-0" aria-hidden="true" />
          <h2 id={titleId} className="text-lg font-semibold tracking-tight md:text-2xl truncate">
            Xu hướng trên Uynflix
          </h2>
        </div>
        {isMd === true && (
          <div className="hidden md:flex shrink-0">
            <GlassButtonGroup size="sm" material="tinted" className="bg-white/10 text-white" aria-label="Cuộn danh sách xu hướng">
              <GlassButtonGroupItem aria-label="Cuộn trái — Xu hướng trên Uynflix" disabled={!canScrollLeft} onClick={() => scrollRail(-1)}>
                <ChevronLeft />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem aria-label="Cuộn phải — Xu hướng trên Uynflix" disabled={!canScrollRight} onClick={() => scrollRail(1)}>
                <ChevronRight />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        )}
      </div>

      <div className="relative">
        <div
          aria-hidden="true"
          className={`pointer-events-none hidden md:block absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--theme-bg)] to-transparent transition-opacity duration-200 ${
            canScrollLeft ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          ref={scrollRef}
          className="overflow-x-auto overscroll-x-contain snap-x snap-proximity [touch-action:pan-x_pan-y] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth px-1"
        >
          <ul className="flex gap-3 md:gap-4 pb-3 pt-1" style={{ width: 'max-content' }}>
            {items.map((item) => (
              <li
                key={item.canonicalKey || item.slug}
                className="snap-start w-[min(70vw,248px)] md:w-[290px] flex-shrink-0"
              >
                <Link
                  href={`/movie/${item.slug}`}
                  prefetch={false}
                  className="group relative block aspect-video overflow-hidden rounded-[var(--theme-radius-card)] bg-[var(--theme-surface-container)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
                >
                  <MovieArtwork
                    movie={item}
                    landscape
                    decorative
                    sizes="(max-width: 767px) 248px, 290px"
                    className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 [@media(hover:hover)]:group-hover:scale-105"
                  />

                  {/* Bottom scrim + anonymous movie info */}
                  <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5 pt-8 continue-card-scrim">
                    <h3 className="truncate text-sm font-semibold text-white">
                      {item.name}
                    </h3>
                    {(item.origin_name || item.year) && (
                      <p className="mt-0.5 truncate text-[11px] text-white/75">
                        {[item.origin_name, item.year].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div
          aria-hidden="true"
          className={`pointer-events-none hidden md:block absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[var(--theme-bg)] to-transparent transition-opacity duration-200 ${
            canScrollRight ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </section>
  );
}
