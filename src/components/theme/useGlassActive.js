'use client';

import { useEffect, useState } from 'react';
import { useTheme } from './ThemeProvider';

/**
 * Returns true ONLY when the active theme is `liquid-glass` AND the device is a
 * desktop/non-coarse viewport capable of running WebGL2 smoothly.
 * Mobile (< 768px) and non-glass themes (`netflix`, `retro-80s`) return false so
 * WebGL2 chunks are never downloaded or initialized.
 */
export function useGlassActive() {
  const { theme, hydrated } = useTheme();
  const [desktopCapable, setDesktopCapable] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;

    const mqDesktop = window.matchMedia('(min-width: 768px)');
    const mqCoarseTablet = window.matchMedia('(pointer: coarse) and (max-width: 1024px)');

    const update = () => {
      setDesktopCapable(mqDesktop.matches && !mqCoarseTablet.matches);
    };

    update();
    mqDesktop.addEventListener('change', update);
    mqCoarseTablet.addEventListener('change', update);
    return () => {
      mqDesktop.removeEventListener('change', update);
      mqCoarseTablet.removeEventListener('change', update);
    };
  }, []);

  return hydrated && theme === 'liquid-glass' && desktopCapable;
}
