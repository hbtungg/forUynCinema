import { cache } from 'react';
import MovieDetailClient from './MovieDetailClient';
import { getMovieDetail } from '@/lib/movies';

export const revalidate = 3600;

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
  const title = movie?.name || 'Thông tin phim';
  const plainDesc = (movie?.description || movie?.content || '').replace(/<[^>]*>/g, '').trim().slice(0, 160);
  const poster = movie?.poster_url || movie?.thumb_url || '';

  return {
    title,
    ...(plainDesc ? { description: plainDesc } : {}),
    alternates: { canonical: '/movie/' + encodeURIComponent(slug) },
    ...(movie?.name ? {
      openGraph: {
        title: `${title} - Uynflix`,
        ...(plainDesc ? { description: plainDesc } : {}),
        ...(poster ? { images: [{ url: poster, alt: movie.name }] } : {}),
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} - Uynflix`,
        ...(plainDesc ? { description: plainDesc } : {}),
        ...(poster ? { images: [poster] } : {}),
      },
    } : {}),
  };
}

export default async function MovieDetailPage({ params }) {
  const { slug } = await params;
  const data = await fetchMovieDetail(slug);
  return <MovieDetailClient key={slug} movieSlug={slug} initialMovieData={data?.movie ? data : null} />;
}
