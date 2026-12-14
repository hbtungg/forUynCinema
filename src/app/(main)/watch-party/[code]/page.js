import { cache } from 'react';
import { getDb } from '@/lib/mongodb';
import { getMovieDetail } from '@/lib/movies';
import { WATCH_ROOMS_COLLECTION, normalizeRoomCode } from '@/lib/watchParty';
import WatchPartyClient from './WatchPartyClient';

export const dynamic = 'force-dynamic';
export const maxDuration = 10;

function movieHasM3u8(movie) {
  const servers = movie?.episodes || [];
  return servers.some((srv) => {
    const items = srv?.server_data || srv?.items || [];
    return items.some((ep) => Boolean(ep?.m3u8 || ep?.link_m3u8));
  });
}

const loadRoomMeta = cache(async (rawCode) => {
  const roomCode = normalizeRoomCode(rawCode);
  if (!roomCode) return { roomCode: '', room: null };

  try {
    const db = await getDb();
    const room = await db.collection(WATCH_ROOMS_COLLECTION).findOne(
      { roomCode },
      {
        projection: {
          _id: 0,
          roomCode: 1,
          hostName: 1,
          movieSlug: 1,
          movieName: 1,
          episodeSlug: 1,
          provider: 1,
          serverName: 1,
        },
      }
    );
    return { roomCode, room: room || null };
  } catch (error) {
    console.error('[watch-party/page] Failed to load room metadata:', error);
    return { roomCode, room: null };
  }
});

const loadRoomSnapshot = cache(async (rawCode) => {
  const { roomCode, room } = await loadRoomMeta(rawCode);
  if (!roomCode || !room) {
    return { roomCode, initialRoomMeta: null, initialMovieDetail: null };
  }

  let initialMovieDetail = null;
  try {
    // Watch Party requires direct <video> (HLS/m3u8) for playback sync; prefer KKPhim first.
    const preferred = room.provider === 'nguonc'
      ? 'kkphim'
      : (['nguonc', 'kkphim'].includes(room.provider) ? room.provider : 'kkphim');
    let detail = await getMovieDetail(room.movieSlug, preferred);
    if (detail?.movie && !movieHasM3u8(detail.movie)) {
      const otherProvider = detail.movie.provider === 'kkphim' ? 'nguonc' : 'kkphim';
      const fallback = await getMovieDetail(room.movieSlug, otherProvider);
      if (fallback?.movie && movieHasM3u8(fallback.movie)) {
        detail = fallback;
      }
    }
    if (detail?.movie) initialMovieDetail = detail;
  } catch {
    initialMovieDetail = null;
  }

  return {
    roomCode,
    initialRoomMeta: {
      roomCode: room.roomCode,
      hostName: room.hostName || 'Chủ phòng',
      movieSlug: room.movieSlug,
      movieName: room.movieName || '',
      episodeSlug: room.episodeSlug || '',
      provider: initialMovieDetail?.movie?.provider || room.provider || 'kkphim',
      serverName: room.serverName || '',
    },
    initialMovieDetail,
  };
});

export async function generateMetadata({ params }) {
  const { code } = await params;
  const { roomCode, room } = await loadRoomMeta(code);
  return {
    title: room?.movieName
      ? `Xem chung: ${room.movieName} (${roomCode})`
      : 'Phòng xem chung',
    robots: { index: false, follow: false },
  };
}

export default async function WatchPartyPage({ params }) {
  const { code } = await params;
  const { roomCode, initialRoomMeta, initialMovieDetail } = await loadRoomSnapshot(code);

  return (
    <WatchPartyClient
      roomCode={roomCode || String(code || '').toUpperCase()}
      initialRoomMeta={initialRoomMeta}
      initialMovieDetail={initialMovieDetail}
    />
  );
}
