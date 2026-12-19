import { NextResponse } from 'next/server';
import { checkMemoryRateLimit, getClientIp } from '@/lib/rateLimit';

export const runtime = 'edge';

const ALLOWED_PATH_PREFIXES = ['films/', 'film/', 'the-loai', 'quoc-gia'];
const ALLOWED_UPSTREAM_PARAMS = new Set(['page', 'keyword', 'sort_field', 'category', 'country', 'year', 'limit']);
const PROXY_RATE_LIMIT = 60;
const PROXY_RATE_WINDOW_MS = 60 * 1000;

function sanitizeUpstreamPath(rawPath) {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim().replace(/^\/+/, '');
  if (!trimmed || trimmed.length > 200) return null;
  if (trimmed.includes('..') || trimmed.includes('//') || /[\s\\]/.test(trimmed) || /^[a-z]+:/i.test(trimmed)) {
    return null;
  }
  const allowed = ALLOWED_PATH_PREFIXES.some(
    (prefix) => trimmed === prefix || trimmed.startsWith(prefix)
  );
  return allowed ? trimmed : null;
}

function resolveCacheControl(path) {
  if (path === 'the-loai' || path === 'quoc-gia') {
    return { revalidate: 3600, header: 'public, s-maxage=3600, stale-while-revalidate=86400' };
  }
  if (path.startsWith('films/search')) {
    return { revalidate: 120, header: 'public, s-maxage=120, stale-while-revalidate=300' };
  }
  return { revalidate: 1800, header: 'public, s-maxage=1800, stale-while-revalidate=7200' };
}

export async function GET(request) {
  const reqUrl = new URL(request.url);
  const origin = request.headers.get('origin');
  const secFetchSite = request.headers.get('sec-fetch-site');
  if ((origin && origin !== reqUrl.origin) || secFetchSite === 'cross-site') {
    return NextResponse.json({ items: [], error: 'Forbidden' }, { status: 403 });
  }

  const clientIp = getClientIp(request);
  const rate = checkMemoryRateLimit({
    key: `movies:${clientIp}`,
    limit: PROXY_RATE_LIMIT,
    windowMs: PROXY_RATE_WINDOW_MS,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { items: [], _proxyError: { provider: 'nguonc', status: 429, message: 'Rate limit exceeded' } },
      {
        status: 429,
        headers: {
          'Retry-After': String(rate.retryAfterSec),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const { searchParams } = reqUrl;
  const path = sanitizeUpstreamPath(searchParams.get('path'));

  if (!path) {
    return NextResponse.json({ items: [] }, { status: 400 });
  }

  const cachePolicy = resolveCacheControl(path);

  try {
    const upstreamUrl = new URL(`https://phim.nguonc.com/api/${path}`);
    searchParams.forEach((value, key) => {
      if (ALLOWED_UPSTREAM_PARAMS.has(key)) {
        const cleaned = String(value || '').trim().slice(0, 80);
        if (cleaned) upstreamUrl.searchParams.set(key, cleaned);
      }
    });
    if (!upstreamUrl.searchParams.has('page')) {
      upstreamUrl.searchParams.set('page', '1');
    }

    // Gọi sang NguồnC từ tầng Server ẩn danh của Vercel
    const res = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(4500),
      headers: {
        'Accept': 'application/json',
        // Giả lập như một trình duyệt độc lập
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Referer': 'https://phim.nguonc.com/',
        'Origin': 'https://phim.nguonc.com'
      },
      next: { revalidate: cachePolicy.revalidate }
    });

    if (!res.ok) {
      console.warn(`NguonC proxy upstream failed: ${res.status} ${path}`);
      const isBlockedOrLimited = res.status === 429 || res.status === 403;
      return NextResponse.json(
        {
          items: [],
          _proxyError: {
            provider: 'nguonc',
            status: res.status,
            path,
          },
        },
        isBlockedOrLimited
          ? { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=30' } }
          : undefined
      );
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return NextResponse.json(
        {
          items: [],
          _proxyError: {
            provider: 'nguonc',
            status: res.status,
            message: 'Upstream returned non-JSON response',
            path,
          },
        },
        { headers: { 'Cache-Control': 'public, s-maxage=30' } }
      );
    }

    const data = await res.json();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': cachePolicy.header,
      },
    });
  } catch (error) {
    console.error("Lỗi API:", error);
    return NextResponse.json({
      items: [],
      _proxyError: {
        provider: 'nguonc',
        message: 'Upstream request failed',
        path,
      },
    });
  }
}
