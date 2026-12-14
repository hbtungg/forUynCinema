import { getDb } from '@/lib/mongodb';
import { getMovieDetail } from '@/lib/movies';
import { WATCH_ROOMS_COLLECTION, normalizeRoomCode } from '@/lib/watchParty';
import WatchPartyClient from './WatchPartyClient';

export const dynamic = 'force-dynamic';

async function loadRoomSnapshot(rawCode) {
  const roomCode = normalizeRoomCode(rawCode);
  if (!roomCode) return { roomCode: '', initialRoomMeta: null, initialMovieDetail: null };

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

    if (!room) {
      return { roomCode, initialRoomMeta: null, initialMovieDetail: null };
    }

    let initialMovieDetail = null;
    try {
      const provider = ['nguonc', 'kkphim'].includes(room.provider) ? room.provider : null;
      const detail = await getMovieDetail(room.movieSlug, provider);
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
        provider: room.provider || 'auto',
        serverName: room.serverName || '',
      },
      initialMovieDetail,
    };
  } catch (error) {
    console.error('[watch-party/page] Failed to load room:', error);
    return { roomCode, initialRoomMeta: null, initialMovieDetail: null };
  }
}

export async function generateMetadata({ params }) {
  const { code } = await params;
  const { roomCode, initialRoomMeta } = await loadRoomSnapshot(code);
  return {
    title: initialRoomMeta?.movieName
      ? `Xem chung: ${initialRoomMeta.movieName} (${roomCode})`
      : 'Phòng xem chung - Uynflix',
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
