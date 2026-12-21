import HomePageClient from './HomePageClient';
import { getMovieDetail, getMovies, getMovieList, getMoviesByCountry, getMoviesByCategory } from '@/lib/movies';
import { getGroupRecentlyWatched } from '@/lib/groupRecent';
import { getTrendingMovies, getTrendingSeries } from '@/lib/trendingMovies';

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

async function enrichHeroSlides(items) {
  if (!Array.isArray(items) || items.length === 0) return items;
  const heroSlice = items.slice(0, 6);
  const rest = items.slice(6);
  const settledDetails = await Promise.allSettled(
    heroSlice.map((movie) => getMovieDetail(movie.slug, movie.provider || null))
  );
  const enrichedHero = heroSlice.map((movie, idx) => {
    const settled = settledDetails[idx];
    const detail = settled?.status === 'fulfilled' ? settled.value?.movie : null;
    if (!detail) return movie;
    return {
      ...movie,
      origin_name: detail.origin_name || movie.origin_name || '',
      original_name: detail.original_name || movie.original_name || '',
      description: detail.description || movie.description || '',
      quality: detail.quality || movie.quality || '',
      language: detail.language || movie.language || '',
      time: detail.time || movie.time || '',
      current_episode: detail.current_episode || movie.current_episode || '',
      episode_current: detail.episode_current || movie.episode_current || '',
      category: detail.category || movie.category,
      country: detail.country || movie.country,
      year: detail.year || movie.year,
      rating: detail.rating || movie.rating || null,
    };
  });
  return [...enrichedHero, ...rest];
}

export default async function HomePage() {
  const [latest, trending, series, single, korea, anime, groupRecent] = await Promise.allSettled([
    getMovies(1),
    getTrendingMovies(10),
    getTrendingSeries(12),
    getMovieList('phim-le', 1),
    getMoviesByCountry('han-quoc', 1),
    getMoviesByCategory('hoat-hinh', 1),
    getGroupRecentlyWatched(10),
  ]);

  const rawTrending = takeItems(trending, 10);
  const rawLatest = takeItems(latest, 12);
  const trendingItems = rawTrending?.length ? await enrichHeroSlides(rawTrending) : rawTrending;
  const latestItems = !trendingItems?.length && rawLatest?.length ? await enrichHeroSlides(rawLatest) : rawLatest;

  const initialLists = {
    latest: latestItems,
    trending: trendingItems,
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
