// Pure client-side localStorage store for Vault bookmarks, history, and recent searches.
// Zero MongoDB / server database touch.

const KEYS = {
  bookmarks: 'afterdark:bookmarks:v1',
  history: 'afterdark:history:v1',
  searches: 'afterdark:searches:v1',
};

const MAX_BOOKMARKS = 120;
const MAX_HISTORY = 40;
const MAX_SEARCHES = 8;
const STORAGE_EVENT = 'afterdark-storage-change';

export const EMPTY_STORAGE_LIST = Object.freeze([]);

const snapshotCache = {
  [KEYS.bookmarks]: { raw: undefined, list: EMPTY_STORAGE_LIST, ids: new Set() },
  [KEYS.history]: { raw: undefined, list: EMPTY_STORAGE_LIST },
  [KEYS.searches]: { raw: undefined, list: EMPTY_STORAGE_LIST },
};

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readList(key) {
  if (!isBrowser()) return EMPTY_STORAGE_LIST;
  const entry = snapshotCache[key];
  try {
    const raw = window.localStorage.getItem(key);
    if (entry && entry.raw === raw) {
      return entry.list;
    }
    const parsed = raw ? JSON.parse(raw) : EMPTY_STORAGE_LIST;
    const list = Array.isArray(parsed) ? parsed : EMPTY_STORAGE_LIST;
    if (entry) {
      entry.raw = raw;
      entry.list = list;
      if (key === KEYS.bookmarks) {
        entry.ids = new Set(list.map((v) => v?.id).filter(Boolean));
      }
    }
    return list;
  } catch {
    return EMPTY_STORAGE_LIST;
  }
}

function writeList(key, list) {
  if (!isBrowser()) return;
  try {
    const serialized = JSON.stringify(list);
    window.localStorage.setItem(key, serialized);
    const entry = snapshotCache[key];
    if (entry) {
      entry.raw = serialized;
      entry.list = list;
      if (key === KEYS.bookmarks) {
        entry.ids = new Set(list.map((v) => v?.id).filter(Boolean));
      }
    }
    window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key } }));
  } catch {
    // Ignore quota errors
  }
}

function toCompactVideo(video) {
  return {
    id: video.id,
    title: video.title || 'Untitled',
    views: Number(video.views) || 0,
    rate: video.rate || '',
    added: video.added || '',
    length_sec: Number(video.length_sec) || 0,
    length_min: video.length_min || '',
    default_thumb: video.default_thumb
      ? {
          src: video.default_thumb.src,
          width: video.default_thumb.width || 640,
          height: video.default_thumb.height || 360,
        }
      : null,
    savedAt: Date.now(),
  };
}

export function getBookmarks() {
  return readList(KEYS.bookmarks);
}

export function isBookmarked(videoId) {
  if (!videoId || !isBrowser()) return false;
  readList(KEYS.bookmarks);
  return snapshotCache[KEYS.bookmarks].ids.has(videoId);
}

export function toggleBookmark(video) {
  if (!video?.id) return false;
  const list = readList(KEYS.bookmarks);
  const exists = list.some((v) => v.id === video.id);
  if (exists) {
    writeList(
      KEYS.bookmarks,
      list.filter((v) => v.id !== video.id)
    );
    return false;
  }
  const next = [toCompactVideo(video), ...list].slice(0, MAX_BOOKMARKS);
  writeList(KEYS.bookmarks, next);
  return true;
}

export function clearBookmarks() {
  writeList(KEYS.bookmarks, []);
}

export function getHistory() {
  return readList(KEYS.history);
}

export function recordHistory(video) {
  if (!video?.id) return;
  const list = readList(KEYS.history).filter((v) => v.id !== video.id);
  const next = [toCompactVideo(video), ...list].slice(0, MAX_HISTORY);
  writeList(KEYS.history, next);
}

export function removeHistoryItem(videoId) {
  const list = readList(KEYS.history).filter((v) => v.id !== videoId);
  writeList(KEYS.history, list);
}

export function clearHistory() {
  writeList(KEYS.history, []);
}

export function getRecentSearches() {
  return readList(KEYS.searches);
}

export function addRecentSearch(term) {
  const clean = typeof term === 'string' ? term.trim() : '';
  if (!clean) return;
  const list = readList(KEYS.searches).filter(
    (item) => item.toLowerCase() !== clean.toLowerCase()
  );
  writeList(KEYS.searches, [clean, ...list].slice(0, MAX_SEARCHES));
}

export function removeRecentSearch(term) {
  const list = readList(KEYS.searches).filter((item) => item !== term);
  writeList(KEYS.searches, list);
}

export function subscribeVaultStorage(callback, scope = null) {
  if (!isBrowser()) return () => {};
  const targetKey = scope ? KEYS[scope] || scope : null;
  const onCustom = (event) => {
    if (!targetKey || event?.detail?.key === targetKey) {
      callback();
    }
  };
  const onStorage = (event) => {
    if (!targetKey || !event?.key || event.key === targetKey) {
      callback();
    }
  };
  window.addEventListener(STORAGE_EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(STORAGE_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}
