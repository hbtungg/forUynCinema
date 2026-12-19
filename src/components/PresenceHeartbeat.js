"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

// Đặt khoảng cách gửi nhịp đập 4 phút để tiết kiệm Vercel Invocations & Atlas M0 ops
const HEARTBEAT_INTERVAL = 240 * 1000;
const VISIBILITY_COOLDOWN_MS = 60 * 1000;
const STREAK_DATE_STORAGE_PREFIX = "uyn_streak_date:";

function getVietnamDateKey() {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  } catch {
    return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  }
}

export default function PresenceHeartbeat() {
  const { data: session, status } = useSession();
  const userEmail = session?.user?.email;

  useEffect(() => {
    if (status !== "authenticated" || !userEmail) return;

    const streakStorageKey = `${STREAK_DATE_STORAGE_PREFIX}${userEmail.trim().toLowerCase()}`;
    let inFlight = false;
    let lastOnlineSentAt = 0;

    const hasRecordedStreakToday = () => {
      try {
        return window.sessionStorage.getItem(streakStorageKey) === getVietnamDateKey();
      } catch {
        return false;
      }
    };

    const markStreakRecordedToday = () => {
      try {
        window.sessionStorage.setItem(streakStorageKey, getVietnamDateKey());
      } catch {}
    };

    const updatePresence = (nextStatus = "online", useBeacon = false) => {
      const skipStreak = nextStatus === "online" && hasRecordedStreakToday();
      const payload = JSON.stringify(
        skipStreak ? { status: nextStatus, skipStreak: true } : { status: nextStatus }
      );

      // Ưu tiên dùng sendBeacon khi đóng tab để đẩy request đi bất tử
      if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/presence", blob);
        return;
      }

      if (nextStatus === "online" && inFlight) return;
      if (nextStatus === "online") {
        lastOnlineSentAt = Date.now();
      }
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
          if (nextStatus === "online" && data.success) {
            markStreakRecordedToday();
          }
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

    // Chỉ làm mới online khi quay lại tab sau >= 60s; chỉ báo offline khi thực sự đóng/rời trang (pagehide/unmount)
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastOnlineSentAt < VISIBILITY_COOLDOWN_MS) return;
      updatePresence("online");
    };

    const handlePageHide = () => {
      updatePresence("offline", true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.clearInterval(heartbeatId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      updatePresence("offline", true);
    };
  }, [status, userEmail]);

  return null;
}