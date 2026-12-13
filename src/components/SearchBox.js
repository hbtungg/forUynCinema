'use client';

import { memo, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Compass, Film } from 'lucide-react';
import { GlassSearch } from '@/components/liquid-glass/glass-search';
import { searchMovies } from '@/lib/clientMovies';

const SEARCH_GLASS_OPTICS = {
  tintColor: '#ffffff',
  dark: { tintColor: '#ffffff', tint: 0.14 },
};

const QUICK_PAGES = [
  { value: '/danh-sach?category=phim-bo', label: 'Phim Bộ', description: 'Danh mục phim bộ mới nhất', keywords: ['bo', 'series'] },
  { value: '/danh-sach?category=phim-le', label: 'Phim Lẻ', description: 'Danh mục phim lẻ tuyển chọn', keywords: ['le', 'movie'] },
  { value: '/danh-sach?category=hoat-hinh', label: 'Hoạt Hình', description: 'Anime & hoạt hình', keywords: ['anime', 'cartoon'] },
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

  const layers = useMemo(() => [
    {
      value: 'movies',
      label: 'Phim',
      icon: <Film className="size-4" />,
      search: async (query, signal) => {
        const trimmed = query.trim();
        if (trimmed.length < 2) return [];
        const data = await searchMovies(trimmed, 1, { signal });
        const items = (data?.items || []).slice(0, 6);
        return items.map((movie) => ({
          value: movie.slug,
          label: movie.name,
          description: [movie.year, movie.quality, movie.current_episode].filter(Boolean).join(' · ') || undefined,
        }));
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
      layers={layers}
      tint={0.14}
      blur={1.5}
      optics={SEARCH_GLASS_OPTICS}
      className="w-56 xl:w-64 [&_[data-glass-host]]:!text-white"
      onAction={handleAction}
    />
  );
}

export default memo(SearchBox);
