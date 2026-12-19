import { cache } from 'react';
import WatchClient from './WatchClient';
import { getMovieDetail } from '@/lib/movies';

export const revalidate = 3600;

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
  const title = movie?.name ? `Xem phim ${movie.name}` : 'Đang tải phim';
  const plainDesc = (movie?.description || movie?.content || '').replace(/<[^>]*>/g, '').trim().slice(0, 160);
  const description = plainDesc || (movie?.name ? `Xem phim ${movie.name} chất lượng cao, mượt mà trên Uynflix.` : undefined);
  const poster = movie?.poster_url || movie?.thumb_url || '';

  return {
    title,
    ...(description ? { description } : {}),
    alternates: { canonical: '/watch/' + encodeURIComponent(slug) },
    ...(movie?.name ? {
      openGraph: {
        title: `${title} - Uynflix`,
        ...(description ? { description } : {}),
        ...(poster ? { images: [{ url: poster, alt: movie.name }] } : {}),
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} - Uynflix`,
        ...(description ? { description } : {}),
        ...(poster ? { images: [poster] } : {}),
      },
    } : {}),
  };
}

export default async function WatchPage({ params }) {
  const { slug } = await params;
  const data = await fetchWatchDetail(slug);
  return <WatchClient slug={slug} initialDetail={data?.movie ? data : null} />;
}