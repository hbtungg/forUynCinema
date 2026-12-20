import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserEmail } from '@/lib/userApi';
import { checkMemoryRateLimit, readJsonWithLimit } from '@/lib/rateLimit';
import {
  getUserGamificationProfile,
  updateUserGamificationSettings,
} from '@/lib/gamificationServer';

export const maxDuration = 10;

const PRIVATE_NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(req) {
  try {
    const email = await requireUserEmail(req);
    const rate = checkMemoryRateLimit({
      key: `gamification:profile:get:${email}`,
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Quá nhiều yêu cầu, vui lòng thử lại sau.' },
        { status: 429, headers: { ...PRIVATE_NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }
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
    const parsed = await readJsonWithLimit(req, 8 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên quá lớn' }, { status: 413, headers: PRIVATE_NO_STORE });
    }
    if (parsed.invalid) {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400, headers: PRIVATE_NO_STORE });
    }
    const body = parsed.data;

    const db = await getDb();
    const result = await updateUserGamificationSettings(db, email, {
      equippedTitleId: body?.equippedTitleId,
      equippedFrameId: body?.equippedFrameId,
      equippedNameColorId: body?.equippedNameColorId,
      equippedCardThemeId: body?.equippedCardThemeId,
      profileBio: body?.profileBio,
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
