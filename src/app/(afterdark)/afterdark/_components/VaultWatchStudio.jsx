'use client';

import { useState, useEffect, useSyncExternalStore, Suspense, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ExternalLink,
  Lamp,
  Link2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  buildVaultUrl,
  formatAddedDate,
  formatDuration,
  formatRate,
  formatViews,
  parseKeywords,
} from '../_lib/format';
import {
  isBookmarked,
  recordHistory,
  subscribeVaultStorage,
  toggleBookmark,
} from '../_lib/storage';
import VaultPlayer from './VaultPlayer';
import VaultVideoCard from './VaultVideoCard';

const subscribeBookmarks = (cb) => subscribeVaultStorage(cb, 'bookmarks');

function RelatedQueueItem({ video }) {
  const thumb = video?.default_thumb;
  const duration = formatDuration(video?.length_sec, video?.length_min);
  const views = formatViews(video?.views);
  const rate = formatRate(video?.rate);

  return (
    <Link
      href={`/afterdark/watch/${encodeURIComponent(video.id)}`}
      className="group flex gap-3 rounded-[10px] py-1.5 transition-colors active:opacity-85 [@media(hover:hover)]:hover:bg-white/[0.04]"
    >
      <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-[8px] border border-white/[0.08] bg-[var(--theme-surface,#14161b)]">
        {thumb?.src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb.src}
            alt={video.title || 'Related video'}
            width={thumb.width || 427}
            height={thumb.height || 240}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]"
          />
        )}
        <span className="absolute bottom-1 right-1 rounded-[4px] bg-black/75 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-white/95">
          {duration}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <h3 className="line-clamp-2 text-[14.5px] font-medium leading-[1.38] text-white/90 [@media(hover:hover)]:group-hover:text-white">
          {video.title}
        </h3>
        <p className="truncate text-[13px] tabular-nums text-white/45">
          {views} lượt xem{rate ? ` · ★ ${rate}` : ''}
        </p>
      </div>
    </Link>
  );
}

function RelatedSideQueueSkeleton() {
  return (
    <aside
      className="min-w-0 border-t border-white/[0.08] pt-6 xl:col-span-4 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0 2xl:col-span-3"
      aria-hidden="true"
    >
      <div className="mb-3 h-4 w-20 animate-pulse rounded bg-white/[0.08]" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <div className="aspect-video w-36 shrink-0 animate-pulse rounded-[8px] bg-white/[0.06]" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-3.5 w-full animate-pulse rounded bg-white/[0.07]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

function RelatedSideQueue({ relatedVideos, relatedVideosPromise }) {
  const list = relatedVideosPromise ? use(relatedVideosPromise) : relatedVideos;
  if (!list || list.length === 0) return null;

  return (
    <aside className="min-w-0 border-t border-white/[0.08] pt-6 xl:col-span-4 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0 2xl:col-span-3">
      <div className="sticky top-20">
        <h2 className="mb-3 text-[14px] font-semibold uppercase tracking-[0.06em] text-white/50">
          Tiếp theo
        </h2>
        <div className="flex flex-col gap-1.5">
          {list.map((item) => (
            <RelatedQueueItem key={item.id} video={item} />
          ))}
        </div>
      </div>
    </aside>
  );
}

function RelatedTheaterGrid({ relatedVideos, relatedVideosPromise }) {
  const list = relatedVideosPromise ? use(relatedVideosPromise) : relatedVideos;
  if (!list || list.length === 0) return null;

  return (
    <section className="vault-below-fold mt-10 border-t border-white/[0.08] pt-8">
      <h2 className="mb-5 text-[21px] font-semibold tracking-[-0.02em] text-white">
        Video liên quan
      </h2>
      <div className="grid grid-cols-1 gap-x-3 gap-y-5 min-[380px]:grid-cols-2 sm:gap-x-4 sm:gap-y-7 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {list.map((item) => (
          <VaultVideoCard key={item.id} video={item} />
        ))}
      </div>
    </section>
  );
}

export default function VaultWatchStudio({
  video,
  relatedVideos = [],
  relatedVideosPromise = null,
}) {
  const [theater, setTheater] = useState(false);
  const [lightsOut, setLightsOut] = useState(false);
  const [copied, setCopied] = useState(false);
  const [keywordsOpen, setKeywordsOpen] = useState(false);

  const videoId = video?.id || '';
  const saved = useSyncExternalStore(
    subscribeBookmarks,
    () => (videoId ? isBookmarked(videoId) : false),
    () => false
  );

  // Record to client-side localStorage history on open (zero DB, zero watch-time tracking)
  useEffect(() => {
    if (!videoId) return;
    recordHistory(video);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  useEffect(() => {
    if (!lightsOut) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightsOut(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [lightsOut]);

  const categories = Array.isArray(video.categories) ? video.categories : [];
  const pornstars = Array.isArray(video.pornstars) ? video.pornstars : [];
  const quality = video.quality || null;
  const keywords = parseKeywords(video.keywords, 16);

  const duration = formatDuration(video.length_sec, video.length_min);
  const views = formatViews(video.views);
  const rate = formatRate(video.rate);
  const addedDate = formatAddedDate(video.added);
  const originalUrl =
    typeof video.url === 'string' && video.url.startsWith('http')
      ? video.url
      : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <main className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 px-3 pb-28 pt-1 sm:px-6 md:pb-20 md:pt-4 lg:px-10">
      {/* Lights Out backdrop (solid matte scrim, zero blur for smooth video playback) */}
      {lightsOut && (
        <div
          aria-hidden="true"
          onClick={() => setLightsOut(false)}
          className="fixed inset-0 z-30 bg-black/92 transition-opacity"
        />
      )}

      {/* Minimal Navigation Bar directly above Player (>= 40px tap target) */}
      <div className="mb-1.5 flex items-center justify-between gap-2 md:mb-3">
        <Link
          href="/afterdark"
          className="inline-flex h-10 items-center gap-1.5 text-[14.5px] font-medium text-white/65 transition-colors active:opacity-70 [@media(hover:hover)]:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại
        </Link>

        <span className="font-mono text-[12px] tabular-nums text-white/30">
          {video.id}
        </span>
      </div>

      {/* Main Cinema Watch Layout */}
      <div
        className={`grid min-w-0 grid-cols-1 gap-6 md:gap-8 ${
          theater ? '' : 'xl:grid-cols-12'
        }`}
      >
        {/* Player (edge-to-edge on < 768px) + Editorial Info */}
        <div
          className={
            theater ? 'min-w-0 w-full' : 'min-w-0 xl:col-span-8 2xl:col-span-9'
          }
        >
          <div
            className={`-mx-3 sm:-mx-6 md:mx-0 ${
              lightsOut ? 'relative z-40' : 'relative'
            }`}
          >
            <VaultPlayer
              key={video.id}
              embedUrl={video.embed}
              title={video.title}
              isVr={Boolean(quality?.vr)}
            />
          </div>

          {/* Editorial Title, Unified Metadata & Utility Actions */}
          <div className="mt-4 md:mt-5">
            <h1 className="text-[22px] font-semibold leading-[1.3] tracking-[-0.02em] text-white sm:text-[26px] lg:text-[28px]">
              {video.title}
            </h1>

            {/* Single-line neutral metadata (views, duration, rate, date, quality) */}
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14.5px] tabular-nums text-white/55">
              <span>{views} lượt xem</span>
              <span aria-hidden="true">·</span>
              <span>{duration}</span>
              {rate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>★ {rate}</span>
                </>
              )}
              {addedDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{addedDate}</span>
                </>
              )}
              {quality?.max && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-white/80">
                    {quality.max}
                  </span>
                </>
              )}
              {quality?.fps > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{quality.fps}fps</span>
                </>
              )}
              {quality?.vr && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-white/80">VR</span>
                </>
              )}
            </p>

            {/* Minimal Utility Action Bar */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-5">
              <button
                type="button"
                onClick={() => toggleBookmark(video)}
                aria-pressed={saved}
                className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] transition-colors ${
                  saved ? 'vault-pill-active' : 'vault-control'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${saved ? 'fill-current' : ''}`}
                />
                {saved ? 'Đã lưu' : 'Lưu lại'}
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="vault-control inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-white" />
                    Đã sao chép
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4" />
                    Copy link
                  </>
                )}
              </button>

              {originalUrl && (
                <a
                  href={originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vault-control inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Mở gốc
                </a>
              )}

              <button
                type="button"
                onClick={() => setLightsOut((v) => !v)}
                aria-pressed={lightsOut}
                className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] transition-colors ${
                  lightsOut ? 'vault-pill-active' : 'vault-control'
                }`}
              >
                <Lamp className="h-4 w-4" />
                {lightsOut ? 'Bật đèn' : 'Tắt đèn'}
              </button>

              <button
                type="button"
                onClick={() => setTheater((v) => !v)}
                aria-pressed={theater}
                className="vault-control hidden h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] xl:inline-flex"
              >
                {theater ? (
                  <>
                    <Minimize2 className="h-4 w-4" />
                    Thu gọn
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-4 w-4" />
                    Rạp phim
                  </>
                )}
              </button>
            </div>

            {/* Clean Taxonomy: Performers, Categories, and Collapsible Keywords */}
            <div className="mt-5 min-w-0 space-y-4">
              {pornstars.length > 0 && (
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-24 shrink-0 text-[13.5px] font-medium text-white/40">
                    Diễn viên
                  </span>
                  <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                    {pornstars.map((star) => (
                      <Link
                        key={star.id}
                        href={buildVaultUrl({ q: star.name, browse: true })}
                        className="vault-control inline-flex h-10 shrink-0 items-center rounded-full px-3.5 text-[13.5px] font-medium sm:h-8"
                      >
                        {star.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {categories.length > 0 && (
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-24 shrink-0 text-[13.5px] font-medium text-white/40">
                    Danh mục
                  </span>
                  <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={buildVaultUrl({ cat: cat.slug, browse: true })}
                        className="vault-control inline-flex h-10 shrink-0 items-center rounded-full px-3.5 text-[13.5px] sm:h-8"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Collapsible Keywords (secondary, hidden by default to prevent visual noise) */}
              {keywords.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setKeywordsOpen((v) => !v)}
                    aria-expanded={keywordsOpen}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 text-[13.5px] font-medium text-white/45 transition-colors active:opacity-75 [@media(hover:hover)]:hover:text-white/80"
                  >
                    <span>Từ khóa ({keywords.length})</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        keywordsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {keywordsOpen && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {keywords.map((kw) => (
                        <Link
                          key={kw}
                          href={buildVaultUrl({ q: kw, browse: true })}
                          className="inline-flex h-9 shrink-0 items-center rounded-full border border-white/[0.08] px-3 text-[13px] text-white/55 transition-colors active:bg-white/[0.08] sm:h-7 [@media(hover:hover)]:hover:border-white/[0.18] [@media(hover:hover)]:hover:text-white"
                        >
                          #{kw}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Side Queue (Desktop standard mode, streamed via Suspense) */}
        {!theater && (
          <Suspense fallback={<RelatedSideQueueSkeleton />}>
            <RelatedSideQueue
              relatedVideos={relatedVideos}
              relatedVideosPromise={relatedVideosPromise}
            />
          </Suspense>
        )}
      </div>

      {/* Full Grid Related Section (when in Theater Mode) */}
      {theater && (
        <Suspense fallback={null}>
          <RelatedTheaterGrid
            relatedVideos={relatedVideos}
            relatedVideosPromise={relatedVideosPromise}
          />
        </Suspense>
      )}
    </main>
  );
}
