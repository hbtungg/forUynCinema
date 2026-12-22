'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from './ThemeProvider';

const listeners = new Set();
let initialized = false;
let desktopCapable = false;

function ensureInitialized() {
  if (initialized || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return;
  }
  initialized = true;
  const mqDesktop = window.matchMedia('(min-width: 768px)');
  const mqCoarseTablet = window.matchMedia('(pointer: coarse) and (max-width: 1024px)');

  const update = () => {
    const next = mqDesktop.matches && !mqCoarseTablet.matches;
    if (next !== desktopCapable) {
      desktopCapable = next;
      listeners.forEach((listener) => listener());
    }
  };

  desktopCapable = mqDesktop.matches && !mqCoarseTablet.matches;
  mqDesktop.addEventListener('change', update);
  mqCoarseTablet.addEventListener('change', update);
}

function subscribe(listener) {
  ensureInitialized();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  ensureInitialized();
  return desktopCapable;
}

function getServerSnapshot() {
  return false;
}

/**
 * Returns true ONLY when the active theme is `liquid-glass` AND the device is a
 * desktop/non-coarse viewport capable of running WebGL2 smoothly.
 * Mobile (< 768px) and non-glass themes (`netflix`) return false so
 * WebGL2 chunks are never downloaded or initialized.
 */
export function useGlassActive() {
  const { theme, hydrated } = useTheme();
  const capable = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return hydrated && theme === 'liquid-glass' && capable;
}
