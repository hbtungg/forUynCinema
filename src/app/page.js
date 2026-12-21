'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { ThemeButton, useTheme } from '@/components/theme';

const BACKDROP_PATHS = [
  '/628Dep6AxEtDxjZoGP78TsOxYbK.jpg',
  '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
  '/rqbCbjB19amtOtFQbb3K2lgm2zv.jpg',
];

const BACKDROPS = BACKDROP_PATHS.map((path) => ({
  w1280: `https://image.tmdb.org/t/p/w1280${path}`,
  original: `https://image.tmdb.org/t/p/original${path}`,
}));

const HIGHLIGHTS = [
  { label: 'Hình ảnh', value: 'Full HD & 4K' },
  { label: 'Xem chung', value: 'Watch Party đồng bộ' },
  { label: 'Không gian', value: 'Tối giản, không quảng cáo' },
];

function WelcomeBackdropShell({ children }) {
  const [index, setIndex] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (manual) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const interval = setInterval(() => {
      if (!motion.matches && document.visibilityState === 'visible') {
        setIndex((value) => (value + 1) % BACKDROPS.length);
      }
    }, 7000);
    return () => clearInterval(interval);
  }, [manual]);

  return (
    <main className="welcome-screen relative isolate flex flex-col overflow-hidden bg-[var(--theme-bg)] text-[var(--theme-text)]">
      {/* Crossfading full-bleed cinema backdrops (GPU opacity only) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20">
        {BACKDROPS.map((item, position) => {
          const active = index === position;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={item.original}
              src={item.original}
              srcSet={`${item.w1280} 1280w, ${item.original} 1920w`}
              sizes="100vw"
              alt=""
              loading={position === 0 ? 'eager' : 'lazy'}
              fetchPriority={position === 0 ? 'high' : 'auto'}
              className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-1000 ease-out will-change-[opacity] ${
                active ? 'opacity-80' : 'opacity-0'
              }`}
            />
          );
        })}
      </div>

      {/* Multi-directional theme-isolated cinema vignette */}
      <div aria-hidden="true" className="welcome-scrim pointer-events-none absolute inset-0 -z-10" />

      {children}

      {/* Minimal hairline footer + accessible backdrop selector */}
      <footer className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--theme-border)] pt-3 text-xs text-[var(--theme-text-muted)]">
        <p className="tabular-nums">© 2026 Uynflix · HB.TUNGG</p>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--theme-text-muted)] tabular-nums">
            {String(index + 1).padStart(2, '0')} / {String(BACKDROPS.length).padStart(2, '0')}
          </span>
          <div className="flex items-center" role="group" aria-label="Chọn ảnh nền">
            {BACKDROPS.map((item, position) => {
              const active = index === position;
              return (
                <button
                  type="button"
                  key={item.original}
                  aria-pressed={active}
                  aria-label={`Ảnh nền ${position + 1}`}
                  onClick={() => {
                    setManual(true);
                    setIndex(position);
                  }}
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      active ? 'w-5 bg-[var(--theme-text)]' : 'w-1.5 bg-white/35'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </footer>
    </main>
  );
}

export default function WelcomePage() {
  const { data: session, status } = useSession();
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';

  const primaryCtaClass = isNetflix
    ? '!bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]'
    : 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]';

  return (
    <WelcomeBackdropShell>
      {/* Clean top bar */}
      <nav aria-label="Điều hướng Uynflix" className="flex w-full items-center justify-between gap-3 py-1.5">
        <Link
          href="/home"
          aria-label="Uynflix — Trang chủ"
          className="inline-flex min-h-11 items-center rounded-lg transition-opacity hover:opacity-90"
        >
          <BrandLogo variant="lockup" size="md" priority />
        </Link>

        {session ? (
          <Link
            href="/account"
            className="inline-flex min-h-11 max-w-[56%] items-center rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.06] px-3.5 text-xs font-medium text-[var(--theme-text)]/90 transition-colors hover:border-[var(--theme-border-strong)] hover:bg-white/[0.1] sm:text-sm"
          >
            <span className="truncate">Xin chào, {session.user?.name || 'thành viên'}</span>
          </Link>
        ) : status !== 'loading' ? (
          <ThemeButton asChild webgl size="md" material="clear" className="min-h-11 text-white">
            <Link href="/login">Đăng nhập</Link>
          </ThemeButton>
        ) : (
          <span className="h-11 w-24" aria-hidden="true" />
        )}
      </nav>

      {/* Main Hero Centerpiece */}
      <section className="welcome-reveal flex w-full flex-1 items-center py-8 sm:py-12">
        <div className="w-full max-w-2xl space-y-5">
          <p className="text-xs font-medium text-[var(--theme-text-muted)] sm:text-sm">
            Uynflix Cinema · Không gian xem phim riêng tư
          </p>

          <h1 className="hero-title-shadow text-3xl font-semibold leading-[1.08] tracking-[-0.025em] text-[var(--theme-text)] sm:text-5xl lg:text-6xl">
            Trải nghiệm điện ảnh cùng Uynflix
          </h1>

          <p className="max-w-lg text-sm leading-relaxed text-[var(--theme-text)]/78 sm:text-base">
            Khám phá phim mới cập nhật mỗi ngày, xem chung đồng bộ cùng bạn bè và tiếp tục hành trình điện ảnh theo nhịp của riêng bạn.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ThemeButton
              asChild
              webgl
              size="lg"
              material="tinted"
              className={`min-h-12 ${primaryCtaClass}`}
              icon={<Play className="size-4 fill-current" aria-hidden="true" />}
              iconPosition="start"
            >
              <Link href="/home">Bắt đầu xem ngay</Link>
            </ThemeButton>

            <ThemeButton
              asChild
              webgl
              size="lg"
              material="clear"
              className="min-h-12 text-white"
              icon={<ArrowRight className="size-4" aria-hidden="true" />}
              iconPosition="end"
            >
              <Link href="/home">Khám phá thêm</Link>
            </ThemeButton>
          </div>

          {/* Open flat hairline-divided highlights (zero nested cards) */}
          <dl className="grid max-w-xl grid-cols-1 gap-3 border-t border-[var(--theme-border)] pt-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[var(--theme-border)]">
            {HIGHLIGHTS.map((item, idx) => (
              <div
                key={item.label}
                className={idx === 0 ? 'sm:pr-5' : idx === 1 ? 'sm:px-5' : 'sm:pl-5'}
              >
                <dt className="text-[11px] font-medium text-[var(--theme-text-muted)]">
                  {item.label}
                </dt>
                <dd className="mt-0.5 text-xs font-medium text-[var(--theme-text)]/92 sm:text-sm">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </WelcomeBackdropShell>
  );
}
