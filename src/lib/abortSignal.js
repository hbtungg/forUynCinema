/**
 * Combine multiple AbortSignals with fallback for older Safari/iOS (< 17.4)
 * that do not support AbortSignal.any().
 * Always invoke `cleanup()` in a `finally` block to detach fallback listeners.
 */
export function combineAbortSignals(...signals) {
  const active = signals.filter(Boolean);
  if (active.length === 0) return { signal: undefined, cleanup: () => {} };
  if (active.length === 1) return { signal: active[0], cleanup: () => {} };

  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
    return { signal: AbortSignal.any(active), cleanup: () => {} };
  }

  const controller = new AbortController();
  for (const sig of active) {
    if (sig.aborted) {
      controller.abort(sig.reason);
      return { signal: controller.signal, cleanup: () => {} };
    }
  }

  const onAbort = (event) => {
    controller.abort(event?.target?.reason);
    cleanup();
  };

  const cleanup = () => {
    for (const sig of active) {
      sig.removeEventListener('abort', onAbort);
    }
  };

  for (const sig of active) {
    sig.addEventListener('abort', onAbort, { once: true });
  }

  return { signal: controller.signal, cleanup };
}
