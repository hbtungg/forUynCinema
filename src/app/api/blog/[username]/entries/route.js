import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkMemoryRateLimit } from '@/lib/rateLimit';
import { BLOG_CATEGORY_MAP, BLOG_LIMITS, BLOG_MOOD_MAP } from '@/lib/blog';
import { ensureUniqueBlogSlug, resolveBlogTarget, serializeBlogEntry } from '@/lib/blogServer';

export const maxDuration = 10;

export async function POST(request, context) {
  try {
    const user = await requireUserSession(request);
    const rate = checkMemoryRateLimit({
      key: `blog-entry-create:${user.email}`,
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Bạn đăng bài hơi nhanh, vui lòng đợi vài phút rồi thử lại.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const params = await context.params;
    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);

    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404 });
    }
    if (target.userEmail !== user.email) {
      return NextResponse.json({ error: 'Chỉ chủ blog mới có quyền viết bài.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Dữ liệu bài viết không hợp lệ.' }, { status: 400 });
    }

    const title = typeof body.title === 'string' ? body.title.trim().slice(0, BLOG_LIMITS.entryTitle) : '';
    const content =
      typeof body.content === 'string'
        ? body.content.replace(/\r\n/g, '\n').trim().slice(0, BLOG_LIMITS.entryContent)
        : '';
    const mood = typeof body.mood === 'string' && BLOG_MOOD_MAP[body.mood] ? body.mood : 'thoughtful';
    const category =
      typeof body.category === 'string' && BLOG_CATEGORY_MAP[body.category] ? body.category : 'nhat-ky';

    if (title.length < 1) {
      return NextResponse.json({ error: 'Vui lòng nhập tiêu đề cho entry.' }, { status: 400 });
    }
    if (content.length < 1) {
      return NextResponse.json({ error: 'Vui lòng nhập nội dung cho entry.' }, { status: 400 });
    }

    const now = new Date();
    // Ensure user_blogs exists once owner writes their first entry
    if (!target.blogDoc) {
      const slug = await ensureUniqueBlogSlug(db, target.userDoc.name || user.name, user.email);
      await db.collection('user_blogs').updateOne(
        { userEmail: user.email },
        {
          $setOnInsert: {
            userEmail: user.email,
            slug,
            visitCount: 0,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true }
      );
    }

    const entryDoc = {
      userEmail: user.email,
      title,
      content,
      mood,
      category,
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection('blog_entries').insertOne(entryDoc);

    return NextResponse.json(
      { entry: serializeBlogEntry({ ...entryDoc, _id: result.insertedId }) },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return apiError(error);
  }
}
