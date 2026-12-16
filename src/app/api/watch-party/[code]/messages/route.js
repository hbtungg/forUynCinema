import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkDbRateLimit, readJsonWithLimit } from '@/lib/rateLimit';
import { recordWatchPartyEvent } from '@/lib/gamificationServer';
import {
  WATCH_PARTY_MAX_MESSAGE_LENGTH,
  WATCH_PARTY_MESSAGE_COOLDOWN_MS,
  WATCH_ROOMS_COLLECTION,
  WATCH_ROOM_MESSAGES_COLLECTION,
  normalizeRoomCode,
  sanitizeDanmakuStyle,
  sanitizeMessageContent,
  serializeMessage,
} from '@/lib/watchParty';

export const maxDuration = 10;

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(req, { params }) {
  try {
    const user = await requireUserSession(req);
    const { code: rawCode } = await params;
    const roomCode = normalizeRoomCode(rawCode);
    if (!roomCode) {
      return NextResponse.json({ error: 'Mã phòng không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const parsed = await readJsonWithLimit(req, 16 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên quá lớn' }, { status: 413, headers: NO_STORE });
    }
    if (parsed.invalid) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400, headers: NO_STORE });
    }
    const body = parsed.data;

    const content = sanitizeMessageContent(body?.content);
    if (!content) {
      return NextResponse.json({ error: 'Nội dung bình luận không được để trống' }, { status: 400, headers: NO_STORE });
    }
    if (content.length > WATCH_PARTY_MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Bình luận tối đa ${WATCH_PARTY_MAX_MESSAGE_LENGTH} ký tự` },
        { status: 400, headers: NO_STORE }
      );
    }

    const db = await getDb();
    const [rate, cooldownRate] = await Promise.all([
      checkDbRateLimit(db, {
        key: `watch-party:msg:${user.id}`,
        limit: 10,
        windowMs: 30 * 1000,
      }),
      checkDbRateLimit(db, {
        key: `watch-party:msg-cd:${user.id}:${roomCode}`,
        limit: 1,
        windowMs: WATCH_PARTY_MESSAGE_COOLDOWN_MS,
      }),
    ]);
    const blocked = !rate.allowed ? rate : !cooldownRate.allowed ? cooldownRate : null;
    if (blocked) {
      return NextResponse.json(
        { error: 'Bạn gửi tin nhắn quá nhanh, vui lòng chờ giây lát' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(blocked.retryAfterSec) } }
      );
    }

    const rooms = db.collection(WATCH_ROOMS_COLLECTION);
    const room = await rooms.findOne({ roomCode }, { projection: { _id: 1, roomCode: 1 } });
    if (!room) {
      return NextResponse.json(
        { status: 'closed', error: 'Phòng không tồn tại hoặc đã kết thúc' },
        { status: 404, headers: NO_STORE }
      );
    }

    const messages = db.collection(WATCH_ROOM_MESSAGES_COLLECTION);
    const now = new Date();
    const recentMessage = await messages.findOne(
      { roomCode, userId: user.id },
      { sort: { createdAt: -1 }, projection: { createdAt: 1 } }
    );

    if (
      recentMessage?.createdAt &&
      now.getTime() - new Date(recentMessage.createdAt).getTime() < WATCH_PARTY_MESSAGE_COOLDOWN_MS
    ) {
      return NextResponse.json(
        { error: 'Bạn gửi quá nhanh, vui lòng chờ giây lát' },
        { status: 429, headers: NO_STORE }
      );
    }

    let gamResult = { newlyUnlocked: [], equippedTitleId: null, isAdmin: user.role === 'admin' };
    try {
      gamResult = await recordWatchPartyEvent(db, {
        userEmail: user.email,
        type: 'chat_message',
        now,
      });
    } catch (gamErr) {
      console.error('[watch-party/messages] gamification error:', gamErr);
    }

    const messageDoc = {
      roomCode,
      userId: user.id,
      userName: user.name,
      userTitleId: gamResult.equippedTitleId || null,
      userFrameId: gamResult.equippedFrameId || null,
      userNameColorId: gamResult.equippedNameColorId || null,
      userAvatarUrl: gamResult.avatarUrl || null,
      isAdmin: Boolean(gamResult.isAdmin),
      content,
      danmakuStyle: sanitizeDanmakuStyle(body?.danmakuStyle),
      createdAt: now,
    };

    const [insertResult] = await Promise.all([
      messages.insertOne(messageDoc),
      rooms.updateOne({ roomCode }, { $set: { lastActiveAt: now } }),
    ]);

    return NextResponse.json(
      {
        message: serializeMessage({
          ...messageDoc,
          _id: insertResult.insertedId,
        }),
        newlyUnlocked: gamResult.newlyUnlocked || [],
      },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}
