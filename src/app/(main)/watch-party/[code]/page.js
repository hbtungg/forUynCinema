import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { getMovieDetailWithHls } from '@/lib/movies';
import { WATCH_ROOMS_COLLECTION, isRoomHost, normalizeRoomCode, sanitizePlaybackTime } from '@/lib/watchParty';
import WatchPartyClient from './WatchPartyClient';

export const dynamic = 'force-dynamic';
export const maxDuration = 10;

const getRequestSession = cache(async () => getServerSession(authOptions).catch(() => null));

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
          hostId: 1,
          hostEmail: 1,
          hostName: 1,
          movieSlug: 1,
          movieName: 1,
          episodeSlug: 1,
          provider: 1,
          serverName: 1,
          playback: 1,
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
  const session = await getRequestSession();
  if (!session?.user?.email) {
    return { roomCode: normalizeRoomCode(rawCode), initialRoomMeta: null, initialMovieDetail: null, unauthenticated: true };
  }

  const { roomCode, room } = await loadRoomMeta(rawCode);
  if (!roomCode || !room) {
    return { roomCode, initialRoomMeta: null, initialMovieDetail: null, unauthenticated: false };
  }

  let initialMovieDetail = null;
  try {
    // Watch Party requires direct <video> (HLS/m3u8) for playback sync; always prefer KKPhim HLS (with title-search fallback).
    const preferred = room.provider === 'nguonc'
      ? 'auto'
      : (['kkphim', 'auto'].includes(room.provider) ? room.provider : 'auto');
    const detail = await getMovieDetailWithHls(room.movieSlug, room.movieName || '', preferred, {
      signal: AbortSignal.timeout(5500),
    });
    if (detail?.movie) initialMovieDetail = detail;
  } catch {
    initialMovieDetail = null;
  }

  const sessionUser = session?.user?.email
    ? { id: session.user.id || '', email: session.user.email }
    : null;
  const playback = room.playback || {};

  return {
    roomCode,
    initialRoomMeta: {
      roomCode: room.roomCode,
      hostId: room.hostId || '',
      hostName: room.hostName || 'Chủ phòng',
      isHost: sessionUser ? isRoomHost(room, sessionUser) : false,
      movieSlug: room.movieSlug,
      movieName: room.movieName || '',
      episodeSlug: room.episodeSlug || '',
      provider: initialMovieDetail?.movie?.provider || room.provider || 'kkphim',
      serverName: room.serverName || '',
      playback: {
        isPlaying: Boolean(playback.isPlaying),
        currentTime: sanitizePlaybackTime(playback.currentTime),
        seq: Number.isFinite(Number(playback.seq)) ? Math.max(0, Math.floor(Number(playback.seq))) : 0,
        countdownAt: playback.countdownAt
          ? (playback.countdownAt instanceof Date
            ? playback.countdownAt.toISOString()
            : new Date(playback.countdownAt).toISOString())
          : null,
        updatedAt: playback.updatedAt instanceof Date
          ? playback.updatedAt.toISOString()
          : new Date(playback.updatedAt || Date.now()).toISOString(),
      },
    },
    initialMovieDetail,
  };
});

export async function generateMetadata({ params }) {
  const session = await getRequestSession();
  if (!session?.user?.email) {
    return {
      title: 'Phòng xem chung',
      robots: { index: false, follow: false },
    };
  }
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
  const { roomCode, initialRoomMeta, initialMovieDetail, unauthenticated } = await loadRoomSnapshot(code);
  if (unauthenticated) {
    const nextPath = roomCode ? `/watch-party/${roomCode}` : '/home';
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  return (
    <WatchPartyClient
      roomCode={roomCode || String(code || '').toUpperCase()}
      initialRoomMeta={initialRoomMeta}
      initialMovieDetail={initialMovieDetail}
    />
  );
}
