'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Clock,
  Crown,
  Film,
  Flame,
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
import CinemaPassportCard from '@/components/CinemaPassportCard';
import AccountCosmeticsTab from '@/components/account/AccountCosmeticsTab';
import AccountAchievementsTab from '@/components/account/AccountAchievementsTab';
import AccountSettingsTab from '@/components/account/AccountSettingsTab';
import BlogPageClient from '@/components/blog/BlogPageClient';
import { ACHIEVEMENTS, AVATAR_FRAMES, TITLES, formatWatchDuration } from '@/lib/gamification';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const ACCOUNT_TABS = [
  { value: 'overview', label: 'Tổng quan', icon: <LayoutGrid className="size-3.5" aria-hidden="true" /> },
  { value: 'blog', label: 'Blog 360°', icon: <BookOpen className="size-3.5" aria-hidden="true" /> },
  { value: 'cosmetics', label: 'Trang bị', icon: <Sparkles className="size-3.5" aria-hidden="true" /> },
  { value: 'achievements', label: 'Thành tựu', icon: <Crown className="size-3.5" aria-hidden="true" /> },
  { value: 'settings', label: 'Cài đặt', icon: <Settings className="size-3.5" aria-hidden="true" /> },
];

export default function AccountPage() {
  const { data: session, status, update: updateSession } = useSession();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [savingKey, setSavingKey] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.title = 'Hồ sơ & Thành tựu - Uynflix';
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
  const equippedTitleObj = profile?.equippedTitleId ? TITLES[profile.equippedTitleId] || null : null;
  const equippedFrameObj = profile?.equippedFrameId ? AVATAR_FRAMES[profile.equippedFrameId] || null : null;

  // 1. Auth loading
  if (status === 'loading') {
    return <AccountSkeleton />;
  }

  // 2. Unauthenticated
  if (!session) {
    return (
      <div className="mx-auto w-full max-w-[1600px] min-h-[60vh] flex items-center justify-center py-8">
        <section className="w-full max-w-xl space-y-4 rounded-[var(--theme-radius-card)] cinema-panel p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-[var(--theme-text)]">Hồ sơ Mọt Phim</h1>
          <p className="text-sm text-[var(--theme-text-muted)]">
            Đăng nhập để tích lũy XP, giữ chuỗi ngày xem, mở khóa thành tựu và đeo danh hiệu chớp màu siêu chất trên Bảng Xếp Hạng &amp; Watch Party.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <ThemeButton asChild size="md" material="tinted" className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]">
              <Link href={authHref('/login', '/account')}>Đăng nhập</Link>
            </ThemeButton>
            <ThemeButton asChild size="md" material="tinted" className="bg-[var(--theme-surface-elevated)] text-[var(--theme-text)]">
              <Link href={authHref('/register', '/account')}>Đăng ký</Link>
            </ThemeButton>
          </div>
        </section>
      </div>
    );
  }

  // 3. Initial profile loading skeleton (prevents Lv.1 / 0 XP flash)
  if (loadingProfile && !profile) {
    return <AccountSkeleton />;
  }

  // 4. Profile load failure with Retry
  if (profileError && !profile) {
    return (
      <div className="mx-auto w-full max-w-[1600px] min-h-[60vh] flex items-center justify-center py-8">
        <section className="w-full max-w-xl space-y-4 rounded-[var(--theme-radius-card)] cinema-panel p-6 sm:p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-[var(--theme-text)]">Không thể tải hồ sơ</h1>
            <p className="text-sm text-[var(--theme-text-muted)]">{profileError}</p>
          </div>
          <div className="flex justify-center">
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
  const unlockedTitleIds = Array.isArray(profile?.unlockedTitleIds) ? profile.unlockedTitleIds : [];
  const unlockedFrameIds = Array.isArray(profile?.unlockedFrameIds) ? profile.unlockedFrameIds : [];

  return (
    <div className="mx-auto w-full max-w-[1600px] py-2 md:py-4 pb-12">
      <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        {/* LEFT COLUMN: STICKY PROFILE SIDEBAR CARD */}
        <aside className="xl:sticky xl:top-[calc(var(--header-clearance)+20px)] space-y-5">
          <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 xl:flex-col xl:items-center xl:text-center">
              <div className="flex items-center gap-4 min-w-0 xl:flex-col xl:gap-3">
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
                    title="Bấm để đổi ảnh đại diện"
                    className="relative block rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
                  >
                    <UserAvatar
                      name={displayName}
                      avatarUrl={avatarUrl}
                      frameId={equippedFrameId}
                      size="xl"
                      isAdmin={isAdmin}
                    />
                    <span className="absolute inset-0 z-20 flex items-center justify-center rounded-full bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                      {uploadingAvatar ? (
                        <Loader2 className="size-5 animate-spin text-white" />
                      ) : (
                        <Camera className="size-5 text-white" />
                      )}
                    </span>
                    {/* Always-visible compact camera pill for touch/mobile */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 z-30 flex size-6 items-center justify-center rounded-full border border-[var(--theme-border-strong)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] shadow-sm"
                    >
                      {uploadingAvatar ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Camera className="size-3" />
                      )}
                    </span>
                  </button>
                  <span className="absolute -bottom-1 -right-1 z-30 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-black shadow">
                    Lv.{levelInfo.level}
                  </span>
                </div>

                <div className="min-w-0 space-y-1 xl:w-full">
                  <div className="flex flex-wrap items-center gap-2 xl:justify-center">
                    <h1 className="text-xl sm:text-2xl font-bold text-[var(--theme-text)] truncate">
                      {displayName}
                    </h1>
                    {equippedTitleId && <TitleBadge titleId={equippedTitleId} size="sm" />}
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)] truncate">
                    {levelInfo.rankName} • {session.user?.email}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-0.5 xl:justify-center">
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Camera className="size-3" aria-hidden="true" />
                      {uploadingAvatar ? 'Đang tải ảnh…' : avatarUrl ? 'Đổi ảnh đại diện' : 'Tải ảnh đại diện'}
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        disabled={uploadingAvatar}
                        onClick={() => setConfirmDeleteOpen(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="size-3" aria-hidden="true" />
                        Gỡ ảnh
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Primary Navigation Actions (inline on <xl, compact full-width grid on xl) */}
              <div className="flex flex-wrap items-center gap-2 xl:grid xl:grid-cols-2 xl:w-full">
                <ThemeButton
                  asChild
                  size="sm"
                  material="tinted"
                  className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)] xl:w-full justify-center"
                  icon={<History className="size-4" />}
                >
                  <Link href="/history">Lịch sử</Link>
                </ThemeButton>
                <ThemeButton
                  asChild
                  size="sm"
                  material="tinted"
                  className="bg-amber-400/20 text-amber-500 dark:text-amber-200 border border-amber-400/35 xl:w-full justify-center"
                  icon={<Trophy className="size-4" />}
                >
                  <Link href="/leaderboard">Bảng xếp hạng</Link>
                </ThemeButton>
                <ThemeButton
                  size="sm"
                  material="tinted"
                  className="bg-sky-500/20 text-sky-400 dark:text-sky-200 border border-sky-400/35 xl:col-span-2 xl:w-full justify-center"
                  icon={<BookOpen className="size-4" />}
                  onClick={() => setActiveTab('blog')}
                >
                  Blog 360° của tôi
                </ThemeButton>
                <ThemeButton
                  size="sm"
                  material="tinted"
                  className="bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] xl:col-span-2 xl:w-full justify-center"
                  icon={<LogOut className="size-4" />}
                  onClick={() => signOut({ callbackUrl: '/home' })}
                >
                  Đăng xuất
                </ThemeButton>
              </div>
            </div>

            {/* XP PROGRESS BAR */}
            <div className="rounded-xl bg-[var(--theme-surface-elevated)]/55 border border-[var(--theme-border)] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                <span className="font-semibold text-[var(--theme-text)]">
                  Cấp {levelInfo.level} — <span className="text-amber-500 dark:text-amber-300">{levelInfo.rankName}</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--theme-text-muted)]">
                  {levelInfo.xp.toLocaleString('vi-VN')} XP
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-500"
                  style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
                />
              </div>
              <p className="text-[11px] font-mono text-[var(--theme-text-muted)] text-right">
                Còn {levelInfo.xpNeededForNext.toLocaleString('vi-VN')} XP lên Lv.{levelInfo.level + 1}
              </p>
            </div>

            {/* 4 OVERALL STAT CARDS (2x2 on mobile & xl sidebar, 4-across on tablet/laptop) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2.5">
              <StatCard
                icon={<Clock className="size-4 text-cyan-400" />}
                label="Tổng thời lượng"
                value={formatWatchDuration(stats.totalWatchSeconds)}
              />
              <StatCard
                icon={<Film className="size-4 text-fuchsia-400" />}
                label="Phim hoàn thành"
                value={`${stats.completedMoviesCount} bộ`}
              />
              <StatCard
                icon={<Flame className="size-4 text-orange-400" />}
                label="Chuỗi ngày"
                value={`${stats.currentStreak} ngày`}
                sub={`Kỷ lục: ${stats.longestStreak} ngày`}
              />
              <StatCard
                icon={<Trophy className="size-4 text-amber-400" />}
                label="Thành tựu"
                value={`${stats.unlockedCount}/${stats.totalAchievements || totalAchievementsFallback}`}
              />
            </div>
          </section>
        </aside>

        {/* RIGHT COLUMN: TABS & WORKSPACE PANELS */}
        <div className="min-w-0 space-y-5">
          {/* NAVIGATION TABS */}
          <div className="overflow-x-auto pb-1 -mx-1 px-1">
            <ThemeTabs
              aria-label="Mục hồ sơ tài khoản"
              options={ACCOUNT_TABS}
              value={activeTab}
              onValueChange={setActiveTab}
              size="md"
            />
          </div>

          {/* TAB PANELS */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 2xl:grid-cols-12 gap-5 items-start">
              {profile?.monthlyRecap && (
                <div className="2xl:col-span-8">
                  <CinemaPassportCard
                    userName={displayName}
                    levelInfo={levelInfo}
                    stats={stats}
                    monthlyRecap={profile.monthlyRecap}
                  />
                </div>
              )}

              {/* Quick summary of currently equipped cosmetics */}
              <section
                className={`rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 flex flex-col justify-between gap-5 ${
                  profile?.monthlyRecap ? '2xl:col-span-4' : '2xl:col-span-12'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-base font-bold text-[var(--theme-text)]">
                      <Sparkles className="size-4 text-amber-400" aria-hidden="true" />
                      Trang bị đang dùng
                    </h2>
                  </div>

                  <div className="flex items-center gap-3.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/45 p-3.5">
                    <UserAvatar
                      name={displayName}
                      avatarUrl={avatarUrl}
                      frameId={equippedFrameId}
                      size="lg"
                      isAdmin={isAdmin}
                    />
                    <div className="min-w-0 space-y-1.5">
                      <p className="text-sm font-bold text-[var(--theme-text)] truncate">{displayName}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {equippedTitleObj ? (
                          <TitleBadge titleId={equippedTitleObj.id} size="xs" />
                        ) : (
                          <span className="text-[11px] text-[var(--theme-text-muted)]">Chưa đeo danh hiệu</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-[var(--theme-text-muted)]">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--theme-surface-elevated)]/35 px-3 py-2">
                      <span>Danh hiệu</span>
                      <span className="font-semibold text-[var(--theme-text)]">
                        {equippedTitleObj ? equippedTitleObj.label : 'Chưa đeo'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--theme-surface-elevated)]/35 px-3 py-2">
                      <span>Khung avatar</span>
                      <span className="font-semibold text-[var(--theme-text)]">
                        {equippedFrameObj ? equippedFrameObj.label : 'Mặc định'}
                      </span>
                    </div>
                  </div>
                </div>

                <ThemeButton
                  size="sm"
                  material="tinted"
                  className="bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] w-full justify-center"
                  onClick={() => setActiveTab('cosmetics')}
                >
                  Tùy chỉnh trang bị
                </ThemeButton>
              </section>
            </div>
          )}

          {activeTab === 'blog' && (
            <BlogPageClient username={displayName} embedded />
          )}

          {activeTab === 'cosmetics' && (
            <AccountCosmeticsTab
              userName={displayName}
              avatarUrl={avatarUrl}
              isAdmin={isAdmin}
              equippedTitleId={equippedTitleId}
              unlockedTitleIds={unlockedTitleIds}
              equippedFrameId={equippedFrameId}
              unlockedFrameIds={unlockedFrameIds}
              savingKey={savingKey}
              onUpdateSettings={updateSettings}
            />
          )}

          {activeTab === 'achievements' && (
            <AccountAchievementsTab achievements={profile?.achievements || []} />
          )}

          {activeTab === 'settings' && (
            <AccountSettingsTab
              initialName={displayName}
              email={session.user?.email || ''}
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
        </div>
      </div>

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

function StatCard({ icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/45 p-3 space-y-1">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--theme-text-muted)]">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p className="text-base font-bold text-[var(--theme-text)] tabular-nums">{value}</p>
      {sub && <p className="text-[10px] text-[var(--theme-text-muted)] truncate">{sub}</p>}
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1600px] py-2 md:py-4 pb-12 animate-pulse" role="status" aria-label="Đang tải hồ sơ tài khoản">
      <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-4 xl:flex-col">
            <div className="size-16 rounded-full bg-[var(--theme-surface-elevated)]" />
            <div className="space-y-2 xl:items-center xl:flex xl:flex-col">
              <div className="h-6 w-36 rounded-md bg-[var(--theme-surface-elevated)]" />
              <div className="h-3.5 w-48 rounded-md bg-[var(--theme-surface-elevated)]" />
            </div>
          </div>
          <div className="h-16 w-full rounded-xl bg-[var(--theme-surface-elevated)]" />
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-20 rounded-xl bg-[var(--theme-surface-elevated)]" />
            ))}
          </div>
        </section>
        <div className="space-y-5">
          <div className="h-10 w-80 max-w-full rounded-[var(--theme-radius-control)] bg-[var(--theme-surface-elevated)]" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="h-64 rounded-[var(--theme-radius-card)] bg-[var(--theme-surface-elevated)]" />
            <div className="h-64 rounded-[var(--theme-radius-card)] bg-[var(--theme-surface-elevated)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
