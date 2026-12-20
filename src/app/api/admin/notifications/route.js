import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { recordAdminAuditLog, requireAdmin } from '@/lib/adminApi';
import { checkMemoryRateLimit } from '@/lib/rateLimit';

export const maxDuration = 15;

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_MESSAGE_LENGTH = 400;

export async function GET(request) {
  try {
    await requireAdmin(request);
    const db = await getDb();
    const col = db.collection('user_notifications');

    const [totalCount, broadcastCount, latestDoc] = await Promise.all([
      col.countDocuments({}),
      col.countDocuments({ type: 'admin_broadcast' }),
      col.findOne(
        { type: 'admin_broadcast' },
        {
          sort: { createdAt: -1 },
          projection: { message: 1, createdAt: 1, grantedBy: 1 },
        }
      ),
    ]);

    return NextResponse.json(
      {
        success: true,
        data: {
          totalCount,
          broadcastCount,
          latestBroadcast: latestDoc
            ? {
                message: latestDoc.message || '',
                createdAt: latestDoc.createdAt ? new Date(latestDoc.createdAt).toISOString() : null,
                grantedBy: latestDoc.grantedBy || 'Admin',
              }
            : null,
        },
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/admin/notifications] GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể tải thông tin thông báo.' },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function POST(request) {
  try {
    const { email: adminEmail } = await requireAdmin(request);
    const rate = checkMemoryRateLimit({
      key: `admin:notifications:post:${adminEmail}`,
      limit: 10,
      windowMs: 5 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Bạn gửi thông báo quá nhanh, vui lòng thử lại sau.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const body = await request.json().catch(() => null);
    const rawMessage = typeof body?.message === 'string' ? body.message : '';
    const message = rawMessage.replace(/\r\n/g, '\n').trim();
    const clearScope = body?.clearScope === 'broadcast' ? 'broadcast' : 'all';

    if (!message) {
      return NextResponse.json(
        { success: false, error: 'Vui lòng nhập nội dung thông báo.' },
        { status: 400, headers: NO_STORE }
      );
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { success: false, error: `Nội dung tối đa ${MAX_MESSAGE_LENGTH} ký tự.` },
        { status: 400, headers: NO_STORE }
      );
    }

    const db = await getDb();
    const users = await db
      .collection('users')
      .find({}, { projection: { email: 1 } })
      .toArray();

    const emailSet = new Set();
    for (const user of users) {
      const normalized = typeof user?.email === 'string' ? user.email.trim().toLowerCase() : '';
      if (normalized) emailSet.add(normalized);
    }
    const recipients = Array.from(emailSet);

    const col = db.collection('user_notifications');
    const deleteFilter = clearScope === 'broadcast' ? { type: 'admin_broadcast' } : {};
    const deleteResult = await col.deleteMany(deleteFilter);
    const deletedCount = deleteResult?.deletedCount || 0;

    const now = new Date();
    let sentCount = 0;

    if (recipients.length > 0) {
      const docs = recipients.map((userEmail) => ({
        userEmail,
        type: 'admin_broadcast',
        message,
        grantedBy: 'Admin',
        read: false,
        createdAt: now,
      }));
      const insertResult = await col.insertMany(docs, { ordered: false });
      sentCount = insertResult?.insertedCount ?? docs.length;
    }

    await recordAdminAuditLog(db, {
      actorEmail: adminEmail,
      action: 'admin.notifications.broadcast',
      metadata: { sentCount, deletedCount, clearScope, messageLength: message.length },
      req: request,
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          sentCount,
          deletedCount,
          clearScope,
          message,
          createdAt: now.toISOString(),
        },
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/admin/notifications] POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể gửi thông báo tới thành viên.' },
      { status: 500, headers: NO_STORE }
    );
  }
}
