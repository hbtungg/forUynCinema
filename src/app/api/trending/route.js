import { NextResponse } from 'next/server';
import { getTrendingMovies, getTrendingSeries } from '@/lib/trendingMovies';
import { checkMemoryRateLimit, getClientIp } from '@/lib/rateLimit';

export const maxDuration = 15;

const TRENDING_RATE_LIMIT = 40;
const TRENDING_WINDOW_MS = 60 * 1000;

export async function GET(request) {
  const clientIp = getClientIp(request);
  const rate = checkMemoryRateLimit({
    key: `trending:${clientIp}`,
    limit: TRENDING_RATE_LIMIT,
    windowMs: TRENDING_WINDOW_MS,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { items: [], source: 'empty', error: 'Quá nhiều yêu cầu, vui lòng thử lại sau.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(rate.retryAfterSec),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.max(1, Math.min(30, parseInt(searchParams.get('limit') || '10', 10) || 10));
  const type = (searchParams.get('type') || 'all').toLowerCase();

  try {
    const data = type === 'series' || type === 'tv'
      ? await getTrendingSeries(limit)
      : await getTrendingMovies(limit);
    return NextResponse.json(
      {
        ...data,
        paginate: { current_page: 1, total_pages: 1, total_page: 1 },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
        },
      }
    );
  } catch (error) {
    console.error('[api/trending] Failed to fetch trending movies:', error);
    return NextResponse.json(
      { items: [], source: 'empty' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
