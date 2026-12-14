const NGUONC_API = "https://phim.nguonc.com/api";
const KKPHIM_API = "https://phimapi.com";
const CLIENT_FETCH_TIMEOUT = 8000;
const SERVER_FETCH_TIMEOUT = 3500;
const CLIENT_NGUONC_TIMEOUT = 4000;
const SERVER_NGUONC_TIMEOUT = 2500;
const NGUONC_COOLDOWN_MS = 60 * 1000;
const KKPHIM_COOLDOWN_MS = 45 * 1000;
const HEDGE_DELAY_MS = 450;
const CLIENT_CACHE_TTL_MS = 3 * 60 * 1000;
const CLIENT_CACHE_MAX_ENTRIES = 60;

let nguoncBlockedUntil = 0;
let kkphimBlockedUntil = 0;

const clientMemoryCache = new Map();
const clientInFlight = new Map();

function isBrowser() {
  return typeof window !== "undefined";
}

function readClientCache(key) {
  if (!isBrowser()) return null;
  const entry = clientMemoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.time > CLIENT_CACHE_TTL_MS) {
    clientMemoryCache.delete(key);
    return null;
  }
  return entry.value;
}

function writeClientCache(key, value) {
  if (!isBrowser() || !value) return;
  if (clientMemoryCache.has(key)) {
    clientMemoryCache.delete(key);
  } else if (clientMemoryCache.size >= CLIENT_CACHE_MAX_ENTRIES) {
    const oldestKey = clientMemoryCache.keys().next().value;
    if (oldestKey !== undefined) clientMemoryCache.delete(oldestKey);
  }
  clientMemoryCache.set(key, { time: Date.now(), value });
}

export function primeMovieDetailCache(slug, data) {
  if (!isBrowser() || !slug || !data?.movie) return;
  writeClientCache(`detail:auto:${slug}`, data);
  const provider = data.movie.provider || data.source;
  if (provider === "nguonc" || provider === "kkphim") {
    writeClientCache(`detail:${provider}:${slug}`, data);
  }
}

async function withClientCache(key, loader, { skipCache = false, skipInFlight = false } = {}) {
  if (!isBrowser() || skipCache) return loader();
  const cached = readClientCache(key);
  if (cached) return cached;
  if (!skipInFlight && clientInFlight.has(key)) return clientInFlight.get(key);

  const promise = Promise.resolve()
    .then(loader)
    .then((result) => {
      if (hasProviderData(result)) {
        writeClientCache(key, result);
      }
      return result;
    })
    .finally(() => {
      if (!skipInFlight) clientInFlight.delete(key);
    });

  if (!skipInFlight) clientInFlight.set(key, promise);
  return promise;
}

const COUNTRY_SLUGS = new Set([
  "han-quoc",
  "trung-quoc",
  "nhat-ban",
  "thai-lan",
  "au-my",
  "dai-loan",
  "an-do",
  "hong-kong",
  "viet-nam",
  "phap",
  "duc",
  "anh",
  "canada",
]);

const LIST_TYPES = new Set([
  "phim-bo",
  "phim-le",
  "tv-shows",
  "hoat-hinh",
  "phim-vietsub",
  "phim-thuyet-minh",
  "phim-long-tieng",
]);

function createCanonicalKey(movie = {}) {
  // Ưu tiên origin_name (tên gốc không dịch) để key nhất quán giữa các provider.
  // Fallback về name (tên tiếng Việt) rồi slug nếu không có tên gốc.
  const title = movie.origin_name || movie.original_name || movie.name || movie.slug || "";
  const year = movie.year || "";
  const normalized = `${title}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  // Nếu sau normalize vẫn rỗng (slug toàn ký tự đặc biệt), dùng slug thô làm fallback
  const base = normalized || (movie.slug || "unknown").replace(/[^a-z0-9-]/g, "");
  return base + (year ? `-${year}` : "");
}

function withTimeout(ms) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  return { controller, timeout };
}

function parseRetryAfterMs(headerValue, fallbackMs) {
  if (!headerValue) return fallbackMs;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(120 * 1000, Math.max(15 * 1000, Math.round(seconds * 1000)));
  }
  return fallbackMs;
}

async function safeFetchJson(url, options = {}) {
  const { timeout: customTimeout, signal: externalSignal, provider, ...fetchOptions } = options;
  const defaultTimeout = isBrowser() ? CLIENT_FETCH_TIMEOUT : SERVER_FETCH_TIMEOUT;
  const { controller, timeout } = withTimeout(customTimeout || defaultTimeout);
  const signal = externalSignal ? AbortSignal.any([externalSignal, controller.signal]) : controller.signal;
  const serverCacheOptions =
    typeof window === "undefined" && !fetchOptions.cache
      ? { next: fetchOptions.next ?? { revalidate: 300 } }
      : {};
  try {
    const res = await fetch(url, {
      ...serverCacheOptions,
      ...fetchOptions,
      signal,
      headers: {
        Accept: "application/json",
        ...fetchOptions.headers,
      },
    });
    if (res.status === 429) {
      const retryMs = parseRetryAfterMs(
        res.headers.get("retry-after"),
        provider === "kkphim" ? KKPHIM_COOLDOWN_MS : NGUONC_COOLDOWN_MS
      );
      if (provider === "kkphim") {
        kkphimBlockedUntil = Date.now() + retryMs;
      } else if (provider === "nguonc") {
        nguoncBlockedUntil = Date.now() + retryMs;
      }
      return null;
    }
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function buildUrl(base, path, params = {}) {
  const url = new URL(`${base}/${path}`.replace(/([^:]\/)\/+/g, "$1"));
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  });
  return url.toString();
}

function buildNguoncUrl(path, params = {}) {
  if (typeof window === "undefined") {
    return buildUrl(NGUONC_API, path, params);
  }

  const url = new URL("/api/movies", window.location.origin);
  url.searchParams.set("path", path);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  });
  return url.toString();
}

function logProviderInfo(message, payload = {}) {
  if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
    console.info(`[Movie API] ${message}`, payload);
  }
}

function logProviderWarning(message, payload = {}) {
  if (typeof window !== "undefined") {
    console.warn(`[Movie API] ${message}`, payload);
  }
}

function hasProviderData(result) {
  return Boolean(result?.items?.length || result?.movie);
}

function logNguoncProxyError(data, context = {}) {
  if (data?._proxyError) {
    logProviderWarning("NguonC lỗi hoặc bị chặn, chuyển sang nguồn dự phòng.", {
      ...context,
      ...data._proxyError,
    });
  }
}

function extractM3u8FromEmbed(embedUrl = "") {
  if (!embedUrl || typeof embedUrl !== "string") return "";
  try {
    const parsed = new URL(embedUrl);
    const inner = parsed.searchParams.get("url");
    if (inner && /^https:\/\//i.test(inner) && /\.m3u8(\?|$)/i.test(inner)) {
      return inner;
    }
  } catch {
    return "";
  }
  return "";
}

function normalizeEpisode(ep = {}) {
  const embed = ep.embed || ep.link_embed || ep.link || ep.url || "";
  const m3u8 = ep.m3u8 || ep.link_m3u8 || extractM3u8FromEmbed(embed);
  return {
    ...ep,
    name: ep.name || ep.title || ep.episode || "1",
    slug: ep.slug || ep.name || ep.title || "1",
    embed,
    m3u8,
  };
}

function normalizeServer(server = {}) {
  const items = server.items || server.server_data || [];
  return {
    ...server,
    server_name: server.server_name || server.name || "Nguồn phim",
    items: items.map(normalizeEpisode),
    server_data: items.map(normalizeEpisode),
  };
}

function resolveImageUrl(raw, cdnBase) {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!cdnBase) return trimmed;
  try {
    return new URL(trimmed, cdnBase.endsWith("/") ? cdnBase : `${cdnBase}/`).href;
  } catch {
    return trimmed;
  }
}

function normalizeMovie(movie = {}, provider = "nguonc", cdnBase = "") {
  const categoryList = Array.isArray(movie.category) ? movie.category : [];
  const countryList = Array.isArray(movie.country) ? movie.country : [];
  const episodes = (movie.episodes || []).map(normalizeServer);
  const rawThumb = movie.thumb_url || movie.thumb || movie.poster_url || "";
  const rawPoster = movie.poster_url || movie.poster || movie.thumb_url || "";
  const normalized = {
    ...movie,
    provider: movie.provider || provider,
    providerSlug: movie.providerSlug || movie.slug,
    canonicalKey: movie.canonicalKey || createCanonicalKey(movie),
    description:
      movie.description ||
      movie.content ||
      movie.desc ||
      movie.summary ||
      movie.overview ||
      movie.plot ||
      "",
    thumb_url: resolveImageUrl(rawThumb, cdnBase),
    poster_url: resolveImageUrl(rawPoster, cdnBase),
    origin_name: movie.origin_name || movie.original_name || "",
    original_name: movie.original_name || movie.origin_name || "",
    episode_current: movie.episode_current || movie.current_episode || movie.episode || "Full",
    current_episode: movie.current_episode || movie.episode_current || movie.episode || "Full",
    language: movie.language || movie.lang || "",
    quality: movie.quality || "",
    time: movie.time || movie.duration || "",
    category: Array.isArray(movie.category)
      ? { "3": { list: categoryList } }
      : movie.category || { "3": { list: [] } },
    country: Array.isArray(movie.country)
      ? { "4": { list: countryList } }
      : movie.country || { "4": { list: [] } },
    episodes,
  };
  normalized.canonicalKey = normalized.canonicalKey || createCanonicalKey(normalized);
  return normalized;
}

function normalizeListResponse(data, provider = "nguonc") {
  const dataNode = data?.data || data || {};
  const items = dataNode.items || data?.items || [];
  const params = dataNode.params || {};
  const cdnBase =
    dataNode.APP_DOMAIN_CDN_IMAGE ||
    data?.APP_DOMAIN_CDN_IMAGE ||
    (provider === "kkphim" ? "https://phimimg.com" : "https://phim.nguonc.com");
  const pagination = dataNode.pagination || dataNode.paginate || data?.pagination || data?.paginate || {};
  const totalPages =
    pagination.total_pages ||
    pagination.total_page ||
    pagination.totalPages ||
    params.pagination?.totalPages ||
    params.pagination?.total_pages ||
    (params.pagination?.totalItems ? Math.ceil(params.pagination.totalItems / (params.pagination.totalItemsPerPage || 24)) : 0) ||
    dataNode.total_pages ||
    1;

  return {
    ...data,
    items: items.map((item) => normalizeMovie(item, provider, cdnBase)),
    paginate: {
      ...pagination,
      current_page: pagination.current_page || pagination.currentPage || params.pagination?.currentPage || 1,
      total_pages: totalPages,
      total_page: totalPages,
    },
    source: provider,
  };
}

function normalizeDetailResponse(data, provider = "nguonc") {
  const movie = data?.movie || data?.data?.movie || null;
  const episodes = data?.episodes || data?.data?.episodes || movie?.episodes || [];
  if (!movie) return { movie: null, episodes: [], source: provider };
  const cdnBase =
    data?.data?.APP_DOMAIN_CDN_IMAGE ||
    data?.APP_DOMAIN_CDN_IMAGE ||
    (provider === "kkphim" ? "https://phimimg.com" : "https://phim.nguonc.com");
  const normalizedMovie = normalizeMovie({ ...movie, episodes }, provider, cdnBase);
  return {
    ...data,
    movie: normalizedMovie,
    episodes: normalizedMovie.episodes,
    source: provider,
  };
}

async function fetchNguonc(path, params = {}, options) {
  if (Date.now() < nguoncBlockedUntil) return null;
  const data = await safeFetchJson(buildNguoncUrl(path, params), {
    provider: "nguonc",
    timeout: isBrowser() ? CLIENT_NGUONC_TIMEOUT : SERVER_NGUONC_TIMEOUT,
    ...options,
  });
  if (!data || data._proxyError) {
    nguoncBlockedUntil = Date.now() + NGUONC_COOLDOWN_MS;
  }
  return data;
}

async function fetchKkphim(path, params = {}, options) {
  if (Date.now() < kkphimBlockedUntil) return null;
  const data = await safeFetchJson(buildUrl(KKPHIM_API, path, params), {
    provider: "kkphim",
    ...options,
  });
  return data;
}

async function runProviderCall(provider, fn, normalize) {
  const raw = await fn();
  if (provider === "nguonc") {
    logNguoncProxyError(raw, { provider });
  }
  const normalized = raw ? normalize(raw, provider) : null;
  return { provider, raw, normalized, valid: hasProviderData(normalized) };
}

async function withHedgedFallback({ firstProvider, secondProvider, loaders, normalize, empty, signal, distinguishUnavailable }) {
  const firstPromise = runProviderCall(firstProvider, loaders[firstProvider], normalize);

  // On server or when distinguishUnavailable needs both raw payloads cleanly, keep deterministic sequential fallback
  // (on server, KKPhim is already tried first so there is no Cloudflare 4s stall).
  if (!isBrowser() || distinguishUnavailable) {
    const first = await firstPromise;
    if (first.valid) {
      logProviderInfo(`Đang dùng API ${firstProvider === "nguonc" ? "NguonC" : "KKPhim"}.`, {
        provider: firstProvider,
        items: first.normalized.items?.length,
        movie: Boolean(first.normalized.movie),
      });
      return first.normalized;
    }

    signal?.throwIfAborted();
    const second = await runProviderCall(secondProvider, loaders[secondProvider], normalize);
    signal?.throwIfAborted();
    if (second.valid) {
      logProviderInfo(`Đang dùng API ${secondProvider === "nguonc" ? "NguonC" : "KKPhim"}.`, {
        provider: secondProvider,
        items: second.normalized.items?.length,
        movie: Boolean(second.normalized.movie),
      });
      return second.normalized;
    }

    if (distinguishUnavailable) {
      const validList = [first.raw, second.raw].some(
        (data) => !data?._proxyError && Array.isArray(data?.data?.items || data?.items)
      );
      if (!validList) throw new Error("Movie search providers unavailable");
      return empty;
    }

    logProviderWarning("Không có API phim nào trả dữ liệu hợp lệ.", {
      tried: [firstProvider, secondProvider],
    });
    return empty;
  }

  // Client-side hedged fallback: if primary doesn't return valid data within HEDGE_DELAY_MS,
  // start secondary in parallel and return whichever succeeds first.
  const hedge = await new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ timedOut: true });
      }
    }, HEDGE_DELAY_MS);

    firstPromise.then((res) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve({ timedOut: false, first: res });
      }
    });
  });

  if (!hedge.timedOut && hedge.first?.valid) {
    return hedge.first.normalized;
  }

  signal?.throwIfAborted();
  const secondPromise = runProviderCall(secondProvider, loaders[secondProvider], normalize);

  if (!hedge.timedOut) {
    // Primary already finished and had no valid data; just await secondary.
    const second = await secondPromise;
    signal?.throwIfAborted();
    if (second.valid) return second.normalized;
    logProviderWarning("Không có API phim nào trả dữ liệu hợp lệ.", {
      tried: [firstProvider, secondProvider],
    });
    return empty;
  }

  // Both are now in flight: resolve as soon as either returns valid data.
  const winner = await new Promise((resolve) => {
    let pendingCount = 2;
    let resolved = false;
    const onSettled = (res) => {
      if (resolved) return;
      if (res.valid) {
        resolved = true;
        resolve(res.normalized);
        return;
      }
      pendingCount -= 1;
      if (pendingCount === 0) {
        resolved = true;
        resolve(null);
      }
    };
    firstPromise.then(onSettled);
    secondPromise.then(onSettled);
  });

  signal?.throwIfAborted();
  if (winner) return winner;

  logProviderWarning("Không có API phim nào trả dữ liệu hợp lệ.", {
    tried: [firstProvider, secondProvider],
  });
  return empty;
}

async function withFallback({ nguonc, kkphim, normalize, empty, signal, distinguishUnavailable }) {
  // Prefer KKPhim first on both Server (avoids Cloudflare blocks on phim.nguonc.com)
  // and Browser (direct User IP fetch to phimapi.com instead of routing every user through Vercel /api/movies).
  const firstProvider = "kkphim";
  const secondProvider = "nguonc";
  return withHedgedFallback({
    firstProvider,
    secondProvider,
    loaders: { nguonc, kkphim },
    normalize,
    empty,
    signal,
    distinguishUnavailable,
  });
}

async function withPreferredFallback({ preferredProvider, nguonc, kkphim, normalize, empty }) {
  if (!preferredProvider) {
    return withFallback({ nguonc, kkphim, normalize, empty });
  }

  const providerOrder = preferredProvider === "kkphim"
    ? ["kkphim", "nguonc"]
    : ["nguonc", "kkphim"];

  for (const provider of providerOrder) {
    const res = await runProviderCall(provider, provider === "nguonc" ? nguonc : kkphim, normalize);
    if (res.valid) {
      logProviderInfo(`Đang dùng API ${provider === "nguonc" ? "NguonC" : "KKPhim"}.`, {
        provider,
        items: res.normalized.items?.length,
        movie: Boolean(res.normalized.movie),
      });
      return res.normalized;
    }
  }

  logProviderWarning("Không có API phim nào trả dữ liệu hợp lệ.", {
    tried: providerOrder,
  });
  return empty;
}

export async function getProviderMovies(page = 1) {
  return withClientCache(`movies:${page}`, () =>
    withFallback({
      nguonc: () => fetchNguonc("films/phim-moi-cap-nhat", { page }),
      kkphim: () => fetchKkphim("danh-sach/phim-moi-cap-nhat", { page }),
      normalize: normalizeListResponse,
      empty: { items: [], paginate: { total_pages: 1, total_page: 1 }, source: "empty" },
    })
  );
}

function normalizeTitleForMatch(text = "") {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizedMovieHasM3u8(detail) {
  const servers = detail?.movie?.episodes || detail?.episodes || [];
  return servers.some((srv) => {
    const items = srv?.items || srv?.server_data || [];
    return items.some((ep) => Boolean(ep?.m3u8 || ep?.link_m3u8));
  });
}

export async function getProviderMovieDetailWithHls(slug, movieName = "", preferredProvider = null, options = {}) {
  const cacheKey = `detail-hls:${preferredProvider || "auto"}:${slug}`;
  const result = await withClientCache(
    cacheKey,
    async () => {
      // 1. Always try KKPhim direct slug first unless user explicitly forced nguonc
      if (preferredProvider !== "nguonc") {
        const kkDirect = await runProviderCall("kkphim", () => fetchKkphim(`phim/${slug}`, {}, options), normalizeDetailResponse);
        if (kkDirect.valid && normalizedMovieHasM3u8(kkDirect.normalized)) {
          return kkDirect.normalized;
        }

        // 2. If KKPhim missed due to slug mismatch between NguonC & KKPhim, search KKPhim by title
        const cleanName = String(movieName || "").trim();
        if (!options?.signal?.aborted && cleanName && cleanName.toLowerCase() !== String(slug || "").toLowerCase()) {
          const searchRaw = await fetchKkphim("v1/api/tim-kiem", { keyword: cleanName, page: 1, limit: 6 }, options);
          const searchNorm = searchRaw ? normalizeListResponse(searchRaw, "kkphim") : null;
          const candidates = searchNorm?.items || [];
          const targetNorm = normalizeTitleForMatch(cleanName);
          const match = candidates.find((item) => {
            const n1 = normalizeTitleForMatch(item.name);
            const n2 = normalizeTitleForMatch(item.origin_name);
            return (n1 && n1 === targetNorm) || (n2 && n2 === targetNorm);
          }) || candidates.find((item) => {
            const n1 = normalizeTitleForMatch(item.name);
            return n1 && targetNorm && (n1.includes(targetNorm) || targetNorm.includes(n1));
          });

          if (!options?.signal?.aborted && match?.slug && match.slug !== slug) {
            const kkByTitle = await runProviderCall("kkphim", () => fetchKkphim(`phim/${match.slug}`, {}, options), normalizeDetailResponse);
            if (kkByTitle.valid && normalizedMovieHasM3u8(kkByTitle.normalized)) {
              return kkByTitle.normalized;
            }
          }
        }

        if (kkDirect.valid) {
          return kkDirect.normalized;
        }
      }

      if (options?.signal?.aborted) {
        return { movie: null, episodes: [], source: "empty" };
      }

      // 3. Fallback to standard preferred provider lookup
      return getProviderMovieDetail(slug, preferredProvider, options);
    },
    { skipInFlight: Boolean(options?.signal) }
  );

  if (isBrowser() && result?.movie) {
    primeMovieDetailCache(slug, result);
  }
  return result;
}

export async function getProviderMovieDetail(slug, preferredProvider = null, options = {}) {
  const cacheKey = `detail:${preferredProvider || "auto"}:${slug}`;
  const result = await withClientCache(
    cacheKey,
    () =>
      withPreferredFallback({
        preferredProvider,
        nguonc: () => fetchNguonc(`film/${slug}`, {}, options),
        kkphim: () => fetchKkphim(`phim/${slug}`, {}, options),
        normalize: normalizeDetailResponse,
        empty: { movie: null, episodes: [], source: "empty" },
      }),
    { skipInFlight: Boolean(options?.signal) }
  );
  if (isBrowser() && result?.movie) {
    primeMovieDetailCache(slug, result);
  }
  return result;
}

export async function searchProviderMovies(keyword, page = 1, options) {
  const cacheKey = `search:${String(keyword || "").trim().toLowerCase()}:${page}`;
  return withClientCache(
    cacheKey,
    () =>
      withFallback({
        nguonc: () => fetchNguonc("films/search", { keyword, page }, options),
        kkphim: () => fetchKkphim("v1/api/tim-kiem", { keyword, page, limit: 24 }, options),
        signal: options?.signal,
        distinguishUnavailable: options?.distinguishUnavailable,
        normalize: normalizeListResponse,
        empty: { items: [], paginate: { total_pages: 1, total_page: 1 }, source: "empty" },
      }),
    { skipInFlight: Boolean(options?.signal) }
  );
}

export async function getProviderMoviesByCategory(slug, page = 1, type = "", options) {
  return withClientCache(
    `category:${slug}:${page}:${type}`,
    () =>
      withFallback({
        nguonc: () => fetchNguonc(`films/the-loai/${slug}`, { page, ...(type && { type }) }, options),
        kkphim: () => fetchKkphim(`v1/api/the-loai/${slug}`, { page, limit: 24 }, options),
        signal: options?.signal,
        normalize: normalizeListResponse,
        empty: { items: [], paginate: { total_pages: 1, total_page: 1 }, source: "empty" },
      }),
    { skipInFlight: Boolean(options?.signal) }
  );
}

export async function getProviderMoviesByCountry(slug, page = 1, type = "") {
  return withClientCache(`country:${slug}:${page}:${type}`, () =>
    withFallback({
      nguonc: () => fetchNguonc(`films/quoc-gia/${slug}`, { page, ...(type && { type }) }),
      kkphim: () => fetchKkphim(`v1/api/quoc-gia/${slug}`, { page, limit: 24 }),
      normalize: normalizeListResponse,
      empty: { items: [], paginate: { total_pages: 1, total_page: 1 }, source: "empty" },
    })
  );
}

export async function getProviderMoviesByYear(slug, page = 1) {
  return withClientCache(`year:${slug}:${page}`, () =>
    withFallback({
      nguonc: () => fetchNguonc(`films/nam-phat-hanh/${slug}`, { page }),
      kkphim: () => fetchKkphim(`v1/api/nam/${slug}`, { page, limit: 24 }),
      normalize: normalizeListResponse,
      empty: { items: [], paginate: { total_pages: 1, total_page: 1 }, source: "empty" },
    })
  );
}

export async function getProviderList(typeList, page = 1) {
  if (typeList === "phim-moi-cap-nhat") return getProviderMovies(page);
  if (COUNTRY_SLUGS.has(typeList)) return getProviderMoviesByCountry(typeList, page);
  if (LIST_TYPES.has(typeList)) {
    return withClientCache(`list:${typeList}:${page}`, () =>
      withFallback({
        nguonc: () => fetchNguonc(`films/danh-sach/${typeList}`, { page }),
        kkphim: () => fetchKkphim(`v1/api/danh-sach/${typeList}`, { page, limit: 24 }),
        normalize: normalizeListResponse,
        empty: { items: [], paginate: { total_pages: 1, total_page: 1 }, source: "empty" },
      })
    );
  }
  return getProviderMoviesByCategory(typeList, page);
}

export async function getProviderCategories() {
  const cacheOpts = { next: { revalidate: 86400 } };
  const primary = await fetchKkphim("the-loai", {}, cacheOpts);
  if (Array.isArray(primary) && primary.length) return primary;
  const secondary = await fetchNguonc("the-loai", {}, cacheOpts);
  return secondary?.items || [];
}

export async function getProviderCountries() {
  const cacheOpts = { next: { revalidate: 86400 } };
  const primary = await fetchKkphim("quoc-gia", {}, cacheOpts);
  if (Array.isArray(primary) && primary.length) return primary;
  const secondary = await fetchNguonc("quoc-gia", {}, cacheOpts);
  return secondary?.items || [];
}

export async function getProviderRelatedMovies(categorySlug, limit = 8) {
  const data = await getProviderMoviesByCategory(categorySlug, 1);
  return data?.items?.slice(0, limit) || [];
}
