import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import {
  deleteUserAvatarFromCloudinary,
  uploadUserAvatarToCloudinary,
} from '@/lib/cloudinary';
import {
  LEADERBOARD_BUCKETS_COLLECTION,
  getVietnamMonthKey,
  getVietnamWeekKey,
} from '@/lib/gamification';

export const maxDuration = 15;

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB max raw upload (client pre-compresses to ~15-40KB WebP)
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

async function syncAvatarToLeaderboard(db, email, avatarUrl) {
  const now = new Date();
  const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
  await db.collection(LEADERBOARD_BUCKETS_COLLECTION).updateMany(
    { userEmail: email, periodKey: { $in: periods } },
    { $set: { avatarUrl: avatarUrl || null } }
  );
  globalThis._uynLeaderboardCache?.clear?.();
}

export async function POST(request) {
  try {
    const user = await requireUserSession(request);
    const email = user.email.trim().toLowerCase();

    const formData = await request.formData().catch(() => null);
    const file = formData?.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json({ error: 'Vui lòng chọn tệp ảnh hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: 'Chỉ hỗ trợ ảnh JPG, PNG, WebP hoặc GIF' },
        { status: 400, headers: NO_STORE }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Ảnh tối đa 2MB. Vui lòng chọn ảnh nhẹ hơn.' },
        { status: 400, headers: NO_STORE }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUri = `data:${file.type};base64,${buffer.toString('base64')}`;

    const { avatarUrl } = await uploadUserAvatarToCloudinary({
      dataUri,
      userId: user.id,
    });

    const db = await getDb();
    await db.collection('users').updateOne(
      { email },
      { $set: { avatarUrl, avatarUpdatedAt: new Date() } }
    );
    await syncAvatarToLeaderboard(db, email, avatarUrl);

    return NextResponse.json({ success: true, avatarUrl }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/users/avatar] POST error:', error);
    return NextResponse.json(
      { error: error?.message || 'Không thể tải ảnh đại diện lên' },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function DELETE(request) {
  try {
    const user = await requireUserSession(request);
    const email = user.email.trim().toLowerCase();

    const db = await getDb();
    await Promise.all([
      db.collection('users').updateOne(
        { email },
        { $set: { avatarUrl: null, avatarUpdatedAt: new Date() } }
      ),
      deleteUserAvatarFromCloudinary(user.id),
    ]);
    await syncAvatarToLeaderboard(db, email, null);

    return NextResponse.json({ success: true, avatarUrl: null }, { headers: NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
