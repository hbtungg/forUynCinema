import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { apiError } from '@/lib/userApi';
import { getLeaderboard } from '@/lib/gamificationServer';

export const maxDuration = 10;

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') || 'week';
    const metric = searchParams.get('metric') || 'watchSeconds';

    const session = await getServerSession(authOptions);
    const currentUserEmail = session?.user?.email?.trim().toLowerCase() || '';

    const db = await getDb();
    const data = await getLeaderboard(db, { period, metric, currentUserEmail });

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': currentUserEmail ? 'private, max-age=15' : 'public, s-maxage=60, stale-while-revalidate=120',
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
