'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { getArtworkProps, getMovieArtwork } from '@/lib/movieArtwork';
import {
  ThemeButton as GlassButton,
  ThemeButtonGroup as GlassButtonGroup,
  ThemeButtonGroupItem as GlassButtonGroupItem,
  useTheme,
} from '@/components/theme';

const HTML_ENTITY_MAP = {
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&apos;': "'",
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
};

function cleanHeroDescription(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:quot|#0?39|apos|amp|lt|gt|nbsp);/gi, (match) => HTML_ENTITY_MAP[match.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim();
}

const motionQuery = '(prefers-reduced-motion: reduce)';
function subscribe(listener) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

let glassRefreshFrame = 0;

function refreshGlassChrome() {
  if (typeof document === 'undefined' || glassRefreshFrame) return;
  if (document.documentElement.dataset.theme !== 'liquid-glass') return;
  if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) return;
  glassRefreshFrame = requestAnimationFrame(() => {
    glassRefreshFrame = 0;
    document.querySelectorAll('.app-header [data-glass-host], .app-sidebar [data-glass-host], .cinema-hero [data-glass-host]').forEach((el) => {
      el.dispatchEvent(new Event('glass-measure'));
    });
  });
}

function HeroArtwork({ movie, priority }) {
  const [failed, setFailed] = useState(false);
  const portrait = getMovieArtwork(movie);
  const landscape = getMovieArtwork(movie, true);
  if (!portrait && !landscape) return null;
  const sizes = '(min-width: 1600px) 1550px, 95vw';
  const mobile = getArtworkProps(portrait || landscape, sizes, 480, 720);
  const desktop = getArtworkProps(landscape || portrait, sizes, 1280, 720);

  return (
    <picture className="absolute inset-0 block h-full w-full">
      {!failed && <source media="(min-width: 768px)" srcSet={desktop.srcSet || desktop.src} sizes={desktop.sizes} />}
      <img {...(failed ? { src: portrait || landscape } : mobile)} alt=""
        className="h-full w-full object-cover object-[center_30%]"
        loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => {
          refreshGlassChrome();
        }}
        onError={event => { if (failed) event.currentTarget.hidden = true; else setFailed(true); }} />
    </picture>
  );
}

export default function HeroSlider({ movies }) {
  const { theme } = useTheme();
  const reduceMotion = useSyncExternalStore(subscribe, () => window.matchMedia(motionQuery).matches, () => true);
  const slides = movies.slice(0, 5);
  const total = slides.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState(() => new Set([0, 1]));
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const safeActive = total > 0 ? activeIndex % total : 0;

  const goTo = useCallback((nextIndex) => {
    if (total <= 1) return;
    const normalized = ((nextIndex % total) + total) % total;
    setActiveIndex(normalized);
    const next = (normalized + 1) % total;
    const prev = (normalized - 1 + total) % total;
    setLoadedSlides((current) => {
      if (current.has(normalized) && current.has(next) && current.has(prev)) return current;
      const updated = new Set(current);
      updated.add(normalized);
      updated.add(next);
      updated.add(prev);
      return updated;
    });
    refreshGlassChrome();
  }, [total]);

  const slidePrev = useCallback(() => goTo(safeActive - 1), [goTo, safeActive]);
  const slideNext = useCallback(() => goTo(safeActive + 1), [goTo, safeActive]);

  useEffect(() => {
    refreshGlassChrome();
  }, []);

  useEffect(() => {
    if (total < 2 || reduceMotion || paused || hovered) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        goTo(safeActive + 1);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [total, reduceMotion, paused, hovered, safeActive, goTo]);

  return (
    <section
      className="cinema-hero relative overflow-hidden bg-surface-container"
      aria-label="Phim nổi bật"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        touchStartY.current = e.touches[0]?.clientY ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || total < 2) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        const deltaY = (e.changedTouches[0]?.clientY ?? touchStartY.current ?? 0) - (touchStartY.current ?? 0);
        touchStartX.current = null;
        touchStartY.current = null;
        if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
          if (deltaX < 0) slideNext();
          else slidePrev();
        }
      }}
    >
      <div className="relative h-full w-full">
        {slides.map((movie, index) => {
          const isActive = index === safeActive;
          const episode = movie.current_episode || movie.episode_current;
          const language = movie.language || movie.lang;
          const metaParts = [episode, language, movie.year, movie.quality, movie.time].filter(Boolean);
          const description = cleanHeroDescription(movie.description || movie.content);
          const primaryCtaClass = theme === 'netflix'
            ? '!h-11 !px-4 !text-sm md:!h-12 md:!px-6 md:!text-[15px] !bg-[#e50914] !border-[#e50914] !text-white hover:!bg-[#f40612]'
            : '!h-11 !px-4 !text-sm md:!h-12 md:!px-6 md:!text-[15px] bg-white text-black';
          return (
            <div
              key={movie.canonicalKey || movie.slug}
              aria-hidden={!isActive}
              inert={!isActive}
              className={`cinema-hero-copy absolute inset-0 flex h-full items-end pb-12 md:items-center md:pb-11 ${
                reduceMotion ? '' : 'transition-opacity duration-350 ease-out'
              } ${isActive ? 'z-[1] opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
            >
              {(isActive || loadedSlides.has(index)) && <HeroArtwork movie={movie} priority={index === 0} />}
              <div className="cinema-hero-scrim absolute inset-0" aria-hidden="true" />
              <div className="relative w-full max-w-xl space-y-2 md:space-y-4">
                <p className="text-xs font-semibold tracking-[.15em] text-on-surface-variant uppercase">Phim nổi bật</p>
                <h2 className="line-clamp-2 break-words text-2xl font-bold leading-tight tracking-tight sm:text-4xl xl:text-5xl">{movie.name}</h2>
                {metaParts.length > 0 && (
                  <p className="text-sm text-white/85">{metaParts.join(' · ')}</p>
                )}
                {description && (
                  <p className="hidden text-sm leading-relaxed text-on-surface-variant md:line-clamp-2">
                    {description}
                  </p>
                )}
                <div className="flex min-h-11 flex-wrap items-center gap-2.5 pt-1 md:min-h-12 md:gap-3">
                  {isActive && (
                    <>
                      <GlassButton
                        asChild
                        size="lg"
                        material="tinted"
                        className={primaryCtaClass}
                        icon={<Play />}
                      >
                        <Link prefetch={false} href={'/watch/' + movie.slug}>Xem phim</Link>
                      </GlassButton>
                      <GlassButton
                        asChild
                        size="lg"
                        material="clear"
                        className="!h-11 !px-4 !text-sm md:!h-12 md:!px-6 md:!text-[15px]"
                      >
                        <Link prefetch={false} href={'/movie/' + movie.slug}>Chi tiết</Link>
                      </GlassButton>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {total > 1 && (
        <>
          {/* Mobile (< 768px): Dải chấm chỉ báo tinh gọn — vùng chạm >= 44px */}
          <div
            className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-0.5 md:hidden"
            role="tablist"
            aria-label="Chọn phim nổi bật"
          >
            {slides.map((movie, index) => {
              const active = index === safeActive;
              return (
                <button
                  key={movie.canonicalKey || movie.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Phim nổi bật ${index + 1}: ${movie.name}`}
                  onClick={() => goTo(index)}
                  className="inline-flex min-h-11 min-w-8 items-center justify-center px-1 cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      active ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Tablet / Desktop (>= 768px): Dải chỉ báo tiến độ + Cụm nút điều khiển */}
          <div className="hero-controls absolute bottom-3.5 z-10 hidden md:flex items-center gap-3">
            <div
              className="flex items-center gap-1 rounded-full bg-black/35 px-2 py-1.5 border border-white/10"
              role="tablist"
              aria-label="Chọn phim nổi bật"
            >
              {slides.map((movie, index) => {
                const active = index === safeActive;
                return (
                  <button
                    key={movie.canonicalKey || movie.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Phim nổi bật ${index + 1}: ${movie.name}`}
                    onClick={() => goTo(index)}
                    className="inline-flex h-5 items-center justify-center px-1 cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        active ? 'w-6 bg-[var(--theme-accent)]' : 'w-1.5 bg-white/40 hover:bg-white/70'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            {!reduceMotion && (
              <GlassButton
                size="md"
                material="clear"
                aria-label={paused ? 'Phát trình chiếu' : 'Dừng trình chiếu'}
                icon={paused ? <Play /> : <Pause />}
                className="!w-auto !px-4"
                onClick={() => setPaused(value => !value)}
              >
                <span>{paused ? 'Phát trình chiếu' : 'Dừng trình chiếu'}</span>
              </GlassButton>
            )}
            <GlassButtonGroup
              size="md"
              material="clear"
              aria-label="Chuyển phim nổi bật"
            >
              <GlassButtonGroupItem
                aria-label="Phim trước"
                onClick={slidePrev}
              >
                <ChevronLeft />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                aria-label="Phim tiếp theo"
                onClick={slideNext}
              >
                <ChevronRight />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        </>
      )}
    </section>
  );
}
