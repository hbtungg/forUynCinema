import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkDbRateLimit, readJsonWithLimit } from '@/lib/rateLimit';
import {
  LEADERBOARD_BUCKETS_COLLECTION,
  getVietnamMonthKey,
  getVietnamWeekKey,
} from '@/lib/gamification';

export const maxDuration = 10;

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function PATCH(request) {
  try {
    const user = await requireUserSession(request);
    const email = user.email.trim().toLowerCase();

    const parsed = await readJsonWithLimit(request, 8 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên quá lớn' }, { status: 413, headers: NO_STORE });
    }
    if (parsed.invalid) {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400, headers: NO_STORE });
    }
    const body = parsed.data;

    if (typeof body?.name !== 'string') {
      return NextResponse.json({ error: 'Vui lòng nhập tên hiển thị' }, { status: 400, headers: NO_STORE });
    }

    const name = body.name.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 40) {
      return NextResponse.json(
        { error: 'Tên hiển thị phải từ 2 đến 40 ký tự' },
        { status: 400, headers: NO_STORE }
      );
    }

    const db = await getDb();
    const rate = await checkDbRateLimit(db, {
      key: `profile:update:${email}`,
      limit: 10,
      windowMs: 5 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn đổi tên quá nhanh, vui lòng thử lại sau ít phút.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const res = await db.collection('users').updateOne(
      { email },
      { $set: { name, updatedAt: new Date() } }
    );

    if (!res.matchedCount) {
      return NextResponse.json({ error: 'Không tìm thấy tài khoản' }, { status: 404, headers: NO_STORE });
    }

    const now = new Date();
    const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
    await db.collection(LEADERBOARD_BUCKETS_COLLECTION).updateMany(
      { userEmail: email, periodKey: { $in: periods } },
      { $set: { userName: name } }
    );
    globalThis._uynLeaderboardCache?.clear?.();

    return NextResponse.json({ success: true, name }, { headers: NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
