'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useSession } from "next-auth/react";
import Link from 'next/link';
import { watchHref } from '@/lib/watchNavigation';
import { X, Play, ChevronLeft, ChevronRight } from 'lucide-react';
import MovieArtwork from './MovieArtwork';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeButtonGroup as GlassButtonGroup,
  ThemeButtonGroupItem as GlassButtonGroupItem,
  toast,
} from '@/components/theme';

const FOCUS_REFRESH_COOLDOWN_MS = 30 * 1000;
const CACHE_PREFIX = 'uynflix.continue_watching.v1:';
const CACHE_LAST_USER_KEY = 'uynflix.continue_watching.last_user';

function getCacheKey(userKey) {
  return `${CACHE_PREFIX}${String(userKey).trim().toLowerCase()}`;
}

function readCachedHistory(userKey) {
  if (typeof window === 'undefined' || !userKey) return null;
  try {
    const raw = window.localStorage.getItem(getCacheKey(userKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.items) ? parsed.items : null;
  } catch {
    return null;
  }
}

function writeCachedHistory(userKey, items) {
  if (typeof window === 'undefined' || !userKey) return;
  try {
    window.localStorage.setItem(CACHE_LAST_USER_KEY, String(userKey).trim().toLowerCase());
    window.localStorage.setItem(getCacheKey(userKey), JSON.stringify({ ts: Date.now(), items: Array.isArray(items) ? items : [] }));
  } catch {}
}

function clearAllCachedHistory() {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && (key.startsWith(CACHE_PREFIX) || key === CACHE_LAST_USER_KEY)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  } catch {}
}

function getRemainingMinutes(item) {
  const duration = Number(item?.durationSeconds);
  const position = Number(item?.positionSeconds);
  if (!Number.isFinite(duration) || !Number.isFinite(position) || duration <= 0 || position <= 0) return 0;
  const remainingSec = duration - position;
  if (remainingSec <= 0) return 0;
  return Math.ceil(remainingSec / 60);
}

export default function ContinueWatching() {
  const { data: session, status } = useSession();
  const userKey = (session?.user?.id || session?.user?.email || '').trim().toLowerCase() || null;
  const [storedHistory, setStoredHistory] = useState({ userKey: null, items: [] });
  const history = storedHistory.userKey && (!userKey || storedHistory.userKey === userKey) ? storedHistory.items : [];
  const setHistory = useCallback((items) => {
    setStoredHistory({ userKey, items });
    if (userKey) writeCachedHistory(userKey, items);
  }, [userKey]);
  const scrollRef = useRef(null);
  const lastFetchRef = useRef(0);
  const isMd = useMediaQuery('(min-width: 768px)');

  // Hydrate immediately from localStorage while session is loading to prevent CLS
  useEffect(() => {
    if (status === 'unauthenticated') {
      clearAllCachedHistory();
      setStoredHistory({ userKey: null, items: [] });
      return;
    }
    if (userKey) {
      const cached = readCachedHistory(userKey);
      if (cached) setStoredHistory({ userKey, items: cached });
      return;
    }
    if (status === 'loading') {
      try {
        const lastUser = window.localStorage.getItem(CACHE_LAST_USER_KEY);
        if (lastUser) {
          const cached = readCachedHistory(lastUser);
          if (cached?.length) setStoredHistory({ userKey: lastUser, items: cached });
        }
      } catch {}
    }
  }, [status, userKey]);

  const loadHistory = useCallback(async () => {
    if (status === "authenticated" && userKey) {
      try {
        const res = await fetch('/api/history');
        if (res.ok) {
          const data = await res.json();
          const historyList = data.movies || (Array.isArray(data) ? data : []);
          return historyList;
        }
      } catch (error) {
        console.error("Lỗi lấy lịch sử từ:", error);
      }
    }
    return null;
  }, [status, userKey]);

  useEffect(() => {
    if (status !== 'authenticated' || !userKey) return undefined;
    let cancelled = false;
    const refresh = () => {
      lastFetchRef.current = Date.now();
      loadHistory().then(items => {
        if (!cancelled && items) {
          setStoredHistory({ userKey, items });
          writeCachedHistory(userKey, items);
        }
      });
    };
    const refreshOnFocus = () => {
      if (Date.now() - lastFetchRef.current >= FOCUS_REFRESH_COOLDOWN_MS) {
        refresh();
      }
    };
    const onHistoryUpdated = (event) => {
      if (event?.detail?.source === 'continue-watching-delete') return;
      refresh();
    };
    refresh();
    window.addEventListener('historyUpdated', onHistoryUpdated);
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      cancelled = true;
      window.removeEventListener('historyUpdated', onHistoryUpdated);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [status, userKey, loadHistory]);

  const removeHistory = async (slug, canonicalKey) => {
    if (!userKey) return;
    const updatedHistory = history.filter(item => item.slug !== slug);
    setHistory(updatedHistory);
    try {
      const payload = canonicalKey ? { slug, canonicalKey } : { slug };
      const res = await fetch(`/api/history`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setHistory(await loadHistory() || history);
        toast.error('Không thể xóa phim khỏi danh sách xem tiếp');
      } else {
        window.dispatchEvent(new CustomEvent('historyUpdated', { detail: { source: 'continue-watching-delete' } }));
        toast.success('Đã xóa khỏi phim đang xem');
      }
    } catch (error) {
      setHistory(await loadHistory() || history);
      toast.error('Lỗi kết nối khi xóa lịch sử');
    }
  };

  if (status === "unauthenticated" || history.length === 0) return null;

  const scrollContinue = (direction) => {
    scrollRef.current?.scrollBy({ left: direction * scrollRef.current.clientWidth, behavior: 'smooth' });
  };

  return (
    <section data-glass-lite="" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight md:text-2xl">Phim đang xem</h2>
        {isMd === true && (
          <div className="hidden md:flex">
            <GlassButtonGroup size="sm" material="tinted" className="bg-white/10 text-white" aria-label="Cuộn danh sách phim đang xem">
              <GlassButtonGroupItem aria-label="Cuộn trái — Phim đang xem" onClick={() => scrollContinue(-1)}>
                <ChevronLeft />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem aria-label="Cuộn phải — Phim đang xem" onClick={() => scrollContinue(1)}>
                <ChevronRight />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        )}
      </div>
      <div ref={scrollRef} className="overflow-x-auto overscroll-x-contain snap-x snap-proximity [touch-action:pan-x_pan-y] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth px-1.5">
        <div className="flex gap-3 md:gap-5 pb-4 pt-1" style={{ width: 'max-content' }}>
          {history.map((item) => {
            const remainingMin = getRemainingMinutes(item);
            const episodeLabel = String(item.episode || '1').replace(/^(tập|tập|tâp|tap|ep|episode)\s*/i, '').trim();
            return (
            <div key={item.slug} className="snap-start w-[min(72vw,240px)] md:w-[300px] flex-shrink-0 relative group/card animate-in fade-in duration-300">

              {/* NÚT XÓA LỊCH SỬ TẦNG 4 / POSTER-CONTROL (KHÔNG WEBGL2, TOUCH >= 44px; desktop hiện khi hover/focus) */}
              <button
                type="button"
                aria-label={`Xóa ${item.name} khỏi danh sách xem tiếp`}
                title="Xóa khỏi danh sách xem tiếp"
                className="absolute top-1 right-1 z-20 grid size-11 place-items-center rounded-full cursor-pointer group/del transition-opacity duration-200 md:opacity-0 md:group-hover/card:opacity-100 md:group-focus-within/card:opacity-100 focus-visible:opacity-100"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removeHistory(item.slug, item.canonicalKey);
                }}
              >
                <span className="poster-control grid size-8 place-items-center rounded-full text-white/90 transition-colors group-hover/del:bg-white/20 group-hover/del:text-white">
                  <X className="size-4" aria-hidden="true" />
                </span>
              </button>

              {/* CARD KHUNG HÌNH PHIM */}
              <Link
                href={watchHref(item)}
                prefetch={false}
                className="block relative aspect-video rounded-[var(--theme-radius-card)] overflow-hidden bg-surface-container"
              >
                <MovieArtwork
                  movie={item}
                  landscape
                  decorative
                  sizes="(max-width: 767px) 240px, 300px"
                  className="w-full h-full object-cover opacity-100 group-hover/card:scale-105 transition-all duration-300 pointer-events-none"
                />

                {/* NÚT PLAY KHI HOVER */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-focus-within/card:opacity-100 [@media(hover:hover)]:group-hover/card:opacity-100 transition-opacity duration-300">
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white transform group-hover/card:scale-110 transition-transform duration-300">
                    <Play className="w-5 h-5 md:w-6 md:h-6 fill-current ml-1" />
                  </div>
                </div>

                {/* LỚP PHỦ GRADIENT THÔNG TIN */}
                <div className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-6 continue-card-scrim">
                  <h3 className="text-white font-semibold text-sm truncate group-hover/card:text-[#ffffff] transition-colors">{item.name}</h3>

                  <span className="text-white/85 text-xs mt-0.5 block truncate">
                    Tập {episodeLabel}{remainingMin > 0 ? ` · Còn ${remainingMin} phút` : ''}
                  </span>

                  {Number(item.durationSeconds) > 0 && Number(item.positionSeconds) > 0 && (
                    <progress aria-label="Tiến độ xem" className="watch-progress mt-2 block w-full"
                      max={Number(item.durationSeconds)} value={Math.min(Number(item.positionSeconds), Number(item.durationSeconds))} />
                  )}
                </div>
              </Link>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
