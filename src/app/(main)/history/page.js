'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { authHref } from '@/lib/authNavigation';
import { watchHref } from '@/lib/watchNavigation';
import { formatEpisodeLabel } from '@/lib/formatEpisode';
import { getMovieDetail } from '@/lib/movies';
import { X, Sparkles, Clock, Loader2, ChevronLeft, ChevronRight, Film, History, LogIn, Play } from 'lucide-react';
import MovieArtwork from '@/components/MovieArtwork';
import { ThemeButton as GlassButton, toast, useTheme } from '@/components/theme';

const EPISODE_UPDATE_CACHE_TTL_MS = 10 * 60 * 1000;
const EPISODE_UPDATE_STORAGE_PREFIX = 'uynflix.ep-update.v1.';
const EPISODE_UPDATE_CONCURRENCY = 2;
const episodeUpdateCache = new Map();

function readEpisodeUpdateCache(cacheKey) {
  const mem = episodeUpdateCache.get(cacheKey);
  if (mem && Date.now() - mem.checkedAt < EPISODE_UPDATE_CACHE_TTL_MS) {
    return mem;
  }
  try {
    const raw = sessionStorage.getItem(EPISODE_UPDATE_STORAGE_PREFIX + cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Date.now() - parsed.checkedAt < EPISODE_UPDATE_CACHE_TTL_MS) {
      episodeUpdateCache.set(cacheKey, parsed);
      return parsed;
    }
  } catch {}
  return null;
}

function writeEpisodeUpdateCache(cacheKey, value) {
  episodeUpdateCache.set(cacheKey, value);
  try {
    sessionStorage.setItem(EPISODE_UPDATE_STORAGE_PREFIX + cacheKey, JSON.stringify(value));
  } catch {}
}

function getEpisodeNumber(value) {
  const matches = String(value || '').match(/\d+/g);
  if (!matches) return 0;
  return Math.max(...matches.map(Number));
}

function getEpisodeLabel(value) {
  return String(value || '1')
    .normalize('NFC')
    .replace(/\u00a0/g, ' ')
    .replace(/^(?:(?:t[aậâă]p|ep\.?|episode)\s*[:\-–.]?\s*)+/i, '')
    .trim();
}

function findLatestEpisode(servers = []) {
  return servers
    .flatMap((server) => server?.items || server?.server_data || [])
    .map((episode) => ({
      episode,
      number: getEpisodeNumber(episode?.name || episode?.title || episode?.episode || episode?.slug),
    }))
    .filter((item) => item.number > 0)
    .sort((a, b) => b.number - a.number)[0] || null;
}

export default function HistoryPage() {
  const { data: session, status } = useSession();
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';
  const userEmail = session?.user?.email;
  const [history, setHistory] = useState([]);
  const [totalMovies, setTotalMovies] = useState(0); 
  const [currentPage, setCurrentPage] = useState(1);   
  const [episodeUpdates, setEpisodeUpdates] = useState({});
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasCheckedUpdates, setHasCheckedUpdates] = useState(false);
  const historyAbortRef = useRef(null);
  const updateCheckAbortRef = useRef(null);

  const ITEMS_PER_PAGE = 8; 

  useEffect(() => {
    document.title = "Lịch sử xem - Uynflix";
  }, []);

  const loadHistory = useCallback(async (pageToLoad = currentPage) => {
    if (status === 'loading') return;

    if (status !== 'authenticated' || !userEmail) {
      setIsLoading(false);
      return;
    }

    historyAbortRef.current?.abort();
    const controller = new AbortController();
    historyAbortRef.current = controller;

    setIsLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/history?page=${pageToLoad}`, { signal: controller.signal });

      if (!res.ok) {
        throw new Error('Không thể tải lịch sử xem');
      }

      const data = await res.json();
      if (controller.signal.aborted) return;
      setHistory(Array.isArray(data.movies) ? data.movies : []);
      setTotalMovies(data.total || 0);
      setEpisodeUpdates({});
      setHasCheckedUpdates(false);
      updateCheckAbortRef.current?.abort();
    } catch (error) {
      if (error?.name === 'AbortError') return;
      console.error('Lỗi lấy lịch sử:', error);
      setError('Không tải được lịch sử xem, hãy thử lại');
    } finally {
      if (historyAbortRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [status, userEmail, currentPage]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadHistory(currentPage);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      historyAbortRef.current?.abort();
    };
  }, [loadHistory, currentPage]);

  useEffect(() => {
    return () => {
      updateCheckAbortRef.current?.abort();
    };
  }, []);

  const handleCheckEpisodeUpdates = useCallback(async () => {
    if (!history.length || isCheckingUpdates) return;

    const candidates = history.filter((item) => getEpisodeNumber(item.episode) > 0);
    if (!candidates.length) {
      setHasCheckedUpdates(true);
      toast('Không có phim bộ nào cần kiểm tra ở trang này.');
      return;
    }

    updateCheckAbortRef.current?.abort();
    const controller = new AbortController();
    updateCheckAbortRef.current = controller;

    setIsCheckingUpdates(true);

    try {
      const nextUpdates = {};
      let cursor = 0;

      const worker = async () => {
        while (cursor < candidates.length && !controller.signal.aborted) {
          const item = candidates[cursor++];
          const watchedNumber = getEpisodeNumber(item.episode);
          if (!watchedNumber) continue;

          const detailSlug = item.providerSlug || item.slug;
          const preferredProvider = item.provider === 'auto' ? null : item.provider;
          const cacheKey = `${detailSlug}|${preferredProvider || 'auto'}`;
          let latestInfo = readEpisodeUpdateCache(cacheKey);

          if (!latestInfo) {
            try {
              const detail = await getMovieDetail(detailSlug, preferredProvider, {
                signal: controller.signal,
              });
              if (controller.signal.aborted) return;
              const latest = findLatestEpisode(detail?.movie?.episodes || detail?.episodes || []);
              latestInfo = {
                latestEpisodeName: latest ? (latest.episode?.name || latest.episode?.title || `Tập ${latest.number}`) : null,
                latestEpisodeNumber: latest ? latest.number : 0,
                checkedAt: Date.now(),
              };
              writeEpisodeUpdateCache(cacheKey, latestInfo);
            } catch {
              continue;
            }
          }

          if (latestInfo.latestEpisodeNumber > watchedNumber) {
            nextUpdates[item.slug] = {
              slug: item.slug,
              latestEpisodeName: latestInfo.latestEpisodeName,
              latestEpisodeNumber: latestInfo.latestEpisodeNumber,
              watchedEpisodeNumber: watchedNumber,
            };
          }
        }
      };

      await Promise.all(
        Array.from(
          { length: Math.min(EPISODE_UPDATE_CONCURRENCY, candidates.length) },
          () => worker()
        )
      );

      if (controller.signal.aborted) return;
      setEpisodeUpdates(nextUpdates);
      setHasCheckedUpdates(true);
      const count = Object.keys(nextUpdates).length;
      if (count > 0) {
        toast.success(`Phát hiện ${count} bộ phim có tập mới!`);
      } else {
        toast('Tất cả phim ở trang này đều đã xem tới tập mới nhất.');
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error('Lỗi kiểm tra tập mới:', error);
        toast.error('Không thể kiểm tra tập mới lúc này.');
      }
    } finally {
      if (updateCheckAbortRef.current === controller) {
        setIsCheckingUpdates(false);
      }
    }
  }, [history, isCheckingUpdates]);

  const removeHistory = async (slug, canonicalKey) => {
    if (!userEmail) return;

    const previousHistory = history;
    const previousTotal = totalMovies;
    const updatedHistory = history.filter((item) => item.slug !== slug);

    setHistory(updatedHistory);
    setTotalMovies((prev) => Math.max(0, prev - 1));
    setEpisodeUpdates((current) => {
      const next = { ...current };
      delete next[slug];
      return next;
    });

    try {
      const payload = canonicalKey ? { slug, canonicalKey } : { slug };
      const res = await fetch('/api/history', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Không thể xoá lịch sử');
      toast.success('Đã xoá khỏi lịch sử xem');

      if (updatedHistory.length === 0 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        loadHistory(currentPage);
      }
    } catch (error) {
      console.error('Lỗi xoá lịch sử:', error);
      setHistory(previousHistory);
      setTotalMovies(previousTotal);
      setError('Không xoá được phim khỏi lịch sử xem. Anh thử lại sau nhé.');
      toast.error('Không xoá được phim khỏi lịch sử xem');
    }
  };

  const updatedMovies = history.filter((item) => episodeUpdates[item.slug]);
  const totalPages = Math.ceil(totalMovies / ITEMS_PER_PAGE);

  const visiblePages = (() => {
    if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, currentPage + 2);
    if (currentPage <= 3) end = Math.min(totalPages, 5);
    if (currentPage > totalPages - 2) start = Math.max(1, totalPages - 4);
    const pages = [];
    for (let i = start; i <= end; i += 1) pages.push(i);
    return pages;
  })();

  const primaryCtaClass = isNetflix
    ? '!bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]'
    : 'hero-cta-primary';

  if (status === 'unauthenticated') {
    return (
      <div className="flex min-h-[60dvh] w-full items-center justify-center py-10">
        <section className="cinema-panel mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-[var(--theme-radius-card)] px-6 py-10 text-center">
          <span className="grid size-12 place-items-center rounded-2xl border border-[var(--theme-border)] bg-white/[0.05] text-[var(--theme-text-muted)]">
            <History className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold tracking-[-0.015em] text-[var(--theme-text)]">Lịch sử xem</h1>
            <p className="text-xs sm:text-sm text-[var(--theme-text-muted)]">
              Đăng nhập để đồng bộ lịch sử và tiếp tục xem ngay từ tập bạn đang dở.
            </p>
          </div>
          <GlassButton
            asChild
            size="md"
            material="tinted"
            icon={<LogIn className="size-4" />}
            iconPosition="start"
            className={`mt-1 ${primaryCtaClass}`}
          >
            <Link href={authHref('/login', '/history')}>Đăng nhập</Link>
          </GlassButton>
        </section>
      </div>
    );
  }

  return (
    <div data-glass-lite="" className="w-full min-h-dvh bg-transparent text-[var(--theme-text)]">
      <div className="w-full space-y-6 pb-8">
        {/* ── HEADER LỊCH SỬ XEM ── */}
        <header className="w-full pb-5 border-b border-[var(--theme-border)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <span
                aria-hidden="true"
                className="section-heading-accent mt-1 h-7 sm:h-8 w-1 shrink-0 rounded-full"
              />
              <div className="space-y-0.5 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight text-[var(--theme-text)]">
                  Lịch sử xem
                </h1>
                <p className="text-xs sm:text-sm text-[var(--theme-text-muted)]">
                  {isLoading
                    ? 'Đang tải danh sách phim bạn đã xem…'
                    : totalMovies > 0
                      ? `${totalMovies} bộ phim đã lưu · Chạm để xem tiếp ngay`
                      : 'Chưa có bộ phim nào trong lịch sử xem'}
                </p>
              </div>
            </div>

            {!isLoading && history.length > 0 && (
              <GlassButton
                size="md"
                material="clear"
                disabled={isCheckingUpdates}
                onClick={handleCheckEpisodeUpdates}
                className="w-full sm:w-auto !h-10 !px-4 !text-xs sm:!text-[13px] text-white shrink-0"
              >
                {isCheckingUpdates ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    <span>Đang kiểm tra…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    <span>{hasCheckedUpdates ? 'Kiểm tra lại tập mới' : 'Kiểm tra tập mới'}</span>
                  </>
                )}
              </GlassButton>
            )}
          </div>
        </header>

        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[var(--theme-radius-card)] cinema-panel px-5 py-4">
            <p role="alert" className="text-sm font-medium text-[var(--theme-text-muted)]">{error}</p>
            <GlassButton
              size="md"
              material="tinted"
              className="bg-white/15 text-white shrink-0"
              onClick={() => loadHistory(currentPage)}
            >
              Thử lại
            </GlassButton>
          </div>
        )}

        {!isLoading && updatedMovies.length > 0 && (
          <div className="rounded-[var(--theme-radius-card)] cinema-panel px-5 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--theme-border)] bg-white/[0.06] text-[var(--theme-accent)]">
                  <Sparkles className="size-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-semibold text-[var(--theme-text)]">
                    Phát hiện {updatedMovies.length} bộ phim vừa có tập mới
                  </p>
                  <p className="text-xs text-[var(--theme-text-muted)] truncate">
                    Mới nhất: {updatedMovies[0].name} ({getEpisodeLabel(episodeUpdates[updatedMovies[0].slug].latestEpisodeName)})
                  </p>
                </div>
              </div>

              <GlassButton asChild size="md" material="tinted" className={`shrink-0 ${primaryCtaClass}`}>
                <Link
                  prefetch={false}
                  href={watchHref({
                    slug: updatedMovies[0].slug,
                    provider: updatedMovies[0].provider,
                    episode: episodeUpdates[updatedMovies[0].slug].latestEpisodeName,
                  })}
                >
                  Xem tập mới nhất
                </Link>
              </GlassButton>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={i}
                aria-hidden="true"
                className="flex sm:flex-col gap-3 rounded-[var(--theme-radius-card)] border border-[var(--theme-border)] bg-white/[0.03] p-2.5 animate-pulse"
              >
                <div className="w-36 sm:w-full shrink-0 aspect-video rounded-[var(--theme-radius-poster)] bg-surface-container" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-4/5 rounded bg-surface-container" />
                  <div className="h-3.5 w-1/2 rounded bg-surface-container" />
                </div>
              </div>
            ))}
          </div>
        ) : history.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
              {history.map((item) => {
                const update = episodeUpdates[item.slug];
                const episode = String(item.episode || '1');
                const episodeLabel = formatEpisodeLabel(episode, { fullLabel: 'Trọn phim' });

                return (
                  <article
                    key={item.slug}
                    className="movie-card-cv cinema-panel group/card relative flex min-w-0 flex-col rounded-[var(--theme-radius-card)] p-2.5 transition-[border-color,background-color] duration-200"
                  >
                    <div className="relative grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-3 sm:grid-cols-1 sm:items-start">
                      {/* Thumbnail 16:9 + Play Hover + Delete Button */}
                      <div className="relative aspect-video overflow-hidden rounded-[var(--theme-radius-poster)] bg-surface-container ring-1 ring-inset ring-white/[0.08] [@media(hover:hover)]:group-hover/card:ring-white/22">
                        <Link
                          href={watchHref({ ...item, episode })}
                          prefetch={false}
                          aria-label={`Xem tiếp ${item.name} — ${episodeLabel}`}
                          className="block h-full w-full"
                        >
                          <MovieArtwork
                            movie={item}
                            landscape
                            decorative
                            sizes="(max-width: 639px) 40vw, (max-width: 1023px) 48vw, 24vw"
                            className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 [@media(hover:hover)]:group-hover/card:scale-[1.03]"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 hidden sm:grid place-items-center bg-black/20 opacity-0 transition-opacity duration-200 [@media(hover:hover)]:group-hover/card:opacity-100"
                          >
                            <span className="grid size-10 place-items-center rounded-full bg-white/95 text-black shadow-lg">
                              <Play className="size-4 translate-x-0.5 fill-current" />
                            </span>
                          </span>
                          <span className="poster-tag pointer-events-none absolute bottom-1.5 left-1.5 max-w-[calc(100%-0.75rem)] truncate px-1.5 py-0.5 text-[10px] font-semibold leading-tight">
                            {episodeLabel}
                          </span>
                        </Link>

                        <button
                          type="button"
                          aria-label={`Xoá ${item.name} khỏi lịch sử`}
                          title="Xoá khỏi lịch sử"
                          onClick={() => removeHistory(item.slug, item.canonicalKey)}
                          className="absolute right-1.5 top-1.5 z-10 grid size-7 cursor-pointer place-items-center rounded-full bg-black/65 text-white/85 outline-none transition-[opacity,background-color,color] duration-150 hover:bg-rose-500 hover:text-white focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] sm:opacity-0 sm:group-hover/card:opacity-100"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Title & Meta */}
                      <div className="min-w-0 flex flex-col gap-1.5 px-0.5 py-0.5">
                        <Link
                          href={watchHref({ ...item, episode })}
                          prefetch={false}
                          className="outline-none focus-visible:underline"
                        >
                          <h3 className="line-clamp-2 break-words text-sm font-semibold leading-snug tracking-[-0.01em] text-white/95 transition-colors group-hover/card:text-white">
                            {item.name}
                          </h3>
                        </Link>
                        <p className="flex items-center gap-1.5 text-xs text-[var(--theme-text-muted)]">
                          <Clock className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                          <span className="truncate">Đã xem · {episodeLabel}</span>
                        </p>

                        {update && (
                          <Link
                            href={watchHref({ slug: item.slug, episode: update.latestEpisodeName, provider: item.provider })}
                            prefetch={false}
                            className="mt-1 inline-flex w-fit max-w-full items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-[var(--theme-border-strong)] bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/15 transition-colors"
                          >
                            <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">Tập mới · {getEpisodeLabel(update.latestEpisodeName)}</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 sm:mt-12 flex items-center justify-center gap-1.5 sm:gap-2.5 border-t border-[var(--theme-border)] pt-6">
                <GlassButton
                  size="md"
                  material="tinted"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  icon={<ChevronLeft className="size-4" />}
                  iconPosition="start"
                  className="min-h-10 !px-2.5 sm:!px-3.5 bg-white/10 text-white"
                  aria-label="Trang trước"
                >
                  <span className="hidden sm:inline">Trước</span>
                </GlassButton>

                <div className="flex items-center justify-center gap-1 sm:gap-1.5">
                  {visiblePages.map((page) => (
                    <button
                      key={page}
                      type="button"
                      aria-current={currentPage === page ? 'page' : undefined}
                      onClick={() => setCurrentPage(page)}
                      className={`min-w-9 min-h-9 sm:min-w-10 sm:min-h-10 rounded-[var(--theme-radius-control)] font-mono font-bold text-xs outline-none transition-colors duration-150 cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
                        currentPage === page
                          ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
                          : 'bg-white/[0.04] border border-[var(--theme-border)] text-[var(--theme-text-muted)] hover:border-[var(--theme-border-strong)] hover:text-[var(--theme-text)]'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <GlassButton
                  size="md"
                  material="tinted"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  icon={<ChevronRight className="size-4" />}
                  iconPosition="end"
                  className="min-h-10 !px-2.5 sm:!px-3.5 bg-white/10 text-white"
                  aria-label="Trang sau"
                >
                  <span className="hidden sm:inline">Sau</span>
                </GlassButton>
              </div>
            )}
          </>
        ) : (
          <div className="w-full max-w-lg mx-auto my-10 rounded-[var(--theme-radius-card)] cinema-panel px-6 py-12 text-center flex flex-col items-center gap-3.5">
            <span className="grid size-12 place-items-center rounded-2xl border border-[var(--theme-border)] bg-white/[0.05] text-[var(--theme-text-muted)]">
              <Film className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-bold tracking-[-0.01em] text-[var(--theme-text)]">
                Lịch sử xem đang trống
              </p>
              <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] max-w-sm">
                Những bộ phim bạn xem sẽ tự động lưu lại tại đây để dễ dàng xem tiếp bất cứ lúc nào.
              </p>
            </div>
            <GlassButton
              asChild
              size="md"
              material="tinted"
              className={`mt-1 ${primaryCtaClass}`}
            >
              <Link href="/home">Khám phá ngay</Link>
            </GlassButton>
          </div>
        )}
      </div>
    </div>
  );
}