'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieCard from './MovieCard';
import SectionHeader from './SectionHeader';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { scrollRailByPage } from '@/lib/scrollRail';
import {
  ThemeButton as GlassButton,
  ThemeButtonGroup as GlassButtonGroup,
  ThemeButtonGroupItem as GlassButtonGroupItem,
} from '@/components/theme';

export default function MovieSection({ title, movies, viewAllLink, onRetry, variant = 'poster' }) {
  const titleId = useId();
  const rail = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const [scrollState, setScrollState] = useState({ canScrollLeft: false, canScrollRight: false });
  const scroll = (direction) => scrollRailByPage(rail.current, direction);
  const isRanked = variant === 'ranked';
  const isLandscape = variant === 'landscape';
  const railClass = isLandscape
    ? 'film-rail film-rail-landscape'
    : isRanked
      ? 'film-rail film-rail-ranked'
      : 'film-rail';

  const updateScrollState = useCallback(() => {
    const el = rail.current;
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
    const el = rail.current;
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
  }, [movies?.length, updateScrollState]);

  const uniqueMovies = useMemo(() => {
    if (!Array.isArray(movies)) return movies;
    const seen = new Set();
    return movies.filter((movie) => {
      const id = movie?.canonicalKey || movie?.slug;
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [movies]);

  const { canScrollLeft, canScrollRight } = scrollState;

  return (
    <section data-glass-lite="" aria-labelledby={titleId} className="home-section-cv min-w-0 space-y-2.5">
      <SectionHeader
        id={titleId}
        title={title}
        href={viewAllLink}
        controls={
          isMd === true && !!movies?.length ? (
            <div className="hidden md:flex">
              <GlassButtonGroup size="sm" material="tinted" className="text-white" aria-label={'Cuộn danh sách ' + title}>
                <GlassButtonGroupItem
                  aria-label={'Cuộn trái — ' + title}
                  disabled={!canScrollLeft}
                  onClick={() => scroll(-1)}
                >
                  <ChevronLeft />
                </GlassButtonGroupItem>
                <GlassButtonGroupItem
                  aria-label={'Cuộn phải — ' + title}
                  disabled={!canScrollRight}
                  onClick={() => scroll(1)}
                >
                  <ChevronRight />
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </div>
          ) : null
        }
      />
      {movies === null ? (
        <div className="rounded-xl border border-border-subtle bg-surface-container p-4 text-sm">
          <p role="status">Không tải được danh sách phim.</p>
          <GlassButton size="md" material="tinted" className="mt-2 bg-white/15 text-white" onClick={onRetry}>Thử lại</GlassButton>
        </div>
      ) : movies?.length === 0 ? (
        <p className="text-sm text-on-surface-variant">Chưa có phim trong danh sách này.</p>
      ) : (
        <div className="relative">
          <div
            aria-hidden="true"
            className={`pointer-events-none hidden md:block absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--theme-bg)] to-transparent transition-opacity duration-200 ${
              canScrollLeft ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <ul ref={rail} className={railClass} aria-busy={uniqueMovies === undefined}>
            {uniqueMovies ? uniqueMovies.map((movie, idx) => (
              <li
                key={movie.canonicalKey || movie.slug}
                data-rank={isRanked ? idx + 1 : undefined}
              >
                <MovieCard
                  movie={movie}
                  variant={isLandscape ? 'landscape' : 'poster'}
                  rank={isRanked ? idx + 1 : null}
                />
              </li>
            )) : Array.from({ length: isLandscape ? 4 : 6 }, (_, index) => (
              <li key={index} aria-hidden="true" className="animate-pulse">
                <div
                  className={
                    isLandscape
                      ? 'aspect-video rounded-[var(--theme-radius-card)] bg-surface-container'
                      : 'aspect-[2/3] rounded-[var(--theme-radius-poster)] bg-surface-container'
                  }
                />
                <div className={`mt-2 w-4/5 rounded bg-surface-container ${isLandscape ? 'h-5' : 'h-10'}`} />
                <div className="mt-1 h-4 w-1/2 rounded bg-surface-container" />
              </li>
            ))}
          </ul>
          <div
            aria-hidden="true"
            className={`pointer-events-none hidden md:block absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[var(--theme-bg)] to-transparent transition-opacity duration-200 ${
              canScrollRight ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      )}
    </section>
  );
}
