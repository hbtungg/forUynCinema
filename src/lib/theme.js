export const DEFAULT_THEME = 'liquid-glass';
export const THEME_COOKIE_NAME = 'uyn_theme';
export const THEME_STORAGE_KEY = 'uyn_theme';
export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const THEME_LIST = [
  {
    id: 'liquid-glass',
    label: 'Liquid Glass',
    shortLabel: 'Glass',
    description: 'Kính lỏng khúc xạ WebGL2, tối giản cao cấp',
    themeColor: '#050505',
    preview: {
      bg: '#050505',
      surface: '#16161a',
      accent: '#ffffff',
      border: 'rgba(255, 255, 255, 0.28)',
    },
  },
  {
    id: 'netflix',
    label: 'Netflix Cinema',
    shortLabel: 'Netflix',
    description: 'Tối giản điện ảnh, nền đen sâu & điểm nhấn đỏ',
    themeColor: '#141414',
    preview: {
      bg: '#141414',
      surface: '#222222',
      accent: '#e50914',
      border: 'rgba(255, 255, 255, 0.14)',
    },
  },
  {
    id: 'retro-80s',
    label: 'Retro 80s',
    shortLabel: 'Retro 80s',
    description: 'Synthwave CRT neon sắc nét, phong cách thập niên 80',
    themeColor: '#090414',
    preview: {
      bg: '#090414',
      surface: '#170b2e',
      accent: '#ff2a85',
      border: '#00f0ff',
    },
  },
  {
    id: 'wap-9x',
    label: 'Góc Nhỏ 9x',
    shortLabel: 'Wap 9x',
    description: 'Web/WAP 8x-9x Việt Nam 2005: khung xanh bóng, tuyết rơi & chữ chạy vàng',
    themeColor: '#08245a',
    preview: {
      bg: '#08245a',
      surface: '#f5f9ff',
      accent: '#2a6ad4',
      border: '#7ab3ff',
    },
  },
];

export const THEME_IDS = THEME_LIST.map((item) => item.id);

const THEME_MAP = new Map(THEME_LIST.map((item) => [item.id, item]));

export function isValidTheme(value) {
  return typeof value === 'string' && THEME_MAP.has(value);
}

export function resolveTheme(value, fallback = DEFAULT_THEME) {
  if (isValidTheme(value)) return value;
  return isValidTheme(fallback) ? fallback : DEFAULT_THEME;
}

export function getThemeMeta(themeId) {
  return THEME_MAP.get(resolveTheme(themeId)) || THEME_LIST[0];
}

/**
 * Generates a tiny synchronous pre-hydration inline script to apply the user's
 * persisted theme (Cookie -> localStorage -> SSR defaultTheme) before first paint.
 * Preserves Next.js ISR while guaranteeing 0ms FOUC.
 */
export function getThemeInitScript(defaultTheme = DEFAULT_THEME) {
  const safeDefault = resolveTheme(defaultTheme);
  const validJson = JSON.stringify(THEME_IDS);
  const colorMapJson = JSON.stringify(
    Object.fromEntries(THEME_LIST.map((item) => [item.id, item.themeColor]))
  );

  return `(function(){try{var v=${validJson};var c=${colorMapJson};var d=${JSON.stringify(
    safeDefault
  )};var m=document.cookie.match(/(?:^|;\\s*)${THEME_COOKIE_NAME}=([^;]+)/);var t=m?decodeURIComponent(m[1]):'';if(v.indexOf(t)===-1){try{t=localStorage.getItem(${JSON.stringify(
    THEME_STORAGE_KEY
  )})||'';}catch(e){t='';}}var f=v.indexOf(t)!==-1?t:d;document.documentElement.dataset.theme=f;var meta=document.querySelector('meta[name="theme-color"]');if(meta&&c[f]){meta.setAttribute('content',c[f]);}}catch(e){}})();`;
}
