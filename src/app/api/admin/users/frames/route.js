import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { recordAdminAuditLog, requireAdmin } from '@/lib/adminApi';
import { grantOrRevokeLimitedFrame } from '@/lib/gamificationServer';

export const maxDuration = 10;

export async function POST(request) {
  try {
    const { email: adminEmail } = await requireAdmin(request);
    const body = await request.json().catch(() => null);
    const { userId, frameId, action = 'grant', autoEquip = true, message = '' } = body || {};

    if (typeof userId !== 'string' || !ObjectId.isValid(userId)) {
      return NextResponse.json({ error: 'User ID không hợp lệ' }, { status: 400 });
    }
    if (typeof frameId !== 'string' || !frameId) {
      return NextResponse.json({ error: 'Thiếu mã khung avatar Limited' }, { status: 400 });
    }
    if (action !== 'grant' && action !== 'revoke') {
      return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 });
    }

    const db = await getDb();
    const targetUser = await db.collection('users').findOne(
      { _id: new ObjectId(userId) },
      { projection: { email: 1 } }
    );
    if (!targetUser?.email) {
      return NextResponse.json({ error: 'Không tìm thấy thành viên' }, { status: 404 });
    }

    const result = await grantOrRevokeLimitedFrame(db, {
      userEmail: targetUser.email,
      frameId,
      action,
      autoEquip: Boolean(autoEquip),
      message,
      grantedBy: adminEmail,
    });

    if (result?.error) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    }

    await recordAdminAuditLog(db, {
      actorEmail: adminEmail,
      action: `admin.user.frame_${action}`,
      targetId: userId,
      targetEmail: targetUser.email,
      metadata: { frameId, autoEquip: Boolean(autoEquip) },
      req: request,
    });

    return NextResponse.json(
      {
        success: true,
        grantedFrameIds: result.grantedFrameIds,
        equippedFrameId: result.equippedFrameId,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/admin/users/frames] POST error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật khung avatar Limited' }, { status: 500 });
  }
}
