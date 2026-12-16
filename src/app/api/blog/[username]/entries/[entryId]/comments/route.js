import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getServerSession } from 'next-auth';
import { authOptions, isBootstrapAdminEmail } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkMemoryRateLimit, getClientIp, readJsonWithLimit } from '@/lib/rateLimit';
import { BLOG_COMMENT_PAGE_SIZE, BLOG_LIMITS, sanitizeBlogComment } from '@/lib/blog';
import {
  BLOG_ENTRY_COMMENTS_COLLECTION,
  hydrateBlogComments,
  resolveBlogTarget,
} from '@/lib/blogServer';

export const maxDuration = 10;
const NO_STORE = { 'Cache-Control': 'no-store' };
const COMMENT_COOLDOWN_MS = 3000;

export async function GET(request, context) {
  try {
    const rate = checkMemoryRateLimit({
      key: `blog-comments-get:${getClientIp(request)}`,
      limit: 90,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Quá nhiều yêu cầu, vui lòng thử lại sau.' },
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

    const { searchParams } = new URL(request.url);
    const rawLimit = Number.parseInt(searchParams.get('limit') || String(BLOG_COMMENT_PAGE_SIZE), 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 20) : BLOG_COMMENT_PAGE_SIZE;
    const beforeParam = searchParams.get('before');

    const query = { entryId: entryObjectId };
    if (beforeParam) {
      const beforeDate = new Date(beforeParam);
      if (!Number.isNaN(beforeDate.getTime())) {
        query.createdAt = { $lt: beforeDate };
      }
    }

    const commentsCol = db.collection(BLOG_ENTRY_COMMENTS_COLLECTION);
    const [session, totalCount, rawDocs] = await Promise.all([
      getServerSession(authOptions),
      commentsCol.countDocuments({ entryId: entryObjectId }),
      commentsCol
        .find(query)
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1)
        .toArray(),
    ]);

    const hasMore = rawDocs.length > limit;
    const pageDocs = hasMore ? rawDocs.slice(0, limit) : rawDocs;
    const viewerEmail = session?.user?.email ? session.user.email.trim().toLowerCase() : '';
    const viewerIsAdmin = Boolean(
      session?.user?.role === 'admin' || (viewerEmail && isBootstrapAdminEmail(viewerEmail))
    );

    const comments = await hydrateBlogComments(db, pageDocs, {
      viewerEmail,
      blogOwnerEmail: target.userEmail,
      viewerIsAdmin,
    });

    const lastItem = pageDocs[pageDocs.length - 1];
    const nextCursor =
      hasMore && lastItem?.createdAt ? new Date(lastItem.createdAt).toISOString() : null;

    return NextResponse.json(
      {
        comments,
        totalCount,
        hasMore,
        nextCursor,
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request, context) {
  try {
    const user = await requireUserSession(request);
    const rate = checkMemoryRateLimit({
      key: `blog-comment-post:${user.email}`,
      limit: 20,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn bình luận hơi nhanh, vui lòng đợi một chút.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const params = await context.params;
    const entryId = params?.entryId;
    if (!entryId || !ObjectId.isValid(entryId)) {
      return NextResponse.json({ error: 'Mã bài viết không hợp lệ.' }, { status: 400, headers: NO_STORE });
    }

    const parsed = await readJsonWithLimit(request, 8 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên quá lớn.' }, { status: 413, headers: NO_STORE });
    }
    if (parsed.invalid || !parsed.data || typeof parsed.data !== 'object') {
      return NextResponse.json({ error: 'Dữ liệu bình luận không hợp lệ.' }, { status: 400, headers: NO_STORE });
    }

    const rawContent = typeof parsed.data.content === 'string' ? parsed.data.content : '';
    if (rawContent.trim().length > BLOG_LIMITS.commentContent) {
      return NextResponse.json(
        { error: `Bình luận tối đa ${BLOG_LIMITS.commentContent} ký tự.` },
        { status: 400, headers: NO_STORE }
      );
    }

    const content = sanitizeBlogComment(rawContent);
    if (!content) {
      return NextResponse.json(
        { error: 'Nội dung bình luận không được để trống.' },
        { status: 400, headers: NO_STORE }
      );
    }

    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);
    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404, headers: NO_STORE });
    }

    const entryObjectId = new ObjectId(entryId);
    const commentsCol = db.collection(BLOG_ENTRY_COMMENTS_COLLECTION);
    const [entryExists, latestComment] = await Promise.all([
      db.collection('blog_entries').findOne(
        { _id: entryObjectId, userEmail: target.userEmail },
        { projection: { _id: 1 } }
      ),
      commentsCol.findOne(
        { userEmail: user.email },
        { sort: { createdAt: -1 }, projection: { createdAt: 1 } }
      ),
    ]);

    if (!entryExists) {
      return NextResponse.json({ error: 'Không tìm thấy bài viết.' }, { status: 404, headers: NO_STORE });
    }

    const now = new Date();
    if (
      latestComment?.createdAt &&
      now.getTime() - new Date(latestComment.createdAt).getTime() < COMMENT_COOLDOWN_MS
    ) {
      return NextResponse.json(
        { error: 'Bạn bình luận hơi nhanh, chờ vài giây nhé!' },
        { status: 429, headers: NO_STORE }
      );
    }

    const doc = {
      entryId: entryObjectId,
      blogOwnerEmail: target.userEmail,
      userId: user.id,
      userEmail: user.email,
      userName: user.name || 'Thành viên',
      content,
      createdAt: now,
    };

    const insertRes = await commentsCol.insertOne(doc);
    const viewerIsAdmin = Boolean(user.role === 'admin' || isBootstrapAdminEmail(user.email));
    const [hydratedList, commentCount] = await Promise.all([
      hydrateBlogComments(db, [{ ...doc, _id: insertRes.insertedId }], {
        viewerEmail: user.email,
        blogOwnerEmail: target.userEmail,
        viewerIsAdmin,
      }),
      commentsCol.countDocuments({ entryId: entryObjectId }),
    ]);

    return NextResponse.json(
      {
        comment: hydratedList[0],
        commentCount,
      },
      { status: 201, headers: NO_STORE }
    );
  } catch (error) {
    return apiError(error);
  }
}
