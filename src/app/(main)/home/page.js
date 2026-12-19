import HomePageClient from './HomePageClient';
import { getMovies, getMoviesByCountry, getMoviesByCategory } from '@/lib/movies';

export const revalidate = 1800;

export const metadata = {
  title: 'Trang chủ',
  description: 'Khám phá phim mới cập nhật, phim Hàn Quốc và phim hoạt hình trên Uynflix.',
  alternates: { canonical: '/home' },
};

function takeItems(settled) {
  if (settled.status !== 'fulfilled') return undefined;
  const result = settled.value;
  if (!result || result.source === 'empty' || !result.items?.length) return undefined;
  return result.items.slice(0, 12);
}

export default async function HomePage() {
  const [latest, korea, anime] = await Promise.allSettled([
    getMovies(1),
    getMoviesByCountry('han-quoc', 1),
    getMoviesByCategory('hoat-hinh', 1),
  ]);

  const initialLists = {
    latest: takeItems(latest),
    korea: takeItems(korea),
    anime: takeItems(anime),
  };

  return <HomePageClient initialLists={initialLists} />;
}
