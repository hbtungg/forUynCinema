import HomePageClient from './HomePageClient';
import { getMovies, getMovieList, getMoviesByCountry, getMoviesByCategory } from '@/lib/movies';
import { getGroupRecentlyWatched } from '@/lib/groupRecent';

export const revalidate = 1800;

export const metadata = {
  title: 'Trang chủ',
  description: 'Khám phá phim mới cập nhật, phim bộ, phim lẻ, phim Hàn Quốc và phim hoạt hình trên Uynflix.',
  alternates: { canonical: '/home' },
};

function takeItems(settled, limit = 12) {
  if (settled.status !== 'fulfilled') return undefined;
  const result = settled.value;
  if (!result || result.source === 'empty' || !result.items?.length) return undefined;
  return result.items.slice(0, limit);
}

export default async function HomePage() {
  const [latest, series, single, korea, anime, groupRecent] = await Promise.allSettled([
    getMovies(1),
    getMovieList('phim-bo', 1),
    getMovieList('phim-le', 1),
    getMoviesByCountry('han-quoc', 1),
    getMoviesByCategory('hoat-hinh', 1),
    getGroupRecentlyWatched(10),
  ]);

  const initialLists = {
    latest: takeItems(latest, 17),
    series: takeItems(series, 12),
    single: takeItems(single, 13),
    korea: takeItems(korea, 12),
    anime: takeItems(anime, 12),
  };

  const initialGroupRecent = groupRecent.status === 'fulfilled' && Array.isArray(groupRecent.value)
    ? groupRecent.value
    : [];

  return <HomePageClient initialLists={initialLists} initialGroupRecent={initialGroupRecent} />;
}
