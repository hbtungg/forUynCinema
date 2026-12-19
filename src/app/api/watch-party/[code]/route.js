import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkMemoryRateLimit, readJsonWithLimit } from '@/lib/rateLimit';
import { recordWatchPartyEvent } from '@/lib/gamificationServer';
import {
  WATCH_PARTY_MAX_HISTORY,
  WATCH_ROOMS_COLLECTION,
  WATCH_ROOM_MESSAGES_COLLECTION,
  isRoomHost,
  normalizeRoomCode,
  sanitizePlaybackTime,
  sanitizeText,
  serializeMessage,
  serializeRoom,
  toParticipantKey,
} from '@/lib/watchParty';

export const maxDuration = 10;

const NO_STORE = { 'Cache-Control': 'no-store' };
const PARTICIPANT_HEARTBEAT_INTERVAL_MS = 45 * 1000;
const ROOM_PROJECTION = {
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
  participants: 1,
  playback: 1,
  lastActiveAt: 1,
};
const MESSAGE_PROJECTION = {
  _id: 1,
  roomCode: 1,
  userId: 1,
  userName: 1,
  userTitleId: 1,
  userFrameId: 1,
  userNameColorId: 1,
  userAvatarUrl: 1,
  isAdmin: 1,
  content: 1,
  danmakuStyle: 1,
  createdAt: 1,
};

export async function GET(req, { params }) {
  try {
    const user = await requireUserSession(req);
    const rate = checkMemoryRateLimit({
      key: `watch-party:get:${user.id}`,
      limit: 60,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Quá nhiều yêu cầu đồng bộ phòng.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }
    const { code: rawCode } = await params;
    const roomCode = normalizeRoomCode(rawCode);
    if (!roomCode) {
      return NextResponse.json({ error: 'Mã phòng không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const { searchParams } = new URL(req.url);
    const afterParam = searchParams.get('after');
    let afterDate = null;
    if (afterParam) {
      const parsed = new Date(afterParam);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: 'Tham số after không hợp lệ' }, { status: 400, headers: NO_STORE });
      }
      afterDate = parsed;
    }

    const db = await getDb();
    const now = new Date();
    const participantKey = toParticipantKey(user.id);
    const messagesCollection = db.collection(WATCH_ROOM_MESSAGES_COLLECTION);
    const messagesPromise = afterDate
      ? messagesCollection
          .find({ roomCode, createdAt: { $gt: afterDate } }, { projection: MESSAGE_PROJECTION })
          .sort({ createdAt: 1 })
          .limit(WATCH_PARTY_MAX_HISTORY)
          .toArray()
      : messagesCollection
          .find({ roomCode }, { projection: MESSAGE_PROJECTION })
          .sort({ createdAt: -1 })
          .limit(WATCH_PARTY_MAX_HISTORY)
          .toArray();

    const roomsCollection = db.collection(WATCH_ROOMS_COLLECTION);
    const [room, rawMessages] = await Promise.all([
      roomsCollection.findOne({ roomCode }, { projection: ROOM_PROJECTION }),
      messagesPromise,
    ]);

    if (!room) {
      return NextResponse.json(
        { status: 'closed', error: 'Phòng không tồn tại hoặc đã kết thúc' },
        { status: 404, headers: NO_STORE }
      );
    }

    const existingParticipant = room.participants?.[participantKey];
    const lastSeenMs = existingParticipant?.lastSeenAt
      ? new Date(existingParticipant.lastSeenAt).getTime()
      : 0;
    const needsHeartbeatWrite =
      !existingParticipant ||
      !Number.isFinite(lastSeenMs) ||
      now.getTime() - lastSeenMs >= PARTICIPANT_HEARTBEAT_INTERVAL_MS;

    let heartbeatPromise = Promise.resolve();
    if (needsHeartbeatWrite) {
      let nameColorId = existingParticipant?.nameColorId ?? null;
      if (!existingParticipant) {
        const userColorDoc = await db.collection('users').findOne(
          { email: user.email },
          { projection: { 'gamification.equippedNameColorId': 1 } }
        );
        nameColorId = userColorDoc?.gamification?.equippedNameColorId || null;
      }
      const updatedParticipant = {
        id: user.id,
        name: user.name,
        nameColorId,
        lastSeenAt: now,
      };
      room.participants = {
        ...(room.participants || {}),
        [participantKey]: updatedParticipant,
      };
      heartbeatPromise = roomsCollection.updateOne(
        { roomCode },
        {
          $set: {
            [`participants.${participantKey}`]: updatedParticipant,
          },
        }
      );
    }

    const serializedRoom = serializeRoom(room, user);
    let newlyUnlocked = [];
    const gamPromise =
      needsHeartbeatWrite && serializedRoom.viewerCount >= 3
        ? recordWatchPartyEvent(db, {
            userEmail: user.email,
            type: 'crowd_join',
            viewerCount: serializedRoom.viewerCount,
            now,
          }).catch((gamErr) => {
            console.error('[watch-party/GET] gamification error:', gamErr);
            return null;
          })
        : Promise.resolve(null);

    const [, gam] = await Promise.all([heartbeatPromise, gamPromise]);
    newlyUnlocked = gam?.newlyUnlocked || [];

    const messageDocs = afterDate ? rawMessages : rawMessages.reverse();

    return NextResponse.json(
      {
        status: 'active',
        serverTime: new Date().toISOString(),
        room: serializedRoom,
        messages: messageDocs.map(serializeMessage),
        ...(newlyUnlocked.length > 0 ? { newlyUnlocked } : {}),
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(req, { params }) {
  try {
    const user = await requireUserSession(req);
    const { code: rawCode } = await params;
    const roomCode = normalizeRoomCode(rawCode);
    if (!roomCode) {
      return NextResponse.json({ error: 'Mã phòng không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const rate = checkMemoryRateLimit({
      key: `watch-party:patch:${user.id}:${roomCode}`,
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Thao tác điều khiển quá nhanh, vui lòng thử lại sau.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const parsed = await readJsonWithLimit(req, 16 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên quá lớn' }, { status: 413, headers: NO_STORE });
    }
    if (parsed.invalid) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400, headers: NO_STORE });
    }
    const body = parsed.data;

    const db = await getDb();
    const rooms = db.collection(WATCH_ROOMS_COLLECTION);
    const room = await rooms.findOne({ roomCode });
    if (!room) {
      return NextResponse.json(
        { status: 'closed', error: 'Phòng không tồn tại hoặc đã kết thúc' },
        { status: 404, headers: NO_STORE }
      );
    }

    if (!isRoomHost(room, user)) {
      return NextResponse.json(
        { error: 'Chỉ chủ phòng mới có quyền điều khiển phát phim' },
        { status: 403, headers: NO_STORE }
      );
    }

    const now = new Date();
    const existingSeq = Number.isFinite(Number(room.playback?.seq))
      ? Math.max(0, Math.floor(Number(room.playback.seq)))
      : 0;

    // Periodic host heartbeat: only refresh currentTime/updatedAt/lastActiveAt without mutating isPlaying, episodeSlug, or seq
    if (body?.isHeartbeat === true) {
      const nextCurrentTime = body?.currentTime !== undefined
        ? sanitizePlaybackTime(body.currentTime)
        : sanitizePlaybackTime(room.playback?.currentTime);

      await rooms.updateOne(
        { roomCode },
        {
          $set: {
            'playback.currentTime': nextCurrentTime,
            'playback.updatedAt': now,
            lastActiveAt: now,
          },
        }
      );

      return NextResponse.json(
        {
          status: 'active',
          serverTime: now.toISOString(),
          episodeSlug: room.episodeSlug || '',
          serverName: room.serverName || '',
          provider: room.provider || 'auto',
          playback: {
            isPlaying: Boolean(room.playback?.isPlaying),
            currentTime: nextCurrentTime,
            seq: existingSeq,
            countdownAt: room.playback?.countdownAt
              ? new Date(room.playback.countdownAt).toISOString()
              : null,
            updatedAt: now.toISOString(),
          },
          lastActiveAt: now.toISOString(),
        },
        { status: 200, headers: NO_STORE }
      );
    }

    const rawClientSeq = body?.seq !== undefined ? Number(body.seq) : null;
    const clientSeq = rawClientSeq !== null && Number.isFinite(rawClientSeq)
      ? Math.max(0, Math.floor(rawClientSeq))
      : null;

    // Ignore stale out-of-order PATCHes (e.g. delayed heartbeat/pause arriving after a newer seek/play)
    if (clientSeq !== null && clientSeq < existingSeq) {
      return NextResponse.json(
        {
          status: 'active',
          ignoredStale: true,
          serverTime: now.toISOString(),
          episodeSlug: room.episodeSlug || '',
          serverName: room.serverName || '',
          provider: room.provider || 'auto',
          playback: {
            isPlaying: Boolean(room.playback?.isPlaying),
            currentTime: sanitizePlaybackTime(room.playback?.currentTime),
            seq: existingSeq,
            updatedAt: room.playback?.updatedAt instanceof Date
              ? room.playback.updatedAt.toISOString()
              : new Date(room.playback?.updatedAt || now).toISOString(),
          },
          lastActiveAt: room.lastActiveAt instanceof Date
            ? room.lastActiveAt.toISOString()
            : now.toISOString(),
        },
        { status: 200, headers: NO_STORE }
      );
    }

    // Cap client seq jump to prevent MAX_SAFE_INTEGER lockout while preserving client-monotonic seq
    const boundedClientSeq = clientSeq !== null ? Math.min(clientSeq, existingSeq + 100) : null;
    const nextSeq = boundedClientSeq !== null ? Math.max(existingSeq + 1, boundedClientSeq) : existingSeq + 1;
    const nextIsPlaying = typeof body?.isPlaying === 'boolean'
      ? body.isPlaying
      : Boolean(room.playback?.isPlaying);
    const nextCurrentTime = body?.currentTime !== undefined
      ? sanitizePlaybackTime(body.currentTime)
      : sanitizePlaybackTime(room.playback?.currentTime);

    const rawCountdownSec = body?.countdownSec !== undefined ? Number(body.countdownSec) : null;
    let nextCountdownAt = room.playback?.countdownAt || null;
    let playbackUpdatedAt = now;

    if (rawCountdownSec !== null && Number.isFinite(rawCountdownSec)) {
      if (rawCountdownSec > 0) {
        const countdownMs = Math.min(8000, Math.max(1500, Math.round(rawCountdownSec * 1000)));
        nextCountdownAt = new Date(now.getTime() + countdownMs);
        playbackUpdatedAt = nextCountdownAt;
      } else {
        nextCountdownAt = null;
      }
    } else {
      nextCountdownAt = null;
    }

    const nextPlayback = {
      isPlaying: nextIsPlaying,
      currentTime: nextCurrentTime,
      seq: nextSeq,
      countdownAt: nextCountdownAt,
      updatedAt: playbackUpdatedAt,
    };

    const updateFields = {
      playback: nextPlayback,
      lastActiveAt: now,
    };

    let nextEpisodeSlug = room.episodeSlug || '';
    if (typeof body?.episodeSlug === 'string') {
      const cleanedEpisode = sanitizeText(body.episodeSlug, 120);
      if (cleanedEpisode) {
        updateFields.episodeSlug = cleanedEpisode;
        nextEpisodeSlug = cleanedEpisode;
      }
    }

    let nextServerName = room.serverName || '';
    if (typeof body?.serverName === 'string') {
      const cleanedServer = sanitizeText(body.serverName, 120);
      updateFields.serverName = cleanedServer;
      nextServerName = cleanedServer;
    }

    let nextProvider = room.provider || 'auto';
    if (typeof body?.provider === 'string' && ['nguonc', 'kkphim', 'auto'].includes(body.provider)) {
      updateFields.provider = body.provider;
      nextProvider = body.provider;
    }

    await rooms.updateOne(
      {
        roomCode,
        $or: [
          { 'playback.seq': { $lt: nextSeq } },
          { 'playback.seq': { $exists: false } },
        ],
      },
      { $set: updateFields }
    );

    return NextResponse.json(
      {
        status: 'active',
        serverTime: now.toISOString(),
        episodeSlug: nextEpisodeSlug,
        serverName: nextServerName,
        provider: nextProvider,
        playback: {
          isPlaying: nextPlayback.isPlaying,
          currentTime: nextPlayback.currentTime,
          seq: nextPlayback.seq,
          countdownAt: nextPlayback.countdownAt ? nextPlayback.countdownAt.toISOString() : null,
          updatedAt: nextPlayback.updatedAt.toISOString(),
        },
        lastActiveAt: now.toISOString(),
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(req, { params }) {
  try {
    const user = await requireUserSession(req);
    const rate = checkMemoryRateLimit({
      key: `watch-party:delete:${user.id}`,
      limit: 10,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }
    const { code: rawCode } = await params;
    const roomCode = normalizeRoomCode(rawCode);
    if (!roomCode) {
      return NextResponse.json({ error: 'Mã phòng không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const db = await getDb();
    const rooms = db.collection(WATCH_ROOMS_COLLECTION);
    const room = await rooms.findOne({ roomCode });
    if (!room) {
      return NextResponse.json(
        { status: 'closed', error: 'Phòng không tồn tại hoặc đã kết thúc' },
        { status: 404, headers: NO_STORE }
      );
    }

    if (!isRoomHost(room, user)) {
      return NextResponse.json(
        { error: 'Chỉ chủ phòng mới có quyền đóng phòng' },
        { status: 403, headers: NO_STORE }
      );
    }

    const [, deletedMessages] = await Promise.all([
      rooms.deleteOne({ roomCode }),
      db.collection(WATCH_ROOM_MESSAGES_COLLECTION).deleteMany({ roomCode }),
    ]);

    return NextResponse.json(
      {
        status: 'closed',
        deleted: true,
        roomCode,
        deletedMessagesCount: deletedMessages.deletedCount || 0,
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}
