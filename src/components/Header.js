'use client';

import { memo, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useSession } from "next-auth/react";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Heart, User } from 'lucide-react';
import SearchBox from './SearchBox';
import UserMenu from './UserMenu';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';

const SecretChat = dynamic(() => import('./SecretChat'), {
  ssr: false,
  loading: () => <div className="size-10 shrink-0" aria-hidden="true" />,
});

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
  const isSm = useMediaQuery('(min-width: 640px)');
  const isMd = useMediaQuery('(min-width: 768px)');

  useEffect(() => {
    if (isMd !== true) return;
    const measure = () => {
      headerRef.current?.querySelectorAll('[data-glass-host]').forEach((el) => {
        el.dispatchEvent(new Event('glass-measure'));
      });
    };
    measure();
    const timer = window.setTimeout(measure, 180);
    return () => window.clearTimeout(timer);
  }, [pathname, isMd]);

  return (
    <header ref={headerRef} className="app-header fixed z-40 flex items-center" style={{ fontFamily: "var(--font-main)" }}>
      {isMd === true ? (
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
            className="inline-flex min-h-11 shrink-0 items-center text-lg font-bold tracking-[.18em] text-white sm:text-xl">
            UYNFLIX
          </Link>
        </div>

        {/* KHỐI PHẢI: 48px control row (GlassSearch + GlassPopoverTrigger + GlassButton lg), gap >= 8px */}
        <div className="flex items-center gap-2 sm:gap-3">

          <div className="hidden md:block">
            {isMd ? <SearchBox /> : <div className="h-10 w-56 xl:w-64" aria-hidden="true" />}
          </div>

          <div className="hidden sm:flex items-center">
            {isSm ? <SecretChat /> : <div className="size-10 shrink-0" aria-hidden="true" />}
          </div>

          {/* Chuông Thông Báo — GlassDropdownMenu mở gọn bên dưới Header */}
          <GlassDropdownMenu tempo="quick">
            <GlassDropdownMenuTrigger
              aria-label="Thông báo"
              className="w-10 !px-0 justify-center [--glass-tint:#ffffff] [--glass-cover:0.14] !text-white"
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
                className="w-10 !px-0 justify-center font-mono text-xs font-bold uppercase [--glass-tint:#ffffff] [--glass-cover:0.14] !text-white"
              >
                {session.user?.name?.charAt(0) || "U"}
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="w-64 p-4">
                <UserMenu isMobile={false} inPopover />
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          ) : status !== "loading" && (
            <GlassButton
              size="md"
              material="clear"
              tint={0.14}
              className="[--glass-tint:#ffffff] !text-white"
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