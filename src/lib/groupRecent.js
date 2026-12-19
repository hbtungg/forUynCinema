import { getDb } from '@/lib/mongodb';

/**
 * Fetches trending/recently watched unique movies across Uynflix anonymously.
 * Runs server-side (cached via Home ISR), never queries `users`, and never exposes
 * any user identity (email, name, avatar) or personal episode progress.
 */
export async function getGroupRecentlyWatched(limit = 10) {
  if (!process.env.MONGODB_URI) return [];
  try {
    const db = await getDb();
    const docs = await db
      .collection('history')
      .find(
        { 'movie.slug': { $exists: true, $ne: '' } },
        {
          projection: {
            _id: 0,
            userEmail: 1,
            updatedAt: 1,
            'movie.slug': 1,
            'movie.canonicalKey': 1,
            'movie.provider': 1,
            'movie.name': 1,
            'movie.origin_name': 1,
            'movie.year': 1,
            'movie.thumb_url': 1,
            'movie.poster_url': 1,
          },
        }
      )
      .sort({ updatedAt: -1 })
      .limit(60)
      .toArray();

    if (!docs.length) return [];

    // Aggregate anonymously: count unique viewers per movie without storing/returning any user info.
    const movieMap = new Map();
    for (const doc of docs) {
      const movie = doc.movie;
      if (!movie?.slug || !movie?.name) continue;
      const key = movie.canonicalKey || movie.slug;
      const viewerHash = String(doc.userEmail || '').trim().toLowerCase();
      const updatedMs = doc.updatedAt ? new Date(doc.updatedAt).getTime() : 0;

      let entry = movieMap.get(key);
      if (!entry) {
        entry = {
          movie: {
            slug: movie.slug,
            canonicalKey: movie.canonicalKey || movie.slug,
            provider: movie.provider || 'nguonc',
            name: movie.name,
            origin_name: movie.origin_name || '',
            year: movie.year || '',
            thumb_url: movie.thumb_url || '',
            poster_url: movie.poster_url || '',
          },
          viewers: new Set(),
          latestMs: updatedMs,
        };
        movieMap.set(key, entry);
      }
      if (viewerHash) entry.viewers.add(viewerHash);
      if (updatedMs > entry.latestMs) entry.latestMs = updatedMs;
    }

    return [...movieMap.values()]
      .sort((a, b) => (b.viewers.size - a.viewers.size) || (b.latestMs - a.latestMs))
      .slice(0, limit)
      .map((entry) => entry.movie);
  } catch (error) {
    console.error('[groupRecent] Failed to load anonymous trending history:', error);
    return [];
  }
}
