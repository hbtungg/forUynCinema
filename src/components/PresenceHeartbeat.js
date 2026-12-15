"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

// Đặt khoảng cách gửi nhịp đập 60 giây để tiết kiệm Vercel Invocations & Atlas M0 ops
const HEARTBEAT_INTERVAL = 60 * 1000;

export default function PresenceHeartbeat() {
  const { data: session, status } = useSession();
  const userEmail = session?.user?.email;

  useEffect(() => {
    if (status !== "authenticated" || !userEmail) return;

    let inFlight = false;
    const updatePresence = (nextStatus = "online", useBeacon = false) => {
      const payload = JSON.stringify({ status: nextStatus });

      // Ưu tiên dùng sendBeacon khi đóng tab để đẩy request đi bất tử
      if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/presence", blob);
        return;
      }

      if (nextStatus === "online" && inFlight) return;
      inFlight = true;
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 6000);

      fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json().catch(() => null) : null))
        .then((data) => {
          if (!data) return;
          if (Array.isArray(data.newlyUnlocked) && data.newlyUnlocked.length > 0) {
            window.dispatchEvent(
              new CustomEvent("uyn:achievement-unlocked", { detail: data.newlyUnlocked })
            );
          }
          if (data.streakUpdated) {
            window.dispatchEvent(new Event("uyn:profile-updated"));
          }
        })
        .catch(() => {})
        .finally(() => {
          window.clearTimeout(timeoutId);
          inFlight = false;
        });
    };

    // Báo cáo online ngay khi vừa mount trang sạch sẽ
    updatePresence("online");

    // Vòng lặp nhịp đập định kỳ khi người dùng đang thức xem phim
    const heartbeatId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        updatePresence("online");
      }
    }, HEARTBEAT_INTERVAL);

    // Xử lý thông minh: Ẩn tab phát báo offline lập tức, mở tab báo online tức thì
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        updatePresence("online");
      } else {
        updatePresence("offline", true); // Dùng Beacon khóa chết luồng đóng tab ngầm
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(heartbeatId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      updatePresence("offline", true);
    };
  }, [status, userEmail]);

  return null;
}