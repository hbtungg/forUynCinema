'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { authHref } from '@/lib/authNavigation';
import { watchHref } from '@/lib/watchNavigation';
import { formatEpisodeLabel } from '@/lib/formatEpisode';
import { getMovieDetail } from '@/lib/movies';
import { ArrowLeft, X, Sparkles, Clock, Loader2, HelpCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import MovieArtwork from '@/components/MovieArtwork';
import { ThemeButton as GlassButton, toast } from '@/components/theme';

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

  if (status === 'unauthenticated') {
    return (
      <section className="cinema-panel mx-auto max-w-lg space-y-4 rounded-[var(--theme-radius-card)] p-6 text-center">
        <h1 className="text-xl font-semibold">Lịch sử xem</h1>
        <p className="text-sm text-[var(--theme-text-muted)]">Đăng nhập để xem lại phim và tiếp tục từ tập đã lưu.</p>
        <GlassButton asChild size="md" material="tinted" className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]">
          <Link href={authHref('/login', '/history')}>Đăng nhập</Link>
        </GlassButton>
      </section>
    );
  }

  return (
    <div data-glass-lite="" className="w-full min-h-dvh bg-transparent text-[var(--theme-text)]">
      <div className="mx-auto w-full max-w-[1600px] py-2 md:py-6">

        <Link
          href="/home"
          className="text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] text-[11px] font-bold uppercase tracking-[0.2em] inline-flex min-h-11 items-center gap-2 mb-4 md:mb-6 transition-colors duration-300 group w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          Quay lại trang chủ
        </Link>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-l-4 border-[var(--theme-accent)] pl-5 md:pl-6">
          <div className="space-y-1">
            <p className="text-[var(--theme-text-muted)] font-bold uppercase tracking-[0.35em] text-[10px]">
              Personal Tracking System
            </p>
            <h1 className="text-xl md:text-2xl font-bold uppercase tracking-wider leading-none">
              Danh sách: <span className="text-[var(--theme-text)]">Phim Đang Xem</span>
            </h1>
          </div>

          <div className="text-[var(--theme-text-muted)] font-bold uppercase text-[11px] tracking-widest flex flex-wrap items-center gap-3">
            <span>Tổng số: {totalMovies} phim</span>
            {!isLoading && history.length > 0 && (
              <GlassButton
                size="sm"
                material="clear"
                disabled={isCheckingUpdates}
                onClick={handleCheckEpisodeUpdates}
                className="text-[11px] font-semibold normal-case tracking-normal text-white"
              >
                {isCheckingUpdates ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Đang kiểm tra...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{hasCheckedUpdates ? 'Kiểm tra lại tập mới' : 'Kiểm tra tập mới'}</span>
                  </>
                )}
              </GlassButton>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[var(--theme-radius-card)] cinema-panel px-5 py-4">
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
          <div className="mb-10 rounded-[var(--theme-radius-card)] cinema-panel px-6 py-5 animate-in fade-in duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                <p className="text-[var(--theme-text)] text-[11px] font-bold uppercase tracking-[0.22em] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--theme-accent)]" /> Thông báo cập nhật
                </p>
                <p className="text-xs md:text-sm text-[var(--theme-text)]/85 font-medium">
                  Phát hiện <span className="text-[var(--theme-text)] font-bold">{updatedMovies.length} bộ phim</span> vừa có tập mới.
                </p>
              </div>

              <GlassButton asChild size="md" material="tinted" className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]">
                <Link prefetch={false} href={watchHref({ slug: updatedMovies[0].slug, provider: updatedMovies[0].provider,
                  episode: episodeUpdates[updatedMovies[0].slug].latestEpisodeName })}>
                  Xem tập mới nhất
                </Link>
              </GlassButton>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={i}
                className="h-28 rounded-[var(--theme-radius-card)] border border-[var(--theme-border)] bg-white/[0.04] animate-pulse sm:h-auto sm:aspect-[4/3]"
              />
            ))}
          </div>
        ) : history.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
              {history.map((item) => {
                const update = episodeUpdates[item.slug];
                const episode = String(item.episode || '1');
                const episodeLabel = formatEpisodeLabel(episode, { fullLabel: 'Trọn phim' });

                return (
                  <article key={item.slug} className="movie-card-cv cinema-panel group/card flex min-w-0 flex-col rounded-[var(--theme-radius-card)] p-2.5">
                    <Link href={watchHref({ ...item, episode })} prefetch={false}
                      className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-3 rounded-xl sm:grid-cols-1 sm:items-start">
                      <div className="aspect-video overflow-hidden rounded-[var(--theme-radius-poster)] bg-surface-container">
                        <MovieArtwork
                          movie={item}
                          landscape
                          decorative
                          sizes="(max-width: 639px) 40vw, (max-width: 1023px) 48vw, 24vw"
                          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:[@media(hover:hover)]:group-hover/card:scale-[1.03]"
                        />
                      </div>
                      <div className="min-w-0 px-0.5">
                        <h3 className="line-clamp-2 break-words text-sm font-semibold leading-snug">{item.name}</h3>
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-snug text-[var(--theme-text-muted)]">
                          <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 break-words">Đã xem · {episodeLabel}</span>
                        </p>
                      </div>
                    </Link>

                    <div className="mt-auto flex min-w-0 items-center justify-end gap-2 pt-2">
                      {update && (
                        <Link href={watchHref({ slug: item.slug, episode: update.latestEpisodeName, provider: item.provider })} prefetch={false}
                          className="mr-auto inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/12 transition-colors">
                          <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 break-words">Tập mới · {getEpisodeLabel(update.latestEpisodeName)}</span>
                        </Link>
                      )}
                      <button type="button" aria-label={`Xoá ${item.name} khỏi lịch sử`}
                        onClick={() => removeHistory(item.slug, item.canonicalKey)}
                        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-[var(--theme-radius-btn)] text-[var(--theme-text-muted)] outline-none hover:bg-white/10 hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]">
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-16 flex items-center justify-center gap-3 border-t border-[var(--theme-border)] pt-8">
                <GlassButton
                  size="md"
                  material="tinted"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  className="min-h-11 min-w-11 !w-11 !px-0 sm:min-h-10 sm:min-w-10 sm:!w-10 bg-white/10 text-white"
                  aria-label="Trang trước"
                  title="Trang trước"
                >
                  <ChevronLeft />
                </GlassButton>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 sm:w-10 sm:h-10 rounded-[var(--theme-radius-control)] font-bold text-xs outline-none transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${currentPage === page
                        ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
                        : 'bg-white/[0.04] border border-[var(--theme-border)] text-[var(--theme-text-muted)] hover:border-[var(--theme-border-strong)] hover:text-[var(--theme-text)]'
                      }`}
                  >
                    {page}
                  </button>
                ))}

                <GlassButton
                  size="md"
                  material="tinted"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  className="min-h-11 min-w-11 !w-11 !px-0 sm:min-h-10 sm:min-w-10 sm:!w-10 bg-white/10 text-white"
                  aria-label="Trang sau"
                  title="Trang sau"
                >
                  <ChevronRight />
                </GlassButton>
              </div>
            )}
          </>
        ) : (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-3 rounded-[var(--theme-radius-card)] cinema-panel max-w-4xl mx-auto px-6 animate-in fade-in duration-300">
            <HelpCircle className="w-10 h-10 text-[var(--theme-text-muted)]" />
            <p className="text-[var(--theme-text-muted)] text-3xl md:text-5xl font-semibold uppercase tracking-tighter leading-none select-none">
              Chưa có phim
            </p>
            <p className="text-[var(--theme-text-muted)] font-semibold uppercase tracking-[0.18em] text-[11px] leading-relaxed max-w-md">
              Lịch sử xem hiện đang trống.
            </p>
            <GlassButton asChild size="md" material="tinted" className="mt-4 bg-[var(--theme-accent)] text-[var(--theme-on-accent)]">
              <Link href="/home">Khám phá ngay</Link>
            </GlassButton>
          </div>
        )}
      </div>
    </div>
  );
}