'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import {
  AlertTriangle,
  Camera,
  Crown,
  History,
  LayoutGrid,
  Loader2,
  LogOut,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { authHref } from '@/lib/authNavigation';
import {
  ThemeButton,
  ThemeDialog,
  ThemeDialogClose,
  ThemeDialogContent,
  ThemeDialogDescription,
  ThemeDialogFooter,
  ThemeDialogTitle,
  ThemeTabs,
  toast,
} from '@/components/theme';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import UserDisplayName from '@/components/UserDisplayName';
import ProfileCardFrameOverlay from '@/components/ProfileCardFrameOverlay';
import CinemaPassportCard from '@/components/CinemaPassportCard';
import AccountCosmeticsTab from '@/components/account/AccountCosmeticsTab';
import AccountAchievementsTab from '@/components/account/AccountAchievementsTab';
import AccountSettingsTab from '@/components/account/AccountSettingsTab';
import BlogPageClient from '@/components/blog/BlogPageClient';
import { ACHIEVEMENTS, formatWatchDuration, getProfileCardThemeById } from '@/lib/gamification';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const ACCOUNT_TABS = [
  { value: 'overview', label: 'Tổng quan', icon: <LayoutGrid className="size-3.5" aria-hidden="true" /> },
  { value: 'cosmetics', label: 'Trang bị', icon: <Sparkles className="size-3.5" aria-hidden="true" /> },
  { value: 'achievements', label: 'Thành tựu', icon: <Crown className="size-3.5" aria-hidden="true" /> },
  { value: 'settings', label: 'Cài đặt', icon: <Settings className="size-3.5" aria-hidden="true" /> },
];
const VALID_ACCOUNT_TABS = new Set(ACCOUNT_TABS.map((t) => t.value));

function readTabFromUrl() {
  if (typeof window === 'undefined') return 'overview';
  const param = new URLSearchParams(window.location.search).get('tab');
  return param && VALID_ACCOUNT_TABS.has(param) ? param : 'overview';
}

export default function AccountPage() {
  const { data: session, status, update: updateSession } = useSession();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [savingKey, setSavingKey] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [livePreview, setLivePreview] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.title = 'Hồ sơ & Thành tựu - Uynflix';
    const syncFromUrl = () => setActiveTab(readTabFromUrl());
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const handleTabChange = useCallback((nextTab) => {
    if (!VALID_ACCOUNT_TABS.has(nextTab)) return;
    setActiveTab(nextTab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextTab === 'overview') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', nextTab);
      }
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  const loadProfile = useCallback(async (signal) => {
    const res = await fetch('/api/gamification/profile', { cache: 'no-store', signal });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      throw new Error(data?.error || 'Không thể tải dữ liệu hồ sơ. Vui lòng thử lại.');
    }
    return data;
  }, []);

  const handleRetryProfile = useCallback(async () => {
    setLoadingProfile(true);
    setProfileError('');
    try {
      const data = await loadProfile();
      setProfile(data);
    } catch (err) {
      setProfileError(err?.message || 'Không thể kết nối tới máy chủ.');
    } finally {
      setLoadingProfile(false);
    }
  }, [loadProfile]);

  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    const controller = new AbortController();
    loadProfile(controller.signal)
      .then((data) => {
        setProfile(data);
        setProfileError('');
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setProfileError(err?.message || 'Không thể kết nối tới máy chủ.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingProfile(false);
        }
      });
    return () => controller.abort();
  }, [status, loadProfile]);

  // Client-side square crop & WebP compression (256x256, ~10-25KB) before uploading to Cloudinary
  const compressAvatarFile = (file) =>
    new Promise((resolve, reject) => {
      if (file.type === 'image/gif') {
        resolve(file);
        return;
      }
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          canvas.toBlob(
            (blob) => {
              URL.revokeObjectURL(objectUrl);
              if (!blob) {
                resolve(file);
                return;
              }
              resolve(new File([blob], 'avatar.webp', { type: 'image/webp' }));
            },
            'image/webp',
            0.86
          );
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Không thể đọc tệp ảnh này'));
      };
      img.src = objectUrl;
    });

  const handleAvatarSelected = async (event) => {
    const rawFile = event.target.files?.[0];
    event.target.value = '';
    if (!rawFile || uploadingAvatar) return;

    if (!ALLOWED_AVATAR_MIME.has(rawFile.type)) {
      toast('Chỉ hỗ trợ ảnh JPG, PNG, WebP hoặc GIF.');
      return;
    }

    if (rawFile.type === 'image/gif' && rawFile.size > MAX_AVATAR_BYTES) {
      toast('Ảnh GIF tối đa 2MB. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }

    setUploadingAvatar(true);
    try {
      const prepared = await compressAvatarFile(rawFile);
      if (prepared.size > MAX_AVATAR_BYTES) {
        throw new Error('Ảnh tối đa 2MB. Vui lòng chọn ảnh nhẹ hơn.');
      }

      const formData = new FormData();
      formData.append('file', prepared);

      const res = await fetch('/api/users/avatar', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.avatarUrl) {
        throw new Error(data?.error || 'Không thể tải ảnh đại diện lên.');
      }
      setProfile((prev) =>
        prev ? { ...prev, user: { ...(prev.user || {}), avatarUrl: data.avatarUrl } } : prev
      );
      window.dispatchEvent(new Event('uyn:profile-updated'));
      toast('Đã cập nhật ảnh đại diện thành công!');
    } catch (err) {
      toast(err?.message || 'Lỗi khi tải ảnh đại diện.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleConfirmDeleteAvatar = async () => {
    if (uploadingAvatar) return;
    setConfirmDeleteOpen(false);
    setUploadingAvatar(true);
    try {
      const res = await fetch('/api/users/avatar', { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể gỡ ảnh đại diện.');
      }
      setProfile((prev) =>
        prev ? { ...prev, user: { ...(prev.user || {}), avatarUrl: null } } : prev
      );
      window.dispatchEvent(new Event('uyn:profile-updated'));
      toast('Đã gỡ ảnh đại diện.');
    } catch (err) {
      toast(err?.message || 'Lỗi khi gỡ ảnh đại diện.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const updateSettings = async (payload, key, successMsg) => {
    setSavingKey(key);
    try {
      const res = await fetch('/api/gamification/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || 'Không thể lưu thay đổi. Vui lòng thử lại.');
      }
      setProfile(data);
      window.dispatchEvent(new Event('uyn:profile-updated'));
      if (successMsg) toast(successMsg);
    } catch (err) {
      toast(err?.message || 'Lỗi kết nối khi lưu cài đặt.');
    } finally {
      setSavingKey('');
    }
  };

  const handleNameUpdated = async (nextName) => {
    setProfile((prev) =>
      prev ? { ...prev, user: { ...(prev.user || {}), name: nextName } } : prev
    );
    await updateSession?.({ name: nextName });
    window.dispatchEvent(new Event('uyn:profile-updated'));
  };

  const displayName = profile?.user?.name || session?.user?.name || 'Thành viên';

  // 1. Auth loading
  if (status === 'loading') {
    return <AccountSkeleton />;
  }

  // 2. Unauthenticated
  if (!session) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center py-8">
        <section className="w-full max-w-lg space-y-4 rounded-[var(--theme-radius-card)] cinema-panel p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--theme-text)]">
            Tài khoản Uynflix
          </h1>
          <p className="text-sm text-[var(--theme-text-muted)] leading-relaxed">
            Đăng nhập để lưu tiến độ xem phim, tích lũy XP, mở khóa thành tựu và quản lý nhật ký 360° Wall của bạn.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ThemeButton asChild size="md" material="tinted" className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]">
              <Link href={authHref('/login', '/account')}>Đăng nhập</Link>
            </ThemeButton>
            <ThemeButton asChild size="md" material="clear">
              <Link href={authHref('/register', '/account')}>Đăng ký</Link>
            </ThemeButton>
          </div>
        </section>
      </div>
    );
  }

  // 3. Initial profile loading skeleton
  if (loadingProfile && !profile) {
    return <AccountSkeleton />;
  }

  // 4. Profile load failure with Retry
  if (profileError && !profile) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center py-8">
        <section className="w-full max-w-lg space-y-4 rounded-[var(--theme-radius-card)] cinema-panel p-6 sm:p-8 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-400">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-[var(--theme-text)]">Không thể tải hồ sơ</h1>
            <p className="text-sm text-[var(--theme-text-muted)]">{profileError}</p>
          </div>
          <div className="flex justify-center pt-1">
            <ThemeButton
              size="sm"
              material="tinted"
              className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]"
              icon={<RefreshCw className="size-4" />}
              onClick={handleRetryProfile}
            >
              Thử lại
            </ThemeButton>
          </div>
        </section>
      </div>
    );
  }

  const totalAchievementsFallback = profile?.achievements?.length || ACHIEVEMENTS.length;
  const levelInfo = profile?.levelInfo || {
    level: 1,
    xp: 0,
    rankName: 'Khán Giả Mới',
    progressPct: 0,
    xpNeededForNext: 60,
  };
  const stats = profile?.stats || {
    totalWatchSeconds: 0,
    completedMoviesCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    unlockedCount: 0,
    totalAchievements: totalAchievementsFallback,
  };
  const equippedTitleId = profile?.equippedTitleId || null;
  const isAdmin = Boolean(profile?.user?.isAdmin || session?.user?.role === 'admin');
  const avatarUrl = profile?.user?.avatarUrl || null;
  const equippedFrameId = profile?.equippedFrameId || null;
  const equippedNameColorId = profile?.equippedNameColorId || null;
  const equippedCardThemeId = profile?.equippedCardThemeId || null;
  const profileBio = profile?.profileBio || '';
  const unlockedTitleIds = Array.isArray(profile?.unlockedTitleIds) ? profile.unlockedTitleIds : [];
  const unlockedFrameIds = Array.isArray(profile?.unlockedFrameIds) ? profile.unlockedFrameIds : [];
  const unlockedNameColorIds = Array.isArray(profile?.unlockedNameColorIds) ? profile.unlockedNameColorIds : [];
  const unlockedCardThemeIds = Array.isArray(profile?.unlockedCardThemeIds) ? profile.unlockedCardThemeIds : [];

  // Mirror live preview from Cosmetics tab directly onto the Profile Header
  const headerTitleId = activeTab === 'cosmetics' && livePreview?.titleId !== undefined ? livePreview.titleId : equippedTitleId;
  const headerFrameId = activeTab === 'cosmetics' && livePreview?.frameId !== undefined ? livePreview.frameId : equippedFrameId;
  const headerNameColorId =
    activeTab === 'cosmetics' && livePreview?.nameColorId !== undefined ? livePreview.nameColorId : equippedNameColorId;
  const headerCardThemeId =
    activeTab === 'cosmetics' && livePreview?.cardThemeId !== undefined ? livePreview.cardThemeId : equippedCardThemeId;
  const headerCardTheme = getProfileCardThemeById(headerCardThemeId);
  const isCustomCardTheme = Boolean(headerCardThemeId && headerCardThemeId !== 'card_midnight');

  return (
    <div className="w-full py-2 md:py-4 pb-12 space-y-6">
      {/* APPLE ACCOUNT STYLE PROFILE HEADER + UNIFIED HORIZONTAL STAT STRIP */}
      <div className="relative">
        {isCustomCardTheme && <ProfileCardFrameOverlay cardThemeId={headerCardTheme.id} />}
        <section
          className={`relative overflow-hidden rounded-[var(--theme-radius-card)] transition-colors duration-300 ${
            isCustomCardTheme
              ? `border text-white ${headerCardTheme.cardClass}`
              : 'cinema-panel text-[var(--theme-text)]'
          }`}
        >
          {/* Top Identity & Quick Actions */}
          <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              {/* Clean circular Avatar with subtle upload trigger */}
              <div className="relative shrink-0 group">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarSelected}
                  className="hidden"
                  aria-label="Chọn ảnh đại diện mới"
                />
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Đổi ảnh đại diện"
                  title="Đổi ảnh đại diện"
                  className="relative block rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
                >
                  <UserAvatar
                    name={displayName}
                    avatarUrl={avatarUrl}
                    frameId={headerFrameId}
                    size="xl"
                    isAdmin={isAdmin}
                  />
                  <span className="absolute inset-0 z-20 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    {uploadingAvatar ? (
                      <Loader2 className="size-5 animate-spin text-white" />
                    ) : (
                      <Camera className="size-5 text-white" />
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 z-30 flex size-7 items-center justify-center rounded-full border border-[var(--theme-border-strong)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] shadow-sm"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Camera className="size-3.5" />
                    )}
                  </span>
                </button>
              </div>

              {/* Name, Rank, Email, Bio */}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--theme-text)] min-w-0 max-w-full">
                    <UserDisplayName
                      name={displayName}
                      colorId={headerNameColorId}
                      className="truncate"
                    />
                  </h1>
                  <span className="inline-flex items-center rounded-full border border-[var(--theme-border-strong)] bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-[var(--theme-text)] tabular-nums">
                    Lv.{levelInfo.level}
                  </span>
                  {headerTitleId && <TitleBadge titleId={headerTitleId} size="sm" />}
                </div>

                <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] truncate">
                  <span className="font-medium text-[var(--theme-text)]/85">{levelInfo.rankName}</span>
                  {session.user?.email ? ` · ${session.user.email}` : ''}
                </p>

                {profileBio && (
                  <p className="text-xs text-[var(--theme-text)]/80 leading-relaxed max-w-2xl break-words pt-0.5">
                    {profileBio}
                  </p>
                )}

                {(uploadingAvatar || avatarUrl) && (
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    {uploadingAvatar && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--theme-text-muted)]">
                        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                        Đang tải ảnh…
                      </span>
                    )}
                    {avatarUrl && !uploadingAvatar && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-text-muted)] hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3" aria-hidden="true" />
                        Gỡ ảnh đại diện
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Compact Uniform Quick Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <ThemeButton
                asChild
                size="sm"
                material="clear"
                icon={<History className="size-3.5" />}
                iconPosition="start"
              >
                <Link href="/history">Lịch sử</Link>
              </ThemeButton>
              <ThemeButton
                asChild
                size="sm"
                material="clear"
                icon={<Trophy className="size-3.5" />}
                iconPosition="start"
              >
                <Link href="/leaderboard">Bảng xếp hạng</Link>
              </ThemeButton>
              <ThemeButton
                size="sm"
                material="clear"
                icon={<LogOut className="size-3.5" />}
                iconPosition="start"
                onClick={() => signOut({ callbackUrl: '/home' })}
              >
                Đăng xuất
              </ThemeButton>
            </div>
          </div>

          {/* Unified Horizontal Stat Strip (Hairline-divided, zero nested square boxes) */}
          <div className="border-t border-[var(--theme-border)] grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-[var(--theme-border)]">
            {/* Level & XP Progress */}
            <div className="col-span-2 md:col-span-1 px-5 py-3.5 space-y-1.5 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--theme-text-muted)]">Kinh nghiệm</span>
                <span className="text-xs font-semibold text-[var(--theme-text)] tabular-nums">
                  {levelInfo.xp.toLocaleString('vi-VN')} XP
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]/45">
                <div
                  className="h-full rounded-full bg-[var(--theme-progress-fill)] transition-all duration-500"
                  style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
                />
              </div>
              <p className="text-[11px] text-[var(--theme-text-muted)] tabular-nums truncate">
                Còn {levelInfo.xpNeededForNext.toLocaleString('vi-VN')} XP lên Lv.{levelInfo.level + 1}
              </p>
            </div>

            <div className="px-5 py-3.5 min-w-0">
              <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">Tổng thời lượng</p>
              <p className="mt-1 text-base font-semibold text-[var(--theme-text)] tabular-nums truncate">
                {formatWatchDuration(stats.totalWatchSeconds)}
              </p>
            </div>

            <div className="px-5 py-3.5 min-w-0 border-l md:border-l-0 border-[var(--theme-border)]">
              <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">Phim hoàn thành</p>
              <p className="mt-1 text-base font-semibold text-[var(--theme-text)] tabular-nums truncate">
                {stats.completedMoviesCount.toLocaleString('vi-VN')} bộ
              </p>
            </div>

            <div className="px-5 py-3.5 min-w-0">
              <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">Chuỗi ngày</p>
              <p className="mt-1 text-base font-semibold text-[var(--theme-text)] tabular-nums truncate">
                {stats.currentStreak} ngày
              </p>
              <p className="text-[11px] text-[var(--theme-text-muted)] tabular-nums truncate">
                Kỷ lục {stats.longestStreak} ngày
              </p>
            </div>

            <div className="px-5 py-3.5 min-w-0 border-l md:border-l-0 border-[var(--theme-border)]">
              <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">Thành tựu</p>
              <p className="mt-1 text-base font-semibold text-[var(--theme-text)] tabular-nums truncate">
                {stats.unlockedCount}/{stats.totalAchievements || totalAchievementsFallback}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* NAVIGATION TABS */}
      <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:overflow-visible">
        <ThemeTabs
          aria-label="Mục hồ sơ tài khoản"
          options={ACCOUNT_TABS}
          value={activeTab}
          onValueChange={handleTabChange}
          size="md"
        />
      </div>

      {/* TAB PANELS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 360° Wall Journal */}
          <BlogPageClient username={displayName} embedded />

          {/* Monthly Cinema Passport */}
          {profile?.monthlyRecap && (
            <CinemaPassportCard
              userName={displayName}
              levelInfo={levelInfo}
              stats={stats}
              monthlyRecap={profile.monthlyRecap}
            />
          )}
        </div>
      )}

      {activeTab === 'cosmetics' && (
        <AccountCosmeticsTab
          userName={displayName}
          avatarUrl={avatarUrl}
          isAdmin={isAdmin}
          level={levelInfo.level}
          equippedTitleId={equippedTitleId}
          unlockedTitleIds={unlockedTitleIds}
          equippedFrameId={equippedFrameId}
          unlockedFrameIds={unlockedFrameIds}
          equippedNameColorId={equippedNameColorId}
          unlockedNameColorIds={unlockedNameColorIds}
          equippedCardThemeId={equippedCardThemeId}
          unlockedCardThemeIds={unlockedCardThemeIds}
          profileBio={profileBio}
          savingKey={savingKey}
          onUpdateSettings={updateSettings}
          onPreviewChange={setLivePreview}
        />
      )}

      {activeTab === 'achievements' && (
        <AccountAchievementsTab
          achievements={profile?.achievements || []}
          equippedTitleId={equippedTitleId}
          savingKey={savingKey}
          onEquipTitle={(titleId, label) =>
            updateSettings(
              { equippedTitleId: titleId },
              `ach-title:${titleId}`,
              `Đã đeo danh hiệu "${label}"!`
            )
          }
        />
      )}

      {activeTab === 'settings' && (
        <AccountSettingsTab
          initialName={displayName}
          email={session.user?.email || ''}
          createdAt={profile?.user?.createdAt || null}
          hideFromLeaderboard={Boolean(profile?.hideFromLeaderboard)}
          savingPrivacy={savingKey === 'privacy'}
          onTogglePrivacy={() =>
            updateSettings(
              { hideFromLeaderboard: !profile?.hideFromLeaderboard },
              'privacy',
              !profile?.hideFromLeaderboard ? 'Đã ẩn khỏi BXH công khai' : 'Đã hiện lại trên BXH'
            )
          }
          onNameUpdated={handleNameUpdated}
        />
      )}

      {/* CONFIRM DELETE AVATAR DIALOG */}
      <ThemeDialog alert open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <ThemeDialogContent>
          <ThemeDialogTitle>Gỡ ảnh đại diện?</ThemeDialogTitle>
          <ThemeDialogDescription>
            Ảnh đại diện hiện tại của bạn sẽ bị xóa và quay về biểu tượng chữ cái mặc định. Bạn có thể tải ảnh mới bất kỳ lúc nào.
          </ThemeDialogDescription>
          <ThemeDialogFooter>
            <ThemeDialogClose variant="quiet">Hủy</ThemeDialogClose>
            <ThemeButton
              size="sm"
              material="tinted"
              className="bg-rose-600 text-white hover:bg-rose-500"
              onClick={handleConfirmDeleteAvatar}
            >
              Xác nhận gỡ ảnh
            </ThemeButton>
          </ThemeDialogFooter>
        </ThemeDialogContent>
      </ThemeDialog>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="w-full py-2 md:py-4 pb-12 space-y-6 animate-pulse" role="status" aria-label="Đang tải hồ sơ tài khoản">
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-full bg-[var(--theme-surface-elevated)]" />
            <div className="space-y-2">
              <div className="h-6 w-44 rounded-md bg-[var(--theme-surface-elevated)]" />
              <div className="h-4 w-56 rounded-md bg-[var(--theme-surface-elevated)]" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-24 rounded-full bg-[var(--theme-surface-elevated)]" />
            <div className="h-8 w-28 rounded-full bg-[var(--theme-surface-elevated)]" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-4 border-t border-[var(--theme-border)]">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 rounded-lg bg-[var(--theme-surface-elevated)]" />
          ))}
        </div>
      </section>
      <div className="h-10 w-80 max-w-full rounded-[var(--theme-radius-control)] bg-[var(--theme-surface-elevated)]" />
      <div className="h-72 rounded-[var(--theme-radius-card)] cinema-panel" />
    </div>
  );
}
