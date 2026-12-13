'use client';

import { useCallback, useSyncExternalStore } from 'react';

const getServerSnapshot = () => null;

export function useMediaQuery(query) {
  const subscribe = useCallback(
    (listener) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', listener);
      return () => mql.removeEventListener('change', listener);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    getServerSnapshot
  );
}
