"use client";

import { useEffect, useState } from "react";
import { combineAbortSignals } from "@/lib/abortSignal";

const REFRESH_INTERVAL = 30 * 1000;

export default function OnlineUsersMenu() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let timerId = null;
    const lifecycleController = new AbortController();

    const loadOnlineUsers = async () => {
      const timeoutController = new AbortController();
      const timeoutId = setTimeout(() => timeoutController.abort(), 8000);
      const { signal: combinedSignal, cleanup: cleanupSignal } = combineAbortSignals(
        lifecycleController.signal,
        timeoutController.signal
      );
      try {
        const res = await fetch("/api/presence?online=1", {
          cache: "no-store",
          signal: combinedSignal,
        });
        if (!res.ok) return;

        const data = await res.json();
        if (isMounted) {
          setUsers(Array.isArray(data.users) ? data.users : []);
        }
      } catch (error) {
        if (isMounted && error?.name !== "AbortError") {
          setUsers([]);
        }
      } finally {
        clearTimeout(timeoutId);
        cleanupSignal();
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    const loop = async () => {
      if (!isMounted) return;
      if (document.visibilityState === "visible") {
        await loadOnlineUsers();
      }
      if (isMounted) {
        timerId = window.setTimeout(loop, REFRESH_INTERVAL);
      }
    };

    void loop();

    return () => {
      isMounted = false;
      lifecycleController.abort();
      if (timerId) window.clearTimeout(timerId);
    };
  }, []);

  return (
    <section className="px-5 py-5 border-b border-white/[0.04]">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white">
          Đang online
        </h3>
        <span className="text-[9px] font-bold text-green-500 uppercase tracking-wider">
          {users.length} user
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-10 rounded-xl bg-white/[0.03] animate-pulse" />
          ))}
        </div>
      ) : users.length > 0 ? (
        <div className="space-y-1">
          {users.map((user) => (
            <div
              key={user.email}
              className="flex items-center gap-3 p-2 rounded-xl bg-white/[0.015] hover:bg-white/[0.04] transition-all"
            >
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-[12px] font-semibold text-white">
                  {(user.name || user.email || "U").charAt(0).toUpperCase()}
                </div>
                <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-[#0c0c0f]" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-zinc-200 truncate leading-none">
                  {user.name || "Thành viên forUyn"}
                </p>
                <p className="text-[9px] text-zinc-600 truncate mt-1.5 font-medium">
                  Đang hoạt động
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[10px] text-zinc-600 text-center py-2 font-medium">
          Chưa có user nào online.
        </p>
      )}
    </section>
  );
}
