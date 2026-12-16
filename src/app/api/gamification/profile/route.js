import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserEmail } from '@/lib/userApi';
import { checkMemoryRateLimit } from '@/lib/rateLimit';
import {
  getUserGamificationProfile,
  updateUserGamificationSettings,
} from '@/lib/gamificationServer';

export const maxDuration = 10;

const PRIVATE_NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(req) {
  try {
    const email = await requireUserEmail(req);
    const db = await getDb();
    const profile = await getUserGamificationProfile(db, email);
    if (!profile) {
      return NextResponse.json({ error: 'Không tìm thấy tài khoản' }, { status: 404, headers: PRIVATE_NO_STORE });
    }
    return NextResponse.json(profile, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(req) {
  try {
    const email = await requireUserEmail(req);
    const rate = checkMemoryRateLimit({
      key: `gamification:profile:${email}`,
      limit: 15,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
        { status: 429, headers: { ...PRIVATE_NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400, headers: PRIVATE_NO_STORE });
    }

    const db = await getDb();
    const result = await updateUserGamificationSettings(db, email, {
      equippedTitleId: body?.equippedTitleId,
      equippedFrameId: body?.equippedFrameId,
      hideFromLeaderboard: body?.hideFromLeaderboard,
    });

    if (result?.error) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400, headers: PRIVATE_NO_STORE });
    }

    const profile = await getUserGamificationProfile(db, email);
    return NextResponse.json(profile, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
