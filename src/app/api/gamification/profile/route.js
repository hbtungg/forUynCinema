import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserEmail } from '@/lib/userApi';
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
