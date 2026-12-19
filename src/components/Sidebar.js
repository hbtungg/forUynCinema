// src/components/Sidebar.js
'use client';

import { memo, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { 
  Menu,
  Home,        // Trang Chủ
  Compass,     // Khám phá
  Search,      // Tìm Kiếm
  User,        // Cá Nhân
  ShieldAlert, // Settings -> Hệ Thống Admin
  HelpCircle,
  History,  // Help
  Trophy,
  LogOut,      // Logout
  LogIn        // Login
} from 'lucide-react';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useTheme } from '@/components/theme';

const DESKTOP_NAV_ITEMS = [
  { href: '/home',        label: 'Trang Chủ',     icon: Home },
  { href: '/danh-sach',   label: 'Khám phá',      icon: Compass },
  { href: '/search',      label: 'Tìm Kiếm',      icon: Search },
  { href: '/leaderboard', label: 'Bảng xếp hạng', icon: Trophy },
  { href: '/account',     label: 'Tài khoản',     icon: User },
  { href: '/history',     label: 'Lịch sử xem',   icon: History },
];

const MOBILE_NAV_ITEMS = [
  { href: '/home',      label: 'Trang Chủ', icon: Home },
  { href: '/danh-sach', label: 'Khám phá',  icon: Compass },
  { href: '/search',    label: 'Tìm Kiếm',  icon: Search },
  { href: '/history',   label: 'Lịch sử',   icon: History },
  { href: '/account',   label: 'Tài khoản', icon: User },
];

function Sidebar({ collapsed, onToggleSidebar, onCloseSidebar }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const asideRef = useRef(null);
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';

  const measureSidebarGlass = useCallback(() => {
    asideRef.current?.querySelectorAll('[data-glass-host]').forEach((el) => {
      el.dispatchEvent(new Event('glass-measure'));
    });
  }, []);

  useEffect(() => {
    measureSidebarGlass();
    const timer = window.setTimeout(measureSidebarGlass, 220);
    return () => window.clearTimeout(timer);
  }, [collapsed, pathname, measureSidebarGlass]);

  useEffect(() => {
    if (collapsed) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseSidebar?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [collapsed, onCloseSidebar]);

  const prevPathnameRef = useRef(pathname);
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (!collapsed && typeof window !== 'undefined' && window.innerWidth < 1280) {
        onCloseSidebar?.();
      }
    }
  }, [pathname, collapsed, onCloseSidebar]);

  const isLoggedIn = !!session;
  const isAdmin = session?.user?.role === 'admin';

  return (
    <>
      {/* Backdrop cho Tablet overlay drawer khi mở rộng Sidebar (768px - 1279px) */}
      {isDesktop === true && !collapsed && (
        <div
          aria-hidden="true"
          onClick={() => onCloseSidebar?.()}
          className="fixed inset-0 z-30 hidden bg-black/65 md:block xl:hidden"
        />
      )}

      {/* ========================================================================= */}
      {/* VỊ TRÍ 1: SIDEBAR PHIÊN BẢN DESKTOP (chỉ dùng cho Netflix; Liquid Glass dùng GlassPopover trên Header) */}
      {/* ========================================================================= */}
      {isDesktop === true && isNetflix && (
        <aside
          ref={asideRef}
          onTransitionEnd={(e) => {
            if (e.propertyName === 'width') measureSidebarGlass();
          }}
          className={`
            app-sidebar fixed z-40 flex flex-col flex-shrink-0
            transition-[width] duration-200 ease-out
            hidden md:flex
            ${isNetflix
              ? collapsed ? 'w-[56px]' : 'w-60'
              : collapsed ? 'w-[52px] !rounded-[26px]' : 'w-[228px] !rounded-[24px]'}
          `}
          style={{ fontFamily: "var(--font-main)" }}
        >
          {/* Plain surface panel per Liquid Glass UI rule ("Glass on the controls, plain panels") */}
          <div
            aria-hidden="true"
            data-glass-skip=""
            className={`pointer-events-none absolute inset-0 -z-10 rounded-[inherit] border ${
              isNetflix
                ? 'border-white/10 bg-[#141414]/96 shadow-[0_10px_28px_rgb(0_0_0/0.6)]'
                : 'border-white/[0.11] bg-[#14161c]/92 shadow-[0_14px_34px_rgb(0_0_0/0.38)] backdrop-blur-md'
            }`}
          />

          <div
            data-glass-skip=""
            className={`relative z-10 flex w-full flex-1 flex-col items-start overflow-x-hidden overflow-y-auto ${
              isNetflix ? (collapsed ? 'items-center px-2 py-2' : 'px-2.5 py-2') : 'p-2'
            }`}
          >
            {/* Nút 3 gạch cố định góc trên-trái để không nhảy vị trí khi mở rộng / thu gọn */}
            <div className="mb-1 flex w-full items-center">
              <button
                type="button"
                aria-expanded={!collapsed}
                aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
                title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
                onClick={() => onToggleSidebar?.()}
                className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/14 hover:text-white active:scale-95 ${
                  isNetflix ? 'size-10' : 'size-9'
                }`}
              >
                <Menu strokeWidth={1.75} className={`size-[18px] transition-transform duration-200 ${!collapsed ? 'rotate-90' : 'rotate-0'}`} />
              </button>
            </div>

            {/* CỤM MENU ĐIỀU HƯỚNG CHÍNH */}
            <nav aria-label="Điều hướng chính" className="w-full flex-1 flex flex-col gap-1">
              {DESKTOP_NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                const IconComponent = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative flex items-center rounded-full transition-colors duration-150 ${
                      isNetflix
                        ? collapsed ? 'h-10 w-10 justify-center' : 'h-10 w-full px-3.5 gap-3.5'
                        : 'h-9 w-full gap-2 px-0'
                    } ${
                      active
                        ? 'bg-white/16 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]'
                        : 'text-white/72 hover:bg-white/10 hover:text-white'
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    <span className={isNetflix ? 'inline-flex shrink-0 items-center justify-center' : 'inline-flex size-9 shrink-0 items-center justify-center'}>
                      <IconComponent
                        strokeWidth={active ? 2 : 1.75}
                        className="size-[18px] transition-transform duration-150 group-hover:scale-105"
                      />
                    </span>
                    <span
                      className={`whitespace-nowrap pr-3 text-[13px] tracking-wide transition-opacity duration-150 ${
                        active ? 'font-semibold' : 'font-medium'
                      } ${collapsed ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}

              {/* Menu Admin Hệ Thống */}
              {isAdmin && (
                <Link
                  href="/admin"
                  aria-label="Hệ Thống"
                  className={`group relative flex items-center rounded-full transition-colors duration-150 ${
                    isNetflix
                      ? collapsed ? 'h-10 w-10 justify-center' : 'h-10 w-full px-3.5 gap-3.5'
                      : 'h-9 w-full gap-2 px-0'
                  } ${
                    pathname === '/admin'
                      ? 'bg-white/16 text-white font-semibold'
                      : 'text-white/72 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className={isNetflix ? 'inline-flex shrink-0 items-center justify-center' : 'inline-flex size-9 shrink-0 items-center justify-center'}>
                    <ShieldAlert strokeWidth={pathname === '/admin' ? 2 : 1.75} className="size-[18px] transition-transform duration-150 group-hover:scale-105" />
                  </span>
                  <span className={`whitespace-nowrap pr-3 text-[13px] tracking-wide font-medium transition-opacity duration-150 ${collapsed ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
                    Hệ Thống
                  </span>
                </Link>
              )}
            </nav>

            {/* KHỐI TIỆN ÍCH DƯỚI CÙNG */}
            <div className="w-full mt-1.5 flex flex-col gap-1 border-t border-white/12 pt-1.5">
              <Link
                href="/help"
                aria-label="Trợ Giúp"
                title={collapsed ? "Trợ Giúp" : undefined}
                className={`group relative flex items-center rounded-full text-white/72 hover:bg-white/10 hover:text-white transition-colors duration-150 ${
                  isNetflix
                    ? collapsed ? 'h-10 w-10 justify-center' : 'h-10 w-full px-3.5 gap-3.5'
                    : 'h-9 w-full gap-2 px-0'
                } ${pathname === '/help' ? 'bg-white/16 text-white font-semibold' : ''}`}
              >
                <span className={isNetflix ? 'inline-flex shrink-0 items-center justify-center' : 'inline-flex size-9 shrink-0 items-center justify-center'}>
                  <HelpCircle strokeWidth={pathname === '/help' ? 2 : 1.75} className="size-[18px]" />
                </span>
                <span className={`whitespace-nowrap pr-3 text-[13px] tracking-wide font-medium transition-opacity duration-150 ${collapsed ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
                  Trợ Giúp
                </span>
              </Link>

              <button
                type="button"
                aria-label={isLoggedIn ? "Đăng xuất" : "Đăng nhập"}
                title={collapsed ? (isLoggedIn ? "Đăng Xuất" : "Đăng Nhập") : undefined}
                onClick={() => {
                  if (isLoggedIn) signOut({ callbackUrl: '/home' });
                  else router.push('/login');
                }}
                className={`group relative flex items-center rounded-full transition-colors duration-150 cursor-pointer ${
                  isNetflix
                    ? collapsed ? 'h-10 w-10 justify-center' : 'h-10 w-full px-3.5 gap-3.5'
                    : 'h-9 w-full gap-2 px-0'
                } ${isLoggedIn ? 'text-white/72 hover:bg-white/10 hover:text-white' : 'text-white hover:bg-white/14'}`}
              >
                <span className={isNetflix ? 'inline-flex shrink-0 items-center justify-center' : 'inline-flex size-9 shrink-0 items-center justify-center'}>
                  {isLoggedIn ? <LogOut strokeWidth={1.75} className="size-[18px]" /> : <LogIn strokeWidth={1.75} className="size-[18px]" />}
                </span>
                <span className={`whitespace-nowrap pr-3 text-[13px] tracking-wide font-medium transition-opacity duration-150 ${collapsed ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
                  {isLoggedIn ? "Đăng Xuất" : "Đăng Nhập"}
                </span>
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* ========================================================================= */}
      {/* VỊ TRÍ 2: THANH BOTTOM NAVIGATION BAR MOBILE (NATIVE CSS FROSTED GLASS)   */}
      {/* ========================================================================= */}
      {isDesktop === false && (
      <nav aria-label="Điều hướng trên điện thoại" className="floating-navigation fixed bottom-0 left-0 right-0 h-16 flex items-center justify-around gap-1 p-1.5 md:hidden z-40">
        <div
          aria-hidden="true"
          data-glass-skip=""
          className="mobile-liquid-glass pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        />
        <div data-glass-skip="" className="relative z-10 flex h-full w-full items-center justify-around gap-1">
        {MOBILE_NAV_ITEMS.map((item) => {
          const active = pathname === item.href || (item.href === '/danh-sach' && /^\/(category|country)\//.test(pathname || ''));
          const IconComponent = item.icon;

          return (
            <Link
              key={`mobile-${item.href}`}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`relative z-10 flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 self-stretch rounded-2xl transition-colors
                ${active ? 'text-white font-semibold' : 'text-white/70 hover:text-white'}`}
            >
              <IconComponent className="size-5" aria-hidden="true" />
              <span className="text-[10px] leading-tight truncate">{item.label}</span>
            </Link>
          );
        })}
        </div>
      </nav>
      )}
    </>
  );
}

export default memo(Sidebar);