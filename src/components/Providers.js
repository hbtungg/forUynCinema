'use client';
import { SessionProvider } from "next-auth/react";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";
import { GlassToaster } from "@/components/liquid-glass/glass-toast";

export default function Providers({ children }) {
  return (
    <SessionProvider>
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
