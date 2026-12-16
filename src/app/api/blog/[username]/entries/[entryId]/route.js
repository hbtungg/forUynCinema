import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { isBootstrapAdminEmail } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkMemoryRateLimit } from '@/lib/rateLimit';
import { BLOG_CATEGORY_MAP, BLOG_LIMITS, BLOG_MOOD_MAP } from '@/lib/blog';
import {
  BLOG_ENTRY_COMMENTS_COLLECTION,
  BLOG_ENTRY_LIKES_COLLECTION,
  getEntriesSocialMeta,
  resolveBlogTarget,
  serializeBlogEntry,
} from '@/lib/blogServer';

export const maxDuration = 10;

export async function PATCH(request, context) {
  try {
    const user = await requireUserSession(request);
    const rate = checkMemoryRateLimit({
      key: `blog-entry-edit:${user.email}`,
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác hơi nhanh, vui lòng đợi một chút.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const params = await context.params;
    const entryId = params?.entryId;
    if (!entryId || !ObjectId.isValid(entryId)) {
      return NextResponse.json({ error: 'Mã bài viết không hợp lệ.' }, { status: 400 });
    }

    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);
    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404 });
    }
    if (target.userEmail !== user.email) {
      return NextResponse.json({ error: 'Bạn không có quyền sửa bài viết này.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Dữ liệu cập nhật không hợp lệ.' }, { status: 400 });
    }

    const updates = { updatedAt: new Date() };
    if (typeof body.title === 'string') {
      const title = body.title.trim().slice(0, BLOG_LIMITS.entryTitle);
      if (!title) {
        return NextResponse.json({ error: 'Tiêu đề bài viết không được để trống.' }, { status: 400 });
      }
      updates.title = title;
    }
    if (typeof body.content === 'string') {
      const content = body.content.replace(/\r\n/g, '\n').trim().slice(0, BLOG_LIMITS.entryContent);
      if (!content) {
        return NextResponse.json({ error: 'Nội dung bài viết không được để trống.' }, { status: 400 });
      }
      updates.content = content;
    }
    if (typeof body.mood === 'string' && BLOG_MOOD_MAP[body.mood]) {
      updates.mood = body.mood;
    }
    if (typeof body.category === 'string' && BLOG_CATEGORY_MAP[body.category]) {
      updates.category = body.category;
    }

    const updated = await db.collection('blog_entries').findOneAndUpdate(
      { _id: new ObjectId(entryId), userEmail: user.email },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy bài viết.' }, { status: 404 });
    }

    const viewerIsAdmin = Boolean(user.role === 'admin' || isBootstrapAdminEmail(user.email));
    const socialMetaMap = await getEntriesSocialMeta(db, [updated._id], {
      viewerEmail: user.email,
      blogOwnerEmail: target.userEmail,
      viewerIsAdmin,
    });

    return NextResponse.json(
      { entry: serializeBlogEntry(updated, socialMetaMap.get(updated._id.toString())) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request, context) {
  try {
    const user = await requireUserSession(request);
    const rate = checkMemoryRateLimit({
      key: `blog-entry-del:${user.email}`,
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác hơi nhanh, vui lòng đợi một chút.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const params = await context.params;
    const entryId = params?.entryId;
    if (!entryId || !ObjectId.isValid(entryId)) {
      return NextResponse.json({ error: 'Mã bài viết không hợp lệ.' }, { status: 400 });
    }

    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);
    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404 });
    }
    if (target.userEmail !== user.email) {
      return NextResponse.json({ error: 'Bạn không có quyền xóa bài viết này.' }, { status: 403 });
    }

    const entryObjectId = new ObjectId(entryId);
    const result = await db.collection('blog_entries').deleteOne({
      _id: entryObjectId,
      userEmail: user.email,
    });

    if (!result.deletedCount) {
      return NextResponse.json({ error: 'Không tìm thấy bài viết.' }, { status: 404 });
    }

    await Promise.all([
      db.collection(BLOG_ENTRY_LIKES_COLLECTION).deleteMany({ entryId: entryObjectId }),
      db.collection(BLOG_ENTRY_COMMENTS_COLLECTION).deleteMany({ entryId: entryObjectId }),
    ]);

    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}
