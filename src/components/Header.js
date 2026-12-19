'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from "next-auth/react";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Gift, Heart, Trash2, User, X } from 'lucide-react';
import SearchBox from './SearchBox';
import UserMenu from './UserMenu';
import BrandLogo from './BrandLogo';
import TitleBadge from './TitleBadge';
import UserAvatar from './UserAvatar';
import WatchPartyMenu from './watch-party/WatchPartyMenu';
import ThemeSwitcher from './theme/ThemeSwitcher';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeButton as GlassButton,
  ThemeCard as GlassCard,
  ThemeDropdownMenu as GlassDropdownMenu,
  ThemeDropdownMenuContent as GlassDropdownMenuContent,
  ThemeDropdownMenuTrigger as GlassDropdownMenuTrigger,
  toast,
  useGlassActive,
  useTheme,
} from '@/components/theme';

const NOTIF_CACHE_TTL_MS = 10 * 60 * 1000;
const NOTIF_CACHE_KEY_PREFIX = 'uyn_notifications_cache:';

function getVietnamDateKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  } catch {
    return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  }
}

const HEADER_GLASS_OPTICS = {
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

function Header() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const headerRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const glassActive = useGlassActive();
  const { noelEventEnabled } = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [noelClaimedToday, setNoelClaimedToday] = useState(false);
  const [claimingNoel, setClaimingNoel] = useState(false);
  const [userAvatar, setUserAvatar] = useState({ avatarUrl: null, equippedFrameId: null });
  const announcedNotifIdsRef = useRef(new Set());
  const notifInFlightRef = useRef(false);
  const skipSelfProfileRefreshRef = useRef(false);

  const sessionEmail = session?.user?.email?.trim().toLowerCase() || '';
  const notifCacheKey = sessionEmail ? `${NOTIF_CACHE_KEY_PREFIX}${sessionEmail}` : '';

  const invalidateNotifCache = useCallback(() => {
    if (!notifCacheKey) return;
    try {
      window.sessionStorage.removeItem(notifCacheKey);
    } catch {}
  }, [notifCacheKey]);

  const applyNotificationsPayload = useCallback((data) => {
    if (!data) return;
    const list = Array.isArray(data.notifications) ? data.notifications : [];
    setNotifications(list);
    setUnreadCount(data.unreadCount || 0);
    setNoelClaimedToday(Boolean(data.noelGiftClaimedToday));
    if (data.userAvatar) {
      setUserAvatar({
        avatarUrl: data.userAvatar.avatarUrl || null,
        equippedFrameId: data.userAvatar.equippedFrameId || null,
      });
    }

    if (Array.isArray(data.newlyUnlocked) && data.newlyUnlocked.length > 0) {
      window.dispatchEvent(
        new CustomEvent('uyn:achievement-unlocked', { detail: data.newlyUnlocked })
      );
    }
    if (data.streakUpdated) {
      skipSelfProfileRefreshRef.current = true;
      try {
        window.dispatchEvent(new Event('uyn:profile-updated'));
      } finally {
        skipSelfProfileRefreshRef.current = false;
      }
    }

    // Pop celebratory toast for any unread Limited title or avatar frame grants
    const freshGrants = list.filter(
      (n) =>
        !n.read &&
        (n.type === 'limited_title_granted' || n.type === 'limited_frame_granted') &&
        !announcedNotifIdsRef.current.has(n.id)
    );
    if (freshGrants.length > 0) {
      freshGrants.forEach((n) => announcedNotifIdsRef.current.add(n.id));
      window.dispatchEvent(
        new CustomEvent('uyn:achievement-unlocked', {
          detail: freshGrants.map((n) => ({
            kind: 'limited_title',
            badgeHeading:
              n.type === 'limited_frame_granted'
                ? 'Quà tặng Khung Avatar Limited!'
                : 'Quà tặng Danh Hiệu Limited!',
            name: n.frameLabel || n.titleLabel || 'Quà tặng Limited',
            description: n.message,
            titleId: n.titleId || null,
          })),
        })
      );
      skipSelfProfileRefreshRef.current = true;
      try {
        window.dispatchEvent(new Event('uyn:profile-updated'));
      } finally {
        skipSelfProfileRefreshRef.current = false;
      }
    }
  }, []);

  const fetchNotifications = useCallback(async (signal, { force = false } = {}) => {
    if (status !== 'authenticated' || notifInFlightRef.current) return;
    const todayKey = getVietnamDateKey();
    if (!force && notifCacheKey) {
      try {
        const raw = window.sessionStorage.getItem(notifCacheKey);
        if (raw) {
          const cached = JSON.parse(raw);
          if (
            cached &&
            cached.dateKey === todayKey &&
            typeof cached.ts === 'number' &&
            Date.now() - cached.ts < NOTIF_CACHE_TTL_MS &&
            cached.data
          ) {
            applyNotificationsPayload(cached.data);
            return;
          }
        }
      } catch {}
    }
    notifInFlightRef.current = true;
    try {
      const res = await fetch('/api/notifications', {
        cache: 'no-store',
        ...(signal ? { signal } : {}),
      });
      if (!res.ok || signal?.aborted) return;
      const data = await res.json();
      if (signal?.aborted) return;
      if (notifCacheKey) {
        try {
          window.sessionStorage.setItem(
            notifCacheKey,
            JSON.stringify({ ts: Date.now(), dateKey: getVietnamDateKey(), data })
          );
        } catch {}
      }
      notifInFlightRef.current = false;
      applyNotificationsPayload(data);
    } catch {
      // Ignore transient network / abort errors
    } finally {
      notifInFlightRef.current = false;
    }
  }, [status, notifCacheKey, applyNotificationsPayload]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setNotifications([]);
      setUnreadCount(0);
      setNoelClaimedToday(false);
      setUserAvatar({ avatarUrl: null, equippedFrameId: null });
      return undefined;
    }
    const controller = new AbortController();
    void fetchNotifications(controller.signal);
    const handleProfileUpdated = () => {
      if (skipSelfProfileRefreshRef.current) return;
      invalidateNotifCache();
      void fetchNotifications(controller.signal, { force: true });
    };
    window.addEventListener('uyn:profile-updated', handleProfileUpdated);
    return () => {
      controller.abort();
      window.removeEventListener('uyn:profile-updated', handleProfileUpdated);
    };
  }, [status, fetchNotifications, invalidateNotifCache]);

  const handleMarkNotificationsRead = useCallback(async () => {
    if (unreadCount <= 0 || status !== 'authenticated') return;
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    invalidateNotifCache();
    try {
      await fetch('/api/notifications', { method: 'PATCH' });
    } catch {
      // Ignore
    }
  }, [unreadCount, status, invalidateNotifCache]);

  const handleDeleteNotification = useCallback(
    async (notifId) => {
      if (!notifId || status !== 'authenticated') return;
      const previous = notifications;
      const next = previous.filter((n) => n.id !== notifId);
      setNotifications(next);
      setUnreadCount(next.filter((n) => !n.read).length);
      invalidateNotifCache();
      try {
        const res = await fetch('/api/notifications', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: notifId }),
        });
        if (!res.ok) throw new Error('Delete failed');
      } catch {
        setNotifications(previous);
        setUnreadCount(previous.filter((n) => !n.read).length);
        toast('Không thể xóa thông báo lúc này.');
      }
    },
    [notifications, status, invalidateNotifCache]
  );

  const handleClearAllNotifications = useCallback(async () => {
    if (notifications.length === 0 || status !== 'authenticated') return;
    const previous = notifications;
    setNotifications([]);
    setUnreadCount(0);
    invalidateNotifCache();
    try {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      });
      if (!res.ok) throw new Error('Clear all failed');
      toast('Đã xóa tất cả thông báo.');
    } catch {
      setNotifications(previous);
      setUnreadCount(previous.filter((n) => !n.read).length);
      toast('Không thể xóa tất cả thông báo lúc này.');
    }
  }, [notifications, status, invalidateNotifCache]);

  const handleClaimNoelGift = useCallback(async () => {
    if (claimingNoel) return;
    if (status !== 'authenticated') {
      toast('Đăng nhập để mở Hộp Quà Giáng Sinh nhận XP & danh hiệu Noel nhé! 🎄');
      router.push('/login');
      return;
    }
    if (noelClaimedToday) {
      toast('Hôm nay bạn đã mở Hộp Quà Noel rồi! Quay lại vào ngày mai nhé 🎄');
      return;
    }
    setClaimingNoel(true);
    try {
      const res = await fetch('/api/events/noel/gift', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 409) setNoelClaimedToday(true);
        toast(data?.error || 'Không thể mở hộp quà lúc này');
        return;
      }
      setNoelClaimedToday(true);
      window.dispatchEvent(
        new CustomEvent('uyn:achievement-unlocked', {
          detail: [
            {
              kind: 'noel_gift',
              badgeHeading: '🎄 Hộp Quà Giáng Sinh!',
              name: 'Nhận quà điểm danh Noel',
              xp: data.xpGained,
              description: data.wish,
              titleId: data.unlockedNoelTitle?.id || null,
            },
          ],
        })
      );
      window.dispatchEvent(new Event('uyn:profile-updated'));
    } catch {
      toast('Lỗi kết nối khi mở Hộp Quà Noel');
    } finally {
      setClaimingNoel(false);
    }
  }, [claimingNoel, status, noelClaimedToday, router]);

  useEffect(() => {
    if (!glassActive) return;
    const measure = () => {
      headerRef.current?.querySelectorAll('[data-glass-host]').forEach((el) => {
        el.dispatchEvent(new Event('glass-measure'));
      });
    };
    measure();
    const timer = window.setTimeout(measure, 180);
    return () => window.clearTimeout(timer);
  }, [pathname, glassActive]);

  return (
    <header ref={headerRef} className="app-header fixed z-40 flex items-center" style={{ fontFamily: "var(--font-main)" }}>
      {glassActive ? (
        <GlassCard
          aria-hidden="true"
          data-glass-skip=""
          tint={0.08}
          blur={3.5}
          optics={HEADER_GLASS_OPTICS}
          className="pointer-events-none !absolute inset-0 -z-10 rounded-[inherit]"
        />
      ) : (
        <div
          aria-hidden="true"
          data-glass-skip=""
          className="mobile-liquid-glass pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        />
      )}
      <div data-glass-skip="" className="relative z-10 flex w-full min-w-0 items-center justify-between gap-3">

        <div className="flex min-w-0 items-center gap-6 xl:gap-10">
          <Link href="/home" aria-label="Uynflix — Trang chủ"
            className="inline-flex min-h-11 shrink-0 items-center transition-opacity hover:opacity-90">
            <BrandLogo variant="lockup" size="md" priority />
          </Link>
        </div>

        {/* KHỐI PHẢI: 44px touch targets trên mobile, 40px gọn gàng trên desktop */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">

          <div className="hidden md:block">
            {isMd ? <SearchBox /> : <div className="h-10 w-56 xl:w-64" aria-hidden="true" />}
          </div>

          {/* Nút Xem chung (Watch Party) trên Header */}
          <WatchPartyMenu />

          {/* Chỉ hiện nút đổi giao diện riêng cho khách chưa đăng nhập (user đã đăng nhập đổi nhanh trong UserMenu) */}
          {status !== "loading" && !session && <ThemeSwitcher />}

          {/* Chuông Thông Báo (gộp Thông báo Limited + Hộp Quà Noel để Header luôn gọn gàng) */}
          <GlassDropdownMenu
            tempo="quick"
            onOpenChange={(open) => {
              if (!open) return;
              if (unreadCount > 0) {
                void handleMarkNotificationsRead().finally(() => {
                  void fetchNotifications(undefined, { force: true });
                });
              } else {
                void fetchNotifications(undefined, { force: true });
              }
            }}
          >
            <GlassDropdownMenuTrigger
              aria-label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo'}
              className="relative min-h-11 min-w-11 w-11 md:min-h-10 md:min-w-10 md:w-10 !px-0 justify-center [--glass-tint:#ffffff] [--glass-cover:0.14] !text-white"
            >
              <Bell />
              {(unreadCount > 0 || (noelEventEnabled && !noelClaimedToday)) && (
                <span
                  aria-hidden="true"
                  className={`absolute top-2 right-2 size-2 rounded-full ring-2 ring-black/70 ${
                    unreadCount > 0 ? 'bg-rose-500' : 'bg-amber-300 animate-pulse'
                  }`}
                />
              )}
            </GlassDropdownMenuTrigger>
            <GlassDropdownMenuContent align="end" className="w-72 sm:w-80 p-4 space-y-3 max-h-[70dvh] overflow-y-auto">
              {noelEventEnabled && (
                <div className="rounded-xl border border-rose-400/30 bg-gradient-to-r from-rose-500/15 via-amber-400/10 to-emerald-500/15 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-200 group-data-[glass-tone=light]/glass:text-rose-700">
                      <Gift className="size-3.5 shrink-0" aria-hidden="true" />
                      Sự kiện Giáng Sinh
                    </span>
                    <span className="rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2 py-0.5 text-[9px] font-bold text-emerald-200 group-data-[glass-tone=light]/glass:text-emerald-800">
                      🎄 x2 XP
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={claimingNoel}
                    onClick={handleClaimNoelGift}
                    className={`w-full rounded-lg py-1.5 px-3 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                      noelClaimedToday
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 group-data-[glass-tone=light]/glass:text-emerald-800'
                        : 'bg-rose-500 text-white hover:bg-rose-400 shadow'
                    }`}
                  >
                    {claimingNoel
                      ? 'Đang mở quà...'
                      : noelClaimedToday
                        ? '✓ Đã nhận quà Noel hôm nay'
                        : '🎁 Mở Hộp Quà Noel hôm nay'}
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-900 group-data-[glass-tone=dark]/glass:text-white">
                  <span>🌙</span> Anh Tùng có đôi lời
                </p>
                <div className="text-xs leading-relaxed text-neutral-700 group-data-[glass-tone=dark]/glass:text-[#d4d4d4]">
                  {session && (session.user?.email === 'thuuyen009900@gmail.com' || session.user?.email === 'hb.tungg@gmail.com') ? (
                    <div className="flex items-start gap-2">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-current shrink-0 mt-0.5 animate-pulse" />
                      <p className="text-xs font-bold text-neutral-900 group-data-[glass-tone=dark]/glass:text-[#ffffff]">vk ơi anh iu vk nhấttt</p>
                    </div>
                  ) : (
                    <p>Chúc bạn xem phim vui vẻ! 🎬</p>
                  )}
                </div>
              </div>

              {notifications.length > 0 && (
                <div className="border-t border-white/10 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400">
                      Thông báo của bạn ({notifications.length})
                    </p>
                    <button
                      type="button"
                      onClick={handleClearAllNotifications}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Xóa tất cả
                    </button>
                  </div>
                  <div className="space-y-2">
                    {notifications.slice(0, 8).map((notif) => (
                      <div
                        key={notif.id}
                        className="relative rounded-xl border border-white/10 bg-white/[0.04] p-2.5 pr-8 space-y-1.5 text-xs"
                      >
                        <button
                          type="button"
                          aria-label="Xóa thông báo"
                          title="Xóa thông báo"
                          onClick={() => handleDeleteNotification(notif.id)}
                          className="absolute top-2 right-2 inline-flex size-5 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-rose-300 transition-colors cursor-pointer"
                        >
                          <X className="size-3" aria-hidden="true" />
                        </button>
                        {notif.titleId && (
                          <div>
                            <TitleBadge titleId={notif.titleId} size="xs" />
                          </div>
                        )}
                        <p className="leading-relaxed text-neutral-800 group-data-[glass-tone=dark]/glass:text-zinc-200">
                          {notif.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>

          {/* Profile User Menu hoặc Nút đăng nhập Liquid Glass */}
          {status !== "loading" && session ? (
            <GlassDropdownMenu tempo="quick">
              <GlassDropdownMenuTrigger
                aria-label="Tài khoản"
                className="relative min-h-11 min-w-11 w-11 md:min-h-10 md:min-w-10 md:w-10 !px-0 !rounded-full justify-center [--glass-tint:#ffffff] [--glass-cover:0.14] [&_svg.uyn-frame-svg]:size-[150%]"
              >
                <UserAvatar
                  name={session.user?.name || "U"}
                  avatarUrl={userAvatar.avatarUrl}
                  frameId={userAvatar.equippedFrameId}
                  size="sm"
                  isAdmin={session.user?.role === 'admin'}
                />
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="w-64 p-4">
                <UserMenu />
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          ) : status !== "loading" && (
            <GlassButton
              size="md"
              material="clear"
              tint={0.14}
              className="min-h-11 min-w-11 !px-0 md:min-h-10 md:min-w-0 md:!px-5 [--glass-tint:#ffffff] !text-white"
              aria-label="Đăng nhập"
              icon={<User />}
              onClick={() => router.push('/login')}
            >
              <span className="hidden md:inline">Đăng nhập</span>
            </GlassButton>
          )}

        </div>
      </div>
    </header>
  );
}

export default memo(Header);