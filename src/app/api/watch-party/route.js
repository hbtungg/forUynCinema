import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession, validMovieKey } from '@/lib/userApi';
import {
  WATCH_ROOMS_COLLECTION,
  generateRoomCode,
  sanitizePlaybackTime,
  sanitizeText,
  serializeRoom,
  toParticipantKey,
} from '@/lib/watchParty';

export const maxDuration = 10;

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_CODE_ATTEMPTS = 5;

export async function POST(req) {
  try {
    const user = await requireUserSession(req);

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const movieSlug = typeof body?.movieSlug === 'string' ? body.movieSlug.trim() : '';
    if (!validMovieKey(movieSlug)) {
      return NextResponse.json({ error: 'Thiếu mã phim hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const movieName = sanitizeText(body?.movieName, 200) || movieSlug;
    const episodeSlug = sanitizeText(body?.episodeSlug, 120);
    const provider = ['nguonc', 'kkphim'].includes(body?.provider) ? body.provider : 'auto';
    const serverName = sanitizeText(body?.serverName, 120);
    const isPlaying = Boolean(body?.isPlaying);
    const currentTime = sanitizePlaybackTime(body?.currentTime);

    const db = await getDb();
    const rooms = db.collection(WATCH_ROOMS_COLLECTION);
    const now = new Date();

    let createdDoc = null;
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      const roomCode = generateRoomCode();
      const doc = {
        roomCode,
        hostId: user.id,
        hostEmail: user.email,
        hostName: user.name,
        movieSlug,
        movieName,
        episodeSlug,
        provider,
        serverName,
        playback: {
          isPlaying,
          currentTime,
          seq: 1,
          updatedAt: now,
        },
        participants: {
          [toParticipantKey(user.id)]: {
            id: user.id,
            name: user.name,
            lastSeenAt: now,
          },
        },
        createdAt: now,
        lastActiveAt: now,
      };

      try {
        await rooms.insertOne(doc);
        createdDoc = doc;
        break;
      } catch (err) {
        if (err?.code === 11000 && attempt < MAX_CODE_ATTEMPTS - 1) {
          continue;
        }
        throw err;
      }
    }

    if (!createdDoc) {
      return NextResponse.json({ error: 'Không thể tạo mã phòng, vui lòng thử lại' }, { status: 500, headers: NO_STORE });
    }

    const invitePath = `/watch-party/${createdDoc.roomCode}`;
    const origin = new URL(req.url).origin;

    return NextResponse.json(
      {
        roomCode: createdDoc.roomCode,
        invitePath,
        inviteUrl: `${origin}${invitePath}`,
        room: serializeRoom(createdDoc, user),
      },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}
