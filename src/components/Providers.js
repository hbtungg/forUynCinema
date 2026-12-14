'use client';
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { SessionProvider } from "next-auth/react";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";

const GlassToaster = dynamic(
  () => import("@/components/liquid-glass/glass-toast").then((mod) => mod.GlassToaster),
  { ssr: false }
);

export default function Providers({ children }) {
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

    const updateKeyboardInset = () => {
      rafId = 0;
      const isCompact = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
      if (!isCompact) {
        root.style.setProperty("--keyboard-inset", "0px");
        return;
      }
      const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      root.style.setProperty("--keyboard-inset", inset > 80 ? `${inset}px` : "0px");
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
      <PresenceHeartbeat />
      {children}
      {toasterReady && (
        <GlassToaster
          side="bottom"
          align="end"
          offset={16}
          labels={{ less: "Thu gọn", clear: "Xóa hết" }}
          className="!bottom-[calc(var(--keyboard-inset,0px)+var(--app-dock-clearance)+8px)] md:!bottom-6"
        />
      )}
    </SessionProvider>
  );
}
