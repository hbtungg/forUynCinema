'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from "next-auth/react";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Check, Gift, Heart, LogIn, Sparkles, Trash2, User, UserPlus, X } from 'lucide-react';
import SearchBox from './SearchBox';
import NavPopover from './NavPopover';
import UserMenu from './UserMenu';
import BrandLogo from './BrandLogo';
import TitleBadge from './TitleBadge';
import UserAvatar from './UserAvatar';
import WatchPartyMenu from './watch-party/WatchPartyMenu';
import ThemeSwitcher from './theme/ThemeSwitcher';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeActionButton as GlassActionButton,
  ThemeButton as GlassButton,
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

function Header() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const headerRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const glassActive = useGlassActive();
  const { theme, themes, setTheme, noelEventEnabled, tetEventEnabled } = useTheme();
  const isNetflix = theme === 'netflix';
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [authMenuOpen, setAuthMenuOpen] = useState(false);
  const [noelClaimedToday, setNoelClaimedToday] = useState(false);
  const [claimingNoel, setClaimingNoel] = useState(false);
  const [tetClaimedToday, setTetClaimedToday] = useState(false);
  const [claimingTet, setClaimingTet] = useState(false);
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
    setTetClaimedToday(Boolean(data.tetGiftClaimedToday));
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
      setTetClaimedToday(false);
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
      throw new Error('Unauthenticated');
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
        if (res.status === 409) {
          setNoelClaimedToday(true);
          return;
        }
        toast(data?.error || 'Không thể mở hộp quà lúc này');
        throw new Error(data?.error || 'Claim failed');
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
    } catch (err) {
      if (err?.message !== 'Unauthenticated' && err?.message !== 'Claim failed') {
        toast('Lỗi kết nối khi mở Hộp Quà Noel');
      }
      throw err;
    } finally {
      setClaimingNoel(false);
    }
  }, [claimingNoel, status, noelClaimedToday, router]);

  const handleClaimTetGift = useCallback(async () => {
    if (claimingTet) return;
    if (status !== 'authenticated') {
      toast('Đăng nhập để mở Bao Lì Xì Tết 2027 nhận XP & danh hiệu Khai Xuân nhé! 🧧');
      router.push('/login');
      throw new Error('Unauthenticated');
    }
    if (tetClaimedToday) {
      toast('Hôm nay bạn đã mở Bao Lì Xì Tết 2027 rồi! Quay lại vào ngày mai nhé 🧧');
      return;
    }
    setClaimingTet(true);
    try {
      const res = await fetch('/api/events/tet/gift', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 409) {
          setTetClaimedToday(true);
          return;
        }
        toast(data?.error || 'Không thể mở bao lì xì lúc này');
        throw new Error(data?.error || 'Claim failed');
      }
      setTetClaimedToday(true);
      window.dispatchEvent(
        new CustomEvent('uyn:achievement-unlocked', {
          detail: [
            {
              kind: 'tet_gift',
              badgeHeading: '🧧 Bao Lì Xì Tết 2027!',
              name: 'Nhận lì xì khai xuân Đinh Mùi',
              xp: data.xpGained,
              description: data.wish,
              titleId: data.unlockedTetTitle?.id || null,
            },
          ],
        })
      );
      window.dispatchEvent(new Event('uyn:profile-updated'));
    } catch (err) {
      if (err?.message !== 'Unauthenticated' && err?.message !== 'Claim failed') {
        toast('Lỗi kết nối khi mở Bao Lì Xì Tết 2027');
      }
      throw err;
    } finally {
      setClaimingTet(false);
    }
  }, [claimingTet, status, tetClaimedToday, router]);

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
    <>
      {!isNetflix && (
        <div
          aria-hidden="true"
          data-glass-skip=""
          className="liquid-header-veil pointer-events-none fixed inset-x-0 top-0 z-30 h-[88px]"
        />
      )}
      <header
        ref={headerRef}
        className={`app-header fixed z-40 flex items-center ${
          isNetflix ? '' : 'pointer-events-none !px-0'
        }`}
      >
        {isNetflix && (
          <div
            aria-hidden="true"
            data-glass-skip=""
            className="chrome-liquid-glass pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
          />
        )}
        <div data-glass-skip="" className="relative z-10 flex w-full min-w-0 items-center justify-between gap-3">

          {/* CỤM TRÁI: Liquid Glass dùng nút Menu GlassPopover (48px) + Logo Pill (48px); Netflix giữ nguyên */}
          {isNetflix ? (
            <div className="pointer-events-auto flex min-w-0 items-center">
              <Link href="/home" aria-label="Uynflix — Trang chủ"
                className="inline-flex h-11 shrink-0 items-center transition-opacity hover:opacity-90">
                <BrandLogo variant="lockup" size="md" priority />
              </Link>
            </div>
          ) : (
            <div className="pointer-events-auto flex shrink-0 items-center gap-2">
              <div className="hidden md:block">
                <NavPopover />
              </div>
              <GlassButton
                webgl
                asChild
                size="lg"
                material="tinted"
                className="!h-10 !px-3.5 md:!h-12 md:!px-5 !rounded-full !bg-[#14161b] !border !border-white/15 !text-white"
              >
                <Link href="/home" aria-label="Uynflix — Trang chủ">
                  <BrandLogo variant="lockup" size="md" priority />
                </Link>
              </GlassButton>
            </div>
          )}

          {/* CỤM PHẢI: Mobile gọn 40px (gap-1.5), Desktop chuẩn 48px (gap-2) */}
          <div className="pointer-events-auto flex items-center gap-1.5 md:gap-2">

            <div className="hidden md:block">
              {isMd ? <SearchBox /> : <div className="h-12 w-44 lg:w-56 xl:w-64" aria-hidden="true" />}
            </div>

            {/* Nút Xem chung (Watch Party) trên Header */}
            <WatchPartyMenu />

            {/* Nhóm nút tiện ích WebGL2 Liquid Glass tách độc lập (không lồng trong pill CSS để hiệu ứng giọt kính bung tự do) */}
            <div className="flex items-center gap-1.5 md:gap-2">

              {/* Nút đổi giao diện riêng cho khách trên >= sm (mobile gộp gọn vào menu Tài khoản để không đè Logo) */}
              {status !== "loading" && !session && <ThemeSwitcher className="hidden sm:block" />}

              {/* Chuông Thông Báo (gộp Thông báo Limited + Hộp Quà Noel để Header luôn gọn gàng) */}
          <GlassDropdownMenu
            tempo="quick"
            open={notifOpen}
            onOpenChange={(open) => {
              setNotifOpen(open);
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
              data-glass-fill={isNetflix ? undefined : ''}
              aria-label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo'}
              title="Thông báo"
              className={`relative !size-10 md:!size-12 !min-h-0 !min-w-0 !px-0 justify-center !text-white transition-[transform,background-color,box-shadow,color] ${
                isNetflix
                  ? ''
                  : '!rounded-full !bg-[#14161b] !border !border-white/15'
              }`}
            >
              <Bell
                strokeWidth={1.75}
                className={`size-[18px] transition-transform duration-200 ${
                  notifOpen ? 'scale-105' : ''
                }`}
                aria-hidden="true"
              />
              {unreadCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white shadow-[0_2px_8px_rgba(244,63,94,0.55)] ring-2 ring-[var(--theme-bg)]/85"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              ) : (
                ((noelEventEnabled && !noelClaimedToday) ||
                  (tetEventEnabled && !tetClaimedToday)) && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 size-2 rounded-full bg-rose-500 ring-2 ring-[var(--theme-bg)]/85"
                  />
                )
              )}
            </GlassDropdownMenuTrigger>

            <GlassDropdownMenuContent
              align="end"
              className="w-[320px] sm:w-[360px] !p-0 overflow-hidden"
            >
              {/* Header bảng thông báo */}
              <div className="flex items-center justify-between gap-2 border-b border-[var(--theme-border)] px-4 py-3 group-data-[glass-tone=light]/glass:border-black/10">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tracking-[-0.01em] text-[var(--theme-text)] group-data-[glass-tone=light]/glass:text-neutral-900">
                    Thông báo
                  </span>
                  {notifications.length > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white/12 px-1.5 text-[11px] font-semibold text-white/90 group-data-[glass-tone=light]/glass:bg-black/10 group-data-[glass-tone=light]/glass:text-neutral-700">
                      {notifications.length}
                    </span>
                  )}
                </div>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllNotifications}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--theme-text-muted)] outline-none transition-colors hover:bg-rose-500/12 hover:text-rose-300 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] group-data-[glass-tone=light]/glass:text-neutral-600 group-data-[glass-tone=light]/glass:hover:text-rose-600"
                  >
                    <Trash2 className="size-3" aria-hidden="true" />
                    Xóa tất cả
                  </button>
                )}
              </div>

              {/* Nội dung cuộn */}
              <div className="max-h-[62dvh] space-y-2.5 overflow-y-auto p-3">
                {/* Sự kiện Giáng Sinh */}
                {noelEventEnabled && (
                  <div className="rounded-[var(--theme-radius-btn)] border border-rose-400/25 bg-gradient-to-br from-rose-500/14 via-white/[0.04] to-amber-400/10 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 shrink-0 place-items-center rounded-xl bg-rose-500/20 text-rose-300 group-data-[glass-tone=light]/glass:text-rose-600">
                          <Gift className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-semibold text-[var(--theme-text)] group-data-[glass-tone=light]/glass:text-neutral-900">
                          Sự kiện Giáng Sinh
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 group-data-[glass-tone=light]/glass:text-emerald-700">
                        <Sparkles className="size-2.5" aria-hidden="true" />
                        x2 XP
                      </span>
                    </div>
                    {noelClaimedToday ? (
                      <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 group-data-[glass-tone=light]/glass:text-emerald-700">
                        <Check className="size-3.5" aria-hidden="true" />
                        Đã nhận quà Noel hôm nay
                      </div>
                    ) : (
                      <GlassActionButton
                        size="sm"
                        material="tinted"
                        disabled={claimingNoel}
                        pendingLabel="Đang mở quà"
                        successLabel="Đã nhận quà Noel"
                        errorLabel="Thử mở lại"
                        resetAfter={0}
                        onAction={handleClaimNoelGift}
                        className="w-full bg-rose-500 text-white"
                      >
                        Mở hộp quà Noel hôm nay
                      </GlassActionButton>
                    )}
                  </div>
                )}

                {/* Sự kiện Tết Đinh Mùi 2027 */}
                {tetEventEnabled && (
                  <div className="rounded-[var(--theme-radius-btn)] border border-amber-400/30 bg-gradient-to-br from-red-600/18 via-amber-500/10 to-yellow-400/10 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 shrink-0 place-items-center rounded-xl bg-red-500/25 text-amber-300 group-data-[glass-tone=light]/glass:text-red-600">
                          <Gift className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-semibold text-[var(--theme-text)] group-data-[glass-tone=light]/glass:text-neutral-900">
                          Sự kiện Tết 2027
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200 group-data-[glass-tone=light]/glass:text-amber-700">
                        <Sparkles className="size-2.5" aria-hidden="true" />
                        x2 XP
                      </span>
                    </div>
                    {tetClaimedToday ? (
                      <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 group-data-[glass-tone=light]/glass:text-amber-700">
                        <Check className="size-3.5" aria-hidden="true" />
                        Đã nhận lì xì Tết hôm nay
                      </div>
                    ) : (
                      <GlassActionButton
                        size="sm"
                        material="tinted"
                        disabled={claimingTet}
                        pendingLabel="Đang mở lì xì"
                        successLabel="Đã nhận lì xì Tết"
                        errorLabel="Thử mở lại"
                        resetAfter={0}
                        onAction={handleClaimTetGift}
                        className="w-full bg-red-600 text-amber-50"
                      >
                        🧧 Mở bao lì xì Tết 2027
                      </GlassActionButton>
                    )}
                  </div>
                )}

                {/* Lời nhắn ghim */}
                <div className="rounded-[var(--theme-radius-btn)] border border-[var(--theme-border)] bg-white/[0.04] p-3 group-data-[glass-tone=light]/glass:border-black/8 group-data-[glass-tone=light]/glass:bg-black/[0.04]">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-xl bg-white/10 text-white/85 group-data-[glass-tone=light]/glass:bg-black/8 group-data-[glass-tone=light]/glass:text-neutral-700">
                      {session && (session.user?.email === 'thuuyen009900@gmail.com' || session.user?.email === 'hb.tungg@gmail.com') ? (
                        <Heart className="size-3.5 fill-rose-500 text-rose-500 animate-pulse" aria-hidden="true" />
                      ) : (
                        <Sparkles className="size-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-semibold tracking-wide text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600">
                        Anh Tùng có đôi lời
                      </p>
                      {session && (session.user?.email === 'thuuyen009900@gmail.com' || session.user?.email === 'hb.tungg@gmail.com') ? (
                        <p className="text-[13px] font-semibold leading-snug text-[var(--theme-text)] group-data-[glass-tone=light]/glass:text-neutral-900">
                          vk ơi anh iu vk nhấttt
                        </p>
                      ) : (
                        <p className="text-[13px] leading-snug text-white/90 group-data-[glass-tone=light]/glass:text-neutral-700">
                          Chúc bạn xem phim vui vẻ trên Uynflix!
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Danh sách thông báo cá nhân hoặc trạng thái trống */}
                {notifications.length > 0 ? (
                  <div className="space-y-1.5 pt-0.5">
                    {notifications.slice(0, 8).map((notif) => (
                      <div
                        key={notif.id}
                        className="group/item relative rounded-[var(--theme-radius-btn)] border border-[var(--theme-border)] bg-white/[0.04] p-3 pr-9 transition-colors hover:bg-white/[0.07] group-data-[glass-tone=light]/glass:border-black/8 group-data-[glass-tone=light]/glass:bg-black/[0.03] group-data-[glass-tone=light]/glass:hover:bg-black/[0.06]"
                      >
                        <button
                          type="button"
                          aria-label="Xóa thông báo"
                          title="Xóa thông báo"
                          onClick={() => handleDeleteNotification(notif.id)}
                          className="absolute top-2.5 right-2.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-[var(--theme-text-muted)] outline-none transition-[opacity,background-color,color] hover:bg-white/12 hover:text-rose-300 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] md:opacity-0 md:group-hover/item:opacity-100 group-data-[glass-tone=light]/glass:text-neutral-500 group-data-[glass-tone=light]/glass:hover:bg-black/10 group-data-[glass-tone=light]/glass:hover:text-rose-500"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                        {notif.titleId && (
                          <div className="mb-1.5">
                            <TitleBadge titleId={notif.titleId} size="xs" />
                          </div>
                        )}
                        {notif.type === 'admin_broadcast' && (
                          <span className="mb-1.5 inline-flex items-center rounded-full border border-[var(--theme-border)] bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90 group-data-[glass-tone=light]/glass:border-black/15 group-data-[glass-tone=light]/glass:bg-black/8 group-data-[glass-tone=light]/glass:text-neutral-700">
                            Thông báo từ Admin
                          </span>
                        )}
                        <p className="text-[13px] leading-relaxed whitespace-pre-line text-white/90 group-data-[glass-tone=light]/glass:text-neutral-800">
                          {notif.message}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-5 text-center">
                    <span className="mb-2 grid size-9 place-items-center rounded-full bg-white/[0.06] text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:bg-black/6 group-data-[glass-tone=light]/glass:text-neutral-500">
                      <Bell className="size-4" aria-hidden="true" />
                    </span>
                    <p className="text-xs font-medium text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600">
                      Chưa có thông báo mới
                    </p>
                  </div>
                )}
              </div>
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>

          {/* Profile User Menu hoặc Nút đăng nhập Liquid Glass */}
          {status !== "loading" && session ? (
            <GlassDropdownMenu tempo="quick">
              <GlassDropdownMenuTrigger
                data-glass-fill={isNetflix ? undefined : ''}
                aria-label="Tài khoản"
                className={`relative !size-10 md:!size-12 !min-h-0 !min-w-0 !px-0 justify-center [&_svg.uyn-frame-svg]:size-[150%] ${
                  isNetflix ? '' : '!rounded-full !bg-[#14161b] !border !border-white/15'
                }`}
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
            <GlassDropdownMenu tempo="quick" open={authMenuOpen} onOpenChange={setAuthMenuOpen}>
              <GlassDropdownMenuTrigger
                data-glass-fill={isNetflix ? undefined : ''}
                aria-label="Tài khoản — Đăng nhập hoặc Đăng ký"
                title="Đăng nhập / Đăng ký"
                className={`relative !size-10 md:!size-12 !min-h-0 !min-w-0 !px-0 justify-center !text-white transition-[transform,background-color,box-shadow,color] ${
                  isNetflix
                    ? ''
                    : '!rounded-full !bg-[#14161b] !border !border-white/15'
                }`}
              >
                <User
                  strokeWidth={1.75}
                  className={`size-[18px] transition-transform duration-200 ${
                    authMenuOpen ? 'scale-105' : ''
                  }`}
                  aria-hidden="true"
                />
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="w-60 p-2 space-y-1">
                <Link
                  href="/login"
                  onClick={() => setAuthMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-[var(--theme-radius-btn)] px-2.5 py-2.5 text-left text-[var(--theme-text)] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] group-data-[glass-tone=light]/glass:text-neutral-900 group-data-[glass-tone=light]/glass:hover:bg-black/6"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/12 text-[var(--theme-text)] group-data-[glass-tone=light]/glass:bg-black/8 group-data-[glass-tone=light]/glass:text-neutral-800">
                    <LogIn className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold leading-tight">Đăng nhập</span>
                    <span className="mt-0.5 block text-[11px] text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600">
                      Tiếp tục xem &amp; đồng bộ lịch sử
                    </span>
                  </span>
                </Link>

                <Link
                  href="/register"
                  onClick={() => setAuthMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-[var(--theme-radius-btn)] px-2.5 py-2.5 text-left text-[var(--theme-text)] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] group-data-[glass-tone=light]/glass:text-neutral-900 group-data-[glass-tone=light]/glass:hover:bg-black/6"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white/12 text-[var(--theme-text)] group-data-[glass-tone=light]/glass:bg-black/8 group-data-[glass-tone=light]/glass:text-neutral-800">
                    <UserPlus className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold leading-tight">Đăng ký</span>
                    <span className="mt-0.5 block text-[11px] text-[var(--theme-text-muted)] group-data-[glass-tone=light]/glass:text-neutral-600">
                      Tạo tài khoản miễn phí
                    </span>
                  </span>
                </Link>

                {/* Mobile guest quick theme switcher (folded out of top bar to keep Header airy) */}
                <div className="mt-1 border-t border-[var(--theme-border)] pt-2 px-1.5 pb-1 sm:hidden">
                  <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--theme-text-muted)]">
                    Giao diện
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {themes.map((item) => {
                      const active = theme === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTheme(item.id)}
                          className={`flex items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
                              : 'bg-white/[0.06] text-white/80 hover:bg-white/12'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          )}

            </div>
          </div>
        </div>
      </header>
    </>
  );
}

export default memo(Header);