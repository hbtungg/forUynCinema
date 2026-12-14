'use client';
import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Clock, Flame, ShieldAlert, LogOut, Palette, RotateCcw, Trophy, User } from "lucide-react";
import TitleBadge from "./TitleBadge";
import { useTheme } from "@/components/theme";

const OnlineUsersMenu = dynamic(() => import("./OnlineUsersMenu"), {
  ssr: false,
});

export default function UserMenu() {
  const { data: session, status } = useSession();
  const { theme, themes, isCustomTheme, setTheme, resetTheme } = useTheme();
  const isAdmin = session?.user?.role === 'admin';
  const [gamProfile, setGamProfile] = useState(null);

  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    let active = true;
    const loadProfile = () => {
      fetch('/api/gamification/profile', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) setGamProfile(data);
        })
        .catch(() => {});
    };
    loadProfile();
    window.addEventListener('uyn:profile-updated', loadProfile);
    window.addEventListener('uyn:achievement-unlocked', loadProfile);
    return () => {
      active = false;
      window.removeEventListener('uyn:profile-updated', loadProfile);
      window.removeEventListener('uyn:achievement-unlocked', loadProfile);
    };
  }, [status]);

  if (status === "loading") {
    return (
      <div className="flex items-center gap-3 animate-pulse font-sans">
        <div className="w-10 h-10 bg-white/[0.04] border border-white/5 rounded-full" />
        <div className="flex flex-col gap-1.5">
          <div className="w-16 h-2.5 bg-white/[0.04] border border-white/5 rounded-full" />
          <div className="w-10 h-2 bg-white/[0.04] border border-white/5 rounded-full" />
        </div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="flex flex-col gap-2.5 font-sans select-none" style={{ fontFamily: "var(--font-main)" }}>
      <div className="flex items-center gap-3 px-1 pb-3.5 border-b border-white/5 mb-1">
        <div className="relative flex-shrink-0">
          <div className={`p-[1.5px] rounded-full bg-gradient-to-br ${
            isAdmin
              ? 'from-[#e8e8e8] via-[#ffffff] to-neutral-800'
              : 'from-[#e8e8e8]/40 via-white/10 to-[#0b0b0b]'
          }`}>
            <div className="w-9 h-9 text-xs rounded-full bg-[#0b0b0b] flex items-center justify-center font-bold text-white uppercase font-mono">
              {session.user.name?.charAt(0).toUpperCase() ?? "U"}
            </div>
          </div>
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0b0b0b] animate-pulse" />
        </div>

        <div className="flex flex-col overflow-hidden min-w-0">
          <span className="text-sm font-bold text-white group-data-[glass-tone=light]/glass:text-neutral-900 tracking-wide truncate uppercase">
            {session.user.name}
          </span>
          {(gamProfile?.equippedTitleId || isAdmin) && (
            <div className="mt-1">
              <TitleBadge titleId={gamProfile?.equippedTitleId || (isAdmin ? 'admin_sovereign' : null)} size="xs" />
            </div>
          )}
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded uppercase tracking-wider ${
              isAdmin
                ? 'bg-amber-400/15 text-amber-200 border border-amber-300/35'
                : 'bg-white/5 text-[#a3a3a3] border border-white/10'
            }`}>
              Lv.{gamProfile?.levelInfo?.level || 1}
            </span>
            {(gamProfile?.stats?.currentStreak || 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold font-mono text-orange-300">
                <Flame className="size-2.5" />
                {gamProfile.stats.currentStreak}d
              </span>
            )}
            <span className="text-[9px] text-[#808080] font-bold uppercase tracking-widest">
              Online
            </span>
          </div>
        </div>
      </div>

      <p className="text-[9px] text-[#808080] font-bold uppercase px-2 pt-1 pb-0.5 tracking-[0.2em]">
        Thư viện cá nhân
      </p>

      <nav className="flex flex-col gap-1">
        <NavItem href="/account" icon={<User className="w-3.5 h-3.5" />} label="Hồ sơ & Thành tựu" />
        <NavItem href="/leaderboard" icon={<Trophy className="w-3.5 h-3.5 text-amber-300" />} label="Bảng xếp hạng" />
        <NavItem href="/history" icon={<Clock className="w-3.5 h-3.5" />} label="Lịch sử xem" />
      </nav>

      {isAdmin && (
        <>
          <p className="text-[9px] text-[#808080] font-bold uppercase px-2 pt-2 pb-0.5 tracking-[0.2em] border-t border-white/5 mt-2">
            Hệ thống tối cao
          </p>
          <nav className="flex flex-col gap-1">
            <NavItem href="/admin" icon={<ShieldAlert className="w-3.5 h-3.5" />} label="Admin Dashboard" admin pulse />
          </nav>

          <div className="px-1 pt-1 border-t border-white/5 mt-1.5">
            <OnlineUsersMenu />
          </div>
        </>
      )}

      <div className="border-t border-white/10 pt-2.5 mt-1 space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-[#808080]">
            <Palette className="size-3" aria-hidden="true" />
            Giao diện
          </span>
          {isCustomTheme && (
            <button
              type="button"
              onClick={resetTheme}
              title="Dùng mặc định hệ thống"
              className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-400 hover:text-white transition-colors"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Mặc định</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {themes.map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(item.id)}
                className={`flex flex-col items-center gap-1 rounded-[var(--theme-radius-btn)] border px-1.5 py-1.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'border-[var(--theme-border-strong)] bg-white/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="size-3 rounded-full border"
                  style={{
                    backgroundColor: item.preview.accent,
                    borderColor: item.preview.border,
                  }}
                />
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5 mt-2">
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/home' })}
          className="inline-flex min-h-11 sm:h-10 sm:min-h-0 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white/10 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/15 group-data-[glass-tone=light]/glass:bg-black/10 group-data-[glass-tone=light]/glass:text-neutral-900 group-data-[glass-tone=light]/glass:hover:bg-black/15"
        >
          <LogOut className="size-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
}

function NavItem({ href, icon, label, admin = false, pulse = false }) {
  const base = "flex min-h-11 sm:min-h-0 items-center gap-3 px-2.5 py-2 rounded-xl border transition-all duration-300 text-xs font-semibold cursor-pointer";

  const cls = admin
    ? `${base} text-neutral-300/80 hover:text-[#ffffff] bg-[#e8e8e8]/5 hover:bg-[#e8e8e8]/10 border-dashed border-[#e8e8e8]/20 hover:border-[#e8e8e8]/40 shadow-sm shadow-neutral-800/20 group-data-[glass-tone=light]/glass:text-neutral-700 group-data-[glass-tone=light]/glass:hover:text-neutral-950 group-data-[glass-tone=light]/glass:bg-black/5 group-data-[glass-tone=light]/glass:border-black/20`
    : `${base} text-[#b8b8b8] hover:text-white border-transparent hover:bg-white/5 group-data-[glass-tone=light]/glass:text-neutral-700 group-data-[glass-tone=light]/glass:hover:text-neutral-950 group-data-[glass-tone=light]/glass:hover:bg-black/5`;

  return (
    <Link href={href} className={cls}>
      <div className={`w-8 h-8 flex items-center justify-center rounded-lg ${admin ? 'bg-[#e8e8e8]/10' : 'bg-white/[0.04] border border-white/5'} flex-shrink-0`}>
        {icon}
      </div>
      <span className="tracking-wide uppercase text-[10px]">{label}</span>
      {pulse && (
        <span className="ml-auto flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#e8e8e8] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#e8e8e8]"></span>
        </span>
      )}
    </Link>
  );
}
