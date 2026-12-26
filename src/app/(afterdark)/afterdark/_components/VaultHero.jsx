'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';
import {
  formatAddedDate,
  formatDuration,
  formatRate,
  formatViews,
} from '../_lib/format';
import {
  isBookmarked,
  toggleBookmark,
  subscribeVaultStorage,
} from '../_lib/storage';

const EMPTY_BOOKMARK_STATE = false;
const subscribeBookmarks = (cb) => subscribeVaultStorage(cb, 'bookmarks');

export default function VaultHero({ videos = [] }) {
  const slides = videos.slice(0, 5);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const sectionRef = useRef(null);

  const safeIndex = index < slides.length ? index : 0;
  const activeVideo = slides[safeIndex];
  const activeId = activeVideo?.id || '';

  const bookmarked = useSyncExternalStore(
    subscribeBookmarks,
    () => (activeId ? isBookmarked(activeId) : EMPTY_BOOKMARK_STATE),
    () => EMPTY_BOOKMARK_STATE
  );

  // Pause auto-slide when tab is hidden, prefers-reduced-motion is active, or Hero scrolls out of view
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener('change', syncMotion);

    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);

    const el = sectionRef.current;
    let observer;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => setInView(entry.isIntersecting),
        { threshold: 0.15 }
      );
      observer.observe(el);
    }

    return () => {
      mq.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      if (observer) observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || paused || !inView || tabHidden || reducedMotion) {
      return undefined;
    }
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [slides.length, paused, inView, tabHidden, reducedMotion]);

  if (!activeVideo) return null;

  const thumb = activeVideo.default_thumb;
  const duration = formatDuration(activeVideo.length_sec, activeVideo.length_min);
  const views = formatViews(activeVideo.views);
  const rate = formatRate(activeVideo.rate);
  const added = formatAddedDate(activeVideo.added);

  const goPrev = () =>
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      ref={sectionRef}
      aria-label="Tiêu điểm nổi bật"
      className="relative mb-10 w-full overflow-hidden border-b border-white/[0.08]"
    >
      {/* Subtle monochrome ambient backdrop fading cleanly into --theme-bg */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden [contain:paint]"
      >
        {thumb?.src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`bg-${activeVideo.id}`}
            src={thumb.src}
            alt=""
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            referrerPolicy="no-referrer"
            className="h-full w-full scale-110 object-cover object-center opacity-25 blur-[24px] saturate-75 transition-opacity duration-500 sm:blur-[36px]"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgb(14 15 19 / 0.55) 0%, rgb(14 15 19 / 0.82) 70%, var(--theme-bg, #0e0f13) 100%)',
          }}
        />
      </div>

      {/* Editorial Foreground */}
      <div className="relative z-10 mx-auto w-full max-w-[1600px] px-3 py-6 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Clean Editorial Copy */}
          <div className="space-y-4 lg:col-span-6 xl:col-span-7">
            <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-white/50 tabular-nums">
              Thịnh hành #{safeIndex + 1}
              {added ? ` · ${added}` : ''}
            </p>

            <h1 className="line-clamp-3 py-0.5 text-[28px] font-semibold leading-[1.24] tracking-[-0.025em] text-white sm:text-[38px] lg:text-[44px]">
              {activeVideo.title}
            </h1>

            <p className="flex flex-wrap items-center gap-2 text-[15px] tabular-nums text-white/60 sm:text-[16px]">
              <span>{views} lượt xem</span>
              <span aria-hidden="true">·</span>
              <span>{duration}</span>
              {rate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>★ {rate}</span>
                </>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={`/afterdark/watch/${encodeURIComponent(activeVideo.id)}`}
                className="vault-pill-active inline-flex h-11 items-center gap-2 rounded-full px-6 text-[15px] sm:h-12"
              >
                <Play className="h-4 w-4 fill-current" />
                Xem ngay
              </Link>

              <button
                type="button"
                onClick={() => toggleBookmark(activeVideo)}
                aria-pressed={bookmarked}
                className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-[15px] font-medium transition-colors sm:h-12 ${
                  bookmarked
                    ? 'border border-white/25 bg-white/[0.14] text-white'
                    : 'vault-control'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`}
                />
                {bookmarked ? 'Đã lưu' : 'Lưu lại'}
              </button>
            </div>
          </div>

          {/* Right: Single-Layer Clean 16:9 Frame */}
          <div className="lg:col-span-6 xl:col-span-5">
            <Link
              href={`/afterdark/watch/${encodeURIComponent(activeVideo.id)}`}
              className="group relative block aspect-video w-full overflow-hidden rounded-[12px] border border-white/[0.1] bg-[var(--theme-surface,#14161b)] transition-colors hover:border-white/[0.2]"
            >
              {thumb?.src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`fg-${activeVideo.id}`}
                  src={thumb.src}
                  alt={activeVideo.title || 'Featured video'}
                  width={thumb.width || 640}
                  height={thumb.height || 360}
                  loading="eager"
                  decoding="async"
                  fetchPriority={safeIndex === 0 ? 'high' : 'auto'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                />
              )}
              <span className="absolute bottom-2.5 right-2.5 rounded-[5px] bg-black/75 px-2 py-0.5 font-mono text-[12px] font-medium tabular-nums text-white/95">
                {duration}
              </span>
            </Link>
          </div>
        </div>

        {/* Minimal Switcher Bar */}
        {slides.length > 1 && (
          <div className="mt-5 flex items-center justify-between gap-4 sm:mt-7">
            {/* Mobile dots with >= 40px tap target height */}
            <div className="flex items-center md:hidden">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Slide ${i + 1}`}
                  className="flex h-10 cursor-pointer items-center px-1.5"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all ${
                      i === safeIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/25'
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Desktop compact thumbnail strip */}
            <div className="hidden items-center gap-2 md:flex">
              {slides.map((s, i) => {
                const active = i === safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Chọn tiêu điểm ${i + 1}: ${s.title}`}
                    className={`relative h-10 w-[70px] cursor-pointer overflow-hidden rounded-[7px] border transition-all ${
                      active
                        ? 'border-white/70 opacity-100'
                        : 'border-white/10 opacity-45 hover:opacity-80'
                    }`}
                  >
                    {s.default_thumb?.src && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.default_thumb.src}
                        alt=""
                        width={70}
                        height={40}
                        loading="lazy"
                        decoding="async"
                        fetchPriority="low"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quiet Playback & Prev/Next Controls (>= 40x40px tap targets) */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((v) => !v)}
                aria-label={paused ? 'Tiếp tục trình chiếu' : 'Tạm dừng trình chiếu'}
                className="vault-control flex h-10 w-10 cursor-pointer items-center justify-center rounded-full"
              >
                {paused ? (
                  <Play className="h-4 w-4 fill-current" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Tiêu điểm trước"
                className="vault-control flex h-10 w-10 cursor-pointer items-center justify-center rounded-full"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Tiêu điểm tiếp theo"
                className="vault-control flex h-10 w-10 cursor-pointer items-center justify-center rounded-full"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
