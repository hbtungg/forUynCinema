import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserEmail } from '@/lib/userApi';
import { getVietnamDateKey } from '@/lib/gamification';
import { getSiteSettings } from '@/lib/siteSettings';

export const maxDuration = 10;

const PRIVATE_NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(request) {
  try {
    const email = await requireUserEmail(request);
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
        { projection: { avatarUrl: 1, 'gamification.noelGiftLastDate': 1, 'gamification.equippedFrameId': 1 } }
      ),
      getSiteSettings().catch(() => ({ noelEventEnabled: false })),
    ]);

    const notifications = items.map((doc) => ({
      id: doc._id.toString(),
      type: doc.type || 'info',
      titleId: doc.titleId || null,
      titleLabel: doc.titleLabel || null,
      frameId: doc.frameId || null,
      frameLabel: doc.frameLabel || null,
      message: doc.message || '',
      grantedBy: doc.grantedBy || null,
      read: Boolean(doc.read),
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    }));

    const unreadCount = notifications.filter((n) => !n.read).length;
    const noelGiftClaimedToday = userDoc?.gamification?.noelGiftLastDate === todayKey;

    return NextResponse.json(
      {
        notifications,
        unreadCount,
        noelEventEnabled: Boolean(siteSettings?.noelEventEnabled),
        noelGiftClaimedToday,
        userAvatar: {
          avatarUrl: userDoc?.avatarUrl || null,
          equippedFrameId: userDoc?.gamification?.equippedFrameId || null,
        },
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
    const db = await getDb();
    await db
      .collection('user_notifications')
      .updateMany({ userEmail: email, read: { $ne: true } }, { $set: { read: true } });

    return NextResponse.json({ success: true }, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
