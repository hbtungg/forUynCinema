'use client';

import { memo, useEffect, useRef } from 'react';
import { useSession } from "next-auth/react";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Heart, User } from 'lucide-react';
import SearchBox from './SearchBox';
import UserMenu from './UserMenu';
import BrandLogo from './BrandLogo';
import WatchPartyMenu from './watch-party/WatchPartyMenu';
import ThemeSwitcher from './theme/ThemeSwitcher';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeButton as GlassButton,
  ThemeCard as GlassCard,
  ThemeDropdownMenu as GlassDropdownMenu,
  ThemeDropdownMenuContent as GlassDropdownMenuContent,
  ThemeDropdownMenuTrigger as GlassDropdownMenuTrigger,
  useGlassActive,
} from '@/components/theme';

const HEADER_GLASS_OPTICS = {
  borderAlpha: 0.26,
  borderWidth: 0.95,
  outlineAlpha: 0.12,
  frostMix: 0.85,
  frostEdge: 1.15,
  saturation: 1.55,
  refraction: 1.35,
  bendDepth: 1.25,
  light: 0,
  dispersion: 0,
  dark: {
    tintColor: '#ffffff',
    tint: 0.08,
    borderColor: '#ffffff',
    borderAlpha: 0.26,
    outlineAlpha: 0.12,
  },
};

function Header() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const headerRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const glassActive = useGlassActive();

  useEffect(() => {
    if (!glassActive) return;
    const measure = () => {
      headerRef.current?.querySelectorAll('[data-glass-host]').forEach((el) => {
        el.dispatchEvent(new Event('glass-measure'));
      });
    };
    measure();
    const timer = window.setTimeout(measure, 180);
    return () => window.clearTimeout(timer);
  }, [pathname, glassActive]);

  return (
    <header ref={headerRef} className="app-header fixed z-40 flex items-center" style={{ fontFamily: "var(--font-main)" }}>
      {glassActive ? (
        <GlassCard
          aria-hidden="true"
          data-glass-skip=""
          tint={0.08}
          blur={3.5}
          optics={HEADER_GLASS_OPTICS}
          className="pointer-events-none !absolute inset-0 -z-10 rounded-[inherit]"
        />
      ) : (
        <div
          aria-hidden="true"
          data-glass-skip=""
          className="mobile-liquid-glass pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        />
      )}
      <div data-glass-skip="" className="relative z-10 flex w-full min-w-0 items-center justify-between gap-3">

        <div className="flex min-w-0 items-center gap-6 xl:gap-10">
          <Link href="/home" aria-label="Uynflix — Trang chủ"
            className="inline-flex min-h-11 shrink-0 items-center transition-opacity hover:opacity-90">
            <BrandLogo variant="lockup" size="md" priority />
          </Link>
        </div>

        {/* KHỐI PHẢI: 44px touch targets trên mobile, 40px gọn gàng trên desktop */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">

          <div className="hidden md:block">
            {isMd ? <SearchBox /> : <div className="h-10 w-56 xl:w-64" aria-hidden="true" />}
          </div>

          {/* Nút Xem chung (Watch Party) trên Header */}
          <WatchPartyMenu />

          {/* Nút chuyển đổi giao diện nhanh (Desktop & Mobile) */}
          <ThemeSwitcher />

          {/* Chuông Thông Báo — GlassDropdownMenu mở gọn bên dưới Header */}
          <GlassDropdownMenu tempo="quick">
            <GlassDropdownMenuTrigger
              aria-label="Thông báo"
              className="min-h-11 min-w-11 w-11 md:min-h-10 md:min-w-10 md:w-10 !px-0 justify-center [--glass-tint:#ffffff] [--glass-cover:0.14] !text-white"
            >
              <Bell />
            </GlassDropdownMenuTrigger>
            <GlassDropdownMenuContent align="end" className="w-64 p-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-900 group-data-[glass-tone=dark]/glass:text-white">
                <span>🌙</span> Anh Tùng có đôi lời
              </p>
              <div className="text-xs leading-relaxed text-neutral-700 group-data-[glass-tone=dark]/glass:text-[#d4d4d4]">
                {session && (session.user?.email === 'thuuyen009900@gmail.com' || session.user?.email === 'hb.tungg@gmail.com') ? (
                  <div className="flex items-start gap-2">
                    <Heart className="w-3.5 h-3.5 text-neutral-700 group-data-[glass-tone=dark]/glass:text-neutral-300 fill-current shrink-0 mt-0.5 animate-pulse" />
                    <p className="text-xs font-bold text-neutral-900 group-data-[glass-tone=dark]/glass:text-[#ffffff]">vk ơi anh iu vk nhấttt</p>
                  </div>
                ) : (
                  <p>Chúc bạn xem phim vui vẻ! 🎬</p>
                )}
              </div>
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>

          {/* Profile User Menu hoặc Nút đăng nhập Liquid Glass */}
          {status !== "loading" && session ? (
            <GlassDropdownMenu tempo="quick">
              <GlassDropdownMenuTrigger
                aria-label="Tài khoản"
                className="min-h-11 min-w-11 w-11 md:min-h-10 md:min-w-10 md:w-10 !px-0 justify-center font-mono text-xs font-bold uppercase [--glass-tint:#ffffff] [--glass-cover:0.14] !text-white"
              >
                {session.user?.name?.charAt(0) || "U"}
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="w-64 p-4">
                <UserMenu />
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          ) : status !== "loading" && (
            <GlassButton
              size="md"
              material="clear"
              tint={0.14}
              className="min-h-11 min-w-11 !px-0 md:min-h-10 md:min-w-0 md:!px-5 [--glass-tint:#ffffff] !text-white"
              aria-label="Đăng nhập"
              icon={<User />}
              onClick={() => router.push('/login')}
            >
              <span className="hidden md:inline">Login</span>
            </GlassButton>
          )}

        </div>
      </div>
    </header>
  );
}

export default memo(Header);