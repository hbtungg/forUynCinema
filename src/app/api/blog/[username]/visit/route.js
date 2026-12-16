import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { apiError } from '@/lib/userApi';
import { checkMemoryRateLimit, getClientIp } from '@/lib/rateLimit';
import { ensureUniqueBlogSlug, resolveBlogTarget } from '@/lib/blogServer';

export const maxDuration = 10;

export async function POST(request, context) {
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: 'Origin không hợp lệ' }, { status: 403 });
    }

    const params = await context.params;
    const db = await getDb();
    const target = await resolveBlogTarget(db, params?.username);

    if (!target) {
      return NextResponse.json({ error: 'Không tìm thấy trang blog.' }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    const viewerEmail = session?.user?.email ? session.user.email.trim().toLowerCase() : '';
    const isOwner = Boolean(viewerEmail && viewerEmail === target.userEmail);

    // Owner viewing own blog does not inflate visit count
    if (isOwner) {
      return NextResponse.json(
        { visitCount: Number(target.blogDoc?.visitCount) || 0, counted: false },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const ip = getClientIp(request);
    const rate = checkMemoryRateLimit({
      key: `blog-visit:${target.userEmail}:${ip}`,
      limit: 1,
      windowMs: 10 * 60 * 1000, // max 1 counted visit per IP per blog per 10 minutes
    });

    if (!rate.allowed) {
      return NextResponse.json(
        { visitCount: Number(target.blogDoc?.visitCount) || 0, counted: false },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const now = new Date();
    const slug =
      target.blogDoc?.slug || (await ensureUniqueBlogSlug(db, target.userDoc.name || '', target.userEmail));

    const updated = await db.collection('user_blogs').findOneAndUpdate(
      { userEmail: target.userEmail },
      {
        $inc: { visitCount: 1 },
        $setOnInsert: {
          userEmail: target.userEmail,
          slug,
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true, returnDocument: 'after', projection: { visitCount: 1 } }
    );

    return NextResponse.json(
      { visitCount: Number(updated?.visitCount) || 1, counted: true },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return apiError(error);
  }
}
