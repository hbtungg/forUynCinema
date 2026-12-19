'use client';

import { memo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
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
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';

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
  const isLoggedIn = Boolean(session);
  const isAdmin = session?.user?.role === 'admin';

  return (
    <GlassPopover from="top" tempo="quick">
      <GlassPopoverTrigger
        aria-label="Mở menu điều hướng"
        title="Điều hướng"
        className="!size-12 !px-0 justify-center [--glass-tint:#ffffff] [--glass-cover:0.14] !text-white"
      >
        <Menu strokeWidth={1.75} className="size-[19px]" aria-hidden="true" />
      </GlassPopoverTrigger>

      <GlassPopoverContent over="edge" side="bottom" align="start" className="w-64 p-3.5">
        <GlassPopoverTitle className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em] opacity-60">
          Điều hướng
        </GlassPopoverTitle>

        <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const IconComponent = item.icon;
            return (
              <GlassPopoverClose
                key={item.href}
                variant={active ? 'solid' : 'quiet'}
                onClick={() => router.push(item.href)}
                className="h-10 justify-start gap-3 px-3.5 text-[13px]"
              >
                <IconComponent strokeWidth={active ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </GlassPopoverClose>
            );
          })}

          {isAdmin && (
            <GlassPopoverClose
              variant={pathname === '/admin' ? 'solid' : 'quiet'}
              onClick={() => router.push('/admin')}
              className="h-10 justify-start gap-3 px-3.5 text-[13px]"
            >
              <ShieldAlert strokeWidth={pathname === '/admin' ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
              <span className="truncate">Hệ Thống</span>
            </GlassPopoverClose>
          )}
        </nav>

        <div className="mt-2 flex flex-col gap-1 border-t border-current/12 pt-2">
          <GlassPopoverClose
            variant={pathname === '/help' ? 'solid' : 'quiet'}
            onClick={() => router.push('/help')}
            className="h-10 justify-start gap-3 px-3.5 text-[13px]"
          >
            <HelpCircle strokeWidth={pathname === '/help' ? 2 : 1.75} className="size-[17px] shrink-0" aria-hidden="true" />
            <span className="truncate">Trợ Giúp</span>
          </GlassPopoverClose>

          <GlassPopoverClose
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
          </GlassPopoverClose>
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  );
}

export default memo(NavPopover);
