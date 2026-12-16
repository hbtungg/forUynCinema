import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getServerSession } from 'next-auth';
import { authOptions, isBootstrapAdminEmail } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserSession } from '@/lib/userApi';
import { isAdminSession } from '@/lib/adminApi';
import { checkDbRateLimit, checkMemoryRateLimit, getClientIp, readJsonWithLimit } from '@/lib/rateLimit';

export const maxDuration = 10;

const VALID_REACTIONS = ['fire', 'funny', 'cry', 'mindblown'];
const COMMENT_COOLDOWN_MS = 5000;
const MAX_COMMENT_LENGTH = 300;
const NO_STORE = { 'Cache-Control': 'no-store' };

function normalizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '')
    .slice(0, 140);
}

function sanitizeComment(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(request, { params }) {
  try {
    const clientIp = getClientIp(request);
    const rate = checkMemoryRateLimit({
      key: `community:get:${clientIp}`,
      limit: 60,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Quá nhiều yêu cầu, vui lòng thử lại sau.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const { slug: rawSlug } = await params;
    const movieSlug = normalizeSlug(rawSlug);
    if (!movieSlug) {
      return NextResponse.json({ error: 'Slug phim không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const [db, session] = await Promise.all([
      getDb(),
      getServerSession(authOptions).catch(() => null),
    ]);
    const currentEmail = session?.user?.email ? session.user.email.trim().toLowerCase() : null;

    const [reactionAgg, myReactionDoc, commentDocs] = await Promise.all([
      db
        .collection('movie_reactions')
        .aggregate([
          { $match: { movieSlug } },
          { $group: { _id: '$reaction', count: { $sum: 1 } } },
        ])
        .toArray(),
      currentEmail
        ? db.collection('movie_reactions').findOne(
            { movieSlug, userEmail: currentEmail },
            { projection: { reaction: 1 } }
          )
        : Promise.resolve(null),
      db
        .collection('movie_comments')
        .find({ movieSlug })
        .sort({ createdAt: -1 })
        .limit(30)
        .toArray(),
    ]);

    const reactionCounts = { fire: 0, funny: 0, cry: 0, mindblown: 0 };
    for (const row of reactionAgg) {
      if (VALID_REACTIONS.includes(row._id)) {
        reactionCounts[row._id] = row.count;
      }
    }

    const comments = commentDocs.map((doc) => ({
      id: doc._id.toString(),
      userId: doc.userId || null,
      userName: doc.userName || 'Thành viên',
      userTitleId: doc.userTitleId || null,
      userFrameId: doc.userFrameId || null,
      userNameColorId: doc.userNameColorId || null,
      userAvatarUrl: doc.userAvatarUrl || null,
      isAdmin: Boolean(doc.isAdmin),
      isMine: Boolean(currentEmail && doc.userEmail === currentEmail),
      content: doc.content,
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json(
      {
        reactionCounts,
        myReaction: myReactionDoc?.reaction || null,
        comments,
      },
      {
        headers: {
          'Cache-Control': currentEmail
            ? 'private, no-store'
            : 'public, s-maxage=15, stale-while-revalidate=30',
        },
      }
    );
  } catch (error) {
    console.error('[api/movies/[slug]/community] GET error:', error);
    return NextResponse.json({ error: 'Không thể tải bình luận' }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(request, { params }) {
  try {
    const user = await requireUserSession(request);
    const { slug: rawSlug } = await params;
    const movieSlug = normalizeSlug(rawSlug);
    if (!movieSlug) {
      return NextResponse.json({ error: 'Slug phim không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const parsed = await readJsonWithLimit(request, 16 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: 'Dữ liệu gửi lên quá lớn' }, { status: 413, headers: NO_STORE });
    }
    const body = parsed.invalid ? null : parsed.data;
    const type = body?.type;
    const db = await getDb();
    const email = user.email.trim().toLowerCase();

    if (type === 'reaction') {
      const rate = await checkDbRateLimit(db, {
        key: `community:react:${email}`,
        limit: 20,
        windowMs: 60 * 1000,
      });
      if (!rate.allowed) {
        return NextResponse.json(
          { error: 'Bạn thao tác hơi nhanh, chờ vài giây nhé!' },
          { status: 429, headers: { ...NO_STORE, 'Retry-After': String(rate.retryAfterSec) } }
        );
      }

      const reaction = body?.reaction;
      if (!VALID_REACTIONS.includes(reaction)) {
        return NextResponse.json({ error: 'Cảm xúc không hợp lệ' }, { status: 400, headers: NO_STORE });
      }

      const col = db.collection('movie_reactions');
      const existing = await col.findOne({ movieSlug, userEmail: email }, { projection: { reaction: 1 } });
      let nextReaction = reaction;

      if (existing?.reaction === reaction) {
        await col.deleteOne({ movieSlug, userEmail: email });
        nextReaction = null;
      } else {
        await col.updateOne(
          { movieSlug, userEmail: email },
          { $set: { reaction, updatedAt: new Date() } },
          { upsert: true }
        );
      }

      const agg = await col
        .aggregate([
          { $match: { movieSlug } },
          { $group: { _id: '$reaction', count: { $sum: 1 } } },
        ])
        .toArray();
      const reactionCounts = { fire: 0, funny: 0, cry: 0, mindblown: 0 };
      for (const row of agg) {
        if (VALID_REACTIONS.includes(row._id)) {
          reactionCounts[row._id] = row.count;
        }
      }

      return NextResponse.json(
        { success: true, reactionCounts, myReaction: nextReaction },
        { headers: NO_STORE }
      );
    }

    if (type === 'comment') {
      const [cooldownRate, minuteRate, dailyRate] = await Promise.all([
        checkDbRateLimit(db, {
          key: `community:comment:cd:${email}`,
          limit: 1,
          windowMs: COMMENT_COOLDOWN_MS,
        }),
        checkDbRateLimit(db, {
          key: `community:comment:min:${email}`,
          limit: 5,
          windowMs: 60 * 1000,
        }),
        checkDbRateLimit(db, {
          key: `community:comment:day:${email}`,
          limit: 30,
          windowMs: 24 * 60 * 60 * 1000,
        }),
      ]);
      const blockedRate = !cooldownRate.allowed
        ? cooldownRate
        : !minuteRate.allowed
          ? minuteRate
          : !dailyRate.allowed
            ? dailyRate
            : null;
      if (blockedRate) {
        return NextResponse.json(
          { error: 'Bạn đã bình luận quá nhiều, vui lòng thử lại sau nhé!' },
          { status: 429, headers: { ...NO_STORE, 'Retry-After': String(blockedRate.retryAfterSec) } }
        );
      }

      const content = sanitizeComment(body?.content);
      if (!content) {
        return NextResponse.json({ error: 'Nội dung bình luận không được để trống' }, { status: 400, headers: NO_STORE });
      }
      if (content.length > MAX_COMMENT_LENGTH) {
        return NextResponse.json(
          { error: `Bình luận tối đa ${MAX_COMMENT_LENGTH} ký tự` },
          { status: 400, headers: NO_STORE }
        );
      }

      const commentsCol = db.collection('movie_comments');
      const now = new Date();
      // Global per-user cooldown (across all movie slugs) to prevent fake-slug spam
      const [latest, userDoc] = await Promise.all([
        commentsCol.findOne(
          { userEmail: email },
          { sort: { createdAt: -1 }, projection: { createdAt: 1 } }
        ),
        db.collection('users').findOne(
          { email },
          { projection: { role: 1, avatarUrl: 1, 'gamification.equippedTitleId': 1, 'gamification.equippedFrameId': 1, 'gamification.equippedNameColorId': 1 } }
        ),
      ]);
      if (latest?.createdAt && now.getTime() - new Date(latest.createdAt).getTime() < COMMENT_COOLDOWN_MS) {
        return NextResponse.json(
          { error: 'Bạn bình luận hơi nhanh, chờ vài giây nhé!' },
          { status: 429, headers: NO_STORE }
        );
      }

      const isAdmin = userDoc?.role === 'admin' || isBootstrapAdminEmail(email);

      const doc = {
        movieSlug,
        userId: user.id,
        userEmail: email,
        userName: user.name || 'Thành viên',
        userTitleId: userDoc?.gamification?.equippedTitleId || (isAdmin ? 'admin_sovereign' : null),
        userFrameId: userDoc?.gamification?.equippedFrameId || null,
        userNameColorId: userDoc?.gamification?.equippedNameColorId || null,
        userAvatarUrl: userDoc?.avatarUrl || null,
        isAdmin,
        content,
        createdAt: now,
      };

      const insertRes = await commentsCol.insertOne(doc);

      return NextResponse.json(
        {
          success: true,
          comment: {
            id: insertRes.insertedId.toString(),
            userId: doc.userId,
            userName: doc.userName,
            userTitleId: doc.userTitleId,
            userFrameId: doc.userFrameId,
            userNameColorId: doc.userNameColorId,
            userAvatarUrl: doc.userAvatarUrl,
            isAdmin: doc.isAdmin,
            isMine: true,
            content: doc.content,
            createdAt: now.toISOString(),
          },
        },
        { status: 201, headers: NO_STORE }
      );
    }

    return NextResponse.json({ error: 'Loại thao tác không hợp lệ' }, { status: 400, headers: NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await requireUserSession(request);
    const delRate = checkMemoryRateLimit({
      key: `community:del:${user.email}`,
      limit: 15,
      windowMs: 60 * 1000,
    });
    if (!delRate.allowed) {
      return NextResponse.json(
        { error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau.' },
        { status: 429, headers: { ...NO_STORE, 'Retry-After': String(delRate.retryAfterSec) } }
      );
    }
    const { slug: rawSlug } = await params;
    const movieSlug = normalizeSlug(rawSlug);
    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('commentId') || '';

    if (!movieSlug || !ObjectId.isValid(commentId)) {
      return NextResponse.json({ error: 'ID bình luận không hợp lệ' }, { status: 400, headers: NO_STORE });
    }

    const db = await getDb();
    const email = user.email.trim().toLowerCase();
    const comment = await db.collection('movie_comments').findOne(
      { _id: new ObjectId(commentId), movieSlug },
      { projection: { userEmail: 1 } }
    );
    if (!comment) {
      return NextResponse.json({ error: 'Không tìm thấy bình luận' }, { status: 404, headers: NO_STORE });
    }

    if (comment.userEmail !== email) {
      const isAdmin = await isAdminSession({ user: { email } });
      if (!isAdmin) {
        return NextResponse.json({ error: 'Bạn không có quyền xóa bình luận này' }, { status: 403, headers: NO_STORE });
      }
    }

    await db.collection('movie_comments').deleteOne({ _id: new ObjectId(commentId) });
    return NextResponse.json({ success: true }, { headers: NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
