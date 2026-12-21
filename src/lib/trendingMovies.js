const TMDB_API_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p';
const KKPHIM_API_BASE = 'https://phimapi.com';
const KKPHIM_CDN_BASE = 'https://phimimg.com';
const FETCH_TIMEOUT_MS = 4000;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MATCH_CONCURRENCY = 6;

let cachedResult = null;
let inFlightPromise = null;
let cachedSeriesResult = null;
let inFlightSeriesPromise = null;

function resolveTmdbAuth() {
  const bearer = (process.env.TMDB_ACCESS_TOKEN || '').trim();
  if (bearer) return { mode: 'bearer', token: bearer };
  const rawKey = (process.env.TMDB_API_KEY || '').trim();
  if (!rawKey) return null;
  // Support both TMDB v3 API key and v4 Read Access Token (JWT) pasted into TMDB_API_KEY
  if (rawKey.startsWith('eyJ') && rawKey.includes('.')) {
    return { mode: 'bearer', token: rawKey };
  }
  return { mode: 'key', key: rawKey };
}

function normalizeTitle(value = '') {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function resolveImageUrl(url = '', cdnBase = KKPHIM_CDN_BASE) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  return `${cdnBase.replace(/\/+$/, '')}/${trimmed.replace(/^\/+/, '')}`;
}

function createCanonicalKey(movie = {}) {
  const raw = `${movie.origin_name || movie.original_name || movie.name || movie.slug || ''}-${movie.year || ''}`;
  return normalizeTitle(raw).replace(/\s+/g, '-') || String(movie.slug || '');
}

function normalizeKkphimItem(item = {}, cdnBase = KKPHIM_CDN_BASE, tmdbMeta = null) {
  const rawThumb = item.thumb_url || item.poster_url || '';
  const rawPoster = item.poster_url || item.thumb_url || '';
  const voteAvg = Number(tmdbMeta?.vote_average ?? item.tmdb?.vote_average);
  const year = item.year || (tmdbMeta?.release_date || tmdbMeta?.first_air_date || '').slice(0, 4) || '';

  const tmdbBackdrop = tmdbMeta?.backdrop_path
    ? `${TMDB_IMG_BASE}/w1280${tmdbMeta.backdrop_path}`
    : '';
  const tmdbBackdropOriginal = tmdbMeta?.backdrop_path
    ? `${TMDB_IMG_BASE}/original${tmdbMeta.backdrop_path}`
    : '';
  const tmdbPoster = tmdbMeta?.poster_path
    ? `${TMDB_IMG_BASE}/w780${tmdbMeta.poster_path}`
    : '';

  return {
    ...item,
    provider: 'kkphim',
    providerSlug: item.slug,
    canonicalKey: createCanonicalKey({ ...item, year }),
    name: item.name || tmdbMeta?.title || tmdbMeta?.name || '',
    origin_name: item.origin_name || tmdbMeta?.original_title || tmdbMeta?.original_name || '',
    original_name: item.origin_name || tmdbMeta?.original_title || tmdbMeta?.original_name || '',
    year,
    thumb_url: resolveImageUrl(rawThumb, cdnBase),
    poster_url: resolveImageUrl(rawPoster, cdnBase),
    backdrop_url: tmdbBackdrop,
    backdrop_original_url: tmdbBackdropOriginal,
    tmdb_poster_url: tmdbPoster,
    episode_current: item.episode_current || 'Full',
    current_episode: item.episode_current || 'Full',
    quality: item.quality || '',
    language: item.lang || '',
    rating: Number.isFinite(voteAvg) && voteAvg > 0 ? Number(voteAvg.toFixed(1)) : undefined,
    tmdb: tmdbMeta
      ? {
          id: String(tmdbMeta.id),
          type: tmdbMeta.media_type || item.tmdb?.type || 'movie',
          vote_average: Number.isFinite(voteAvg) ? voteAvg : 0,
          vote_count: Number(tmdbMeta.vote_count || item.tmdb?.vote_count || 0),
        }
      : item.tmdb,
  };
}

async function fetchJsonSafe(url, headers = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(timeoutMs),
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchTmdbTrendingPage(page, auth) {
  const url = new URL(`${TMDB_API_BASE}/trending/all/week`);
  url.searchParams.set('language', 'vi-VN');
  url.searchParams.set('page', String(page));

  const headers = {};
  if (auth.mode === 'bearer') {
    headers.Authorization = `Bearer ${auth.token}`;
  } else {
    url.searchParams.set('api_key', auth.key);
  }

  const data = await fetchJsonSafe(url.toString(), headers, 4500);
  if (!Array.isArray(data?.results)) return [];
  return data.results.filter((item) => item && (item.media_type === 'movie' || item.media_type === 'tv'));
}

async function fetchTmdbVietnamTrendingTvPage(page, auth) {
  const url = new URL(`${TMDB_API_BASE}/discover/tv`);
  const recentCutoff = new Date(Date.now() - 180 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  url.searchParams.set('language', 'vi-VN');
  url.searchParams.set('watch_region', 'VN');
  url.searchParams.set('with_watch_monetization_types', 'flatrate');
  url.searchParams.set('air_date.gte', recentCutoff);
  url.searchParams.set('sort_by', 'popularity.desc');
  url.searchParams.set('page', String(page));

  const headers = {};
  if (auth.mode === 'bearer') {
    headers.Authorization = `Bearer ${auth.token}`;
  } else {
    url.searchParams.set('api_key', auth.key);
  }

  const data = await fetchJsonSafe(url.toString(), headers, 4500);
  if (!Array.isArray(data?.results)) return [];
  return data.results
    .filter(Boolean)
    .map((item) => ({ ...item, media_type: 'tv' }));
}

async function fetchTmdbGlobalTrendingTvPage(page, auth) {
  const url = new URL(`${TMDB_API_BASE}/trending/tv/week`);
  url.searchParams.set('language', 'vi-VN');
  url.searchParams.set('page', String(page));

  const headers = {};
  if (auth.mode === 'bearer') {
    headers.Authorization = `Bearer ${auth.token}`;
  } else {
    url.searchParams.set('api_key', auth.key);
  }

  const data = await fetchJsonSafe(url.toString(), headers, 4500);
  if (!Array.isArray(data?.results)) return [];
  return data.results
    .filter(Boolean)
    .map((item) => ({ ...item, media_type: 'tv' }));
}

async function searchKkphim(keyword) {
  const clean = String(keyword || '').trim();
  if (!clean) return { items: [], cdnBase: KKPHIM_CDN_BASE };
  const url = `${KKPHIM_API_BASE}/v1/api/tim-kiem?keyword=${encodeURIComponent(clean)}&page=1&limit=8`;
  const data = await fetchJsonSafe(url, {}, 3500);
  const items = Array.isArray(data?.data?.items) ? data.data.items : [];
  const cdnBase = data?.data?.APP_DOMAIN_CDN_IMAGE || KKPHIM_CDN_BASE;
  return { items, cdnBase };
}

function pickBestCandidate(candidates, tmdbItem) {
  if (!candidates.length) return null;
  const targetId = String(tmdbItem.id || '');
  const targetType = tmdbItem.media_type === 'tv' ? 'tv' : 'movie';
  const targetYear = Number((tmdbItem.release_date || tmdbItem.first_air_date || '').slice(0, 4)) || 0;
  const targetTitles = [
    tmdbItem.title,
    tmdbItem.name,
    tmdbItem.original_title,
    tmdbItem.original_name,
  ]
    .map(normalizeTitle)
    .filter(Boolean);

  // 1. Exact TMDB ID match (prefer matching media_type, then newest season/year)
  const idMatches = candidates.filter((c) => {
    const cId = String(c?.tmdb?.id || '');
    if (!cId || cId !== targetId) return false;
    const cType = c?.tmdb?.type;
    return !cType || cType === targetType;
  });

  if (idMatches.length > 0) {
    idMatches.sort((a, b) => {
      const seasonDiff = (Number(b?.tmdb?.season) || 0) - (Number(a?.tmdb?.season) || 0);
      if (seasonDiff !== 0) return seasonDiff;
      return (Number(b?.year) || 0) - (Number(a?.year) || 0);
    });
    return idMatches[0];
  }

  // 2. Normalized title + year (±1) match
  let best = null;
  let bestScore = 0;

  for (const c of candidates) {
    const cNames = [c.name, c.origin_name].map(normalizeTitle).filter(Boolean);
    const cYear = Number(c.year) || 0;
    const yearClose = !targetYear || !cYear || Math.abs(targetYear - cYear) <= 1;
    if (!yearClose) continue;

    let score = 0;
    for (const tTitle of targetTitles) {
      for (const cName of cNames) {
        if (tTitle === cName) {
          score = Math.max(score, 100);
        } else if (tTitle.length >= 4 && cName.startsWith(tTitle)) {
          score = Math.max(score, 75);
        }
      }
    }

    if (score > 0 && targetYear && cYear === targetYear) {
      score += 10;
    }

    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return bestScore >= 75 ? best : null;
}

async function matchTmdbItemToPlayable(tmdbItem) {
  const keywords = [];
  const primary = (tmdbItem.original_title || tmdbItem.original_name || '').trim();
  const localized = (tmdbItem.title || tmdbItem.name || '').trim();

  if (primary) keywords.push(primary);
  if (localized && normalizeTitle(localized) !== normalizeTitle(primary)) {
    keywords.push(localized);
  }

  for (const kw of keywords) {
    const { items, cdnBase } = await searchKkphim(kw);
    const matched = pickBestCandidate(items, tmdbItem);
    if (matched?.slug) {
      return normalizeKkphimItem(matched, cdnBase, tmdbItem);
    }
  }

  return null;
}

async function mapTmdbBatch(tmdbItems, limit, seenKeys) {
  const matched = [];
  for (let i = 0; i < tmdbItems.length && matched.length < limit; i += MATCH_CONCURRENCY) {
    const batch = tmdbItems.slice(i, i + MATCH_CONCURRENCY);
    const settled = await Promise.all(batch.map(matchTmdbItemToPlayable));
    for (const item of settled) {
      if (!item?.slug) continue;
      const key = item.canonicalKey || item.slug;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      matched.push(item);
      if (matched.length >= limit) break;
    }
  }
  return matched;
}

function scoreHybridItem(item) {
  const voteCount = Number(item?.tmdb?.vote_count) || 0;
  const voteAvg = Number(item?.tmdb?.vote_average) || 0;
  const year = Number(item?.year) || 0;
  const currentYear = new Date().getFullYear();
  const recencyBonus = year >= currentYear ? 12 : year === currentYear - 1 ? 6 : 0;
  const ratingComponent = voteCount > 0
    ? Math.log1p(voteCount) * Math.max(voteAvg, 4.5)
    : 0;
  return ratingComponent + recencyBonus;
}

async function getHybridFallbackTrending(limit = 10, seenKeys = new Set()) {
  const pages = await Promise.all([
    fetchJsonSafe(`${KKPHIM_API_BASE}/danh-sach/phim-moi-cap-nhat-v3?page=1`),
    fetchJsonSafe(`${KKPHIM_API_BASE}/danh-sach/phim-moi-cap-nhat-v3?page=2`),
    fetchJsonSafe(`${KKPHIM_API_BASE}/danh-sach/phim-moi-cap-nhat-v3?page=3`),
  ]);

  const pool = [];
  const localSeen = new Set(seenKeys);

  for (const data of pages) {
    const items = Array.isArray(data?.items) ? data.items : [];
    const cdnBase = data?.APP_DOMAIN_CDN_IMAGE || KKPHIM_CDN_BASE;
    for (const raw of items) {
      if (!raw?.slug) continue;
      const normalized = normalizeKkphimItem(raw, cdnBase);
      const key = normalized.canonicalKey || normalized.slug;
      if (localSeen.has(key)) continue;
      localSeen.add(key);
      pool.push(normalized);
    }
  }

  pool.sort((a, b) => scoreHybridItem(b) - scoreHybridItem(a));
  return pool.slice(0, limit);
}

async function computeTrendingMovies(limit = 10) {
  const auth = resolveTmdbAuth();
  const seenKeys = new Set();
  const results = [];
  let source = 'hybrid';
  const maxPages = limit > 12 ? 4 : 2;

  if (auth) {
    for (let page = 1; page <= maxPages && results.length < limit; page += 1) {
      const tmdbItems = await fetchTmdbTrendingPage(page, auth);
      if (tmdbItems.length === 0) break;
      const matched = await mapTmdbBatch(tmdbItems, limit - results.length, seenKeys);
      results.push(...matched);
      if (results.length > 0) source = 'tmdb';
    }
  }

  if (results.length < limit) {
    const fallbackItems = await getHybridFallbackTrending(limit - results.length, seenKeys);
    results.push(...fallbackItems);
  }

  return {
    items: results.slice(0, limit),
    source,
  };
}

/**
 * Fetches Top N globally trending playable movies on Uynflix.
 * Uses TMDB `/trending/all/week` matched to playable KKPhim catalog when `TMDB_API_KEY`
 * (or `TMDB_ACCESS_TOKEN`) is configured, and gracefully falls back to TMDB-scored
 * recent KKPhim releases when TMDB is unconfigured or unavailable.
 */
async function getHybridFallbackTrendingSeries(limit = 12, seenKeys = new Set()) {
  const pages = await Promise.all([
    fetchJsonSafe(`${KKPHIM_API_BASE}/v1/api/danh-sach/phim-bo?page=1&limit=24`),
    fetchJsonSafe(`${KKPHIM_API_BASE}/v1/api/danh-sach/phim-bo?page=2&limit=24`),
  ]);

  const pool = [];
  const localSeen = new Set(seenKeys);

  for (const data of pages) {
    const items = Array.isArray(data?.data?.items) ? data.data.items : [];
    const cdnBase = data?.data?.APP_DOMAIN_CDN_IMAGE || KKPHIM_CDN_BASE;
    for (const raw of items) {
      if (!raw?.slug) continue;
      const normalized = normalizeKkphimItem(raw, cdnBase);
      const key = normalized.canonicalKey || normalized.slug;
      if (localSeen.has(key)) continue;
      localSeen.add(key);
      pool.push(normalized);
    }
  }

  pool.sort((a, b) => scoreHybridItem(b) - scoreHybridItem(a));
  return pool.slice(0, limit);
}

async function computeTrendingSeries(limit = 12) {
  const auth = resolveTmdbAuth();
  const seenKeys = new Set();
  const results = [];
  let source = 'hybrid';
  const maxVnPages = limit > 12 ? 3 : 2;

  if (auth) {
    // 1. Prioritize TV series trending/popular on streaming platforms in Vietnam (watch_region=VN)
    for (let page = 1; page <= maxVnPages && results.length < limit; page += 1) {
      const tmdbItems = await fetchTmdbVietnamTrendingTvPage(page, auth);
      if (tmdbItems.length === 0) break;
      const matched = await mapTmdbBatch(tmdbItems, limit - results.length, seenKeys);
      results.push(...matched);
      if (results.length > 0) source = 'tmdb-vn';
    }

    // 2. Fill remaining slots from global TMDB weekly trending TV
    for (let page = 1; page <= 2 && results.length < limit; page += 1) {
      const tmdbItems = await fetchTmdbGlobalTrendingTvPage(page, auth);
      if (tmdbItems.length === 0) break;
      const matched = await mapTmdbBatch(tmdbItems, limit - results.length, seenKeys);
      results.push(...matched);
      if (results.length > 0 && source === 'hybrid') source = 'tmdb';
    }
  }

  if (results.length < limit) {
    const fallbackItems = await getHybridFallbackTrendingSeries(limit - results.length, seenKeys);
    results.push(...fallbackItems);
  }

  return {
    items: results.slice(0, limit),
    source,
  };
}

/**
 * Fetches Top N trending TV series in Vietnam (TMDB `watch_region=VN` popularity,
 * supplemented by TMDB weekly trending TV and KKPhim `phim-bo` hybrid fallback).
 */
export async function getTrendingSeries(limit = 12) {
  const safeLimit = Math.max(1, Math.min(30, Number(limit) || 12));
  const now = Date.now();

  if (
    cachedSeriesResult &&
    now - cachedSeriesResult.time < CACHE_TTL_MS &&
    cachedSeriesResult.data.items.length >= safeLimit
  ) {
    return {
      items: cachedSeriesResult.data.items.slice(0, safeLimit),
      source: cachedSeriesResult.data.source,
    };
  }

  if (!inFlightSeriesPromise) {
    const fetchTarget = Math.max(24, safeLimit);
    inFlightSeriesPromise = computeTrendingSeries(fetchTarget)
      .then((data) => {
        if (data.items.length > 0) {
          cachedSeriesResult = { time: Date.now(), data };
        }
        return data;
      })
      .finally(() => {
        inFlightSeriesPromise = null;
      });
  }

  const fresh = await inFlightSeriesPromise;
  return {
    items: fresh.items.slice(0, safeLimit),
    source: fresh.source,
  };
}

export async function getTrendingMovies(limit = 10) {
  const safeLimit = Math.max(1, Math.min(30, Number(limit) || 10));
  const now = Date.now();

  if (cachedResult && now - cachedResult.time < CACHE_TTL_MS && cachedResult.data.items.length >= safeLimit) {
    return {
      items: cachedResult.data.items.slice(0, safeLimit),
      source: cachedResult.data.source,
    };
  }

  if (!inFlightPromise) {
    const fetchTarget = Math.max(24, safeLimit);
    inFlightPromise = computeTrendingMovies(fetchTarget)
      .then((data) => {
        if (data.items.length > 0) {
          cachedResult = { time: Date.now(), data };
        }
        return data;
      })
      .finally(() => {
        inFlightPromise = null;
      });
  }

  const data = await inFlightPromise;
  return {
    items: data.items.slice(0, safeLimit),
    source: data.source,
  };
}
