import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserEmail } from '@/lib/userApi';
import { checkMemoryRateLimit } from '@/lib/rateLimit';
import { getVietnamDateKey } from '@/lib/gamification';
import { recordDailyVisitStreak } from '@/lib/gamificationServer';
import { getSiteSettings } from '@/lib/siteSettings';

export const maxDuration = 10;

const PRIVATE_NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(request) {
  try {
    const email = await requireUserEmail(request);
    const rate = checkMemoryRateLimit({
      key: `notifications:get:${email}`,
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
    const todayKey = getVietnamDateKey();

    const [items, userDoc, siteSettings] = await Promise.all([
      db
        .collection('user_notifications')
        .find({ userEmail: email })
        .sort({ createdAt: -1 })
        .limit(15)
        .toArray(),
      db.collection('users').findOne(
        { email },
        {
          projection: {
            avatarUrl: 1,
            'gamification.noelGiftLastDate': 1,
            'gamification.tetGiftLastDate': 1,
            'gamification.equippedFrameId': 1,
            'gamification.lastWatchDate': 1,
          },
        }
      ),
      getSiteSettings().catch(() => ({ noelEventEnabled: false, tetEventEnabled: false })),
    ]);

    let streakResult = { streakUpdated: false, newlyUnlocked: [] };
    if (userDoc && userDoc?.gamification?.lastWatchDate !== todayKey) {
      streakResult = await recordDailyVisitStreak(db, email).catch((err) => {
        console.error('[notifications] visit streak error:', err);
        return { streakUpdated: false, newlyUnlocked: [] };
      });
    }

    const notifications = items.map((doc) => ({
      id: doc._id.toString(),
      type: doc.type || 'info',
      titleId: doc.titleId || null,
      titleLabel: doc.titleLabel || null,
      frameId: doc.frameId || null,
      frameLabel: doc.frameLabel || null,
      message: doc.message || '',
      grantedBy: doc.grantedBy && !String(doc.grantedBy).includes('@') ? doc.grantedBy : 'Admin',
      read: Boolean(doc.read),
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    }));

    const unreadCount = notifications.filter((n) => !n.read).length;
    const noelGiftClaimedToday = userDoc?.gamification?.noelGiftLastDate === todayKey;
    const tetGiftClaimedToday = userDoc?.gamification?.tetGiftLastDate === todayKey;

    return NextResponse.json(
      {
        notifications,
        unreadCount,
        noelEventEnabled: Boolean(siteSettings?.noelEventEnabled),
        noelGiftClaimedToday,
        tetEventEnabled: Boolean(siteSettings?.tetEventEnabled),
        tetGiftClaimedToday,
        userAvatar: {
          avatarUrl: userDoc?.avatarUrl || null,
          equippedFrameId: userDoc?.gamification?.equippedFrameId || null,
        },
        streakUpdated: Boolean(streakResult?.streakUpdated),
        newlyUnlocked: streakResult?.newlyUnlocked || [],
      },
      { headers: PRIVATE_NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request) {
  try {
    const email = await requireUserEmail(request);
    const rate = checkMemoryRateLimit({
      key: `notifications:patch:${email}`,
      limit: 15,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
        { status: 429, headers: { ...PRIVATE_NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }
    const db = await getDb();
    await db
      .collection('user_notifications')
      .updateMany({ userEmail: email, read: { $ne: true } }, { $set: { read: true } });

    return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request) {
  try {
    const email = await requireUserEmail(request);
    const rate = checkMemoryRateLimit({
      key: `notifications:delete:${email}`,
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
        { status: 429, headers: { ...PRIVATE_NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const { searchParams } = new URL(request.url);
    const body = await request.json().catch(() => null);
    const id = (typeof body?.id === 'string' ? body.id : searchParams.get('id') || '').trim();
    const deleteAll = body?.all === true || searchParams.get('all') === '1';

    const db = await getDb();
    const col = db.collection('user_notifications');

    if (deleteAll) {
      const result = await col.deleteMany({ userEmail: email });
      return NextResponse.json(
        { success: true, deletedCount: result.deletedCount || 0 },
        { headers: PRIVATE_NO_STORE }
      );
    }

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'Mã thông báo không hợp lệ.' },
        { status: 400, headers: PRIVATE_NO_STORE }
      );
    }

    const result = await col.deleteOne({ _id: new ObjectId(id), userEmail: email });
    return NextResponse.json(
      { success: true, deletedCount: result.deletedCount || 0 },
      { headers: PRIVATE_NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}
