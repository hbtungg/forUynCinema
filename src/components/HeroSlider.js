'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Clock, Info, Pause, Play, Star } from 'lucide-react';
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

function extractGenres(movie) {
  const list = Array.isArray(movie?.category)
    ? movie.category
    : Array.isArray(movie?.category?.['2']?.list)
      ? movie.category['2'].list
      : [];
  const seen = new Set();
  const genres = [];
  for (const item of list) {
    const name = typeof item === 'string' ? item.trim() : String(item?.name || '').trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    genres.push(name);
    if (genres.length >= 3) break;
  }
  return genres;
}

function extractCountry(movie) {
  const list = Array.isArray(movie?.country)
    ? movie.country
    : Array.isArray(movie?.country?.['4']?.list)
      ? movie.country['4'].list
      : Array.isArray(movie?.category?.['4']?.list)
        ? movie.category['4'].list
        : [];
  const first = list[0];
  return typeof first === 'string' ? first.trim() : String(first?.name || '').trim();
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
    document.querySelectorAll('.cinema-hero [data-glass-host]').forEach((el) => {
      el.dispatchEvent(new Event('glass-measure'));
    });
  });
}

function HeroArtwork({ movie, priority }) {
  const [failed, setFailed] = useState(false);
  const portrait = movie.tmdb_poster_url || getMovieArtwork(movie);
  const landscape = movie.backdrop_url || getMovieArtwork(movie, true);
  if (!portrait && !landscape) return null;
  const sizes = '100vw';
  const mobile = getArtworkProps(portrait || landscape, sizes, 480, 720);
  const desktop = getArtworkProps(landscape || portrait, sizes, 1280, 720);
  const desktopSrcSet =
    movie.backdrop_url && movie.backdrop_original_url
      ? `${movie.backdrop_url} 1280w, ${movie.backdrop_original_url} 1920w`
      : desktop.srcSet || desktop.src;

  return (
    <picture className="absolute inset-0 block h-full w-full">
      {!failed && <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes={sizes} />}
      <img
        {...(failed ? { src: getMovieArtwork(movie, true) || getMovieArtwork(movie) || portrait || landscape } : mobile)}
        alt=""
        className="h-full w-full object-cover object-top"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => {
          refreshGlassChrome();
        }}
        onError={(event) => {
          if (failed) event.currentTarget.hidden = true;
          else setFailed(true);
        }}
      />
    </picture>
  );
}

function SlideThumb({ movie, active, index, isNetflix, onClick }) {
  const src = movie.backdrop_url || getMovieArtwork(movie, true) || getMovieArtwork(movie);
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={`Phim nổi bật ${index + 1}: ${movie.name}`}
      title={movie.name}
      onClick={onClick}
      className={`group/thumb relative aspect-video w-[62px] lg:w-[78px] shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-[transform,opacity,border-color,box-shadow] duration-200 ${
        active
          ? isNetflix
            ? 'scale-[1.05] border-[#e50914] opacity-100 ring-1 ring-[#e50914]/70 shadow-[0_0_16px_rgba(229,9,20,0.48)]'
            : 'scale-[1.05] border-white/90 opacity-100 ring-1 ring-white/45 shadow-[0_0_16px_rgba(255,255,255,0.34)]'
          : 'border-white/15 opacity-55 hover:border-white/45 hover:opacity-90'
      }`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="block h-full w-full bg-surface-container" />
      )}
      <span
        aria-hidden="true"
        className={`absolute inset-0 transition-opacity ${
          active ? 'bg-transparent' : 'bg-black/25 group-hover/thumb:bg-transparent'
        }`}
      />
    </button>
  );
}

export default function HeroSlider({ movies }) {
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';
  const reduceMotion = useSyncExternalStore(subscribe, () => window.matchMedia(motionQuery).matches, () => true);
  const slides = movies.slice(0, 6);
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
      className="cinema-hero relative overflow-hidden bg-transparent"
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
          const originalName = (movie.origin_name || movie.original_name || '').trim();
          const showOriginalName = originalName && originalName.toLowerCase() !== String(movie.name || '').trim().toLowerCase();
          const genres = extractGenres(movie);
          const country = extractCountry(movie);
          const metaItems = [movie.year, episode, language, country].filter(Boolean);
          const mobileMetaItems = [movie.year, episode || language].filter(Boolean);
          const description = cleanHeroDescription(movie.description || movie.content);

          const primaryCtaClass = isNetflix
            ? 'w-full md:w-auto !h-11 !px-5 !text-sm md:!h-12 md:!px-6 md:!text-[15px] !bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]'
            : 'hero-cta-primary w-full md:w-auto !h-11 !px-5 !text-sm md:!h-12 md:!px-6 md:!text-[15px]';

          return (
            <div
              key={movie.canonicalKey || movie.slug}
              aria-hidden={!isActive}
              inert={!isActive}
              className={`cinema-hero-copy absolute inset-0 flex h-full items-end pb-14 md:items-center md:pb-14 ${
                reduceMotion ? '' : 'transition-opacity duration-350 ease-out'
              } ${isActive ? 'z-[1] opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
            >
              <div className="cinema-hero-backdrop pointer-events-none absolute inset-0" aria-hidden="true">
                {(isActive || loadedSlides.has(index)) && <HeroArtwork movie={movie} priority={index === 0} />}
                <div className="cinema-hero-scrim absolute inset-0" />
              </div>

              <div className="relative mx-auto flex w-full max-w-xl flex-col items-center space-y-2.5 text-center md:mx-0 md:items-start md:space-y-3.5 md:text-left">
                {/* Eyebrow glass badge + slide index */}
                <div className={`inline-flex items-center gap-2 border border-white/15 bg-black/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur-md md:px-3 md:py-1 md:text-[11px] ${isNetflix ? 'rounded-[var(--theme-radius-badge)]' : 'rounded-full'}`}>
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[var(--theme-accent)]"
                  />
                  <span>Đang thịnh hành</span>
                  {total > 1 && (
                    <span className="border-l border-white/20 pl-2 font-mono text-[10px] tracking-normal text-white/65">
                      {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                    </span>
                  )}
                </div>

                {/* Title + Original Name */}
                <div className="w-full space-y-1">
                  <h2 className="hero-title-shadow line-clamp-2 break-words text-[26px] font-extrabold leading-[1.12] tracking-[-0.02em] text-white sm:text-4xl xl:text-[46px] xl:leading-[1.12]">
                    {movie.name}
                  </h2>
                  {showOriginalName && (
                    <p className="card-title-shadow hidden truncate text-xs font-medium text-white/70 sm:block sm:text-sm md:text-[15px]">
                      {originalName}
                    </p>
                  )}
                </div>

                {/* Rich metadata badges row */}
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-white/90 sm:gap-x-2.5 sm:gap-y-1.5 sm:text-[13px] md:justify-start">
                  {movie.quality && (
                    <span className="rounded-md border border-white/25 bg-white/12 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      {movie.quality}
                    </span>
                  )}
                  {movie.rating && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                      <Star className="size-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                      {movie.rating}
                    </span>
                  )}
                  {mobileMetaItems.length > 0 && (
                    <span className="card-title-shadow truncate text-white/85 sm:hidden">
                      {mobileMetaItems.join(' · ')}
                    </span>
                  )}
                  {metaItems.length > 0 && (
                    <span className="card-title-shadow hidden text-white/85 sm:inline">
                      {metaItems.join(' · ')}
                    </span>
                  )}
                  {movie.time && (
                    <span className="card-title-shadow hidden sm:inline-flex items-center gap-1 text-white/75">
                      <Clock className="size-3.5 text-white/60" strokeWidth={1.75} aria-hidden="true" />
                      {movie.time}
                    </span>
                  )}
                </div>

                {/* Genre pills */}
                {genres.length > 0 && (
                  <div className="hidden sm:flex flex-wrap items-center justify-center gap-1.5 md:justify-start">
                    {genres.map((genre) => (
                      <span
                        key={genre}
                        className={`border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-xs font-medium text-white/85 backdrop-blur-sm ${isNetflix ? 'rounded-[var(--theme-radius-badge)]' : 'rounded-full'}`}
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                )}

                {/* Synopsis (hidden on compact mobile to keep portrait poster airy & unobstructed) */}
                {description && (
                  <p className="hero-title-shadow hidden line-clamp-2 max-w-xl text-sm leading-relaxed text-white/80 sm:block md:line-clamp-3 md:text-[0.92rem]">
                    {description}
                  </p>
                )}

                {/* Actions */}
                <div className="grid w-full max-w-[360px] min-h-11 grid-cols-2 items-center gap-2.5 pt-2 md:flex md:w-auto md:max-w-none md:min-h-12 md:flex-wrap md:gap-3 md:pt-1.5">
                  {isActive && (
                    <>
                      <GlassButton
                        asChild
                        size="lg"
                        material="tinted"
                        className={primaryCtaClass}
                        icon={<Play className="fill-current" />}
                        iconPosition="start"
                      >
                        <Link prefetch={false} href={'/watch/' + movie.slug}>Xem ngay</Link>
                      </GlassButton>
                      <GlassButton
                        asChild
                        size="lg"
                        material="clear"
                        className="w-full md:w-auto !h-11 !px-5 !text-sm md:!h-12 md:!px-6 md:!text-[15px] !text-white"
                        icon={<Info strokeWidth={1.75} />}
                        iconPosition="start"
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
            className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex items-center justify-center md:hidden"
          >
            <div
              className="pointer-events-auto inline-flex items-center justify-center gap-0.5 rounded-full bg-black/30 px-2 backdrop-blur-sm"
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
                    className="inline-flex min-h-9 min-w-6 items-center justify-center px-1 cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                        active ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tablet / Desktop (>= 768px): Dải thumbnail 16:9 gọn gàng + Nút điều khiển */}
          <div className="hero-controls absolute bottom-7 z-10 hidden md:flex items-center gap-2.5">
            <div
              className="flex items-center gap-1.5 rounded-2xl border border-white/14 bg-black/40 p-1.5 backdrop-blur-md"
              role="tablist"
              aria-label="Chọn phim nổi bật"
            >
              {slides.map((movie, index) => (
                <SlideThumb
                  key={movie.canonicalKey || movie.slug}
                  movie={movie}
                  index={index}
                  active={index === safeActive}
                  isNetflix={isNetflix}
                  onClick={() => goTo(index)}
                />
              ))}
            </div>

            {!reduceMotion && (
              <GlassButton
                size="md"
                material="clear"
                aria-label={paused ? 'Phát trình chiếu' : 'Dừng trình chiếu'}
                title={paused ? 'Phát trình chiếu' : 'Dừng trình chiếu'}
                icon={paused ? <Play strokeWidth={1.75} className="size-4" /> : <Pause strokeWidth={1.75} className="size-4" />}
                className={`!size-10 !px-0 justify-center !text-white ${isNetflix ? '' : '!rounded-full'}`}
                onClick={() => setPaused((value) => !value)}
              />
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
                <ChevronLeft strokeWidth={1.75} />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                aria-label="Phim tiếp theo"
                onClick={slideNext}
              >
                <ChevronRight strokeWidth={1.75} />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        </>
      )}
    </section>
  );
}
