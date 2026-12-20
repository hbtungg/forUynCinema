import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { recordAdminAuditLog, requireAdmin } from '@/lib/adminApi';
import { apiError } from '@/lib/userApi';

export const maxDuration = 10;

const COLLECTION_NAME = 'history';
const ADMIN_HISTORY_PROJECTION = {
  _id: 1,
  userEmail: 1,
  updatedAt: 1,
  'movie.name': 1,
  'movie.episode': 1,
  'movie.slug': 1,
  'movie.thumb_url': 1,
  'movie.poster_url': 1,
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ── 1. LẤY DANH SÁCH LỊCH SỬ XEM PHIM (GET) ──
export async function GET(request) {
  try {
    await requireAdmin(request);

    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const pageParam = searchParams.get('page');
    const search = (searchParams.get('search') || '').trim().slice(0, 80);
    const userEmail = (searchParams.get('userEmail') || '').trim().toLowerCase().slice(0, 254);

    const query = {};
    if (userEmail) {
      query.userEmail = userEmail;
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ 'movie.name': regex }, { userEmail: regex }];
    }

    const hasFilter = Object.keys(query).length > 0;

    if (pageParam) {
      const page = Math.max(1, Math.min(10000, parseInt(pageParam, 10) || 1));
      const limit = Math.max(1, Math.min(50, parseInt(searchParams.get('limit') || '10', 10) || 10));

      const [totalAll, filteredTotal, data] = await Promise.all([
        db.collection(COLLECTION_NAME).estimatedDocumentCount(),
        hasFilter ? db.collection(COLLECTION_NAME).countDocuments(query) : Promise.resolve(null),
        db.collection(COLLECTION_NAME)
          .find(query, { projection: ADMIN_HISTORY_PROJECTION })
          .sort({ updatedAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
      ]);
      const total = hasFilter ? filteredTotal : totalAll;

      return NextResponse.json(
        {
          success: true,
          data,
          total,
          totalAll,
          page,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
        { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    const limit = Math.max(1, Math.min(200, parseInt(searchParams.get('limit') || '100', 10) || 100));
    const [total, data] = await Promise.all([
      hasFilter
        ? db.collection(COLLECTION_NAME).countDocuments(query)
        : db.collection(COLLECTION_NAME).estimatedDocumentCount(),
      db.collection(COLLECTION_NAME)
        .find(query, { projection: ADMIN_HISTORY_PROJECTION })
        .sort({ updatedAt: -1 })
        .limit(limit)
        .toArray(),
    ]);

    return NextResponse.json(
      { success: true, data, total },
      { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    return apiError(error);
  }
}

// ── 2. XÓA MỘT DÒNG HOẶC DỌN SẠCH NHẬT KÝ XEM PHIM (DELETE) ──
export async function DELETE(request) {
  try {
    const { email: adminEmail } = await requireAdmin(request);

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const clearAll = searchParams.get('clearAll') === 'true';

    const db = await getDb();

    if (clearAll) {
      if (request.headers.get('x-confirm-action') !== 'CLEAR_ALL_HISTORY') {
        return NextResponse.json(
          { error: 'Thiếu header xác nhận cho thao tác dọn sạch toàn bộ nhật ký' },
          { status: 400 }
        );
      }
      const delRes = await db.collection(COLLECTION_NAME).deleteMany({});
      await recordAdminAuditLog(db, {
        actorEmail: adminEmail,
        action: 'admin.history.clear_all',
        metadata: { deletedCount: delRes?.deletedCount || 0 },
        req: request,
      });
      return NextResponse.json({ success: true, message: 'Đã dọn sạch toàn bộ nhật ký rạp phim' });
    }

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'History ID không hợp lệ' }, { status: 400 });
    }

    const result = await db.collection(COLLECTION_NAME).deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Không tìm thấy dòng nhật ký này' }, { status: 404 });
    }

    await recordAdminAuditLog(db, {
      actorEmail: adminEmail,
      action: 'admin.history.delete',
      targetId: id,
      req: request,
    });

    return NextResponse.json({ success: true, message: 'Đã xóa dòng nhật ký thành công' });
  } catch (error) {
    return apiError(error);
  }
}
