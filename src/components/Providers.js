'use client';
import { useEffect, useState } from "react";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider, useTheme } from "@/components/theme/ThemeProvider";
import { ThemeToaster } from "@/components/theme/ThemeToaster";
import { DEFAULT_THEME } from "@/lib/theme";

function NoelSnowOverlay() {
  const { noelEventEnabled } = useTheme();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!noelEventEnabled || typeof document === "undefined") return undefined;
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [noelEventEnabled]);

  if (!noelEventEnabled) return null;
  return <div aria-hidden="true" data-paused={hidden ? "true" : undefined} className="uyn-noel-snow" />;
}

function TetBlossomOverlay() {
  const { tetEventEnabled } = useTheme();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!tetEventEnabled || typeof document === "undefined") return undefined;
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [tetEventEnabled]);

  if (!tetEventEnabled) return null;
  return <div aria-hidden="true" data-paused={hidden ? "true" : undefined} className="uyn-tet-blossom" />;
}

export default function Providers({
  children,
  defaultTheme = DEFAULT_THEME,
  noelEventEnabled = false,
  tetEventEnabled = false,
}) {
  const [toasterReady, setToasterReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => setToasterReady(true), { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => setToasterReady(true), 500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const root = document.documentElement;
    let rafId = 0;
    let lastInset = "";

    const updateKeyboardInset = () => {
      rafId = 0;
      const isCompact = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
      let nextInset = "0px";
      if (isCompact) {
        const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        nextInset = inset > 80 ? `${inset}px` : "0px";
      }
      if (nextInset !== lastInset) {
        lastInset = nextInset;
        root.style.setProperty("--keyboard-inset", nextInset);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateKeyboardInset);
    };

    updateKeyboardInset();
    vv.addEventListener("resize", schedule);
    vv.addEventListener("scroll", schedule);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      vv.removeEventListener("resize", schedule);
      vv.removeEventListener("scroll", schedule);
      root.style.setProperty("--keyboard-inset", "0px");
    };
  }, []);

  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <ThemeProvider
        defaultTheme={defaultTheme}
        noelEventEnabled={noelEventEnabled}
        tetEventEnabled={tetEventEnabled}
      >
        <NoelSnowOverlay />
        <TetBlossomOverlay />
        {children}
        {toasterReady && (
          <ThemeToaster
            side="bottom"
            align="end"
            offset={16}
            labels={{ less: "Thu gọn", clear: "Xóa hết" }}
            className="!bottom-[calc(var(--keyboard-inset,0px)+var(--app-dock-clearance)+8px)] md:!bottom-6"
          />
        )}
      </ThemeProvider>
    </SessionProvider>
  );
}
