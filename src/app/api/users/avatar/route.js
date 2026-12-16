import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkDbRateLimit, isBodyTooLarge } from '@/lib/rateLimit';
import {
  deleteUserAvatarFromCloudinary,
  uploadUserAvatarToCloudinary,
} from '@/lib/cloudinary';
import {
  LEADERBOARD_BUCKETS_COLLECTION,
  getVietnamMonthKey,
  getVietnamWeekKey,
} from '@/lib/gamification';

export const maxDuration = 10;

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB max raw upload (client pre-compresses to ~15-40KB WebP)
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const AVATAR_UPLOAD_RATE_LIMIT = 5;
const AVATAR_UPLOAD_WINDOW_MS = 10 * 60 * 1000;

function detectImageMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // GIF: GIF87a or GIF89a
  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return 'image/gif';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

async function syncAvatarToLeaderboard(db, email, avatarUrl) {
  const now = new Date();
  const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
  await db.collection(LEADERBOARD_BUCKETS_COLLECTION).updateMany(
    { userEmail: email, periodKey: { $in: periods } },
    { $set: { avatarUrl: avatarUrl || null } }
  );
  globalThis._uynLeaderboardCache?.clear?.();
}

async function readFormDataWithLimit(request, maxBytes) {
  if (isBodyTooLarge(request, maxBytes)) {
    return { tooLarge: true, formData: null };
  }
  if (!request.body || typeof request.body.getReader !== 'function') {
    const formData = await request.formData().catch(() => null);
    return { tooLarge: false, formData };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return { tooLarge: true, formData: null };
      }
      chunks.push(value);
    }
  }

  const rawBuffer = Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength)));
  const contentType = request.headers.get('content-type') || '';
  const formData = await new Response(rawBuffer, {
    headers: { 'content-type': contentType },
  })
    .formData()
    .catch(() => null);
  return { tooLarge: false, formData };
}

export async function POST(request) {
  try {
    const user = await requireUserSession(request);
    const email = user.email.trim().toLowerCase();

    const maxRequestBytes = MAX_UPLOAD_BYTES + 64 * 1024;
    if (isBodyTooLarge(request, maxRequestBytes)) {
      return NextResponse.json(
        { error: 'Ảnh tối đa 2MB. Vui lòng chọn ảnh nhẹ hơn.' },
        { status: 413, headers: NO_STORE }
      );
    }

    const db = await getDb();
    const rate = await checkDbRateLimit(db, {
      key: `avatar:upload:${email}`,
      limit: AVATAR_UPLOAD_RATE_LIMIT,
      windowMs: AVATAR_UPLOAD_WINDOW_MS,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn đổi ảnh đại diện quá nhanh. Vui lòng thử lại sau ít phút.' },
        {
          status: 429,
          headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    const parsedForm = await readFormDataWithLimit(request, maxRequestBytes);
    if (parsedForm.tooLarge) {
      return NextResponse.json(
        { error: 'Ảnh tối đa 2MB. Vui lòng chọn ảnh nhẹ hơn.' },
        { status: 413, headers: NO_STORE }
      );
    }
    const formData = parsedForm.formData;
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
    const detectedMime = detectImageMime(buffer);
    if (!detectedMime || !ALLOWED_MIME.has(detectedMime)) {
      return NextResponse.json(
        { error: 'Tệp tải lên không phải ảnh JPG, PNG, WebP hoặc GIF hợp lệ' },
        { status: 400, headers: NO_STORE }
      );
    }

    const dataUri = `data:${detectedMime};base64,${buffer.toString('base64')}`;

    const { avatarUrl } = await uploadUserAvatarToCloudinary({
      dataUri,
      userId: user.id,
    });

    await Promise.all([
      db.collection('users').updateOne(
        { email },
        { $set: { avatarUrl, avatarUpdatedAt: new Date() } }
      ),
      syncAvatarToLeaderboard(db, email, avatarUrl),
    ]);

    return NextResponse.json({ success: true, avatarUrl }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/users/avatar] POST error:', error);
    return NextResponse.json(
      { error: 'Không thể tải ảnh đại diện lên. Vui lòng thử lại sau.' },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function DELETE(request) {
  try {
    const user = await requireUserSession(request);
    const email = user.email.trim().toLowerCase();

    const db = await getDb();
    const rate = await checkDbRateLimit(db, {
      key: `avatar:delete:${email}`,
      limit: AVATAR_UPLOAD_RATE_LIMIT,
      windowMs: AVATAR_UPLOAD_WINDOW_MS,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }
    await Promise.all([
      db.collection('users').updateOne(
        { email },
        { $set: { avatarUrl: null, avatarUpdatedAt: new Date() } }
      ),
      deleteUserAvatarFromCloudinary(user.id),
      syncAvatarToLeaderboard(db, email, null),
    ]);

    return NextResponse.json({ success: true, avatarUrl: null }, { headers: NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
