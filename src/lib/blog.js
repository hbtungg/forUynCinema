// Shared constants, presets, validators, and safe formatters for Yahoo! 360°-style User Wall.

export const BLOG_PAGE_SIZE = 8;
export const BLOG_COMMENT_PAGE_SIZE = 5;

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
  commentContent: 500,
  slugMin: 2,
  slugMax: 40,
  urlMax: 500,
};

export function sanitizeBlogComment(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, BLOG_LIMITS.commentContent);
}

export const BLOG_FONTS = [
  {
    id: 'tahoma',
    label: 'Tahoma / Verdana (Yahoo! 360°)',
    cssValue: 'Tahoma, Verdana, "Segoe UI", Arial, sans-serif',
  },
  {
    id: 'system',
    label: 'Font hiện đại Uynflix',
    cssValue: 'var(--theme-font-body)',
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
  'cyber-neon': {
    id: 'cyber-neon',
    label: 'Cyber Neon Y2K',
    description: 'Tím đậm • Hồng neon • Cyan phát sáng chuẩn Y2K',
    bannerGradient: 'linear-gradient(125deg, #4c1d95 0%, #be185d 52%, #0891b2 100%)',
    blastGradient: 'linear-gradient(90deg, rgba(236,72,153,0.22) 0%, rgba(34,211,238,0.16) 100%)',
    glowColor: 'rgba(236, 72, 153, 0.35)',
    theme: {
      preset: 'cyber-neon',
      headerBannerUrl: '',
      pageBgColor: '#120826',
      pageBgImageUrl: '',
      moduleBgColor: '#1A0F33',
      titleBarBgColor: '#5B21B6',
      titleBarTextColor: '#FFFFFF',
      textColor: '#F8FAFC',
      linkColor: '#67E8F9',
      borderColor: '#EC4899',
      borderStyle: 'solid',
      fontFamily: 'tahoma',
    },
  },
  'pastel-candy': {
    id: 'pastel-candy',
    label: 'Kẹo Ngọt Pastel',
    description: 'Hồng đào • Tím lavender • Vàng kem ngọt ngào',
    bannerGradient: 'linear-gradient(125deg, #f472b6 0%, #c084fc 55%, #fbbf24 100%)',
    blastGradient: 'linear-gradient(90deg, rgba(244,114,182,0.18) 0%, rgba(251,191,36,0.18) 100%)',
    glowColor: 'rgba(244, 114, 182, 0.32)',
    theme: {
      preset: 'pastel-candy',
      headerBannerUrl: '',
      pageBgColor: '#FDF2F8',
      pageBgImageUrl: '',
      moduleBgColor: '#FFFFFF',
      titleBarBgColor: '#DB2777',
      titleBarTextColor: '#FFFFFF',
      textColor: '#3B1D3F',
      linkColor: '#BE185D',
      borderColor: '#F472B6',
      borderStyle: 'dashed',
      fontFamily: 'tahoma',
    },
  },
  'synthwave-sunset': {
    id: 'synthwave-sunset',
    label: 'Hoàng Hôn Retro (Synthwave)',
    description: 'Cam cháy • Hồng cánh sen • Tím than hoài niệm',
    bannerGradient: 'linear-gradient(125deg, #ea580c 0%, #db2777 52%, #4c1d95 100%)',
    blastGradient: 'linear-gradient(90deg, rgba(249,115,22,0.22) 0%, rgba(219,39,119,0.2) 100%)',
    glowColor: 'rgba(249, 115, 22, 0.35)',
    theme: {
      preset: 'synthwave-sunset',
      headerBannerUrl: '',
      pageBgColor: '#1B0E24',
      pageBgImageUrl: '',
      moduleBgColor: '#261433',
      titleBarBgColor: '#C2410C',
      titleBarTextColor: '#FFF7ED',
      textColor: '#FFF1F2',
      linkColor: '#FBBF24',
      borderColor: '#FB7185',
      borderStyle: 'solid',
      fontFamily: 'georgia',
    },
  },
  'yahoo-classic': {
    id: 'yahoo-classic',
    label: 'Yahoo! 360° Classic',
    description: 'Xanh dương cổ điển • Cam nổi bật • Viền nét đứt',
    bannerGradient: 'linear-gradient(125deg, #1e40af 0%, #2563eb 62%, #f97316 100%)',
    blastGradient: 'linear-gradient(90deg, rgba(59,130,246,0.16) 0%, rgba(249,115,22,0.16) 100%)',
    glowColor: 'rgba(59, 130, 246, 0.3)',
    theme: {
      preset: 'yahoo-classic',
      headerBannerUrl: '',
      pageBgColor: '#DCE8F7',
      pageBgImageUrl: '',
      moduleBgColor: '#FFFFFF',
      titleBarBgColor: '#1D4ED8',
      titleBarTextColor: '#FFFFFF',
      textColor: '#1E293B',
      linkColor: '#1D4ED8',
      borderColor: '#3B82F6',
      borderStyle: 'dashed',
      fontFamily: 'tahoma',
    },
  },
  'starry-night': {
    id: 'starry-night',
    label: 'Đêm Đầy Sao (Starry Night)',
    description: 'Xanh navy sâu • Vàng ánh kim • Viền phát sáng',
    bannerGradient: 'linear-gradient(125deg, #0f172a 0%, #1e3a8a 58%, #b45309 100%)',
    blastGradient: 'linear-gradient(90deg, rgba(250,204,21,0.18) 0%, rgba(56,189,248,0.16) 100%)',
    glowColor: 'rgba(250, 204, 21, 0.32)',
    theme: {
      preset: 'starry-night',
      headerBannerUrl: '',
      pageBgColor: '#091024',
      pageBgImageUrl: '',
      moduleBgColor: '#111C3A',
      titleBarBgColor: '#1E3A8A',
      titleBarTextColor: '#FEF08A',
      textColor: '#F1F5F9',
      linkColor: '#FDE047',
      borderColor: '#FACC15',
      borderStyle: 'solid',
      fontFamily: 'courier',
    },
  },
};

export const BLOG_PRESET_LIST = Object.values(BLOG_PRESETS);

export const DEFAULT_BLOG_THEME = { ...BLOG_PRESETS['cyber-neon'].theme };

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
  { id: 'nhat-ky', label: 'Nhật ký', accent: '#EC4899', bg: 'rgba(236, 72, 153, 0.2)', border: '#F472B6', text: '#FBCFE8', lightText: '#9D174D' },
  { id: 'tan-man', label: 'Tản mạn', accent: '#06B6D4', bg: 'rgba(6, 182, 212, 0.2)', border: '#22D3EE', text: '#CFFAFE', lightText: '#155E75' },
  { id: 'am-nhac', label: 'Âm nhạc', accent: '#A855F7', bg: 'rgba(168, 85, 247, 0.2)', border: '#C084FC', text: '#F3E8FF', lightText: '#6B21A8' },
  { id: 'anh', label: 'Ảnh', accent: '#10B981', bg: 'rgba(16, 185, 129, 0.2)', border: '#34D399', text: '#D1FAE5', lightText: '#065F46' },
  { id: 'phim-anh', label: 'Phim ảnh', accent: '#F59E0B', bg: 'rgba(245, 158, 11, 0.22)', border: '#FBBF24', text: '#FEF3C7', lightText: '#92400E' },
];

export const BLOG_CATEGORY_MAP = Object.fromEntries(BLOG_CATEGORIES.map((c) => [c.id, c]));

export function isLightHexColor(hex = '') {
  if (typeof hex !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return false;
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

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
      : 'cyber-neon';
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
