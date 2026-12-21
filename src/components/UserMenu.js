'use client';
import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { Clock, Flame, ShieldAlert, LogOut, Palette, RotateCcw, Trophy, User } from "lucide-react";
import TitleBadge from "./TitleBadge";
import UserAvatar from "./UserAvatar";
import UserDisplayName from "./UserDisplayName";
import { useTheme } from "@/components/theme";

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
    <div className="flex flex-col gap-2.5 select-none">
      <div className="flex items-center gap-3 px-1 pb-3.5 border-b border-[var(--theme-border)] group-data-[glass-tone=light]/glass:border-black/10 mb-1">
        <UserAvatar
          name={session.user.name || "U"}
          avatarUrl={gamProfile?.user?.avatarUrl || null}
          frameId={gamProfile?.equippedFrameId || null}
          size="md"
          isAdmin={isAdmin}
          online
        />

        <div className="flex flex-col min-w-0">
          <UserDisplayName
            name={session.user.name}
            colorId={gamProfile?.equippedNameColorId || null}
            className="text-sm font-bold text-[var(--theme-text)] group-data-[glass-tone=light]/glass:text-neutral-900 tracking-wide truncate uppercase"
          />
          {(gamProfile?.equippedTitleId || isAdmin) && (
            <div className="mt-1">
              <TitleBadge titleId={gamProfile?.equippedTitleId || (isAdmin ? 'admin_sovereign' : null)} size="xs" />
            </div>
          )}
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded-[var(--theme-radius-badge)] uppercase tracking-wider ${
              isAdmin
                ? 'bg-amber-400/15 text-amber-200 border border-amber-300/35 group-data-[glass-tone=light]/glass:text-amber-800'
                : 'bg-white/8 text-[var(--theme-text-muted)] border border-[var(--theme-border)] group-data-[glass-tone=light]/glass:bg-black/8 group-data-[glass-tone=light]/glass:text-neutral-700 group-data-[glass-tone=light]/glass:border-black/10'
            }`}>
              Lv.{gamProfile?.levelInfo?.level || 1}
            </span>
            {(gamProfile?.stats?.currentStreak || 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold font-mono text-orange-300 group-data-[glass-tone=light]/glass:text-orange-700">
                <Flame className="size-2.5" />
                {gamProfile.stats.currentStreak}d
              </span>
            )}
            <span className="text-[10px] text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600 font-bold uppercase tracking-widest">
              Online
            </span>
          </div>
        </div>
      </div>

      <p className="text-[10px] text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600 font-bold uppercase px-2 pt-1 pb-0.5 tracking-[0.18em]">
        Thư viện cá nhân
      </p>

      <nav className="flex flex-col gap-1">
        <NavItem href="/account" icon={<User className="w-3.5 h-3.5" />} label="Hồ sơ & Thành tựu" />
        <NavItem href="/leaderboard" icon={<Trophy className="w-3.5 h-3.5 text-amber-300" />} label="Bảng xếp hạng" />
        <NavItem href="/history" icon={<Clock className="w-3.5 h-3.5" />} label="Lịch sử xem" />
      </nav>

      {isAdmin && (
        <>
          <p className="text-[10px] text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600 font-bold uppercase px-2 pt-2 pb-0.5 tracking-[0.18em] border-t border-[var(--theme-border)] group-data-[glass-tone=light]/glass:border-black/10 mt-2">
            Hệ thống tối cao
          </p>
          <nav className="flex flex-col gap-1">
            <NavItem href="/admin" icon={<ShieldAlert className="w-3.5 h-3.5" />} label="Admin Dashboard" admin pulse />
          </nav>
        </>
      )}

      <div className="border-t border-[var(--theme-border)] group-data-[glass-tone=light]/glass:border-black/10 pt-2.5 mt-1 space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600">
            <Palette className="size-3" aria-hidden="true" />
            Giao diện
          </span>
          {isCustomTheme && (
            <button
              type="button"
              onClick={resetTheme}
              title="Dùng mặc định hệ thống"
              className="inline-flex cursor-pointer items-center gap-1 rounded px-1 text-[10px] font-medium text-[var(--theme-text-muted)] outline-none transition-colors hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] group-data-[glass-tone=light]/glass:text-neutral-600 group-data-[glass-tone=light]/glass:hover:text-neutral-900"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Mặc định</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {themes.map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(item.id)}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-[var(--theme-radius-btn)] border px-1.5 py-1.5 text-[11px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
                  active
                    ? 'border-[var(--theme-border-strong)] bg-white/15 text-[var(--theme-text)] group-data-[glass-tone=light]/glass:border-black/30 group-data-[glass-tone=light]/glass:bg-black/12 group-data-[glass-tone=light]/glass:text-neutral-900'
                    : 'border-[var(--theme-border)] bg-white/[0.04] text-[var(--theme-text-muted)] hover:bg-white/[0.08] hover:text-[var(--theme-text)] group-data-[glass-tone=light]/glass:border-black/10 group-data-[glass-tone=light]/glass:bg-black/[0.04] group-data-[glass-tone=light]/glass:text-neutral-700 group-data-[glass-tone=light]/glass:hover:bg-black/8 group-data-[glass-tone=light]/glass:hover:text-neutral-900'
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
          className="inline-flex min-h-11 sm:h-10 sm:min-h-0 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--theme-radius-control)] bg-white/10 px-4 text-xs font-semibold text-[var(--theme-text)] outline-none transition-colors hover:bg-white/16 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] group-data-[glass-tone=light]/glass:bg-black/10 group-data-[glass-tone=light]/glass:text-neutral-900 group-data-[glass-tone=light]/glass:hover:bg-black/15"
        >
          <LogOut className="size-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
}

function NavItem({ href, icon, label, admin = false, pulse = false }) {
  const base = "flex min-h-11 sm:min-h-0 items-center gap-3 px-2.5 py-2 rounded-[var(--theme-radius-btn)] border outline-none transition-colors duration-200 text-xs font-semibold cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]";

  const cls = admin
    ? `${base} text-[var(--theme-text)]/85 hover:text-[var(--theme-text)] bg-white/[0.05] hover:bg-white/10 border-dashed border-[var(--theme-border-strong)] group-data-[glass-tone=light]/glass:text-neutral-800 group-data-[glass-tone=light]/glass:hover:text-neutral-950 group-data-[glass-tone=light]/glass:bg-black/5 group-data-[glass-tone=light]/glass:border-black/25`
    : `${base} text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] border-transparent hover:bg-white/[0.08] group-data-[glass-tone=light]/glass:text-neutral-700 group-data-[glass-tone=light]/glass:hover:text-neutral-950 group-data-[glass-tone=light]/glass:hover:bg-black/5`;

  return (
    <Link href={href} className={cls}>
      <div className={`w-8 h-8 flex items-center justify-center rounded-lg ${admin ? 'bg-white/10' : 'bg-white/[0.05] border border-[var(--theme-border)] group-data-[glass-tone=light]/glass:bg-black/5 group-data-[glass-tone=light]/glass:border-black/10'} flex-shrink-0`}>
        {icon}
      </div>
      <span className="tracking-wide uppercase text-[11px]">{label}</span>
      {pulse && (
        <span className="ml-auto flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--theme-accent)] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--theme-accent)]"></span>
        </span>
      )}
    </Link>
  );
}
