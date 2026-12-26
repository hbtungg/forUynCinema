'use client';

import { memo, useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Compass, Film } from 'lucide-react';
import { ThemeSearch as GlassSearch } from '@/components/theme';
import { getMovieArtwork } from '@/lib/movieArtwork';
import { searchMovies } from '@/lib/movies';

function SearchPosterThumb({ src }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <Film className="size-4 text-current opacity-60" aria-hidden="true" />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full rounded-[5px] object-cover bg-white/10"
    />
  );
}

const QUICK_PAGES = [
  { value: '/danh-sach?type=phim-bo', label: 'Phim Bộ', description: 'Danh mục phim bộ mới nhất', keywords: ['bo', 'series'] },
  { value: '/danh-sach?type=phim-le', label: 'Phim Lẻ', description: 'Danh mục phim lẻ tuyển chọn', keywords: ['le', 'movie'] },
  { value: '/danh-sach?type=hoat-hinh', label: 'Hoạt Hình', description: 'Anime & hoạt hình', keywords: ['anime', 'cartoon'] },
  { value: '/history', label: 'Lịch sử xem', description: 'Tiếp tục xem các phim gần đây', keywords: ['history', 'da xem'] },
];

function SearchBox() {
  const router = useRouter();

  const handleAction = useCallback((item, layer) => {
    if (layer.value === 'movies') {
      router.push('/movie/' + item.value);
    } else {
      router.push(item.value);
    }
  }, [router]);

  const handleSubmit = useCallback((rawQuery) => {
    const trimmed = String(rawQuery || '').trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'segg') {
      router.push('/afterdark');
      return;
    }
    router.push('/search?q=' + encodeURIComponent(trimmed));
  }, [router]);

  const layers = useMemo(() => [
    {
      value: 'movies',
      label: 'Phim',
      icon: <Film className="size-4" />,
      search: async (query, signal) => {
        const trimmed = query.trim();
        if (trimmed.length < 2 || trimmed.toLowerCase() === 'segg') return [];
        await new Promise((resolve, reject) => {
          if (signal?.aborted) {
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          const onAbort = () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          };
          const timer = setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
          }, 250);
          signal?.addEventListener('abort', onAbort, { once: true });
        });
        if (signal?.aborted) return [];
        const data = await searchMovies(trimmed, 1, { signal });
        const items = (data?.items || []).slice(0, 6);
        return items.map((movie) => {
          const poster = getMovieArtwork(movie);
          return {
            value: movie.slug,
            label: movie.name,
            description: [movie.year, movie.quality, movie.current_episode].filter(Boolean).join(' · ') || undefined,
            icon: poster ? <SearchPosterThumb src={poster} /> : undefined,
          };
        });
      },
    },
    {
      value: 'pages',
      label: 'Khám phá',
      icon: <Compass className="size-4" />,
      items: QUICK_PAGES,
    },
  ], []);

  return (
    <GlassSearch
      label="Tìm kiếm phim"
      placeholder="Tìm phim..."
      material="tinted"
      layers={layers}
      className="w-44 lg:w-56 xl:w-64 [&_[data-glass-host]]:!bg-[#14161b] [&_[data-glass-host]]:!border [&_[data-glass-host]]:!border-white/15 [&_[data-glass-host]]:!text-white"
      onAction={handleAction}
      onSubmit={handleSubmit}
    />
  );
}

export default memo(SearchBox);
