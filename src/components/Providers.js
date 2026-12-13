'use client';
import dynamic from "next/dynamic";
import { SessionProvider } from "next-auth/react";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";

const GlassToaster = dynamic(
  () => import("@/components/liquid-glass/glass-toast").then((mod) => mod.GlassToaster),
  { ssr: false }
);

export default function Providers({ children }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <PresenceHeartbeat />
      {children}
      <GlassToaster
        side="bottom"
        align="end"
        offset={16}
        labels={{ less: "Thu gọn", clear: "Xóa hết" }}
        className="!bottom-[calc(var(--keyboard-inset,0px)+var(--app-dock-clearance)+8px)] md:!bottom-6"
      />
    </SessionProvider>
  );
}
