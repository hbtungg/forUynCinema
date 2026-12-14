import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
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
} from '@/lib/watchParty';

export const maxDuration = 10;

const NO_STORE = { 'Cache-Control': 'no-store' };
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
  playback: 1,
  lastActiveAt: 1,
};
const MESSAGE_PROJECTION = {
  _id: 1,
  roomCode: 1,
  userId: 1,
  userName: 1,
  content: 1,
  createdAt: 1,
};

export async function GET(req, { params }) {
  try {
    const user = await requireUserSession(req);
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

    const [room, rawMessages] = await Promise.all([
      db.collection(WATCH_ROOMS_COLLECTION).findOne({ roomCode }, { projection: ROOM_PROJECTION }),
      messagesPromise,
    ]);

    if (!room) {
      return NextResponse.json(
        { status: 'closed', error: 'Phòng không tồn tại hoặc đã kết thúc' },
        { status: 404, headers: NO_STORE }
      );
    }

    const messageDocs = afterDate ? rawMessages : rawMessages.reverse();

    return NextResponse.json(
      {
        status: 'active',
        serverTime: new Date().toISOString(),
        room: serializeRoom(room, user),
        messages: messageDocs.map(serializeMessage),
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

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400, headers: NO_STORE });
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
        { error: 'Chỉ chủ phòng mới có quyền điều khiển phát phim' },
        { status: 403, headers: NO_STORE }
      );
    }

    const now = new Date();
    const nextIsPlaying = typeof body?.isPlaying === 'boolean'
      ? body.isPlaying
      : Boolean(room.playback?.isPlaying);
    const nextCurrentTime = body?.currentTime !== undefined
      ? sanitizePlaybackTime(body.currentTime)
      : sanitizePlaybackTime(room.playback?.currentTime);

    const nextPlayback = {
      isPlaying: nextIsPlaying,
      currentTime: nextCurrentTime,
      updatedAt: now,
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

    await rooms.updateOne({ roomCode }, { $set: updateFields });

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
          updatedAt: now.toISOString(),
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
