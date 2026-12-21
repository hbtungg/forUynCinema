'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Bookmark, Clock, Users } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { authHref, getAuthReturnPath } from '@/lib/authNavigation';
import {
  ThemeCard as GlassCard,
  ThemeTabs as GlassTabs,
  useTheme,
} from '@/components/theme';

const AUTH_BACKDROPS = {
  login: 'https://image.tmdb.org/t/p/w1280/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
  register: 'https://image.tmdb.org/t/p/w1280/628Dep6AxEtDxjZoGP78TsOxYbK.jpg',
};

const AUTH_COPY = {
  login: {
    showcaseTitle: 'Tiếp tục thước phim đang dang dở của bạn',
    title: 'Chào mừng trở lại',
    subtitle: 'Đăng nhập để tiếp tục xem phim và đồng bộ danh sách yêu thích.',
  },
  register: {
    showcaseTitle: 'Trải nghiệm điện ảnh trọn vẹn theo nhịp của bạn',
    title: 'Tạo tài khoản mới',
    subtitle: 'Miễn phí, nhanh gọn — lưu lịch sử xem và tham gia phòng xem chung.',
  },
};

const TAB_OPTIONS = [
  { value: 'login', label: 'Đăng nhập' },
  { value: 'register', label: 'Đăng ký' },
];

const HIGHLIGHTS = [
  { icon: Clock, text: 'Lưu & đồng bộ tiến độ xem mọi thiết bị' },
  { icon: Users, text: 'Tạo phòng xem chung & chat trực tiếp' },
  { icon: Bookmark, text: 'Quản lý danh sách phim yêu thích' },
];

export default function AuthShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const { theme } = useTheme();

  const routeMode = pathname?.startsWith('/register') ? 'register' : 'login';
  const [pendingSwitch, setPendingSwitch] = useState(null);
  const activeMode =
    pendingSwitch && pendingSwitch.from === routeMode ? pendingSwitch.to : routeMode;

  const next = getAuthReturnPath(params.get('next'));
  const isLogin = activeMode === 'login';
  const isNetflix = theme === 'netflix';
  const copy = AUTH_COPY[activeMode] || AUTH_COPY.login;

  const handleModeChange = (nextMode) => {
    if (!nextMode || nextMode === activeMode) return;
    setPendingSwitch({ from: routeMode, to: nextMode });
    router.push(authHref(nextMode === 'register' ? '/register' : '/login', next), {
      scroll: false,
    });
  };

  return (
    <>
      {/* Full-bleed crossfading backdrops so Liquid Glass refracts real cinema artwork */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <Image
          src={AUTH_BACKDROPS.login}
          alt=""
          fill
          sizes="100vw"
          priority
          className={`object-cover object-center scale-[1.03] transition-opacity duration-500 ${
            isLogin ? (isNetflix ? 'opacity-35' : 'opacity-65') : 'opacity-0'
          }`}
        />
        <Image
          src={AUTH_BACKDROPS.register}
          alt=""
          fill
          sizes="100vw"
          className={`object-cover object-center scale-[1.03] transition-opacity duration-500 ${
            !isLogin ? (isNetflix ? 'opacity-35' : 'opacity-65') : 'opacity-0'
          }`}
        />
        <div
          className={
            isNetflix
              ? 'absolute inset-0 bg-gradient-to-b from-black/75 via-black/65 to-black/90'
              : 'absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/80'
          }
        />
        {!isNetflix && (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_35%,rgba(255,255,255,0.08),transparent_70%)]" />
        )}
      </div>

      <div className="flex w-full items-center justify-center">
        <GlassCard
          webgl
          material="clear"
          blur={14}
          tint={0.52}
          className={`w-full max-w-[940px] overflow-hidden ${
            isNetflix ? 'rounded-[var(--theme-radius-shell)]' : 'rounded-[var(--theme-radius-dialog)]'
          }`}
        >
          <div className="relative z-10 grid grid-cols-1 lg:min-h-[680px] lg:grid-cols-[0.98fr_1.02fr]">
            {/* Left: Editorial cinema showcase over frosted Liquid Glass */}
            <aside className="relative hidden flex-col justify-between p-8 lg:flex xl:p-10">
              <div className="relative z-10">
                <Link
                  href="/home"
                  aria-label="Uynflix — Trang chủ"
                  className="inline-flex select-none transition-opacity hover:opacity-90"
                >
                  <BrandLogo variant="lockup" size="md" priority />
                </Link>
              </div>

              <div className="relative z-10 space-y-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                    Uynflix Cinema
                  </p>
                  <h2 className="hero-title-shadow min-h-[68px] text-2xl font-extrabold leading-[1.2] tracking-[-0.015em] text-white xl:text-[28px]">
                    {copy.showcaseTitle}
                  </h2>
                </div>

                <ul className="space-y-3 pt-1">
                  {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3 text-[13px] font-medium text-white/90">
                      <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="card-title-shadow">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Right: Persistent Liquid Glass Auth Form Panel (locked height — zero jump) */}
            <div className="relative flex flex-col justify-between p-6 sm:p-8 lg:border-l lg:border-white/15 lg:bg-black/20 lg:p-10">
              <div className="flex flex-1 flex-col">
                {/* Mobile logo */}
                <div className="mb-6 flex items-center justify-between lg:hidden">
                  <Link
                    href="/home"
                    aria-label="Uynflix — Trang chủ"
                    className="inline-flex select-none transition-opacity hover:opacity-90"
                  >
                    <BrandLogo variant="lockup" size="md" priority />
                  </Link>
                  <Link
                    href="/home"
                    className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-white/70 transition-colors hover:text-white"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    Trang chủ
                  </Link>
                </div>

                {/* Liquid Glass sliding segmented tabs */}
                <div className="mb-7">
                  <GlassTabs
                    aria-label="Chuyển đổi đăng nhập và đăng ký"
                    size="lg"
                    value={activeMode}
                    onValueChange={handleModeChange}
                    options={TAB_OPTIONS}
                    highlightClassName={isNetflix ? 'bg-[var(--theme-accent)]' : 'bg-white/22'}
                    className="!grid w-full grid-cols-2 border border-white/15 bg-black/25"
                  />
                </div>

                <header className="mb-6 space-y-1.5">
                  <h1 className="hero-title-shadow text-2xl font-bold leading-[1.2] tracking-[-0.015em] text-white sm:text-[26px]">
                    {copy.title}
                  </h1>
                  <p className="min-h-[42px] text-sm leading-relaxed text-white/75">
                    {copy.subtitle}
                  </p>
                </header>

                {/* Locked-height form body slot prevents card jump between login & register */}
                <div className="min-h-[368px] flex-1">
                  {children}
                </div>
              </div>

              <footer className="mt-6 hidden items-center justify-between border-t border-white/12 pt-5 text-xs text-white/65 lg:flex">
                <Link
                  href="/home"
                  className="group inline-flex items-center gap-1.5 font-medium text-white/70 transition-colors hover:text-white"
                >
                  <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                  Quay lại trang chủ
                </Link>
                <button
                  type="button"
                  onClick={() => handleModeChange(isLogin ? 'register' : 'login')}
                  className="cursor-pointer font-medium text-white/85 transition-colors hover:text-white hover:underline"
                >
                  {isLogin ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
                </button>
              </footer>
            </div>
          </div>
        </GlassCard>
      </div>
    </>
  );
}
