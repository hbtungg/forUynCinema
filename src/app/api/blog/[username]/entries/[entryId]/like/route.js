import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkMemoryRateLimit } from '@/lib/rateLimit';
import {
  BLOG_ENTRY_LIKES_COLLECTION,
  resolveBlogTarget,
} from '@/lib/blogServer';

export const maxDuration = 10;
const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(request, context) {
  try {
    const user = await requireUserSession(request);
    const rate = checkMemoryRateLimit({
      key: `blog-entry-like:${user.email}`,
      limit: 40,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác quá nhanh, vui lòng đợi vài giây.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const params = await context.params;
    const entryId = params?.entryId;
    if (!entryId || !ObjectId.isValid(entryId)) {
      return NextResponse.json({ error: 'Mã bài viết không hợp lệ.' }, { status: 400, headers: NO_STORE });
    }

    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);
    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404, headers: NO_STORE });
    }

    const entryObjectId = new ObjectId(entryId);
    const entryExists = await db.collection('blog_entries').findOne(
      { _id: entryObjectId, userEmail: target.userEmail },
      { projection: { _id: 1 } }
    );
    if (!entryExists) {
      return NextResponse.json({ error: 'Không tìm thấy bài viết.' }, { status: 404, headers: NO_STORE });
    }

    const likesCol = db.collection(BLOG_ENTRY_LIKES_COLLECTION);
    const deleteRes = await likesCol.deleteOne({
      entryId: entryObjectId,
      userEmail: user.email,
    });

    let liked = false;
    if (deleteRes.deletedCount === 0) {
      try {
        await likesCol.insertOne({
          entryId: entryObjectId,
          blogOwnerEmail: target.userEmail,
          userId: user.id,
          userEmail: user.email,
          createdAt: new Date(),
        });
        liked = true;
      } catch (err) {
        // Concurrent double-click race on unique index -> treat as already liked
        if (err?.code === 11000) {
          liked = true;
        } else {
          throw err;
        }
      }
    }

    const likeCount = await likesCol.countDocuments({ entryId: entryObjectId });
    return NextResponse.json({ liked, likeCount }, { headers: NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
