'use client';

import { memo, useCallback } from 'react';
import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

const EXPLORE_LINKS = [
  { label: 'Trang chủ', href: '/home' },
  { label: 'Phim mới cập nhật', href: '/danh-sach?type=phim-moi-cap-nhat' },
  { label: 'Phim bộ', href: '/danh-sach?type=phim-bo' },
  { label: 'Phim lẻ', href: '/danh-sach?type=phim-le' },
  { label: 'Tìm kiếm', href: '/search' },
];

const INFO_LINKS = [
  { label: 'Giới thiệu', href: '/about' },
  { label: 'Trợ giúp', href: '/help' },
  { label: 'Điều khoản', href: '/terms' },
  { label: 'Miễn trừ trách nhiệm', href: '/disclaimer' },
  { label: 'Liên hệ', href: '/contact' },
];

function Footer() {
  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <footer
      className="w-full px-[var(--cinema-gutter)] pt-10 pb-6 md:pb-8 select-none"
      style={{ fontFamily: 'var(--font-main)' }}
    >
      <div className="mx-auto max-w-[1600px] rounded-[24px] border border-white/10 bg-gradient-to-b from-white/[0.045] to-white/[0.015] px-6 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_48px_rgba(0,0,0,0.35)] sm:px-8 sm:py-8 lg:px-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.5fr_1fr_1fr] lg:gap-12">
          {/* Cột 1 — Thương hiệu */}
          <div className="space-y-3">
            <Link
              href="/home"
              className="inline-flex items-center text-lg font-bold tracking-[0.22em] text-white uppercase transition-opacity hover:opacity-85"
            >
              UYNFLIX
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-white/60">
              Không gian xem phim trực tuyến tối giản, sắc nét và mượt mà trên mọi thiết bị.
            </p>
          </div>

          {/* Cột 2 — Khám phá */}
          <div className="space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
              Khám phá
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-1">
              {EXPLORE_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    prefetch={false}
                    className="inline-flex min-h-8 items-center text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột 3 — Thông tin & Hỗ trợ */}
          <div className="space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
              Thông tin
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-1">
              {INFO_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    prefetch={false}
                    className="inline-flex min-h-8 items-center text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Thanh bản quyền & nút cuộn lên đầu trang */}
        <div className="mt-7 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/45">
            &copy; {new Date().getFullYear()} Uynflix · Phát triển bởi{' '}
            <span className="font-medium text-white/70">hb.tungg</span>
          </p>

          <GlassButton
            size="sm"
            material="tinted"
            icon={<ArrowUp />}
            onClick={scrollToTop}
            className="self-start bg-white/10 text-white sm:self-auto"
          >
            Lên đầu trang
          </GlassButton>
        </div>
      </div>
    </footer>
  );
}

export default memo(Footer);
