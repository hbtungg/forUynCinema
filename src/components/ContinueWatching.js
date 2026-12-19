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

export default function ContinueWatching() {
  const { data: session, status } = useSession();
  const email = session?.user?.email;
  const [storedHistory, setStoredHistory] = useState({ email: null, items: [] });
  const history = storedHistory.email === session?.user?.email ? storedHistory.items : [];
  const setHistory = useCallback(items => {
    setStoredHistory({ email: session?.user?.email, items });
  }, [session?.user?.email]);
  const scrollRef = useRef(null);
  const lastFetchRef = useRef(0);
  const isMd = useMediaQuery('(min-width: 768px)');

  const loadHistory = useCallback(async () => {
    if (status === "authenticated" && email) {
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
  }, [status, email]);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      lastFetchRef.current = Date.now();
      loadHistory().then(items => {
        if (!cancelled && items) setStoredHistory({ email, items });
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
  }, [email, loadHistory]);

  const removeHistory = async (slug, canonicalKey) => {
    if (!session?.user?.email) return;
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

  if (status !== "authenticated" || history.length === 0) return null;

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
          {history.map((item) => (
            <div key={item.slug} className="snap-start w-[min(72vw,240px)] md:w-[300px] flex-shrink-0 relative group/card animate-in fade-in duration-300">

              {/* NÚT XÓA LỊCH SỬ TẦNG 4 / POSTER-CONTROL (KHÔNG WEBGL2, TOUCH >= 44px) */}
              <button
                type="button"
                aria-label={`Xóa ${item.name} khỏi danh sách xem tiếp`}
                title="Xóa khỏi danh sách xem tiếp"
                className="absolute top-1 right-1 z-20 grid size-11 place-items-center rounded-full cursor-pointer group/del"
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
                className="block relative aspect-video rounded-2xl overflow-hidden bg-surface-container"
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

                  <span className="text-white/85 text-xs mt-0.5 block">
                    Tập {String(item.episode || '1').replace(/^(tập|tập|tâp|tap|ep|episode)\s*/i, '').trim()}
                  </span>

                  {Number(item.durationSeconds) > 0 && Number(item.positionSeconds) > 0 && (
                    <progress aria-label="Tiến độ xem" className="watch-progress mt-2 block w-full"
                      max={Number(item.durationSeconds)} value={Math.min(Number(item.positionSeconds), Number(item.durationSeconds))} />
                  )}
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
