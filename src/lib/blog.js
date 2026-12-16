// Shared constants, presets, validators, and safe formatters for Yahoo! 360°-style User Wall.

export const BLOG_PAGE_SIZE = 8;

export const BLOG_LIMITS = {
  blogTitle: 80,
  blogSubtitle: 160,
  bio: 360,
  motto: 160,
  hobbies: 200,
  blast: 160,
  musicTitle: 100,
  entryTitle: 140,
  entryContent: 15000,
  slugMin: 2,
  slugMax: 40,
  urlMax: 500,
};

export const BLOG_FONTS = [
  {
    id: 'system',
    label: 'Đồng bộ font Uynflix (Mặc định)',
    cssValue: 'var(--theme-font-body)',
  },
  {
    id: 'tahoma',
    label: 'Tahoma / Verdana (Cổ điển)',
    cssValue: 'Tahoma, Verdana, "Segoe UI", Arial, sans-serif',
  },
  {
    id: 'georgia',
    label: 'Times New Roman / Georgia (Nhật ký)',
    cssValue: 'Georgia, "Times New Roman", Times, serif',
  },
  {
    id: 'courier',
    label: 'Courier New (Máy chữ Retro)',
    cssValue: '"Courier New", Courier, monospace',
  },
];

export const BLOG_FONT_MAP = Object.fromEntries(BLOG_FONTS.map((f) => [f.id, f]));

export const BLOG_BORDER_STYLES = [
  { id: 'solid', label: 'Viền liền nét (Solid)' },
  { id: 'dashed', label: 'Viền nét đứt (Dashed)' },
];

export const BLOG_PRESETS = {
  'uynflix-sync': {
    id: 'uynflix-sync',
    label: 'Đồng bộ giao diện Uynflix',
    description: 'Tự động đổi màu theo theme Uynflix bạn đang dùng',
    syncWithAppTheme: true,
    theme: {
      preset: 'uynflix-sync',
      headerBannerUrl: '',
      pageBgColor: '#121212',
      pageBgImageUrl: '',
      moduleBgColor: '#0B0B0B',
      titleBarBgColor: '#1C1C1C',
      titleBarTextColor: '#FFFFFF',
      textColor: '#FFFFFF',
      linkColor: '#E8E8E8',
      borderColor: '#3A3A3A',
      borderStyle: 'solid',
      fontFamily: 'system',
    },
  },
  'yahoo-classic': {
    id: 'yahoo-classic',
    label: 'Yahoo Classic Blue',
    description: 'Xanh dương Yahoo! 360° huyền thoại năm 2006',
    theme: {
      preset: 'yahoo-classic',
      headerBannerUrl: '',
      pageBgColor: '#DCE8F5',
      pageBgImageUrl: '',
      moduleBgColor: '#FFFFFF',
      titleBarBgColor: '#3B6EA5',
      titleBarTextColor: '#FFFFFF',
      textColor: '#222222',
      linkColor: '#004B91',
      borderColor: '#7FA1C3',
      borderStyle: 'solid',
      fontFamily: 'tahoma',
    },
  },
  'diary-paper': {
    id: 'diary-paper',
    label: 'Giấy Nhật Ký',
    description: 'Tông giấy kem ấm áp, mực nâu cổ điển',
    theme: {
      preset: 'diary-paper',
      headerBannerUrl: '',
      pageBgColor: '#F2E8D5',
      pageBgImageUrl: '',
      moduleBgColor: '#FFFDF7',
      titleBarBgColor: '#8B5E3C',
      titleBarTextColor: '#FFF8EE',
      textColor: '#3A2A1E',
      linkColor: '#8C3B19',
      borderColor: '#C9AE8B',
      borderStyle: 'dashed',
      fontFamily: 'georgia',
    },
  },
  'retro-night': {
    id: 'retro-night',
    label: 'Đêm Khuya Retro',
    description: 'Nền đêm khuya 2000s, viền xanh lân tinh dịu mắt',
    theme: {
      preset: 'retro-night',
      headerBannerUrl: '',
      pageBgColor: '#111622',
      pageBgImageUrl: '',
      moduleBgColor: '#1B2233',
      titleBarBgColor: '#2E436E',
      titleBarTextColor: '#EAF2FF',
      textColor: '#DDE6F5',
      linkColor: '#7CC0FF',
      borderColor: '#48608F',
      borderStyle: 'solid',
      fontFamily: 'courier',
    },
  },
  'nostalgia-pastel': {
    id: 'nostalgia-pastel',
    label: 'Pastel Hoài Niệm',
    description: 'Hồng phấn & tím nhạt chuẩn blog tuổi teen xưa',
    theme: {
      preset: 'nostalgia-pastel',
      headerBannerUrl: '',
      pageBgColor: '#F6E9F2',
      pageBgImageUrl: '',
      moduleBgColor: '#FFFFFF',
      titleBarBgColor: '#B56B9B',
      titleBarTextColor: '#FFFFFF',
      textColor: '#3B2836',
      linkColor: '#9C2D77',
      borderColor: '#D6A4C4',
      borderStyle: 'dashed',
      fontFamily: 'tahoma',
    },
  },
};

export const BLOG_PRESET_LIST = Object.values(BLOG_PRESETS);

export const DEFAULT_BLOG_THEME = { ...BLOG_PRESETS['uynflix-sync'].theme };

export const BLOG_MOODS = [
  { id: 'happy', label: 'Vui vẻ', emoji: '😊' },
  { id: 'thoughtful', label: 'Trầm tư', emoji: '🤔' },
  { id: 'nostalgic', label: 'Hoài niệm', emoji: '🍂' },
  { id: 'listening', label: 'Đang nghe nhạc', emoji: '🎧' },
  { id: 'rainy', label: 'Mưa buồn', emoji: '🌧️' },
  { id: 'inspired', label: 'Hào hứng', emoji: '✨' },
  { id: 'tired', label: 'Mệt mỏi', emoji: '🥱' },
];

export const BLOG_MOOD_MAP = Object.fromEntries(BLOG_MOODS.map((m) => [m.id, m]));

export const BLOG_CATEGORIES = [
  { id: 'nhat-ky', label: 'Nhật ký' },
  { id: 'tan-man', label: 'Tản mạn' },
  { id: 'am-nhac', label: 'Âm nhạc' },
  { id: 'anh', label: 'Ảnh' },
  { id: 'phim-anh', label: 'Phim ảnh' },
];

export const BLOG_CATEGORY_MAP = Object.fromEntries(BLOG_CATEGORIES.map((c) => [c.id, c]));

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function sanitizeHexColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return fallback;
  if (trimmed.length === 4) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

export function sanitizeSafeUrl(value, maxLen = BLOG_LIMITS.urlMax) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, maxLen);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export function slugifyBlogUsername(raw = '') {
  const normalized = String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, BLOG_LIMITS.slugMax);
  return normalized;
}

export function normalizeBlogTheme(rawTheme = {}) {
  const source = rawTheme && typeof rawTheme === 'object' ? rawTheme : {};
  const presetId =
    typeof source.preset === 'string' && (BLOG_PRESETS[source.preset] || source.preset === 'custom')
      ? source.preset
      : 'uynflix-sync';
  const base = BLOG_PRESETS[presetId]?.theme || DEFAULT_BLOG_THEME;

  return {
    preset: presetId,
    headerBannerUrl: sanitizeSafeUrl(source.headerBannerUrl ?? base.headerBannerUrl),
    pageBgColor: sanitizeHexColor(source.pageBgColor, base.pageBgColor),
    pageBgImageUrl: sanitizeSafeUrl(source.pageBgImageUrl ?? base.pageBgImageUrl),
    moduleBgColor: sanitizeHexColor(source.moduleBgColor, base.moduleBgColor),
    titleBarBgColor: sanitizeHexColor(source.titleBarBgColor, base.titleBarBgColor),
    titleBarTextColor: sanitizeHexColor(source.titleBarTextColor, base.titleBarTextColor),
    textColor: sanitizeHexColor(source.textColor, base.textColor),
    linkColor: sanitizeHexColor(source.linkColor, base.linkColor),
    borderColor: sanitizeHexColor(source.borderColor, base.borderColor),
    borderStyle: source.borderStyle === 'dashed' ? 'dashed' : 'solid',
    fontFamily: BLOG_FONT_MAP[source.fontFamily] ? source.fontFamily : base.fontFamily,
  };
}

/**
 * Parse a user-supplied music URL into either a direct audio player source
 * or a safe YouTube/Spotify embed (never autoplays).
 */
export function parseMusicSource(rawUrl = '') {
  const safeUrl = sanitizeSafeUrl(rawUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    // YouTube
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host === 'music.youtube.com') {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
          originalUrl: safeUrl,
        };
      }
    }

    // Spotify
    if (host === 'open.spotify.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const offset = parts[0] === 'embed' ? 1 : 0;
      const type = parts[offset];
      const itemId = parts[offset + 1];
      if (['track', 'album', 'playlist'].includes(type) && /^[a-zA-Z0-9]{10,40}$/.test(itemId || '')) {
        return {
          kind: 'spotify',
          embedUrl: `https://open.spotify.com/embed/${type}/${itemId}?utm_source=generator`,
          originalUrl: safeUrl,
        };
      }
    }

    // Direct audio file (mp3, ogg, wav, m4a, aac)
    if (/\.(mp3|ogg|wav|m4a|aac)(\?.*)?$/i.test(parsed.pathname)) {
      return {
        kind: 'audio',
        audioUrl: safeUrl,
        originalUrl: safeUrl,
      };
    }

    // Fallback: treat other https URLs as external audio link (manual audio element attempt)
    return {
      kind: 'audio',
      audioUrl: safeUrl,
      originalUrl: safeUrl,
    };
  } catch {
    return null;
  }
}

const VI_WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export function formatBlogDateTime(isoOrDate) {
  if (!isoOrDate) return '';
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (t) => parts.find((p) => p.type === t)?.value || '';
    const weekdayIdx = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    const weekdayLabel = weekdayIdx >= 0 ? VI_WEEKDAYS[weekdayIdx] : '';
    return `${weekdayLabel}, ${get('day')}/${get('month')}/${get('year')} - ${get('hour')}:${get('minute')}`;
  } catch {
    return date.toLocaleString('vi-VN');
  }
}

export function formatBlastTimestamp(isoOrDate) {
  if (!isoOrDate) return '';
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return formatBlogDateTime(date);
}

/**
 * Parse safe inline formatting tokens for blog entry lines (no HTML injection).
 * Supports:
 *  - **bold**
 *  - *italic*
 *  - ![alt](https://...)  (inline/standalone image)
 *  - [label](https://...) (link)
 */
export function tokenizeInlineFormatting(line = '') {
  const tokens = [];
  const pattern = /!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    if (match[2]) {
      const safeSrc = sanitizeSafeUrl(match[2]);
      if (safeSrc) {
        tokens.push({ type: 'image', alt: match[1] || 'Ảnh minh họa', src: safeSrc });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[4]) {
      const safeHref = sanitizeSafeUrl(match[4]);
      if (safeHref) {
        tokens.push({ type: 'link', label: match[3], href: safeHref });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[5]) {
      tokens.push({ type: 'bold', value: match[5] });
    } else if (match[6]) {
      tokens.push({ type: 'italic', value: match[6] });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) });
  }
  return tokens;
}
