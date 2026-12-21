'use client';

import { Fragment, memo, useCallback } from 'react';
import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useTheme } from '@/components/theme';

const INFO_LINKS = [
  { label: 'Giới thiệu', href: '/about' },
  { label: 'Trợ giúp', href: '/help' },
  { label: 'Điều khoản', href: '/terms' },
];

function Footer() {
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <footer className="w-full pt-4 pb-6 md:pb-8 select-none">
      <div className="mx-auto w-full max-w-[1600px] border-t border-[var(--theme-border)] pt-5">
        {/* Hàng 1: Thương hiệu + Link thiết yếu + Nút lên đầu trang */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/home"
              aria-label="Uynflix — Trang chủ"
              className="inline-flex items-center shrink-0 transition-opacity hover:opacity-85"
            >
              <BrandLogo variant="lockup" size="sm" />
            </Link>
            <span aria-hidden="true" className="hidden lg:inline text-[var(--theme-text-muted)]/60">
              ·
            </span>
            <p className="hidden lg:block truncate text-xs text-[var(--theme-text-muted)]">
              Không gian xem phim trực tuyến tối giản, sắc nét trên mọi thiết bị.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <nav aria-label="Thông tin Uynflix" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              {INFO_LINKS.map(({ label, href }, idx) => (
                <Fragment key={href}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[var(--theme-text-muted)]/60">
                      ·
                    </span>
                  )}
                  <Link
                    href={href}
                    prefetch={false}
                    className="py-1 font-medium text-[var(--theme-text-muted)] transition-colors hover:text-[var(--theme-text)]"
                  >
                    {label}
                  </Link>
                </Fragment>
              ))}
            </nav>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Cuộn lên đầu trang"
              className={`inline-flex items-center gap-1.5 rounded-[var(--theme-radius-control)] px-3.5 py-1.5 text-xs font-medium outline-none transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
                isNetflix
                  ? 'border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] hover:border-[var(--theme-border-strong)]'
                  : 'glass-btn-surface text-white'
              }`}
            >
              <span>Lên đầu trang</span>
              <ArrowUp className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Hàng 2: Bản quyền */}
        <p className="mt-3 text-xs text-[var(--theme-text-muted)]">
          &copy; {new Date().getFullYear()} Uynflix · Phát triển bởi{' '}
          <span className="font-medium text-[var(--theme-text)]">hb.tungg</span>
        </p>
      </div>
    </footer>
  );
}

export default memo(Footer);
