'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';

export default function AdminShell({ user, children }) {
  const pathname = usePathname();

  return (
    <div data-glass-lite="" className="min-h-dvh bg-[#070709] text-zinc-100 flex flex-col lg:flex-row font-sans select-none overflow-x-clip">
      {/* ── SIDEBAR TRÊN PC ── */}
      <aside className="hidden lg:flex w-64 h-screen sticky top-0 border-r border-zinc-900 bg-[#0c0c0e] flex-col p-5 space-y-6 flex-shrink-0 z-30 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2 px-2 py-1">
            <Link href="/home" aria-label="Uynflix — Trang chủ" className="inline-flex items-center transition-opacity hover:opacity-90">
              <BrandLogo variant="lockup" size="sm" />
            </Link>
            <span className="text-[9px] font-semibold bg-neutral-700/10 border border-neutral-600/20 text-neutral-300 px-1.5 py-0.5 rounded uppercase tracking-widest ml-1">
              Admin
            </span>
          </div>

          <nav className="flex flex-col gap-1.5">
            <p className="text-[9px] font-semibold text-zinc-600 uppercase tracking-widest px-2.5 pb-2">Vận hành</p>

            <AdminNavLink href="/admin" label="Bảng điều khiển" icon="📊" active={pathname === '/admin'} />
            <AdminNavLink href="/admin/users" label="Người dùng" icon="👥" active={pathname === '/admin/users'} />
            <AdminNavLink href="/admin/history" label="Giám sát rạp" icon="👁️" active={pathname === '/admin/history'} />
          </nav>
        </div>

        <div className="space-y-4">
          <div className="bg-white/[0.01] border border-white/[0.03] rounded-xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-neutral-700/10 border border-neutral-600/20 flex items-center justify-center font-bold text-neutral-300 text-xs">
              {user?.name?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.name || 'Sáng lập viên'}</p>
              <p className="text-[9px] font-medium text-zinc-500 truncate lowercase">{user?.email}</p>
            </div>
          </div>

          <footer className="pt-2 border-t border-zinc-900">
            <Link href="/home" className="flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-semibold text-zinc-500 hover:text-white uppercase tracking-widest bg-white/[0.01] hover:bg-white/[0.03] border border-white/[0.04] rounded-xl transition-all active:scale-95">
              ← Rời khỏi rạp
            </Link>
          </footer>
        </div>
      </aside>

      {/* ── NAVIGATION DOCK TRÊN MOBILE ── */}
      <div className="floating-navigation lg:hidden fixed bottom-0 left-0 right-0 h-16 mobile-liquid-glass flex items-center justify-around px-2 z-50">
        <MobileNavLink href="/admin" label="Tổng quan" icon="📊" active={pathname === '/admin'} />
        <MobileNavLink href="/admin/users" label="Thành viên" icon="👥" active={pathname === '/admin/users'} />
        <MobileNavLink href="/admin/history" label="Giám sát" icon="👁️" active={pathname === '/admin/history'} />
        <Link
          href="/home"
          className="flex flex-col items-center justify-center gap-1 text-zinc-500 active:scale-90 transition-all"
          style={{ WebkitTapHighlightColor: 'transparent' }}
        >
          <span className="text-base">🚪</span>
          <span className="text-[8px] font-semibold uppercase tracking-wider">Thoát</span>
        </Link>
      </div>

      {/* ── NỘI DUNG CHÍNH ── */}
      <main className="flex-1 min-w-0 overflow-y-auto px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:p-8 lg:p-10 pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-10 bg-gradient-to-b from-[#0b0b0d] to-[#070709]">
        {children}
      </main>
    </div>
  );
}

function AdminNavLink({ href, label, icon, active }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-[12px] font-semibold border transition-all duration-300 relative group ${
        active
          ? 'bg-neutral-700/10 border-neutral-600/20 text-neutral-300 font-bold'
          : 'text-zinc-400 hover:text-white hover:bg-white/[0.02] border-transparent hover:border-white/[0.01]'
      }`}
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      <span className="text-sm opacity-80 group-hover:scale-110 transition-transform">{icon}</span>
      <span className="tracking-wide">{label}</span>
      {active && (
        <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-neutral-700" />
      )}
    </Link>
  );
}

function MobileNavLink({ href, label, icon, active }) {
  return (
    <Link
      href={href}
      className={`flex flex-col items-center justify-center gap-1 min-w-[60px] h-full transition-all duration-300 active:scale-90 relative ${
        active ? 'text-neutral-300 font-semibold' : 'text-zinc-500 hover:text-zinc-400'
      }`}
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      <span className="text-base">{icon}</span>
      <span className="text-[8px] uppercase tracking-wider font-bold">{label}</span>
      {active && (
        <span className="absolute top-1.5 w-1 h-1 rounded-full bg-neutral-700" />
      )}
    </Link>
  );
}
