import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { isBootstrapAdminEmail } from '@/lib/auth';
import { checkMemoryRateLimit, getClientIp } from '@/lib/rateLimit';
import { ACHIEVEMENTS, computeLevelInfo, getVietnamDateKey, getVietnamYesterdayKey } from '@/lib/gamification';

export const maxDuration = 10;

export async function GET(request) {
  try {
    const rate = checkMemoryRateLimit({
      key: `public-profile:${getClientIp(request)}`,
      limit: 30,
      windowMs: 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Quá nhiều yêu cầu, vui lòng thử lại sau.' },
        { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = (searchParams.get('id') || '').trim().slice(0, 64);
    const name = (searchParams.get('name') || '').trim().slice(0, 80);

    if (!id && !name) {
      return NextResponse.json({ error: 'Thiếu thông tin người dùng' }, { status: 400 });
    }

    const db = await getDb();
    let userDoc = null;

    if (id && ObjectId.isValid(id)) {
      userDoc = await db.collection('users').findOne(
        { _id: new ObjectId(id) },
        { projection: { name: 1, email: 1, role: 1, avatarUrl: 1, createdAt: 1, gamification: 1 } }
      );
    }
    if (!userDoc && name) {
      userDoc = await db.collection('users').findOne(
        { name },
        { projection: { name: 1, email: 1, role: 1, avatarUrl: 1, createdAt: 1, gamification: 1 } }
      );
    }

    if (!userDoc) {
      return NextResponse.json({ error: 'Không tìm thấy hồ sơ thành viên' }, { status: 404 });
    }

    const email = String(userDoc.email || '').trim().toLowerCase();
    const isAdmin = userDoc.role === 'admin' || isBootstrapAdminEmail(email);
    const g = userDoc.gamification || {};
    const xp = Number(g.xp) || 0;
    const levelInfo = computeLevelInfo(xp);

    const todayKey = getVietnamDateKey();
    const yesterdayKey = getVietnamYesterdayKey();
    const activeStreak =
      g.lastWatchDate === todayKey || g.lastWatchDate === yesterdayKey ? Number(g.currentStreak) || 0 : 0;

    let recentMovie = null;
    if (!g.hideFromLeaderboard && email) {
      const latest = await db.collection('history').findOne(
        { userEmail: email },
        {
          sort: { updatedAt: -1 },
          projection: { 'movie.name': 1, 'movie.slug': 1, 'movie.episode': 1 },
        }
      );
      if (latest?.movie?.name && latest?.movie?.slug) {
        recentMovie = {
          name: latest.movie.name,
          slug: latest.movie.slug,
          episode: latest.movie.episode || null,
        };
      }
    }

    const isHidden = Boolean(g.hideFromLeaderboard);

    return NextResponse.json(
      {
        profile: {
          id: userDoc._id.toString(),
          name: userDoc.name || 'Thành viên',
          avatarUrl: userDoc.avatarUrl || null,
          isAdmin,
          equippedTitleId: g.equippedTitleId || (isAdmin ? 'admin_sovereign' : null),
          equippedFrameId: g.equippedFrameId || null,
          equippedNameColorId: g.equippedNameColorId || null,
          levelInfo: isHidden
            ? {
                level: 0,
                rankName: 'Ẩn danh',
                xp: 0,
                currentLevelXp: 0,
                nextLevelXp: 0,
                progressPct: 0,
                hidden: true,
              }
            : levelInfo,
          stats: isHidden
            ? {
                totalWatchSeconds: 0,
                completedMoviesCount: 0,
                currentStreak: 0,
                longestStreak: 0,
                unlockedCount: 0,
                totalAchievements: ACHIEVEMENTS.length,
                hidden: true,
              }
            : {
                totalWatchSeconds: Number(g.totalWatchSeconds) || 0,
                completedMoviesCount: Number(g.completedMoviesCount) || 0,
                currentStreak: activeStreak,
                longestStreak: Number(g.longestStreak) || 0,
                unlockedCount: Array.isArray(g.achievements) ? g.achievements.length : 0,
                totalAchievements: ACHIEVEMENTS.length,
              },
          joinedAt: userDoc.createdAt ? new Date(userDoc.createdAt).toISOString() : null,
          recentMovie: isHidden ? null : recentMovie,
        },
      },
      { headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60' } }
    );
  } catch (error) {
    console.error('[api/users/public-profile] GET error:', error);
    return NextResponse.json({ error: 'Không thể tải hồ sơ thành viên' }, { status: 500 });
  }
}
