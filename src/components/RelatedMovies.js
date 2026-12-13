'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import MovieCard from './MovieCard';
import MovieArtwork from './MovieArtwork';

function formatRelatedItems(items, { isEpo, currentId, isSidebarMode }) {
  const limitCount = isSidebarMode ? 5 : isEpo ? 8 : 6;
  return items
    .filter(v => String(v.id || v.slug) !== String(currentId))
    .map(v => (
      isEpo
        ? {
            ...v,
            thumb_url: v.thumb_url || v.default_thumb?.src,
            name: v.name || v.title,
            customHref: v.customHref || `/epo/watch/${v.id}`,
            quality: v.quality || '4K',
          }
        : {
            ...v,
            customHref: v.customHref || `/watch/${v.slug}`,
          }
    ))
    .slice(0, limitCount);
}

export default function RelatedMovies({ initialMovies, allCategories, isEpo = false, actor = '', currentId = '', isSidebarMode = false }) {
  const hasInitial = Array.isArray(initialMovies);
  const [related, setRelated] = useState(() =>
    hasInitial ? formatRelatedItems(initialMovies, { isEpo, currentId, isSidebarMode }) : []
  );
  const [loading, setLoading] = useState(!hasInitial);

  useEffect(() => {
    if (Array.isArray(initialMovies)) {
      setRelated(formatRelatedItems(initialMovies, { isEpo, currentId, isSidebarMode }));
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    async function loadData() {
      setLoading(true);
      try {
        // 🚀 NHÁNH 1: XỬ LÝ PHIM NGƯỜI LỚN (EPO) GIỮ NGUYÊN QUA SERVER ROUTE
        if (isEpo) {
          const url = `/api/related?isEpo=true&actor=${encodeURIComponent(actor)}`;
          const res = await fetch(url, { signal: controller.signal });
          const data = await res.json();
          if (!controller.signal.aborted && data?.items) {
            setRelated(formatRelatedItems(data.items, { isEpo: true, currentId, isSidebarMode }));
          }
          return;
        }

        // 🚀 NHÁNH 2: XỬ LÝ PHIM THƯỜNG (NGUỒNC)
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

        const directUrl = `https://phim.nguonc.com/api/films/the-loai/${categorySlug}?page=1`;
        const response = await fetch(directUrl, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });

        if (response.ok) {
          const resData = await response.json();
          if (!controller.signal.aborted && resData?.items) {
            setRelated(formatRelatedItems(resData.items, { isEpo: false, currentId, isSidebarMode }));
          }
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
  }, [initialMovies, isEpo, actor, allCategories, currentId, isSidebarMode]);

  // ─── 🚀 GIAO DIỆN DẠNG LIST NGANG NHỎ GỌN TRÊN SIDEBAR BÊN PHẢI ───
  if (isSidebarMode) {
    if (loading) {
      return (
        <div className="space-y-3 px-1.5 py-1">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 w-full h-14 bg-zinc-900/30 rounded-xl animate-pulse border border-white/5" />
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
            className="flex items-center gap-3 p-1.5 w-full rounded-xl hover:bg-white/[0.03] transition-all duration-300 border border-transparent hover:border-white/[0.02] group"
          >
            <div className="w-11 h-14 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-900 border border-white/[0.04] relative">
              <MovieArtwork
                movie={item}
                decorative
                sizes="44px"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {item.quality && (
                <span className="absolute bottom-0.5 right-0.5 text-[7px] font-semibold tracking-tight px-1 py-0.2 bg-black/60 rounded text-zinc-400 border border-white/5 scale-90 origin-bottom-right">
                  {item.quality}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 pr-1">
              <h4 className="text-[11px] font-bold text-zinc-300 truncate leading-tight group-hover:text-neutral-300 transition-colors uppercase tracking-wide">
                {item.name}
              </h4>
              <p className="text-[9px] text-zinc-600 font-medium tracking-normal mt-1 flex items-center gap-1.5">
                <span>{item.year || '2026'}</span>
                {item.episode && <span className="text-zinc-700">·</span>}
                {item.episode && <span className="text-neutral-300/80 font-bold">Tập {String(item.episode).replace(/^(tập|tập|tâp|tap|ep|episode)\s*/i, '').trim()}</span>}
              </p>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  // ─── 🚀 GIAO DIỆN Ô CARD DÀN NGANG TO ĐỒNG BỘ DƯỚI ĐÁY TRANG ───
  return (
    <div className="mt-16 border-t border-zinc-900/30 pt-10 pb-16 w-full">
      <div className="flex items-center gap-4 mb-8 px-1">
        <div className={`w-1.5 h-6 ${isEpo ? 'bg-neutral-800 ' : 'bg-neutral-700 '} rounded-full`}></div>
        <h2 className="text-base md:text-lg font-semibold uppercase tracking-widest text-zinc-400 italic">
          {isEpo && actor ? `PHIM CỦA DIỄN VIÊN: ${actor}` : "CHẮC LÀ EM THÍCH"}
        </h2>
      </div>

      {loading ? (
        <div className={`grid gap-5 px-1 ${
          isEpo ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
        }`}>
          {[...Array(isEpo ? 4 : 6)].map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-zinc-900/40 rounded-[2rem] animate-pulse border border-zinc-800"></div>
          ))}
        </div>
      ) : (
        <div className={`grid gap-5 px-1 ${
          isEpo ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
        }`}>
          {related.length > 0 && related.map((item) => (
              <div key={item.id || item.slug} className="hover:translate-y-[-6px] transition-all duration-300">
                <MovieCard movie={item} />
              </div>
          ))}
        </div>
      )}
    </div>
  );
}