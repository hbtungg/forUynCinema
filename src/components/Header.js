'use client';

import { useSession } from "next-auth/react";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Heart, User } from 'lucide-react';
import SecretChat from './SecretChat';
import SearchBox from './SearchBox';
import UserMenu from './UserMenu';
import {
  GlassButton,
  GlassPopover,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass';

export default function Header() {
  const { data: session, status } = useSession();
  const router = useRouter();

  return (
    <header className="app-header fixed z-50 flex items-center" style={{ fontFamily: "var(--font-main)" }}>
      <div className="flex w-full min-w-0 items-center justify-between gap-3">

        <div className="flex min-w-0 items-center gap-6 xl:gap-10">
          <Link href="/home" aria-label="Uynflix — Trang chủ"
            className="inline-flex min-h-11 shrink-0 items-center text-lg font-bold tracking-[.18em] sm:text-xl">
            UYNFLIX
          </Link>
        </div>

        {/* KHỐI PHẢI: 40px control row, gap >= 8px */}
        <div className="flex items-center gap-2 sm:gap-3">

          <div className="hidden md:block">
            <SearchBox />
          </div>

          <div className="hidden sm:flex items-center">
            <SecretChat />
          </div>

          {/* Chuông Thông Báo — GlassPopover chính chủ */}
          <GlassPopover from="top" tempo="quick">
            <GlassPopoverTrigger
              aria-label="Thông báo"
              className="relative !h-10 !w-10 !px-0 justify-center after:absolute after:-inset-0.5 after:content-['']"
            >
              <Bell />
            </GlassPopoverTrigger>
            <GlassPopoverContent over="edge" side="bottom" align="end" sideOffset={10} className="w-64 p-4">
              <GlassPopoverTitle className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em]">
                <span>🌙</span> Anh Tùng có đôi lời
              </GlassPopoverTitle>
              <div className="text-xs leading-relaxed text-[#d4d4d4]">
                {session && (session.user?.email === 'thuuyen009900@gmail.com' || session.user?.email === 'hb.tungg@gmail.com') ? (
                  <div className="flex items-start gap-2">
                    <Heart className="w-3.5 h-3.5 text-neutral-300 fill-current shrink-0 mt-0.5 animate-pulse" />
                    <p className="text-xs font-bold text-[#ffffff]">vk ơi anh iu vk nhấttt</p>
                  </div>
                ) : (
                  <p>Chúc bạn xem phim vui vẻ! 🎬</p>
                )}
              </div>
            </GlassPopoverContent>
          </GlassPopover>

          {/* Profile User Popover hoặc Nút đăng nhập Liquid Glass */}
          {status !== "loading" && session ? (
            <GlassPopover from="top" tempo="quick">
              <GlassPopoverTrigger
                aria-label="Tài khoản"
                className="relative !h-10 !w-10 !px-0 justify-center font-mono text-xs font-bold uppercase after:absolute after:-inset-0.5 after:content-['']"
              >
                {session.user?.name?.charAt(0) || "U"}
              </GlassPopoverTrigger>
              <GlassPopoverContent over="edge" side="bottom" align="end" sideOffset={10} className="w-64 p-4">
                <UserMenu isMobile={false} />
              </GlassPopoverContent>
            </GlassPopover>
          ) : status !== "loading" && (
            <GlassButton
              size="md"
              material="clear"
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