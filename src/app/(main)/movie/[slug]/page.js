import { cache } from 'react';
import MovieDetailClient from './MovieDetailClient';
import { getMovieDetail } from '@/lib/movies';

export const revalidate = 300;

const fetchMovieDetail = cache(async (slug) => {
  try {
    return await getMovieDetail(slug);
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await fetchMovieDetail(slug);
  const movie = data?.movie;
  const plainDesc = (movie?.description || movie?.content || '').replace(/<[^>]*>/g, '').trim().slice(0, 160);

  return {
    title: movie?.name || 'Thông tin phim',
    ...(plainDesc ? { description: plainDesc } : {}),
    alternates: { canonical: '/movie/' + encodeURIComponent(slug) },
  };
}

export default async function MovieDetailPage({ params }) {
  const { slug } = await params;
  const data = await fetchMovieDetail(slug);
  return <MovieDetailClient key={slug} movieSlug={slug} initialMovieData={data?.movie ? data : null} />;
}
