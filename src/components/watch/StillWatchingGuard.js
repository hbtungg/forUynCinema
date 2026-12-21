"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, MoonStar } from "lucide-react";
import { useTheme } from "@/components/theme";

/**
 * Netflix-style anti-AFK guard:
 * - After 2 automatic episode transitions (3 full episodes played) with zero user interaction,
 *   pause before starting the next episode and ask "Bạn vẫn đang xem chứ?".
 * - Or after 3 hours (10,800s) of continuous playback with zero user interaction
 *   (long movies/streams), pause playback and ask to confirm.
 */
export const MAX_AUTO_ADVANCES_BEFORE_CHECK = 2;
export const MAX_IDLE_PLAYBACK_SECONDS = 3 * 60 * 60; // 3 hours
export const HIDDEN_TAB_GRACE_MS = 30 * 1000; // 30s grace for quick alt-tab

export function useStillWatchingGuard({
  enabled = true,
  onPausePlayback,
} = {}) {
  const [promptState, setPromptState] = useState(null); // null | { mode: 'episode-end' | 'mid-play', nextEpisodeLabel?: string }
  const promptStateRef = useRef(null);
  const consecutiveAutoNextRef = useRef(0);
  const idlePlaybackSecondsRef = useRef(0);
  const hiddenSinceMsRef = useRef(null);

  useEffect(() => {
    promptStateRef.current = promptState;
  }, [promptState]);

  const resetActivity = useCallback(() => {
    consecutiveAutoNextRef.current = 0;
    idlePlaybackSecondsRef.current = 0;
  }, []);

  // Track deliberate user interaction (pointerdown, keydown, touchstart).
  // Deliberately ignores mousemove to prevent accidental vibration resets.
  // Also ignores events while prompt is open so user must explicitly confirm.
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    const handleUserActivity = () => {
      if (promptStateRef.current) return;
      consecutiveAutoNextRef.current = 0;
      idlePlaybackSecondsRef.current = 0;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenSinceMsRef.current = Date.now();
      } else {
        hiddenSinceMsRef.current = null;
      }
    };

    if (document.visibilityState === "hidden") {
      hiddenSinceMsRef.current = Date.now();
    }

    window.addEventListener("pointerdown", handleUserActivity, { capture: true, passive: true });
    window.addEventListener("keydown", handleUserActivity, { capture: true, passive: true });
    window.addEventListener("touchstart", handleUserActivity, { capture: true, passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pointerdown", handleUserActivity, { capture: true });
      window.removeEventListener("keydown", handleUserActivity, { capture: true });
      window.removeEventListener("touchstart", handleUserActivity, { capture: true });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled]);

  /**
   * Returns true if watch-time accrual should be skipped (prompt open or tab hidden past grace window).
   */
  const shouldPauseAccrual = useCallback(() => {
    if (!enabled) return false;
    if (promptStateRef.current) return true;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      const hiddenSince = hiddenSinceMsRef.current;
      if (hiddenSince !== null && Date.now() - hiddenSince > HIDDEN_TAB_GRACE_MS) {
        return true;
      }
    }
    return false;
  }, [enabled]);

  /**
   * Call on each playback tick with the credited delta seconds.
   * Triggers mid-play AFK check if continuous idle playback hits 3 hours.
   */
  const recordActivePlayback = useCallback((deltaSeconds) => {
    if (!enabled || promptStateRef.current) return false;
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return false;

    idlePlaybackSecondsRef.current += deltaSeconds;
    if (idlePlaybackSecondsRef.current >= MAX_IDLE_PLAYBACK_SECONDS) {
      const next = { mode: "mid-play" };
      promptStateRef.current = next;
      setPromptState(next);
      onPausePlayback?.();
      return true;
    }
    return false;
  }, [enabled, onPausePlayback]);

  /**
   * Call right before starting an automatic episode transition.
   * Returns true if blocked by the AFK prompt (caller should NOT auto-advance).
   */
  const checkBeforeAutoNext = useCallback((nextEpisodeLabel = "") => {
    if (!enabled) return false;
    if (consecutiveAutoNextRef.current >= MAX_AUTO_ADVANCES_BEFORE_CHECK) {
      const next = { mode: "episode-end", nextEpisodeLabel };
      promptStateRef.current = next;
      setPromptState(next);
      onPausePlayback?.();
      return true;
    }
    return false;
  }, [enabled, onPausePlayback]);

  /**
   * Call when an automatic episode transition actually fires (not manual click).
   */
  const noteAutoAdvance = useCallback(() => {
    if (!enabled) return;
    consecutiveAutoNextRef.current += 1;
  }, [enabled]);

  const confirmStillWatching = useCallback(() => {
    const mode = promptStateRef.current?.mode || null;
    promptStateRef.current = null;
    consecutiveAutoNextRef.current = 0;
    idlePlaybackSecondsRef.current = 0;
    setPromptState(null);
    return mode;
  }, []);

  const dismissPrompt = useCallback(() => {
    promptStateRef.current = null;
    setPromptState(null);
  }, []);

  return {
    promptState,
    isPromptOpen: Boolean(promptState),
    resetActivity,
    shouldPauseAccrual,
    recordActivePlayback,
    checkBeforeAutoNext,
    noteAutoAdvance,
    confirmStillWatching,
    dismissPrompt,
  };
}

export function StillWatchingOverlay({
  promptState,
  movieName = "",
  onContinue,
  onDismiss,
}) {
  const { theme } = useTheme();
  if (!promptState) return null;

  const isEpisodeEnd = promptState.mode === "episode-end";
  const nextLabel = promptState.nextEpisodeLabel;
  const isNetflix = theme === "netflix";

  return (
    <div className="glass-backdrop-motion pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="still-watching-title"
        className={`glass-dialog-motion w-full max-w-[380px] rounded-[var(--theme-radius-dialog)] p-5 sm:p-6 text-[var(--theme-text)] ${
          isNetflix ? "cinema-panel" : "glass-popover-surface"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--theme-border)] bg-white/[0.07] text-amber-300">
            <MoonStar className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="still-watching-title" className="text-base font-bold text-[var(--theme-text)]">
              Bạn vẫn đang xem chứ?
            </h2>
            {movieName && (
              <p className="mt-0.5 truncate text-xs text-[var(--theme-text-muted)]">
                {movieName}
              </p>
            )}
          </div>
        </div>

        <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[var(--theme-text)]/80">
          {isEpisodeEnd
            ? "Phim đã tự động chuyển nhiều tập liên tiếp mà không có thao tác nào. Xác nhận để tiếp tục xem và tính thời gian xem nhé."
            : "Phim đã phát liên tục khá lâu mà không có thao tác nào. Xác nhận để tiếp tục phát và tính thời gian xem nhé."}
        </p>

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={onContinue}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--theme-radius-control)] bg-[var(--theme-accent)] px-4 py-2.5 text-xs sm:text-sm font-bold text-[var(--theme-on-accent)] outline-none transition-opacity hover:opacity-90 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] focus-visible:ring-offset-2 cursor-pointer"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            <span>
              {isEpisodeEnd && nextLabel ? `Tiếp tục (${nextLabel})` : "Tiếp tục xem"}
            </span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className={`inline-flex items-center justify-center gap-1.5 rounded-[var(--theme-radius-control)] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer ${
              isNetflix
                ? "border border-[var(--theme-border)] bg-white/10 hover:bg-white/20 active:scale-[0.97]"
                : "glass-btn-surface"
            }`}
          >
            <Pause className="size-3.5" aria-hidden="true" />
            <span>Tạm dừng</span>
          </button>
        </div>
      </div>
    </div>
  );
}
