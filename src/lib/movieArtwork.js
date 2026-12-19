export function getMovieArtwork(movie, landscape = false) {
  const kkphim = movie.provider === 'kkphim' || movie.thumb_url?.includes('phimapi.com') || movie.thumb_url?.includes('phimimg.com');
  const useThumb = kkphim === landscape;
  const raw = useThumb ? movie.thumb_url || movie.poster_url : movie.poster_url || movie.thumb_url;
  if (!raw) return undefined;
  try {
    const url = new URL(raw, kkphim ? 'https://phimimg.com' : 'https://phim.nguonc.com');
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {}
}

// Render external movie CDN images directly to avoid burning Vercel Hobby Image Optimization quota.
export function getArtworkProps(src) {
  if (!src) return {};
  return { src };
}
