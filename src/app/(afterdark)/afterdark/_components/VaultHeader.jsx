'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bookmark,
  Clock,
  Compass,
  Grid2x2,
  LogOut,
  Search,
  Users,
  X,
} from 'lucide-react';
import { buildVaultUrl } from '../_lib/format';
import {
  EMPTY_STORAGE_LIST,
  addRecentSearch,
  getRecentSearches,
  removeRecentSearch,
  subscribeVaultStorage,
} from '../_lib/storage';

const subscribeSearches = (cb) => subscribeVaultStorage(cb, 'searches');

const NAV_ITEMS = [
  { key: 'home', label: 'Khám phá', href: '/afterdark', icon: Compass },
  { key: 'browse', label: 'Duyệt', href: '/afterdark?browse=1', icon: Grid2x2 },
  { key: 'stars', label: 'Diễn viên', href: '/afterdark/stars', icon: Users },
  { key: 'library', label: 'Thư viện', href: '/afterdark/library', icon: Bookmark },
];

export default function VaultHeader({
  initialQuery = '',
  currentFilters = {},
  activeSection = 'home',
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(initialQuery);
  const [focused, setFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const mobileInputRef = useRef(null);

  const recentSearches = useSyncExternalStore(
    subscribeSearches,
    getRecentSearches,
    () => EMPTY_STORAGE_LIST
  );

  useEffect(() => {
    if (!focused && !mobileSearchOpen) return undefined;
    const onPointerDown = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setFocused(false);
        setMobileSearchOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setFocused(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [focused, mobileSearchOpen]);

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const resolvedSection =
    pathname?.startsWith('/afterdark/stars')
      ? 'stars'
      : pathname?.startsWith('/afterdark/library')
        ? 'library'
        : activeSection;

  const lastEscRef = useRef(0);

  // Quick Boss Key: press Esc twice within 450ms (when not typing) to return to Uynflix
  useEffect(() => {
    const onGlobalKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || focused || mobileSearchOpen) return;
      const now = Date.now();
      if (now - lastEscRef.current < 450) {
        lastEscRef.current = 0;
        router.replace('/home');
      } else {
        lastEscRef.current = now;
      }
    };
    document.addEventListener('keydown', onGlobalKeyDown);
    return () => document.removeEventListener('keydown', onGlobalKeyDown);
  }, [focused, mobileSearchOpen, router]);

  const submitQuery = (raw) => {
    const trimmed = raw.trim();
    if (trimmed.toLowerCase() === 'uynflix') {
      setFocused(false);
      setMobileSearchOpen(false);
      setQuery('');
      router.replace('/home');
      return;
    }
    if (trimmed) addRecentSearch(trimmed);
    setFocused(false);
    setMobileSearchOpen(false);
    router.push(
      buildVaultUrl({
        ...currentFilters,
        browse: trimmed ? true : currentFilters.browse,
        q: trimmed,
        page: 1,
      })
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitQuery(query);
  };

  const handleClear = () => {
    setQuery('');
    if (initialQuery) {
      router.push(
        buildVaultUrl({
          ...currentFilters,
          q: '',
          page: 1,
        })
      );
    }
  };

  return (
    <>
      <header className="vault-header-bar sticky top-0 z-40 w-full">
        <div
          ref={searchRef}
          className="relative mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-6 lg:px-10"
        >
          {/* Mobile Expanded Search Bar (full-width inside top bar, 16px input prevents iOS auto-zoom) */}
          {mobileSearchOpen ? (
            <div className="flex w-full items-center gap-2 md:hidden">
              <form
                onSubmit={handleSubmit}
                role="search"
                className="relative flex flex-1 items-center"
              >
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-white/55" />
                <input
                  ref={mobileInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setFocused(true)}
                  placeholder="Tìm video, diễn viên..."
                  aria-label="Tìm kiếm trong AfterDark"
                  className="h-10 w-full rounded-full border border-white/[0.16] bg-white/[0.08] pl-10 pr-10 text-[16px] text-white placeholder:text-white/45"
                />
                {query && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Xóa từ khóa"
                    className="absolute right-0.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/55 active:scale-95"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </form>
              <button
                type="button"
                onClick={() => {
                  setMobileSearchOpen(false);
                  setFocused(false);
                }}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center px-2 text-[15px] font-medium text-white/75 active:opacity-70"
              >
                Hủy
              </button>
            </div>
          ) : (
            <>
              {/* Left: Brand + Desktop Navigation */}
              <div className="flex min-w-0 items-center gap-4 sm:gap-6">
                <Link
                  href="/afterdark"
                  className="flex min-h-10 shrink-0 items-center gap-2 text-white transition-opacity active:opacity-75"
                >
                  <span className="text-[17px] font-semibold tracking-[-0.02em] text-white">
                    AfterDark
                  </span>
                  <span className="rounded border border-white/15 px-1.5 py-0.5 text-[11px] font-medium leading-none tracking-wide text-white/55">
                    18+
                  </span>
                </Link>

                <nav
                  aria-label="Điều hướng AfterDark"
                  className="hidden items-center gap-1 md:flex"
                >
                  {NAV_ITEMS.map((item) => {
                    const active = resolvedSection === item.key;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`inline-flex h-9 items-center rounded-full px-3.5 text-[14.5px] transition-colors ${
                          active
                            ? 'bg-white/[0.12] font-medium text-white'
                            : 'text-white/55 hover:bg-white/[0.06] hover:text-white/90'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Right: Clear Exit to Uynflix + Search */}
              <div className="flex shrink-0 items-center gap-2 md:flex-1 md:justify-end">
                {/* Desktop Compact Search Bar */}
                <div
                  className={`relative hidden w-full transition-[max-width] duration-200 md:block ${
                    focused ? 'max-w-sm' : 'max-w-[240px] lg:max-w-[280px]'
                  }`}
                >
                  <form
                    onSubmit={handleSubmit}
                    role="search"
                    className="relative flex w-full items-center"
                  >
                    <Search
                      className={`pointer-events-none absolute left-3.5 h-4 w-4 transition-colors ${
                        focused ? 'text-white/80' : 'text-white/40'
                      }`}
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onFocus={() => setFocused(true)}
                      placeholder="Tìm kiếm..."
                      aria-label="Tìm kiếm trong AfterDark"
                      className="h-10 w-full rounded-full border border-white/[0.09] bg-white/[0.06] pl-9.5 pr-9 text-[14.5px] text-white placeholder:text-white/40 transition-colors focus:border-white/[0.2] focus:bg-white/[0.09]"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={handleClear}
                        aria-label="Xóa từ khóa"
                        className="absolute right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </form>
                </div>

                {/* Unambiguous Exit to Uynflix pill (visible on both Mobile & Desktop) */}
                <Link
                  href="/home"
                  replace
                  title="Thoát về Uynflix (hoặc bấm Esc 2 lần)"
                  className="vault-control inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Uynflix</span>
                </Link>

                {/* Mobile Search Trigger (>= 40x40px) */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileSearchOpen(true);
                    setFocused(true);
                  }}
                  aria-label="Mở tìm kiếm"
                  className="vault-control flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full md:hidden"
                >
                  <Search className="h-4.5 w-4.5" />
                </button>
              </div>
            </>
          )}

          {/* Shared Recent Searches Popover */}
          {(focused || mobileSearchOpen) && recentSearches.length > 0 && (
            <div className="vault-glass-popover vault-popover-anim absolute left-3 right-3 top-14 z-50 overflow-hidden rounded-[14px] p-1.5 md:left-auto md:right-6 md:w-[340px] lg:right-10">
              <p className="px-3 pb-1 pt-1.5 text-[12px] font-medium text-white/40">
                Tìm kiếm gần đây
              </p>
              <div className="flex flex-col gap-0.5">
                {recentSearches.map((term) => (
                  <div
                    key={term}
                    className="flex items-center justify-between gap-2 rounded-[10px] pl-3 pr-1 hover:bg-white/[0.07]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        submitQuery(term);
                      }}
                      className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left text-[14.5px] text-white/85 active:opacity-75"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-white/35" />
                      <span className="truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecentSearch(term)}
                      aria-label={`Xóa ${term}`}
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/40 hover:bg-white/10 hover:text-white active:scale-95"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Floating Glass Bottom Dock (safe-area-inset-bottom + >= 44px tap targets) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pt-2 md:hidden"
        style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="vault-glass-popover flex w-full max-w-[390px] items-center justify-between gap-1 rounded-full p-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = resolvedSection === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] transition-colors active:scale-[0.98] ${
                  active
                    ? 'vault-pill-active'
                    : 'text-white/65'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
