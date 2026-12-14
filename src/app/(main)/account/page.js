'use client';

import { useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { History, LogOut } from 'lucide-react';
import Link from 'next/link';
import { authHref } from '@/lib/authNavigation';
import { GlassButton } from '@/components/liquid-glass/glass-button';

export default function AccountPage() {
  const { data: session, status } = useSession();

  useEffect(() => {
    document.title = 'Tài khoản - Uynflix';
  }, []);

  return (
    <section className="mx-auto max-w-xl space-y-4 rounded-2xl cinema-panel p-5 sm:p-7">
      <h1 className="text-2xl font-semibold">Tài khoản</h1>
      {status === 'loading' ? (
        <p role="status" className="text-sm text-on-surface-variant">Đang tải thông tin tài khoản…</p>
      ) : session ? (
        <>
          <div className="space-y-1">
            <p className="break-words font-semibold">{session.user?.name || 'Thành viên'}</p>
            <p className="break-all text-sm text-on-surface-variant">{session.user?.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <GlassButton asChild size="md" material="tinted" className="bg-white text-black" icon={<History />}>
              <Link href="/history">Lịch sử xem</Link>
            </GlassButton>
            <GlassButton size="md" material="tinted" className="bg-white/10 text-white" icon={<LogOut />} onClick={() => signOut({ callbackUrl: '/home' })}>
              Đăng xuất
            </GlassButton>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-on-surface-variant">Đăng nhập để xem thông tin tài khoản và lịch sử xem.</p>
          <div className="flex flex-wrap items-center gap-3">
            <GlassButton asChild size="md" material="tinted" className="bg-white text-black">
              <Link href={authHref('/login', '/account')}>Đăng nhập</Link>
            </GlassButton>
            <GlassButton asChild size="md" material="tinted" className="bg-white/10 text-white">
              <Link href={authHref('/register', '/account')}>Đăng ký</Link>
            </GlassButton>
          </div>
        </>
      )}
    </section>
  );
}
