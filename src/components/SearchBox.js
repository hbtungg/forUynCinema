'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Compass, Film } from 'lucide-react';
import { GlassSearch } from '@/components/liquid-glass/glass-search';

const QUICK_PAGES = [
  { value: '/danh-sach?category=phim-bo', label: 'Phim Bộ', description: 'Danh mục phim bộ mới nhất', keywords: ['bo', 'series'] },
  { value: '/danh-sach?category=phim-le', label: 'Phim Lẻ', description: 'Danh mục phim lẻ tuyển chọn', keywords: ['le', 'movie'] },
  { value: '/danh-sach?category=hoat-hinh', label: 'Hoạt Hình', description: 'Anime & hoạt hình', keywords: ['anime', 'cartoon'] },
  { value: '/history', label: 'Lịch sử xem', description: 'Tiếp tục xem các phim gần đây', keywords: ['history', 'da xem'] },
];

export default function SearchBox() {
  const router = useRouter();

  const layers = useMemo(() => [
    {
      value: 'movies',
      label: 'Phim',
      icon: <Film className="size-4" />,
      search: async (query, signal) => {
        const trimmed = query.trim();
        if (trimmed.length < 2) return [];
        const response = await fetch(
          'https://phim.nguonc.com/api/films/search?keyword=' + encodeURIComponent(trimmed),
          { signal }
        );
        if (!response.ok) return [];
        const data = await response.json();
        const items = (data.items || data.data?.items || []).slice(0, 6);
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
      optics={{
        tintColor: '#ffffff',
        dark: { tintColor: '#ffffff', tint: 0.14 },
      }}
      className="w-56 xl:w-64 [&_[data-glass-host]]:!text-white"
      onAction={(item, layer) => {
        if (layer.value === 'movies') {
          router.push('/movie/' + item.value);
        } else {
          router.push(item.value);
        }
      }}
    />
  );
}
