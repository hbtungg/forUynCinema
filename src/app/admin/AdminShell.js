'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';

export default function AdminShell({ user, children }) {
  const pathname = usePathname();

  return (
    <div data-glass-lite="" className="min-h-dvh bg-[var(--theme-bg)] text-[var(--theme-text)] flex flex-col lg:flex-row overflow-x-clip">
      {/* ── SIDEBAR TRÊN PC ── */}
      <aside className="cinema-panel hidden lg:flex w-64 h-screen sticky top-0 border-r border-[var(--theme-border)] flex-col p-5 space-y-6 flex-shrink-0 z-30 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2 px-2 py-1">
            <Link href="/home" aria-label="Uynflix — Trang chủ" className="inline-flex items-center transition-opacity hover:opacity-90">
              <BrandLogo variant="lockup" size="sm" />
            </Link>
            <span className="text-[10px] font-semibold bg-white/10 border border-[var(--theme-border)] text-[var(--theme-text)] px-1.5 py-0.5 rounded-[var(--theme-radius-badge)] uppercase tracking-widest ml-1">
              Admin
            </span>
          </div>

          <nav className="flex flex-col gap-1.5">
            <p className="text-[10px] font-semibold text-[var(--theme-text-muted)] uppercase tracking-widest px-2.5 pb-2">Vận hành</p>

            <AdminNavLink href="/admin" label="Bảng điều khiển" icon="📊" active={pathname === '/admin'} />
            <AdminNavLink href="/admin/users" label="Người dùng" icon="👥" active={pathname === '/admin/users'} />
            <AdminNavLink href="/admin/history" label="Giám sát rạp" icon="👁️" active={pathname === '/admin/history'} />
          </nav>
        </div>

        <div className="space-y-4">
          <div className="bg-white/[0.04] border border-[var(--theme-border)] rounded-[var(--theme-radius-btn)] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/10 border border-[var(--theme-border)] flex items-center justify-center font-bold text-[var(--theme-text)] text-xs">
              {user?.name?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--theme-text)] truncate">{user?.name || 'Sáng lập viên'}</p>
              <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate lowercase">{user?.email}</p>
            </div>
          </div>

          <footer className="pt-2 border-t border-[var(--theme-border)]">
            <Link href="/home" className="flex items-center justify-center gap-2 px-3 py-2 text-[11px] font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] uppercase tracking-wider bg-white/[0.04] hover:bg-white/10 border border-[var(--theme-border)] rounded-[var(--theme-radius-control)] outline-none transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]">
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
          className="flex flex-col items-center justify-center gap-1 text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] active:scale-95 transition-all"
          style={{ WebkitTapHighlightColor: 'transparent' }}
        >
          <span className="text-base">🚪</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider">Thoát</span>
        </Link>
      </div>

      {/* ── NỘI DUNG CHÍNH ── */}
      <main className="flex-1 min-w-0 overflow-y-auto px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:p-8 lg:p-10 pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-10" style={{ background: 'var(--theme-shell-bg)' }}>
        {children}
      </main>
    </div>
  );
}

function AdminNavLink({ href, label, icon, active }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3.5 py-3 rounded-[var(--theme-radius-btn)] text-[13px] font-semibold border outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] relative group ${
        active
          ? 'bg-[var(--theme-nav-active-bg)] border-[var(--theme-border-strong)] text-[var(--theme-nav-active-text)] font-bold'
          : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-white/[0.06] border-transparent'
      }`}
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      <span className="text-sm opacity-85 group-hover:scale-110 transition-transform">{icon}</span>
      <span className="tracking-wide">{label}</span>
      {active && (
        <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-[var(--theme-accent)]" />
      )}
    </Link>
  );
}

function MobileNavLink({ href, label, icon, active }) {
  return (
    <Link
      href={href}
      className={`flex flex-col items-center justify-center gap-1 min-w-[60px] h-full transition-colors duration-200 active:scale-95 relative ${
        active ? 'text-[var(--theme-text)] font-semibold' : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
      }`}
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      <span className="text-base">{icon}</span>
      <span className="text-[10px] uppercase tracking-wider font-bold">{label}</span>
      {active && (
        <span className="absolute top-1.5 w-1.5 h-1.5 rounded-full bg-[var(--theme-accent)]" />
      )}
    </Link>
  );
}
