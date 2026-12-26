// Eporner API v2.1.0 client (read-only, zero DB sync)
// Spec: https://www.eporner.com/api/v2/

import { cache } from 'react';

const EPORNER_BASE_URL = 'https://www.eporner.com/api/v2';
const DEFAULT_TIMEOUT_MS = 7000;
const DEFAULT_REVALIDATE_SECONDS = 600;
const REFERENCE_REVALIDATE_SECONDS = 3600;

export const VIDEO_ID_REGEX = /^[A-Za-z0-9]{11}$/;

export const VALID_ORDERS = new Set([
  'latest',
  'longest',
  'shortest',
  'top-rated',
  'most-popular',
  'top-weekly',
  'top-monthly',
]);

export const VALID_THUMBSIZES = new Set(['small', 'medium', 'big']);

function clampInt(value, min, max, fallback) {
  const num = Number.parseInt(String(value), 10);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function parseRetryAfter(headerValue) {
  if (!headerValue) return null;
  const seconds = Number.parseInt(headerValue, 10);
  if (Number.isFinite(seconds) && seconds > 0) return seconds;
  const dateMs = Date.parse(headerValue);
  if (Number.isFinite(dateMs)) {
    const diffSec = Math.ceil((dateMs - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : null;
  }
  return null;
}

async function safeParseJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Low-level GET wrapper for Eporner API v2.1.0.
 * - Enforces AbortController timeout (7s)
 * - Uses Next.js Data Cache (revalidate: 600s)
 * - Explicitly separates HTTP 503 (+ Retry-After) from HTTP 200 empty results
 */
async function fetchEporner(endpoint, params = {}, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    revalidate = DEFAULT_REVALIDATE_SECONDS,
  } = options;

  const url = new URL(`${EPORNER_BASE_URL}${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
      next: { revalidate },
    });

    if (response.status === 503) {
      const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
      const problem = await safeParseJson(response);
      return {
        ok: false,
        status: 'unavailable',
        httpStatus: 503,
        retryAfter,
        title: problem?.title || 'Dịch vụ tạm thời quá tải',
        message:
          problem?.detail ||
          'Máy chủ Eporner hiện tạm thời không phản hồi. Vui lòng thử lại sau ít phút.',
      };
    }

    if (response.status === 404) {
      const problem = await safeParseJson(response);
      return {
        ok: false,
        status: 'not_found',
        httpStatus: 404,
        title: problem?.title || 'Không tìm thấy',
        message: problem?.detail || 'Nội dung yêu cầu không tồn tại.',
      };
    }

    if (!response.ok) {
      const problem = await safeParseJson(response);
      return {
        ok: false,
        status: 'error',
        httpStatus: response.status,
        title: problem?.title || `Lỗi máy chủ (${response.status})`,
        message:
          problem?.detail || `Eporner API trả về mã lỗi HTTP ${response.status}.`,
        parameter: problem?.parameter || null,
      };
    }

    const data = await safeParseJson(response);
    if (data === null) {
      return {
        ok: false,
        status: 'error',
        httpStatus: response.status,
        title: 'Dữ liệu không hợp lệ',
        message: 'Không thể đọc phản hồi JSON từ Eporner API.',
      };
    }

    return {
      ok: true,
      status: 'ok',
      httpStatus: response.status,
      data,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        status: 'timeout',
        httpStatus: 0,
        title: 'Hết thời gian chờ',
        message: `Kết nối tới Eporner API vượt quá ${Math.round(timeoutMs / 1000)} giây.`,
      };
    }

    return {
      ok: false,
      status: 'error',
      httpStatus: 0,
      title: 'Lỗi kết nối',
      message: 'Không thể kết nối tới Eporner API. Vui lòng thử lại sau.',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * GET /video/search/
 * Always enforces thumbs=default (never "all") and omits heavy `fields`
 * to minimize payload size and Vercel free-tier usage.
 */
export async function searchVideos(params = {}) {
  const rawQuery = typeof params.query === 'string' ? params.query.trim() : '';
  const query = rawQuery || 'all';
  const perPage = clampInt(params.per_page, 1, 100, 24);
  const page = clampInt(params.page, 1, 100000, 1);
  const order = VALID_ORDERS.has(params.order) ? params.order : 'latest';
  const thumbsize = VALID_THUMBSIZES.has(params.thumbsize)
    ? params.thumbsize
    : 'medium';
  const gay = clampInt(params.gay, 0, 2, 0);
  const lq = clampInt(params.lq, 0, 2, 1);

  const requestParams = {
    query,
    per_page: perPage,
    page,
    order,
    gay,
    lq,
    thumbsize,
    thumbs: 'default', // Mandatory per v2.1.0 optimization constraint
    format: 'json',
  };

  if (params.min_duration !== undefined && params.min_duration !== null && params.min_duration !== '') {
    requestParams.min_duration = clampInt(params.min_duration, 0, 86400, 0);
  }
  if (params.max_duration !== undefined && params.max_duration !== null && params.max_duration !== '') {
    requestParams.max_duration = clampInt(params.max_duration, 0, 86400, 86400);
  }
  if (typeof params.added_after === 'string' && params.added_after.trim()) {
    requestParams.added_after = params.added_after.trim();
  }
  if (typeof params.added_before === 'string' && params.added_before.trim()) {
    requestParams.added_before = params.added_before.trim();
  }

  const result = await fetchEporner('/video/search/', requestParams);
  if (!result.ok) return result;

  const payload = result.data;
  const videos = Array.isArray(payload?.videos) ? payload.videos : [];

  return {
    ok: true,
    status: 'ok',
    data: {
      count: Number(payload?.count) || videos.length,
      start: Number(payload?.start) || 0,
      per_page: Number(payload?.per_page) || perPage,
      page: Number(payload?.page) || page,
      time_ms: Number(payload?.time_ms) || 0,
      total_count: Number(payload?.total_count) || 0,
      total_pages: Number(payload?.total_pages) || 0,
      videos,
    },
  };
}

/**
 * GET /video/id/
 * Requests `fields=categories,pornstars,quality` only on the detail view.
 * Explicitly distinguishes HTTP 200 `[]` (removed / non-existent) from HTTP 503.
 */
export const getVideoById = cache(async function getVideoById(id) {
  const cleanId = typeof id === 'string' ? id.trim() : '';
  if (!VIDEO_ID_REGEX.test(cleanId)) {
    return {
      ok: false,
      status: 'not_found',
      httpStatus: 200,
      title: 'ID video không hợp lệ',
      message: 'Mã video phải gồm đúng 11 ký tự chữ và số.',
    };
  }

  const result = await fetchEporner('/video/id/', {
    id: cleanId,
    thumbsize: 'big',
    thumbs: 'default',
    fields: 'categories,pornstars,quality',
    format: 'json',
  });

  if (!result.ok) return result;

  // Per OpenAPI v2.1.0: removed / unplayable / unknown video returns HTTP 200 with `[]`
  if (Array.isArray(result.data) || !result.data?.id) {
    return {
      ok: false,
      status: 'not_found',
      httpStatus: 200,
      title: 'Video không tồn tại',
      message: 'Video này đã bị gỡ, không thể phát hoặc chưa từng tồn tại.',
    };
  }

  return {
    ok: true,
    status: 'ok',
    data: result.data,
  };
});

/**
 * GET /categories/
 * Returns the full Eporner category reference list (cached 1h).
 */
export async function listCategories() {
  const result = await fetchEporner(
    '/categories/',
    {},
    { revalidate: REFERENCE_REVALIDATE_SECONDS }
  );
  if (!result.ok) return result;

  const categories = Array.isArray(result.data?.categories)
    ? result.data.categories
    : [];

  return {
    ok: true,
    status: 'ok',
    data: {
      count: Number(result.data?.count) || categories.length,
      categories,
    },
  };
}

/**
 * GET /pornstars/
 * Returns the performer directory, most popular first (cached 1h).
 */
export async function listPornstars(params = {}) {
  const page = clampInt(params.page, 1, 100000, 1);
  const perPage = clampInt(params.per_page, 1, 100, 36);

  const result = await fetchEporner(
    '/pornstars/',
    {
      page,
      per_page: perPage,
    },
    { revalidate: REFERENCE_REVALIDATE_SECONDS }
  );
  if (!result.ok) return result;

  const payload = result.data;
  const pornstars = Array.isArray(payload?.pornstars) ? payload.pornstars : [];

  return {
    ok: true,
    status: 'ok',
    data: {
      count: Number(payload?.count) || pornstars.length,
      page: Number(payload?.page) || page,
      per_page: Number(payload?.per_page) || perPage,
      total_count: Number(payload?.total_count) || 0,
      total_pages: Number(payload?.total_pages) || 0,
      pornstars,
    },
  };
}
