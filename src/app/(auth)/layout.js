import { Suspense } from 'react';
import Link from 'next/link';
import AuthShell from '@/components/AuthShell';

export default function AuthLayout({ children }) {
  return (
    <div
      className="relative isolate flex min-h-dvh flex-col justify-between overflow-x-clip bg-[var(--theme-bg)] px-4 py-6 text-[var(--theme-text)] antialiased sm:px-6 md:px-8"
      style={{ fontFamily: 'var(--theme-font-body)' }}
    >
      <main className="relative z-10 flex flex-1 items-center justify-center py-2">
        <Suspense
          fallback={
            <div className="h-[610px] w-full max-w-[940px] animate-pulse rounded-[28px] border border-white/12 bg-white/[0.04]" />
          }
        >
          <AuthShell>{children}</AuthShell>
        </Suspense>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[940px] flex-wrap items-center justify-between gap-2 pt-4 text-xs text-white/55">
        <p>© 2026 Uynflix</p>
        <div className="flex items-center gap-4">
          <Link href="/help" className="transition-colors hover:text-white">
            Trợ giúp
          </Link>
          <Link href="/terms" className="transition-colors hover:text-white">
            Điều khoản
          </Link>
        </div>
      </footer>
    </div>
  );
}
