import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { recordAdminAuditLog, requireAdmin } from '@/lib/adminApi';
import { grantOrRevokeLimitedTitle } from '@/lib/gamificationServer';

export const maxDuration = 10;

export async function POST(request) {
  try {
    const { email: adminEmail } = await requireAdmin(request);
    const body = await request.json().catch(() => null);
    const { userId, titleId, action = 'grant', autoEquip = true, message = '' } = body || {};

    if (typeof userId !== 'string' || !ObjectId.isValid(userId)) {
      return NextResponse.json({ error: 'User ID không hợp lệ' }, { status: 400 });
    }
    if (typeof titleId !== 'string' || !titleId) {
      return NextResponse.json({ error: 'Thiếu mã danh hiệu Limited' }, { status: 400 });
    }
    if (action !== 'grant' && action !== 'revoke') {
      return NextResponse.json({ error: 'Hành động không hợp lệ' }, { status: 400 });
    }

    const db = await getDb();
    const targetUser = await db.collection('users').findOne(
      { _id: new ObjectId(userId) },
      { projection: { email: 1, name: 1 } }
    );
    if (!targetUser?.email) {
      return NextResponse.json({ error: 'Không tìm thấy thành viên' }, { status: 404 });
    }

    const result = await grantOrRevokeLimitedTitle(db, {
      userEmail: targetUser.email,
      titleId,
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
      action: `admin.user.title_${action}`,
      targetId: userId,
      targetEmail: targetUser.email,
      metadata: { titleId, autoEquip: Boolean(autoEquip) },
      req: request,
    });

    return NextResponse.json(
      {
        success: true,
        grantedTitleIds: result.grantedTitleIds,
        equippedTitleId: result.equippedTitleId,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/admin/users/titles] POST error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật danh hiệu Limited' }, { status: 500 });
  }
}
