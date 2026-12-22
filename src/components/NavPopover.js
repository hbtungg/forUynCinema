'use client';

import { memo } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from '@ui-sdk/react/popover';
import {
  Compass,
  HelpCircle,
  History,
  Home,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  Trophy,
  User,
} from 'lucide-react';
import { useGlassActive } from '@/components/theme/useGlassActive';

const LazyGlassPopover = dynamic(() => import('@/components/liquid-glass/glass-popover').then((m) => m.GlassPopover), { ssr: false });
const LazyGlassPopoverTrigger = dynamic(() => import('@/components/liquid-glass/glass-popover').then((m) => m.GlassPopoverTrigger), { ssr: false });
const LazyGlassPopoverContent = dynamic(() => import('@/components/liquid-glass/glass-popover').then((m) => m.GlassPopoverContent), { ssr: false });
const LazyGlassPopoverTitle = dynamic(() => import('@/components/liquid-glass/glass-popover').then((m) => m.GlassPopoverTitle), { ssr: false });
const LazyGlassPopoverClose = dynamic(() => import('@/components/liquid-glass/glass-popover').then((m) => m.GlassPopoverClose), { ssr: false });

const NAV_ITEMS = [
  { href: '/home', label: 'Trang Chủ', icon: Home },
  { href: '/danh-sach', label: 'Khám phá', icon: Compass },
  { href: '/search', label: 'Tìm Kiếm', icon: Search },
  { href: '/leaderboard', label: 'Bảng xếp hạng', icon: Trophy },
  { href: '/account', label: 'Tài khoản', icon: User },
  { href: '/history', label: 'Lịch sử xem', icon: History },
];

function NavPopover() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const glassActive = useGlassActive();
  const isLoggedIn = Boolean(session);
  const isAdmin = session?.user?.role === 'admin';

  if (!glassActive) {
    const itemClass = (active) =>
      `inline-flex h-10 w-full cursor-pointer items-center justify-start gap-3 rounded-[var(--theme-radius-control)] px-3.5 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
        active
          ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
          : 'text-[var(--theme-text)] hover:bg-white/10'
      }`;

    return (
      <Popover>
        <PopoverTrigger
          aria-label="Mở menu điều hướng"
          title="Điều hướng"
          className="glass-btn-surface inline-flex size-12 cursor-pointer items-center justify-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
        >
          <Menu strokeWidth={1.75} className="size-[19px]" aria-hidden="true" />
        </PopoverTrigger>

        <PopoverContent
          side="bottom"
          align="start"
          sideOffset={10}
          className="glass-popover-surface glass-menu-motion z-50 w-64 rounded-[var(--theme-radius-popover)] p-3.5 text-[var(--theme-text)] outline-none"
        >
          <PopoverTitle className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--theme-text-muted)]">
            Điều hướng
          </PopoverTitle>

          <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const IconComponent = item.icon;
              return (
                <PopoverClose
                  key={item.href}
                  onClick={() => router.push(item.href)}
                  className={itemClass(active)}
                >
                  <IconComponent strokeWidth={active ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </PopoverClose>
              );
            })}

            {isAdmin && (
              <PopoverClose
                onClick={() => router.push('/admin')}
                className={itemClass(pathname === '/admin')}
              >
                <ShieldAlert strokeWidth={pathname === '/admin' ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
                <span className="truncate">Hệ Thống</span>
              </PopoverClose>
            )}
          </nav>

          <div className="mt-2 flex flex-col gap-1 border-t border-[var(--theme-border)] pt-2">
            <PopoverClose
              onClick={() => router.push('/help')}
              className={itemClass(pathname === '/help')}
            >
              <HelpCircle strokeWidth={pathname === '/help' ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
              <span className="truncate">Trợ Giúp</span>
            </PopoverClose>

            <PopoverClose
              onClick={() => {
                if (isLoggedIn) signOut({ callbackUrl: '/home' });
                else router.push('/login');
              }}
              className={itemClass(false)}
            >
              {isLoggedIn ? (
                <LogOut strokeWidth={1.75} className="size-[17px] shrink-0" aria-hidden="true" />
              ) : (
                <LogIn strokeWidth={1.75} className="size-[17px] shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{isLoggedIn ? 'Đăng Xuất' : 'Đăng Nhập'}</span>
            </PopoverClose>
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <LazyGlassPopover from="top" tempo="quick">
      <LazyGlassPopoverTrigger
        data-glass-fill=""
        aria-label="Mở menu điều hướng"
        title="Điều hướng"
        className="!size-12 !px-0 justify-center !bg-[#14161b] !border !border-white/15 !text-white"
      >
        <Menu strokeWidth={1.75} className="size-[19px]" aria-hidden="true" />
      </LazyGlassPopoverTrigger>

      <LazyGlassPopoverContent over="edge" side="bottom" align="start" className="w-64 p-3.5">
        <LazyGlassPopoverTitle className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">
          Điều hướng
        </LazyGlassPopoverTitle>

        <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const IconComponent = item.icon;
            return (
              <LazyGlassPopoverClose
                key={item.href}
                variant={active ? 'solid' : 'quiet'}
                onClick={() => router.push(item.href)}
                className="h-10 justify-start gap-3 px-3.5 text-[13px]"
              >
                <IconComponent strokeWidth={active ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </LazyGlassPopoverClose>
            );
          })}

          {isAdmin && (
            <LazyGlassPopoverClose
              variant={pathname === '/admin' ? 'solid' : 'quiet'}
              onClick={() => router.push('/admin')}
              className="h-10 justify-start gap-3 px-3.5 text-[13px]"
            >
              <ShieldAlert strokeWidth={pathname === '/admin' ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
              <span className="truncate">Hệ Thống</span>
            </LazyGlassPopoverClose>
          )}
        </nav>

        <div className="mt-2 flex flex-col gap-1 border-t border-current/12 pt-2">
          <LazyGlassPopoverClose
            variant={pathname === '/help' ? 'solid' : 'quiet'}
            onClick={() => router.push('/help')}
            className="h-10 justify-start gap-3 px-3.5 text-[13px]"
          >
            <HelpCircle strokeWidth={pathname === '/help' ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
            <span className="truncate">Trợ Giúp</span>
          </LazyGlassPopoverClose>

          <LazyGlassPopoverClose
            variant="quiet"
            onClick={() => {
              if (isLoggedIn) signOut({ callbackUrl: '/home' });
              else router.push('/login');
            }}
            className="h-10 justify-start gap-3 px-3.5 text-[13px]"
          >
            {isLoggedIn ? (
              <LogOut strokeWidth={1.75} className="size-[17px] shrink-0" aria-hidden="true" />
            ) : (
              <LogIn strokeWidth={1.75} className="size-[17px] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{isLoggedIn ? 'Đăng Xuất' : 'Đăng Nhập'}</span>
          </LazyGlassPopoverClose>
        </div>
      </LazyGlassPopoverContent>
    </LazyGlassPopover>
  );
}

export default memo(NavPopover);
