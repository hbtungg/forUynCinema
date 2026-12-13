'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, EffectFade } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/effect-fade';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { getArtworkProps, getMovieArtwork } from '@/lib/movieArtwork';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group';

const motionQuery = '(prefers-reduced-motion: reduce)';
function subscribe(listener) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

let glassRefreshFrame = 0;

function refreshGlassChrome() {
  if (typeof document === 'undefined' || glassRefreshFrame) return;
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
  const reduceMotion = useSyncExternalStore(subscribe, () => window.matchMedia(motionQuery).matches, () => true);
  const slider = useRef(null);
  const [paused, setPaused] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState(() => new Set([0, 1]));
  const slides = movies.slice(0, 5);

  const handleSlideChange = (instance) => {
    refreshGlassChrome();
    const active = instance.activeIndex ?? 0;
    const total = slides.length;
    if (total <= 1) return;
    const next = (active + 1) % total;
    const prev = (active - 1 + total) % total;
    setLoadedSlides((current) => {
      if (current.has(active) && current.has(next) && current.has(prev)) return current;
      const updated = new Set(current);
      updated.add(active);
      updated.add(next);
      updated.add(prev);
      return updated;
    });
  };

  useEffect(() => {
    const autoplay = slider.current?.autoplay;
    if (!autoplay || slides.length < 2) return;
    if (reduceMotion || paused) autoplay.stop();
    else if (!autoplay.running) autoplay.start();
  }, [reduceMotion, paused, slides.length]);

  return (
    <section className="cinema-hero relative overflow-hidden bg-surface-container" aria-label="Phim nổi bật">
      <Swiper modules={[A11y, Autoplay, EffectFade]} className="h-full w-full"
        effect="fade" fadeEffect={{ crossFade: true }}
        rewind watchSlidesProgress
        a11y={{ prevSlideMessage: 'Phim trước', nextSlideMessage: 'Phim tiếp theo' }}
        onSwiper={instance => { slider.current = instance; requestAnimationFrame(refreshGlassChrome); }}
        onSlideChange={handleSlideChange}
        onSlideChangeTransitionEnd={refreshGlassChrome}
        speed={reduceMotion ? 0 : 350}
        autoplay={slides.length > 1 && { delay: 6500, disableOnInteraction: false, pauseOnMouseEnter: true }}>
        {slides.map((movie, index) => (
          <SwiperSlide key={movie.canonicalKey || movie.slug}>
            {({ isActive }) => (
              <div className="cinema-hero-copy relative flex h-full items-end md:items-center" inert={!isActive}>
                {(isActive || loadedSlides.has(index)) && <HeroArtwork movie={movie} priority={index === 0} />}
                <div className="cinema-hero-scrim absolute inset-0" aria-hidden="true" />
                <div className="relative w-full max-w-xl space-y-2 md:space-y-4">
                  <p className="text-xs font-semibold tracking-[.15em] text-on-surface-variant uppercase">Phim nổi bật</p>
                  <h2 className="line-clamp-2 break-words text-2xl font-bold leading-tight tracking-tight sm:text-4xl xl:text-5xl">{movie.name}</h2>
                  <p className="text-sm text-on-surface-variant">{[movie.year, movie.time, movie.quality].filter(Boolean).join(' · ')}</p>
                  {(movie.description || movie.content) && (
                    <p className="hidden text-sm leading-relaxed text-on-surface-variant md:line-clamp-2">
                      {(movie.description || movie.content).replace(/<[^>]*>/g, '')}
                    </p>
                  )}
                  <div className="flex min-h-12 flex-wrap items-center gap-3 pt-1">
                    {isActive && (
                      <>
                        <GlassButton asChild size="lg" material="tinted" className="bg-white text-black" icon={<Play />}>
                          <Link prefetch={false} href={'/watch/' + movie.slug}>Xem phim</Link>
                        </GlassButton>
                        <GlassButton asChild size="lg" material="clear">
                          <Link prefetch={false} href={'/movie/' + movie.slug}>Chi tiết</Link>
                        </GlassButton>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </SwiperSlide>
        ))}
      </Swiper>
      {slides.length > 1 && (
        <div className="hero-controls absolute bottom-3.5 z-10 flex items-center gap-2">
          {!reduceMotion && (
            <GlassButton
              size="md"
              material="clear"
              aria-label={paused ? 'Phát trình chiếu' : 'Dừng trình chiếu'}
              icon={paused ? <Play /> : <Pause />}
              className="!w-10 !px-0 sm:!w-auto sm:!px-4"
              onClick={() => setPaused(value => !value)}
            >
              <span className="hidden sm:inline">{paused ? 'Phát trình chiếu' : 'Dừng trình chiếu'}</span>
            </GlassButton>
          )}
          <GlassButtonGroup
            size="md"
            material="clear"
            aria-label="Chuyển phim nổi bật"
          >
            <GlassButtonGroupItem
              aria-label="Phim trước"
              onClick={() => slider.current?.slidePrev()}
            >
              <ChevronLeft />
            </GlassButtonGroupItem>
            <GlassButtonGroupItem
              aria-label="Phim tiếp theo"
              onClick={() => slider.current?.slideNext()}
            >
              <ChevronRight />
            </GlassButtonGroupItem>
          </GlassButtonGroup>
        </div>
      )}
    </section>
  );
}
