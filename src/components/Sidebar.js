// src/components/Sidebar.js
'use client';

import { memo, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { 
  Menu,
  Moon,        // New Moon -> Trang Chủ
  Compass,     // Crescent Moon -> Thể Loại
  Search,      // Half Moon -> Tìm Kiếm
  User,        // Full Moon -> Cá Nhân
  ShieldAlert, // Settings -> Hệ Thống Admin
  HelpCircle,
  History,  // Help
  Trophy,
  LogOut,      // Logout
  LogIn        // Login
} from 'lucide-react';
import { useMediaQuery } from '@/lib/useMediaQuery';
import BrandLogo from './BrandLogo';
import { ThemeButton as GlassButton, ThemeCard as GlassCard, useGlassActive } from '@/components/theme';

const SIDEBAR_GLASS_OPTICS = {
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

const DESKTOP_NAV_ITEMS = [
  { href: '/home',        label: 'Trang Chủ',     icon: Moon },
  { href: '/danh-sach',   label: 'Khám phá',      icon: Compass },
  { href: '/search',      label: 'Tìm Kiếm',      icon: Search },
  { href: '/leaderboard', label: 'Bảng xếp hạng', icon: Trophy },
  { href: '/account',     label: 'Tài khoản',     icon: User },
  { href: '/history',     label: 'Lịch sử xem',   icon: History },
];

const MOBILE_NAV_ITEMS = [
  { href: '/home',      label: 'Trang Chủ', icon: Moon },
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
  const glassActive = useGlassActive();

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
      {/* VỊ TRÍ 1: SIDEBAR PHIÊN BẢN DESKTOP (LIQUID GLASS WEBGL2)                 */}
      {/* ========================================================================= */}
      {isDesktop === true && (
      <aside
        ref={asideRef}
        onTransitionEnd={(e) => {
          if (e.propertyName === 'width') measureSidebarGlass();
        }}
        className={`
          app-sidebar fixed z-40 flex flex-col flex-shrink-0
          transition-[width] duration-200
          hidden md:flex
          ${collapsed ? 'w-[60px]' : 'w-60'}
        `}
        style={{ fontFamily: "var(--font-main)" }}
      >
        {glassActive ? (
          <GlassCard
            aria-hidden="true"
            data-glass-skip=""
            tint={0.08}
            blur={3.5}
            optics={SIDEBAR_GLASS_OPTICS}
            className="pointer-events-none !absolute inset-0 -z-10 rounded-[inherit]"
          />
        ) : (
          <div
            aria-hidden="true"
            data-glass-skip=""
            className="mobile-liquid-glass pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
          />
        )}
        <div data-glass-skip="" className={`relative z-10 flex w-full flex-1 flex-col items-center overflow-x-hidden overflow-y-auto py-2.5 ${collapsed ? 'px-1.5' : 'px-3'}`}>
          {/* LOGO THƯƠNG HIỆU & NÚT ĐÓNG/MỞ SIDEBAR */}
          <div className={`mb-3 flex w-full items-center ${collapsed ? 'flex-col justify-center gap-2' : 'justify-between px-1'}`}>
            {collapsed ? (
              <Link
                href="/home"
                aria-label="Uynflix — Trang chủ"
                title="Uynflix"
                className="inline-flex size-10 items-center justify-center rounded-full transition-opacity hover:opacity-90"
              >
                <BrandLogo variant="mark" size="md" />
              </Link>
            ) : (
              <Link
                href="/home"
                aria-label="Uynflix — Trang chủ"
                className="inline-flex items-center pl-0.5 transition-opacity hover:opacity-90 animate-in fade-in duration-300"
              >
                <BrandLogo variant="lockup" size="sm" />
              </Link>
            )}
            <GlassButton
              size="md"
              material="clear"
              tint={0.14}
              aria-expanded={!collapsed}
              aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
              title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
              onClick={() => onToggleSidebar?.()}
              className="!w-10 !px-0 justify-center [--glass-tint:#ffffff] !text-white"
            >
              <Menu className={`transition-transform duration-300 ${!collapsed ? 'rotate-180' : 'rotate-0'}`} />
            </GlassButton>
          </div>

          {/* CỤM MENU ĐIỀU HƯỚNG CHÍNH */}
          <nav aria-label="Điều hướng chính" className="w-full flex-1 flex flex-col gap-2">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const IconComponent = item.icon;

              if (active) {
                return (
                  <GlassButton
                    key={item.href}
                    asChild
                    size="md"
                    material="clear"
                    tint={0.18}
                    className={collapsed ? 'w-full !px-0 justify-center [--glass-tint:#ffffff] !text-white' : 'w-full justify-start !px-3.5 gap-3.5 [--glass-tint:#ffffff] !text-white'}
                  >
                    <Link
                      href={item.href}
                      aria-label={item.label}
                      aria-current="page"
                      title={collapsed ? item.label : undefined}
                    >
                      <IconComponent className={collapsed ? 'size-5' : 'size-[18px]'} />
                      {!collapsed && <span className="text-sm tracking-wide font-semibold">{item.label}</span>}
                    </Link>
                  </GlassButton>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  className={`group relative flex items-center h-10 rounded-full transition-all duration-200 border border-transparent
                    ${collapsed ? 'w-full justify-center' : 'w-full px-3.5 gap-3.5'}
                    text-white/75 hover:bg-white/10 hover:text-white`}
                  title={collapsed ? item.label : undefined}
                >
                  <IconComponent className={`transition-transform duration-200 group-hover:scale-110 ${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`} />
                  {!collapsed && <span className="text-sm tracking-wide font-medium">{item.label}</span>}
                </Link>
              );
            })}

            {/* Menu Admin Hệ Thống */}
            {isAdmin && (
              <Link
                href="/admin"
                aria-label="Hệ Thống"
                className={`group relative flex items-center h-10 rounded-full transition-all duration-200 border border-transparent
                  ${collapsed ? 'w-full justify-center' : 'w-full px-3.5 gap-3.5'}
                  ${pathname === '/admin'
                    ? 'text-[#ffffff] bg-white/15 border-white/25 font-bold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <ShieldAlert className={`transition-transform duration-200 group-hover:scale-110 ${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`} />
                {!collapsed && <span className="text-sm tracking-wide font-medium">Hệ Thống</span>}
              </Link>
            )}
          </nav>

          {/* KHỐI TIỆN ÍCH DƯỚI CÙNG */}
          <div className="w-full mt-2 flex flex-col gap-1.5 border-t border-white/15 pt-2.5">
            <Link 
              href="/help"
              aria-label="Trợ Giúp"
              title={collapsed ? "Trợ Giúp" : undefined}
              className={`group relative flex items-center h-10 rounded-full text-white/75 hover:bg-white/10 hover:text-white transition-all duration-200 ${
                collapsed ? 'w-full justify-center' : 'w-full px-3.5 gap-3.5'
              } ${pathname === '/help' ? 'text-[#ffffff] bg-white/15 font-bold' : ''}`}
            >
              <HelpCircle className={`${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`} />
              {!collapsed && <span className="text-sm tracking-wide font-medium">Trợ Giúp</span>}
            </Link>

            <button
              type="button"
              aria-label={isLoggedIn ? "Đăng xuất" : "Đăng nhập"}
              title={collapsed ? (isLoggedIn ? "Đăng Xuất" : "Đăng Nhập") : undefined}
              onClick={() => {
                if (isLoggedIn) signOut({ callbackUrl: '/home' });
                else router.push('/login');
              }} 
              className={`group relative flex items-center h-10 rounded-full transition-all duration-200 cursor-pointer
                ${collapsed ? 'w-full justify-center' : 'w-full px-3.5 gap-3.5'}
                ${isLoggedIn ? 'text-white/75 hover:bg-white/10 hover:text-white' : 'text-white hover:bg-white/15'}`}
            >
              {isLoggedIn ? <LogOut className={`${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`} /> : <LogIn className={`${collapsed ? 'w-5 h-5' : 'w-[18px] h-[18px]'}`} />}
              {!collapsed && <span className="text-sm tracking-wide font-medium">{isLoggedIn ? "Đăng Xuất" : "Đăng Nhập"}</span>}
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