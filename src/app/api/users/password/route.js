import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkDbRateLimit, readJsonWithLimit } from '@/lib/rateLimit';

export const maxDuration = 10;

const NO_STORE = { 'Cache-Control': 'no-store' };
const PASSWORD_RATE_LIMIT = 8;
const PASSWORD_RATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request) {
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

    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới' },
        { status: 400, headers: NO_STORE }
      );
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      return NextResponse.json(
        { error: 'Mật khẩu mới phải từ 6 đến 128 ký tự' },
        { status: 400, headers: NO_STORE }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'Mật khẩu mới không được trùng với mật khẩu hiện tại' },
        { status: 400, headers: NO_STORE }
      );
    }

    const db = await getDb();
    try {
      const rate = await checkDbRateLimit(db, {
        key: `password-change:${email}`,
        limit: PASSWORD_RATE_LIMIT,
        windowMs: PASSWORD_RATE_WINDOW_MS,
      });
      if (!rate.allowed) {
        return NextResponse.json(
          { error: 'Bạn thao tác quá nhiều lần, vui lòng thử lại sau ít phút.' },
          {
            status: 429,
            headers: {
              ...NO_STORE,
              'Retry-After': String(rate.retryAfterSec),
            },
          }
        );
      }
    } catch {
      // Fail open on transient rate-limit DB errors
    }

    const dbUser = await db.collection('users').findOne(
      { email },
      { projection: { password: 1 } }
    );

    if (!dbUser || typeof dbUser.password !== 'string') {
      return NextResponse.json(
        { error: 'Tài khoản này không hỗ trợ đổi mật khẩu' },
        { status: 400, headers: NO_STORE }
      );
    }

    const matched = await bcrypt.compare(currentPassword, dbUser.password);
    if (!matched) {
      return NextResponse.json(
        { error: 'Mật khẩu hiện tại không chính xác' },
        { status: 400, headers: NO_STORE }
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.collection('users').updateOne(
      { email },
      { $set: { password: hashedPassword, passwordUpdatedAt: new Date() } }
    );

    return NextResponse.json(
      { success: true, message: 'Đổi mật khẩu thành công!' },
      { headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}
