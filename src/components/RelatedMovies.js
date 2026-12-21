'use client';
import { memo, useEffect, useState } from 'react';
import Link from 'next/link';
import MovieCard from './MovieCard';
import MovieArtwork from './MovieArtwork';
import { getMoviesByCategory } from '@/lib/movies';

function formatRelatedItems(items, { currentId, isSidebarMode }) {
  const limitCount = isSidebarMode ? 5 : 6;
  return items
    .filter(v => String(v.id || v.slug) !== String(currentId))
    .map(v => ({
      ...v,
      customHref: v.customHref || `/watch/${v.slug}`,
    }))
    .slice(0, limitCount);
}

function RelatedMovies({ initialMovies, allCategories, currentId = '', isSidebarMode = false }) {
  const hasInitial = Array.isArray(initialMovies);
  const [related, setRelated] = useState(() =>
    hasInitial ? formatRelatedItems(initialMovies, { currentId, isSidebarMode }) : []
  );
  const [loading, setLoading] = useState(!hasInitial);

  useEffect(() => {
    if (Array.isArray(initialMovies)) {
      setRelated(formatRelatedItems(initialMovies, { currentId, isSidebarMode }));
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    async function loadData() {
      setLoading(true);
      try {
        let categorySlug = 'tinh-cam';
        if (allCategories) {
          try {
            if (allCategories["3"]?.list?.[0]?.slug) {
              categorySlug = allCategories["3"].list[0].slug;
            } else if (Array.isArray(allCategories)) {
              categorySlug = allCategories[0]?.slug || 'tinh-cam';
            } else {
              const values = Object.values(allCategories);
              for (let val of values) {
                if (val?.list?.[0]?.slug) {
                  categorySlug = val.list[0].slug;
                  break;
                }
              }
            }
          } catch (e) { categorySlug = 'tinh-cam'; }
        }

        if (categorySlug === 'phim-le' || categorySlug === 'phim-bo') {
          categorySlug = 'tinh-cam';
        }

        const resData = await getMoviesByCategory(categorySlug, 1, '', {
          signal: controller.signal,
        });
        if (!controller.signal.aborted && resData?.items) {
          setRelated(formatRelatedItems(resData.items, { currentId, isSidebarMode }));
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error("Lỗi cào dữ liệu đề xuất tại Client:", err);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadData();
    return () => controller.abort();
  }, [initialMovies, allCategories, currentId, isSidebarMode]);

  // ─── 🚀 GIAO DIỆN DẠNG LIST NGANG NHỎ GỌN TRÊN SIDEBAR BÊN PHẢI ───
  if (isSidebarMode) {
    if (loading) {
      return (
        <div className="space-y-3 px-1.5 py-1">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 w-full h-14 bg-white/[0.04] rounded-[var(--theme-radius-btn)] animate-pulse border border-[var(--theme-border)]" />
          ))}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1.5 px-1 py-0.5 w-full">
        {related.length > 0 && related.map((item) => (
          <Link 
            key={item.id || item.slug} 
            href={item.customHref}
            prefetch={false}
            className="flex items-center gap-3 p-1.5 w-full rounded-[var(--theme-radius-btn)] hover:bg-white/[0.06] outline-none transition-colors duration-200 border border-transparent hover:border-[var(--theme-border)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] group"
          >
            <div className="w-11 h-14 flex-shrink-0 rounded-[var(--theme-radius-poster)] overflow-hidden bg-surface-container border border-[var(--theme-border)] relative">
              <MovieArtwork
                movie={item}
                decorative
                sizes="44px"
                className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-300 [@media(hover:hover)]:group-hover:scale-105"
              />
              {item.quality && (
                <span className="poster-tag absolute bottom-0.5 right-0.5 text-[9px] font-semibold tracking-tight px-1 py-0.5 leading-none">
                  {item.quality}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 pr-1">
              <h4 className="text-xs font-semibold text-[var(--theme-text)] truncate leading-tight transition-colors">
                {item.name}
              </h4>
              <p className="text-[11px] text-[var(--theme-text-muted)] font-medium tracking-normal mt-1 flex items-center gap-1.5">
                <span>{item.year || '2026'}</span>
                {item.episode && <span className="opacity-60">·</span>}
                {item.episode && <span className="text-[var(--theme-text)]/85 font-semibold">Tập {String(item.episode).replace(/^(tập|tập|tâp|tap|ep|episode)\s*/i, '').trim()}</span>}
              </p>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  // ─── 🚀 GIAO DIỆN Ô CARD DÀN NGANG TO ĐỒNG BỘ DƯỚI ĐÁY TRANG ───
  return (
    <div className="mt-16 border-t border-[var(--theme-border)] pt-10 pb-16 w-full">
      <div className="flex items-center gap-3 mb-8 px-1">
        <div className="section-heading-accent w-1.5 h-6 rounded-full" />
        <h2 className="text-base md:text-lg font-bold uppercase tracking-wider text-[var(--theme-text)]">
          CHẮC LÀ EM THÍCH
        </h2>
      </div>

      {loading ? (
        <div className="grid gap-5 px-1 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-surface-container rounded-[var(--theme-radius-poster)] animate-pulse border border-[var(--theme-border)]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 px-1 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {related.length > 0 && related.map((item) => (
              <div key={item.id || item.slug} className="movie-card-cv">
                <MovieCard movie={item} />
              </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default memo(RelatedMovies);