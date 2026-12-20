import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { isAdminSession } from '@/lib/adminApi';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkMemoryRateLimit } from '@/lib/rateLimit';
import {
  BLOG_ENTRY_COMMENTS_COLLECTION,
  resolveBlogTarget,
} from '@/lib/blogServer';

export const maxDuration = 10;
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function DELETE(request, context) {
  try {
    const user = await requireUserSession(request);
    const rate = checkMemoryRateLimit({
      key: `blog-comment-del:${user.email}`,
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác hơi nhanh, vui lòng đợi một chút.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const params = await context.params;
    const entryId = params?.entryId;
    const commentId = params?.commentId;
    if (!entryId || !ObjectId.isValid(entryId) || !commentId || !ObjectId.isValid(commentId)) {
      return NextResponse.json({ error: 'Mã bài viết hoặc bình luận không hợp lệ.' }, { status: 400, headers: NO_STORE });
    }

    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);
    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404, headers: NO_STORE });
    }

    const entryObjectId = new ObjectId(entryId);
    const commentObjectId = new ObjectId(commentId);
    const commentsCol = db.collection(BLOG_ENTRY_COMMENTS_COLLECTION);

    const existing = await commentsCol.findOne(
      { _id: commentObjectId, entryId: entryObjectId },
      { projection: { userEmail: 1, blogOwnerEmail: 1 } }
    );
    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy bình luận.' }, { status: 404, headers: NO_STORE });
    }

    const isCommentAuthor = String(existing.userEmail || '').trim().toLowerCase() === user.email;
    const isBlogOwner = target.userEmail === user.email;
    let isAdmin = false;
    if (!isCommentAuthor && !isBlogOwner) {
      isAdmin = await isAdminSession({ user: { email: user.email } });
    }

    if (!isCommentAuthor && !isBlogOwner && !isAdmin) {
      return NextResponse.json(
        { error: 'Bạn không có quyền xóa bình luận này.' },
        { status: 403, headers: NO_STORE }
      );
    }

    await commentsCol.deleteOne({ _id: commentObjectId, entryId: entryObjectId });
    const commentCount = await commentsCol.countDocuments({ entryId: entryObjectId });

    return NextResponse.json({ ok: true, commentCount }, { headers: NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
