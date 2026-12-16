import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession, validMovieKey } from '@/lib/userApi';
import { checkDbRateLimit, readJsonWithLimit } from '@/lib/rateLimit';
import { recordWatchPartyEvent } from '@/lib/gamificationServer';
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
const CREATE_ROOM_RATE_LIMIT = 8;
const CREATE_ROOM_WINDOW_MS = 10 * 60 * 1000;
const MAX_ACTIVE_ROOMS_PER_USER = 2;
const ACTIVE_ROOM_WINDOW_MS = 4 * 60 * 60 * 1000;

export async function POST(req) {
  try {
    const user = await requireUserSession(req);

    const parsed = await readJsonWithLimit(req, 16 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên quá lớn' }, { status: 413, headers: NO_STORE });
    }
    if (parsed.invalid) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400, headers: NO_STORE });
    }
    const body = parsed.data;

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
    const rate = await checkDbRateLimit(db, {
      key: `watch-party-create:${user.id}`,
      limit: CREATE_ROOM_RATE_LIMIT,
      windowMs: CREATE_ROOM_WINDOW_MS,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn tạo phòng quá nhanh, vui lòng thử lại sau ít phút' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const rooms = db.collection(WATCH_ROOMS_COLLECTION);
    const now = new Date();
    const activeCutoff = new Date(now.getTime() - ACTIVE_ROOM_WINDOW_MS);
    const activeRoomsCount = await rooms.countDocuments({
      hostEmail: user.email,
      lastActiveAt: { $gte: activeCutoff },
    });
    if (activeRoomsCount >= MAX_ACTIVE_ROOMS_PER_USER) {
      return NextResponse.json(
        { error: `Bạn chỉ có thể mở tối đa ${MAX_ACTIVE_ROOMS_PER_USER} phòng xem chung cùng lúc. Hãy đóng phòng cũ trước.` },
        { status: 429, headers: NO_STORE }
      );
    }

    const hostDoc = await db.collection('users').findOne(
      { email: user.email },
      { projection: { 'gamification.equippedNameColorId': 1 } }
    );
    const hostNameColorId = hostDoc?.gamification?.equippedNameColorId || null;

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
            nameColorId: hostNameColorId,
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

    // Re-verify active room cap after insert to prevent concurrent race-condition bypass
    const postInsertActiveCount = await rooms.countDocuments({
      hostEmail: user.email,
      lastActiveAt: { $gte: activeCutoff },
    });
    if (postInsertActiveCount > MAX_ACTIVE_ROOMS_PER_USER) {
      await rooms.deleteOne({ roomCode: createdDoc.roomCode });
      return NextResponse.json(
        { error: `Bạn chỉ có thể mở tối đa ${MAX_ACTIVE_ROOMS_PER_USER} phòng xem chung cùng lúc. Hãy đóng phòng cũ trước.` },
        { status: 429, headers: NO_STORE }
      );
    }

    let newlyUnlocked = [];
    try {
      const gam = await recordWatchPartyEvent(db, {
        userEmail: user.email,
        type: 'create_room',
        now,
      });
      newlyUnlocked = gam?.newlyUnlocked || [];
    } catch (gamErr) {
      console.error('[watch-party/POST] gamification error:', gamErr);
    }

    const invitePath = `/watch-party/${createdDoc.roomCode}`;
    const origin = new URL(req.url).origin;

    return NextResponse.json(
      {
        roomCode: createdDoc.roomCode,
        invitePath,
        inviteUrl: `${origin}${invitePath}`,
        room: serializeRoom(createdDoc, user),
        newlyUnlocked,
      },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}
