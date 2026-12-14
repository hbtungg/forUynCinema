import { cache } from 'react';
import WatchClient from './WatchClient';
import { getMovieDetail } from '@/lib/movies';

export const revalidate = 300;

const fetchWatchDetail = cache(async (slug) => {
  try {
    return await getMovieDetail(slug);
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await fetchWatchDetail(slug);
  const movie = data?.movie;
  return {
    title: movie?.name ? `Xem phim ${movie.name}` : 'Đang tải phim',
    alternates: { canonical: '/watch/' + encodeURIComponent(slug) },
  };
}

export default async function WatchPage({ params }) {
  const { slug } = await params;
  const data = await fetchWatchDetail(slug);
  return <WatchClient slug={slug} initialDetail={data?.movie ? data : null} />;
}