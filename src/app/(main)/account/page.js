'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  Clock,
  Crown,
  EyeOff,
  Film,
  Flame,
  History,
  Loader2,
  Lock,
  LogOut,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { authHref } from '@/lib/authNavigation';
import { ThemeButton as GlassButton } from '@/components/theme';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import CinemaPassportCard from '@/components/CinemaPassportCard';
import { AVATAR_FRAMES, RARITY_META, TITLES, formatWatchDuration } from '@/lib/gamification';

const CATEGORY_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'watch', label: 'Cày phim' },
  { id: 'habit', label: 'Thói quen' },
  { id: 'party', label: 'Watch Party' },
];

export default function AccountPage() {
  const { data: session, status } = useSession();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingKey, setSavingKey] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [category, setCategory] = useState('all');
  const [feedback, setFeedback] = useState('');
  const fileInputRef = useRef(null);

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

    setUploadingAvatar(true);
    setFeedback('');
    try {
      const prepared = await compressAvatarFile(rawFile);
      const formData = new FormData();
      formData.append('file', prepared);

      const res = await fetch('/api/users/avatar', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.avatarUrl) {
        throw new Error(data?.error || 'Không thể tải ảnh đại diện lên');
      }
      setProfile((prev) =>
        prev ? { ...prev, user: { ...(prev.user || {}), avatarUrl: data.avatarUrl } } : prev
      );
      window.dispatchEvent(new Event('uyn:profile-updated'));
      setFeedback('Đã cập nhật ảnh đại diện thành công!');
    } catch (err) {
      setFeedback(err?.message || 'Lỗi khi tải ảnh đại diện.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (uploadingAvatar) return;
    setUploadingAvatar(true);
    setFeedback('');
    try {
      const res = await fetch('/api/users/avatar', { method: 'DELETE' });
      if (!res.ok) throw new Error('Không thể gỡ ảnh đại diện');
      setProfile((prev) =>
        prev ? { ...prev, user: { ...(prev.user || {}), avatarUrl: null } } : prev
      );
      window.dispatchEvent(new Event('uyn:profile-updated'));
      setFeedback('Đã gỡ ảnh đại diện.');
    } catch (err) {
      setFeedback(err?.message || 'Lỗi khi gỡ ảnh đại diện.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  useEffect(() => {
    document.title = 'Hồ sơ & Thành tựu - Uynflix';
  }, []);

  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    let active = true;
    fetch('/api/gamification/profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setProfile(data);
      })
      .catch((err) => {
        console.error('Failed to load profile:', err);
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });
    return () => {
      active = false;
    };
  }, [status]);

  const updateSettings = async (payload, key, successMsg) => {
    setSavingKey(key);
    setFeedback('');
    try {
      const res = await fetch('/api/gamification/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated = await res.json();
        setProfile(updated);
        setFeedback(successMsg);
        window.dispatchEvent(new Event('uyn:profile-updated'));
      }
    } catch (err) {
      console.error('Failed to update settings:', err);
    } finally {
      setSavingKey('');
    }
  };

  const filteredAchievements = useMemo(() => {
    if (!profile?.achievements) return [];
    if (category === 'all') return profile.achievements;
    return profile.achievements.filter((a) => a.category === category);
  }, [profile, category]);

  const unlockedTitleObjects = useMemo(() => {
    if (!profile?.unlockedTitleIds) return [];
    return profile.unlockedTitleIds
      .map((id) => TITLES[id])
      .filter(Boolean)
      .sort((a, b) => (RARITY_META[b.rarity]?.order || 0) - (RARITY_META[a.rarity]?.order || 0));
  }, [profile]);

  if (status === 'loading') {
    return (
      <section className="mx-auto max-w-4xl rounded-2xl cinema-panel p-6 sm:p-8">
        <p role="status" className="text-sm text-on-surface-variant">Đang tải hồ sơ tài khoản…</p>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="mx-auto max-w-xl space-y-4 rounded-2xl cinema-panel p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">Hồ sơ Mọt Phim</h1>
        <p className="text-sm text-on-surface-variant">
          Đăng nhập để tích lũy XP, giữ chuỗi ngày xem, mở khóa thành tựu và đeo danh hiệu chớp màu siêu chất trên Bảng Xếp Hạng &amp; Watch Party.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <GlassButton asChild size="md" material="tinted" className="bg-white text-black">
            <Link href={authHref('/login', '/account')}>Đăng nhập</Link>
          </GlassButton>
          <GlassButton asChild size="md" material="tinted" className="bg-white/10 text-white">
            <Link href={authHref('/register', '/account')}>Đăng ký</Link>
          </GlassButton>
        </div>
      </section>
    );
  }

  const levelInfo = profile?.levelInfo || { level: 1, xp: 0, rankName: 'Khán Giả Mới', progressPct: 0, xpNeededForNext: 60 };
  const stats = profile?.stats || {
    totalWatchSeconds: 0,
    completedMoviesCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    unlockedCount: 0,
    totalAchievements: 15,
  };
  const equippedTitleId = profile?.equippedTitleId || null;
  const isAdmin = Boolean(profile?.user?.isAdmin || session?.user?.role === 'admin');
  const avatarUrl = profile?.user?.avatarUrl || null;
  const equippedFrameId = profile?.equippedFrameId || null;
  const unlockedFrameIds = Array.isArray(profile?.unlockedFrameIds) ? profile.unlockedFrameIds : [];
  const visibleFrames = Object.values(AVATAR_FRAMES)
    .filter((f) => {
      if (f.limited) return unlockedFrameIds.includes(f.id);
      if (f.special === 'admin') return isAdmin || unlockedFrameIds.includes(f.id);
      return true;
    })
    .sort((a, b) => (RARITY_META[b.rarity]?.order || 0) - (RARITY_META[a.rarity]?.order || 0));

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      {/* 1. PROFILE HERO CARD */}
      <section className="rounded-2xl cinema-panel p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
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
                className="relative block rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <UserAvatar
                  name={session.user?.name || 'U'}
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
              </button>
              <span className="absolute -bottom-1 -right-1 z-30 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-black shadow">
                Lv.{levelInfo.level}
              </span>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
                  {session.user?.name || 'Thành viên'}
                </h1>
                {equippedTitleId && <TitleBadge titleId={equippedTitleId} size="sm" />}
              </div>
              <p className="text-xs text-white/55 truncate">
                {levelInfo.rankName} • {session.user?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <GlassButton
              size="sm"
              material="tinted"
              disabled={uploadingAvatar}
              className="bg-white/10 text-white"
              icon={uploadingAvatar ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadingAvatar ? 'Đang tải...' : avatarUrl ? 'Đổi ảnh' : 'Tải ảnh đại diện'}
            </GlassButton>
            {avatarUrl && (
              <GlassButton
                size="sm"
                material="tinted"
                disabled={uploadingAvatar}
                className="bg-rose-500/15 text-rose-200 border border-rose-400/30"
                icon={<Trash2 className="size-3.5" />}
                onClick={handleDeleteAvatar}
              >
                Gỡ ảnh
              </GlassButton>
            )}
            <GlassButton asChild size="sm" material="tinted" className="bg-amber-400/20 text-amber-200 border border-amber-300/30" icon={<Trophy className="size-4" />}>
              <Link href="/leaderboard">Bảng xếp hạng</Link>
            </GlassButton>
            <GlassButton asChild size="sm" material="tinted" className="bg-white text-black" icon={<History className="size-4" />}>
              <Link href="/history">Lịch sử</Link>
            </GlassButton>
            <GlassButton size="sm" material="tinted" className="bg-white/10 text-white" icon={<LogOut className="size-4" />} onClick={() => signOut({ callbackUrl: '/home' })}>
              Đăng xuất
            </GlassButton>
          </div>
        </div>

        {/* XP PROGRESS BAR */}
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white/90">
              Cấp {levelInfo.level} — <span className="text-amber-300">{levelInfo.rankName}</span>
            </span>
            <span className="font-mono text-white/65">
              {levelInfo.xp.toLocaleString('vi-VN')} XP • Còn {levelInfo.xpNeededForNext.toLocaleString('vi-VN')} XP lên Lv.{levelInfo.level + 1}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-500"
              style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
            />
          </div>
        </div>

        {/* 4 STAT CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            icon={<Clock className="size-4 text-cyan-300" />}
            label="Tổng thời lượng"
            value={formatWatchDuration(stats.totalWatchSeconds)}
          />
          <StatCard
            icon={<Film className="size-4 text-fuchsia-300" />}
            label="Phim hoàn thành"
            value={`${stats.completedMoviesCount} bộ`}
          />
          <StatCard
            icon={<Flame className="size-4 text-orange-400" />}
            label="Chuỗi ngày truy cập"
            value={`${stats.currentStreak} ngày`}
            sub={`Kỷ lục: ${stats.longestStreak} ngày`}
          />
          <StatCard
            icon={<Trophy className="size-4 text-amber-300" />}
            label="Thành tựu"
            value={`${stats.unlockedCount}/${stats.totalAchievements}`}
          />
        </div>

        {/* PRIVACY TOGGLE */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs text-white/65">
            <EyeOff className="size-3.5 shrink-0" />
            <span>Ẩn tài khoản của tôi khỏi Bảng Xếp Hạng công khai</span>
          </div>
          <button
            type="button"
            disabled={savingKey === 'privacy' || loadingProfile}
            onClick={() =>
              updateSettings(
                { hideFromLeaderboard: !profile?.hideFromLeaderboard },
                'privacy',
                !profile?.hideFromLeaderboard ? 'Đã ẩn khỏi BXH công khai' : 'Đã hiện lại trên BXH'
              )
            }
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              profile?.hideFromLeaderboard ? 'bg-amber-400' : 'bg-white/15'
            }`}
            role="switch"
            aria-checked={Boolean(profile?.hideFromLeaderboard)}
            aria-label="Ẩn khỏi bảng xếp hạng"
          >
            <span
              className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                profile?.hideFromLeaderboard ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {feedback && (
          <p className="text-xs font-medium text-emerald-300">{feedback}</p>
        )}
      </section>

      {/* 1B. HỘ CHIẾU ĐIỆN ẢNH (MONTHLY RECAP) */}
      {profile?.monthlyRecap && (
        <CinemaPassportCard
          userName={session.user?.name || 'Thành viên'}
          avatarUrl={avatarUrl}
          isAdmin={isAdmin}
          equippedTitleId={equippedTitleId}
          equippedFrameId={equippedFrameId}
          levelInfo={levelInfo}
          stats={stats}
          monthlyRecap={profile.monthlyRecap}
        />
      )}

      {/* 2. KHO DANH HIỆU (TITLES SHOWCASE) */}
      <section className="rounded-2xl cinema-panel p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Sparkles className="size-5 text-amber-300" />
              Kho Danh Hiệu ({unlockedTitleObjects.length})
            </h2>
            <p className="text-xs text-white/55 mt-0.5">
              Danh hiệu bạn đeo sẽ hiển thị hiệu ứng chớp màu trong phòng Watch Party, BXH và Menu tài khoản.
            </p>
          </div>
          {equippedTitleId && (
            <button
              type="button"
              disabled={savingKey === 'unequip'}
              onClick={() => updateSettings({ equippedTitleId: null }, 'unequip', 'Đã tháo danh hiệu')}
              className="text-xs font-semibold text-white/60 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Tháo danh hiệu
            </button>
          )}
        </div>

        {loadingProfile && !profile ? (
          <p className="text-xs text-white/55">Đang tải danh hiệu…</p>
        ) : unlockedTitleObjects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center text-xs text-white/60">
            Bạn chưa mở khóa danh hiệu nào. Xem phim ít nhất 10 phút hoặc mở phòng Watch Party để nhận danh hiệu đầu tiên nhé!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unlockedTitleObjects.map((title) => {
              const isEquipped = equippedTitleId === title.id;
              return (
                <div
                  key={title.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    isEquipped
                      ? 'border-amber-300/60 bg-amber-400/[0.07]'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <TitleBadge titleId={title.id} size="sm" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                        {RARITY_META[title.rarity]?.label || title.rarity}
                      </span>
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">{title.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={isEquipped || savingKey === title.id}
                    onClick={() =>
                      updateSettings(
                        { equippedTitleId: title.id },
                        title.id,
                        `Đã đeo danh hiệu "${title.label}"!`
                      )
                    }
                    className={`w-full rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isEquipped
                        ? 'bg-amber-300/20 text-amber-200 cursor-default'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {isEquipped ? '✓ Đang đeo' : savingKey === title.id ? 'Đang lưu…' : 'Đeo danh hiệu'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2B. KHO KHUNG AVATAR (AVATAR FRAMES SHOWCASE) */}
      <section className="rounded-2xl cinema-panel p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Sparkles className="size-5 text-pink-300" />
              Kho Khung Avatar ({unlockedFrameIds.length}/{visibleFrames.length})
            </h2>
            <p className="text-xs text-white/55 mt-0.5">
              Khung avatar hiển thị đồng bộ trên Menu tài khoản, Bảng xếp hạng và Phòng Xem Chung.
            </p>
          </div>
          {equippedFrameId && (
            <button
              type="button"
              disabled={savingKey === 'unequip-frame'}
              onClick={() => updateSettings({ equippedFrameId: null }, 'unequip-frame', 'Đã tháo khung avatar')}
              className="text-xs font-semibold text-white/60 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Tháo khung
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleFrames.map((frame) => {
            const isUnlocked = unlockedFrameIds.includes(frame.id);
            const isEquipped = equippedFrameId === frame.id;
            return (
              <div
                key={frame.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                  isEquipped
                    ? 'border-pink-400/60 bg-pink-500/[0.08]'
                    : isUnlocked
                      ? 'border-white/10 bg-white/[0.03] hover:border-white/25'
                      : 'border-white/[0.06] bg-white/[0.015] opacity-70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={session.user?.name || 'U'}
                    avatarUrl={avatarUrl}
                    frameId={frame.id}
                    size="md"
                    isAdmin={isAdmin}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{frame.label}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/45 shrink-0">
                        {RARITY_META[frame.rarity]?.label || frame.rarity}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/60 leading-snug">{frame.description}</p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isUnlocked || isEquipped || savingKey === frame.id}
                  onClick={() =>
                    updateSettings(
                      { equippedFrameId: frame.id },
                      frame.id,
                      `Đã đeo khung "${frame.label}"!`
                    )
                  }
                  className={`w-full rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    isEquipped
                      ? 'bg-pink-400/20 text-pink-200 cursor-default'
                      : isUnlocked
                        ? 'bg-white/10 text-white hover:bg-white/20 cursor-pointer'
                        : 'bg-white/[0.04] text-white/40 cursor-not-allowed'
                  }`}
                >
                  {isEquipped
                    ? '✓ Đang đeo'
                    : !isUnlocked
                      ? '🔒 Chưa mở khóa'
                      : savingKey === frame.id
                        ? 'Đang lưu…'
                        : 'Đeo khung'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. THÀNH TỰU (ACHIEVEMENTS) */}
      <section className="rounded-2xl cinema-panel p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Crown className="size-5 text-amber-300" />
            Hệ Thống Thành Tựu
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  category === tab.id
                    ? 'bg-white text-black'
                    : 'bg-white/8 text-white/70 hover:bg-white/15 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredAchievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                ach.unlocked
                  ? 'border-emerald-400/35 bg-emerald-500/[0.06]'
                  : 'border-white/10 bg-white/[0.025]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {ach.unlocked ? (
                      <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="size-3.5 text-white/40 shrink-0" />
                    )}
                    <h3 className="text-sm font-bold text-white truncate">{ach.name}</h3>
                  </div>
                  <p className="text-xs text-white/60 mt-0.5">{ach.description}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                  +{ach.xp} XP
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <TitleBadge titleId={ach.titleId} size="xs" />
                <span className="font-mono text-[11px] text-white/55">
                  {ach.currentDisplay}/{ach.targetDisplay} {ach.unit}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    ach.unlocked
                      ? 'bg-emerald-400'
                      : 'bg-gradient-to-r from-white/50 to-amber-300/80'
                  }`}
                  style={{ width: `${ach.progressPct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-1">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/55">
        {icon}
        <span>{label}</span>
      </div>
      <p className="text-base sm:text-lg font-bold text-white tabular-nums">{value}</p>
      {sub && <p className="text-[10px] text-white/45">{sub}</p>}
    </div>
  );
}
