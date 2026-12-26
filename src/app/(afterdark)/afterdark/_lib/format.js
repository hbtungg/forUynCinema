// Formatting and URL searchParams helpers for Vault

export const VAULT_ORDER_OPTIONS = [
  { value: 'latest', label: 'Mới nhất' },
  { value: 'most-popular', label: 'Phổ biến nhất' },
  { value: 'top-weekly', label: 'Hot tuần' },
  { value: 'top-monthly', label: 'Hot tháng' },
  { value: 'top-rated', label: 'Đánh giá cao' },
  { value: 'longest', label: 'Dài nhất' },
  { value: 'shortest', label: 'Ngắn nhất' },
];

export const VAULT_DURATION_OPTIONS = [
  { value: '', label: 'Mọi thời lượng', min: undefined, max: undefined },
  { value: 'short', label: 'Dưới 10 phút', min: undefined, max: 600 },
  { value: 'medium', label: '10 – 30 phút', min: 600, max: 1800 },
  { value: 'long', label: 'Trên 30 phút', min: 1800, max: undefined },
];

export const VAULT_LQ_OPTIONS = [
  { value: '1', label: 'Tất cả chất lượng' },
  { value: '0', label: 'Chỉ HD / Chất lượng cao' },
];

export const VAULT_GAY_OPTIONS = [
  { value: '0', label: 'Mặc định' },
  { value: '1', label: 'Bao gồm Gay' },
  { value: '2', label: 'Chỉ Gay' },
];

const ORDER_VALUE_SET = new Set(VAULT_ORDER_OPTIONS.map((o) => o.value));
const DURATION_MAP = new Map(VAULT_DURATION_OPTIONS.map((o) => [o.value, o]));

function pickFirst(value) {
  if (Array.isArray(value)) return value[0] ?? '';
  return typeof value === 'string' ? value : '';
}

/**
 * Format duration from length_sec into H:MM:SS (if >= 1h) or M:SS.
 * Avoids Eporner's unfolded length_min like "125:30".
 */
export function formatDuration(lengthSec, fallbackLengthMin = '') {
  const total = Number(lengthSec);
  if (!Number.isFinite(total) || total <= 0) {
    return fallbackLengthMin || '0:00';
  }
  const sec = Math.floor(total % 60);
  const totalMin = Math.floor(total / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;

  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(sec)}`;
  }
  return `${mins}:${pad(sec)}`;
}

/**
 * Compact view count formatting: 260221 -> "260.2K", 1450000 -> "1.5M".
 */
export function formatViews(views) {
  const num = Number(views);
  if (!Number.isFinite(num) || num < 0) return '0';
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return num.toLocaleString('en-US');
}

/**
 * Normalize rating string ("4.13" -> "4.13", invalid or 0 -> null).
 */
export function formatRate(rate) {
  const num = Number.parseFloat(String(rate));
  if (!Number.isFinite(num) || num <= 0) return null;
  return num.toFixed(2);
}

/**
 * Format Eporner `added` ("YYYY-MM-DD hh:mm:ss" CET) -> "DD/MM/YYYY" safely.
 */
export function formatAddedDate(added) {
  if (typeof added !== 'string') return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(added.trim());
  if (!match) return added;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Parse comma-separated keywords into a deduplicated array of tags.
 */
export function parseKeywords(keywords, limit = 12) {
  if (typeof keywords !== 'string' || !keywords.trim()) return [];
  const seen = new Set();
  const list = [];
  for (const raw of keywords.split(',')) {
    const tag = raw.trim();
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    list.push(tag);
    if (list.length >= limit) break;
  }
  return list;
}

/**
 * Parse Next.js searchParams into clean filter state + Eporner API params.
 */
export function parseVaultSearchParams(rawParams = {}) {
  const q = pickFirst(rawParams.q).trim().slice(0, 120);
  const cat = pickFirst(rawParams.cat).trim().slice(0, 60);
  const rawOrder = pickFirst(rawParams.order).trim();
  const order = ORDER_VALUE_SET.has(rawOrder) ? rawOrder : 'latest';

  const rawDur = pickFirst(rawParams.dur).trim();
  const durOption = DURATION_MAP.get(rawDur) || DURATION_MAP.get('');
  const dur = durOption.value;

  const rawLq = pickFirst(rawParams.lq).trim();
  const lq = rawLq === '0' ? '0' : '1';

  const rawGay = pickFirst(rawParams.gay).trim();
  const gay = rawGay === '1' || rawGay === '2' ? rawGay : '0';

  const parsedPage = Number.parseInt(pickFirst(rawParams.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const browse = pickFirst(rawParams.browse) === '1';

  // Combine category slug/name and free-text query cleanly for Eporner /video/search/
  const queryParts = [];
  if (cat) queryParts.push(cat.replace(/-/g, ' '));
  if (q) queryParts.push(q);
  const apiQuery = queryParts.length > 0 ? queryParts.join(' ') : 'all';

  const isBrowseMode = Boolean(
    browse ||
      q ||
      cat ||
      order !== 'latest' ||
      dur ||
      lq !== '1' ||
      gay !== '0' ||
      page > 1
  );

  return {
    isBrowseMode,
    filters: { q, cat, order, dur, lq, gay, page, browse },
    apiParams: {
      query: apiQuery,
      order,
      page,
      per_page: 24,
      lq: Number(lq),
      gay: Number(gay),
      min_duration: durOption.min,
      max_duration: durOption.max,
      thumbsize: 'medium',
    },
  };
}

/**
 * Build a clean /afterdark URL omitting default values.
 */
export function buildVaultUrl(filters = {}) {
  const sp = new URLSearchParams();
  if (filters.browse) sp.set('browse', '1');
  if (filters.q) sp.set('q', filters.q);
  if (filters.cat) sp.set('cat', filters.cat);
  if (filters.order && filters.order !== 'latest') sp.set('order', filters.order);
  if (filters.dur) sp.set('dur', filters.dur);
  if (filters.lq && filters.lq !== '1') sp.set('lq', String(filters.lq));
  if (filters.gay && filters.gay !== '0') sp.set('gay', String(filters.gay));
  if (filters.page && Number(filters.page) > 1) sp.set('page', String(filters.page));

  const qs = sp.toString();
  return qs ? `/afterdark?${qs}` : '/afterdark';
}
