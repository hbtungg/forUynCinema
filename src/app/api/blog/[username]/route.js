import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, isBootstrapAdminEmail } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { checkMemoryRateLimit, getClientIp } from '@/lib/rateLimit';
import {
  BLOG_CATEGORY_MAP,
  BLOG_LIMITS,
  BLOG_PAGE_SIZE,
  sanitizeSafeUrl,
  slugifyBlogUsername,
} from '@/lib/blog';
import {
  buildPublicBlogPayload,
  ensureUniqueBlogSlug,
  getEntriesSocialMeta,
  resolveBlogTarget,
  serializeBlogEntry,
} from '@/lib/blogServer';

export const maxDuration = 10;

function cleanString(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

export async function GET(request, context) {
  try {
    const rate = checkMemoryRateLimit({
      key: `blog-get:${getClientIp(request)}`,
      limit: 60,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Quá nhiều yêu cầu, vui lòng thử lại sau.' },
        { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const params = await context.params;
    const username = params?.username;
    const db = await getDb();
    const target = await resolveBlogTarget(db, username);

    if (!target) {
      return NextResponse.json(
        { error: 'Không tìm thấy trang blog này.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const session = await getServerSession(authOptions);
    const viewerEmail = session?.user?.email ? session.user.email.trim().toLowerCase() : '';

    const { searchParams } = new URL(request.url);
    const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.min(rawPage, 500) : 1;
    const rawCategory = (searchParams.get('category') || '').trim();
    const category = BLOG_CATEGORY_MAP[rawCategory] ? rawCategory : '';

    const filter = { userEmail: target.userEmail };
    if (category) filter.category = category;

    const entriesCol = db.collection('blog_entries');
    const [totalEntries, rawEntries] = await Promise.all([
      entriesCol.countDocuments(filter),
      entriesCol
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * BLOG_PAGE_SIZE)
        .limit(BLOG_PAGE_SIZE)
        .toArray(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalEntries / BLOG_PAGE_SIZE));
    const payload = buildPublicBlogPayload(target.userDoc, target.blogDoc, viewerEmail);
    const viewerIsAdmin = Boolean(
      session?.user?.role === 'admin' || (viewerEmail && isBootstrapAdminEmail(viewerEmail))
    );
    const socialMetaMap = await getEntriesSocialMeta(
      db,
      rawEntries.map((doc) => doc._id),
      {
        viewerEmail,
        blogOwnerEmail: target.userEmail,
        viewerIsAdmin,
      }
    );

    return NextResponse.json(
      {
        ...payload,
        entries: rawEntries.map((doc) =>
          serializeBlogEntry(doc, socialMetaMap.get(doc._id.toString()))
        ),
        pagination: {
          page,
          pageSize: BLOG_PAGE_SIZE,
          totalEntries,
          totalPages,
          category: category || 'all',
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request, context) {
  try {
    const user = await requireUserSession(request);
    const rate = checkMemoryRateLimit({
      key: `blog-patch:${user.email}`,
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
    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);

    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404 });
    }
    if (target.userEmail !== user.email) {
      return NextResponse.json({ error: 'Bạn không có quyền chỉnh sửa blog này.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
    }

    const now = new Date();
    const existing = target.blogDoc;
    const setFields = { updatedAt: now };

    if (typeof body.blogTitle === 'string') {
      const title = cleanString(body.blogTitle, BLOG_LIMITS.blogTitle);
      setFields.blogTitle = title || `Góc nhỏ của ${target.userDoc.name || user.name}`;
    }
    if (typeof body.blogSubtitle === 'string') {
      setFields.blogSubtitle = cleanString(body.blogSubtitle, BLOG_LIMITS.blogSubtitle);
    }
    if (typeof body.bio === 'string') {
      setFields.bio = cleanString(body.bio, BLOG_LIMITS.bio);
    }
    if (typeof body.motto === 'string') {
      setFields.motto = cleanString(body.motto, BLOG_LIMITS.motto);
    }
    if (typeof body.hobbies === 'string') {
      setFields.hobbies = cleanString(body.hobbies, BLOG_LIMITS.hobbies);
    }

    if (body.blast !== undefined) {
      const blastText =
        typeof body.blast === 'string'
          ? cleanString(body.blast, BLOG_LIMITS.blast)
          : cleanString(body.blast?.text || '', BLOG_LIMITS.blast);
      setFields.blast = {
        text: blastText,
        updatedAt: blastText ? now : null,
      };
    }

    if (body.music && typeof body.music === 'object') {
      const rawMusicUrl = typeof body.music.url === 'string' ? body.music.url.trim() : '';
      const safeMusicUrl = rawMusicUrl ? sanitizeSafeUrl(rawMusicUrl) : '';
      if (rawMusicUrl && !safeMusicUrl) {
        return NextResponse.json(
          { error: 'Link nhạc không hợp lệ. Vui lòng dùng đường dẫn http:// hoặc https://.' },
          { status: 400 }
        );
      }
      setFields.music = {
        title: cleanString(body.music.title || '', BLOG_LIMITS.musicTitle),
        url: safeMusicUrl,
      };
    }

    // Optional custom slug update
    if (typeof body.slug === 'string' && body.slug.trim()) {
      const nextSlug = slugifyBlogUsername(body.slug);
      if (nextSlug.length < BLOG_LIMITS.slugMin) {
        return NextResponse.json(
          { error: `Đường dẫn blog phải có ít nhất ${BLOG_LIMITS.slugMin} ký tự chữ/số.` },
          { status: 400 }
        );
      }
      const conflict = await db.collection('user_blogs').findOne(
        { slug: nextSlug, userEmail: { $ne: user.email } },
        { projection: { _id: 1 } }
      );
      if (conflict) {
        return NextResponse.json({ error: 'Đường dẫn blog này đã có người sử dụng.' }, { status: 409 });
      }
      setFields.slug = nextSlug;
    }

    const defaultSlug =
      existing?.slug || (await ensureUniqueBlogSlug(db, target.userDoc.name || user.name, user.email));

    const setOnInsert = {
      userEmail: user.email,
      visitCount: 0,
      createdAt: now,
    };
    if (!setFields.slug) {
      setOnInsert.slug = defaultSlug;
    }

    const updatedDoc = await db.collection('user_blogs').findOneAndUpdate(
      { userEmail: user.email },
      {
        $set: setFields,
        $setOnInsert: setOnInsert,
      },
      { upsert: true, returnDocument: 'after' }
    );

    const payload = buildPublicBlogPayload(target.userDoc, updatedDoc, user.email);
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}
