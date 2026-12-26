'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_THEME,
  THEME_COOKIE_MAX_AGE,
  THEME_COOKIE_NAME,
  THEME_LIST,
  THEME_STORAGE_KEY,
  getThemeMeta,
  isValidTheme,
  resolveTheme,
} from '@/lib/theme';

const ThemeContext = createContext({
  theme: DEFAULT_THEME,
  defaultTheme: DEFAULT_THEME,
  userTheme: null,
  isCustomTheme: false,
  hydrated: false,
  noelEventEnabled: false,
  tetEventEnabled: false,
  themes: THEME_LIST,
  setTheme: () => {},
  resetTheme: () => {},
  setDefaultTheme: () => {},
  setNoelEventEnabled: () => {},
  setTetEventEnabled: () => {},
});

function readThemeCookie() {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${THEME_COOKIE_NAME}=([^;]+)`));
  if (!match) return null;
  try {
    const value = decodeURIComponent(match[1]);
    return isValidTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function readThemeStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function persistUserTheme(nextTheme) {
  if (typeof document !== 'undefined') {
    const secure = typeof window !== 'undefined' && window.location?.protocol === 'https:' ? '; Secure' : '';
    if (nextTheme && isValidTheme(nextTheme)) {
      document.cookie = `${THEME_COOKIE_NAME}=${encodeURIComponent(nextTheme)}; Path=/; Max-Age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
    } else {
      document.cookie = `${THEME_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    }
  }

  if (typeof window !== 'undefined') {
    try {
      if (nextTheme && isValidTheme(nextTheme)) {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } else {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or private mode restrictions.
    }
  }
}

function applyThemeToDocument(themeId) {
  if (typeof document === 'undefined') return;
  const resolved = resolveTheme(themeId);
  if (document.documentElement.dataset.theme !== resolved) {
    document.documentElement.dataset.theme = resolved;
  }
  const meta = getThemeMeta(resolved);
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta && meta?.themeColor) {
    themeColorMeta.setAttribute('content', meta.themeColor);
  }
}

export function ThemeProvider({
  defaultTheme: initialDefaultTheme = DEFAULT_THEME,
  noelEventEnabled: initialNoelEventEnabled = false,
  tetEventEnabled: initialTetEventEnabled = false,
  children,
}) {
  const [defaultTheme, setDefaultThemeState] = useState(() => resolveTheme(initialDefaultTheme));
  const [noelEventEnabled, setNoelEventEnabledState] = useState(() => Boolean(initialNoelEventEnabled));
  const [tetEventEnabled, setTetEventEnabledState] = useState(() => Boolean(initialTetEventEnabled));
  const [userTheme, setUserTheme] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setDefaultThemeState(resolveTheme(initialDefaultTheme));
  }, [initialDefaultTheme]);

  useEffect(() => {
    setNoelEventEnabledState(Boolean(initialNoelEventEnabled));
  }, [initialNoelEventEnabled]);

  useEffect(() => {
    setTetEventEnabledState(Boolean(initialTetEventEnabled));
  }, [initialTetEventEnabled]);

  useEffect(() => {
    const stored = readThemeCookie() || readThemeStorage();
    if (stored) {
      setUserTheme(stored);
      persistUserTheme(stored);
    } else {
      // Purge stale/removed theme values (e.g. retro-80s, wap-9x) from cookie & storage.
      persistUserTheme(null);
    }
    setHydrated(true);
  }, []);

  const theme = userTheme || defaultTheme;

  useEffect(() => {
    if (!hydrated) return undefined;
    applyThemeToDocument(theme);
    if (theme !== 'liquid-glass' && typeof window !== 'undefined' && typeof window.__uynDisposeGlassEngine === 'function') {
      // Wait one frame so React finishes unmounting Glass* subtrees before disposing WebGL2.
      const rafId = window.requestAnimationFrame(() => {
        if (document.documentElement.dataset.theme !== 'liquid-glass') {
          window.__uynDisposeGlassEngine?.();
        }
      });
      return () => window.cancelAnimationFrame(rafId);
    }
    return undefined;
  }, [theme, hydrated]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleStorage = (event) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const next = isValidTheme(event.newValue) ? event.newValue : null;
      setUserTheme(next);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setTheme = useCallback(
    (nextTheme) => {
      if (nextTheme === null || nextTheme === 'default' || nextTheme === 'system') {
        persistUserTheme(null);
        setUserTheme(null);
        applyThemeToDocument(defaultTheme);
        return;
      }
      if (!isValidTheme(nextTheme)) return;
      persistUserTheme(nextTheme);
      setUserTheme(nextTheme);
      applyThemeToDocument(nextTheme);
    },
    [defaultTheme]
  );

  const resetTheme = useCallback(() => {
    persistUserTheme(null);
    setUserTheme(null);
    applyThemeToDocument(defaultTheme);
  }, [defaultTheme]);

  const setDefaultTheme = useCallback((nextDefault) => {
    if (!isValidTheme(nextDefault)) return;
    setDefaultThemeState(nextDefault);
  }, []);

  const setNoelEventEnabled = useCallback((enabled) => {
    setNoelEventEnabledState(Boolean(enabled));
  }, []);

  const setTetEventEnabled = useCallback((enabled) => {
    setTetEventEnabledState(Boolean(enabled));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      defaultTheme,
      userTheme,
      isCustomTheme: Boolean(userTheme),
      hydrated,
      noelEventEnabled,
      tetEventEnabled,
      themes: THEME_LIST,
      setTheme,
      resetTheme,
      setDefaultTheme,
      setNoelEventEnabled,
      setTetEventEnabled,
    }),
    [
      theme,
      defaultTheme,
      userTheme,
      hydrated,
      noelEventEnabled,
      tetEventEnabled,
      setTheme,
      resetTheme,
      setDefaultTheme,
      setNoelEventEnabled,
      setTetEventEnabled,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
