'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, Film, Flame, Loader2, Play, Trophy, X } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import TitleBadge from '@/components/TitleBadge';
import UserDisplayName from '@/components/UserDisplayName';
import { formatWatchDuration } from '@/lib/gamification';

export default function UserProfileModal({ target, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    setProfile(null);

    const params = new URLSearchParams();
    if (target.id) params.set('id', target.id);
    if (target.name) params.set('name', target.name);

    fetch(`/api/users/public-profile?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.profile) {
          throw new Error(data?.error || 'Không tìm thấy hồ sơ');
        }
        return data.profile;
      })
      .then((p) => {
        if (active) setProfile(p);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Không thể tải hồ sơ');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [target, onClose]);

  if (!target) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Hồ sơ ${target.name || 'thành viên'}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 animate-in fade-in duration-150"
    >
      <div className="cinema-panel relative w-full max-w-md overflow-hidden rounded-[var(--theme-radius-card)] p-5 sm:p-6 text-white shadow-2xl">
        <button
          type="button"
          aria-label="Đóng hồ sơ"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 inline-flex size-8 items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white cursor-pointer"
        >
          <X className="size-4" />
        </button>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-xs text-white/60">
            <Loader2 className="size-6 animate-spin text-amber-300" />
            <span>Đang tải hồ sơ thành viên…</span>
          </div>
        ) : error ? (
          <div className="py-10 text-center text-xs text-rose-300">{error}</div>
        ) : profile ? (
          <div className="space-y-5">
            {/* Avatar + Name + Title */}
            <div className="flex flex-col items-center text-center gap-2.5 pt-2">
              <div className="relative">
                <UserAvatar
                  name={profile.name}
                  avatarUrl={profile.avatarUrl || null}
                  frameId={profile.equippedFrameId}
                  size="xl"
                  isAdmin={profile.isAdmin}
                />
                <span className="absolute -bottom-1 -right-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-black shadow">
                  Lv.{profile.levelInfo?.level || 1}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold text-white">
                  <UserDisplayName
                    name={profile.name}
                    colorId={profile.equippedNameColorId || null}
                  />
                </h3>
                {profile.equippedTitleId && (
                  <div className="flex justify-center">
                    <TitleBadge titleId={profile.equippedTitleId} size="sm" />
                  </div>
                )}
                <p className="text-xs text-white/55">
                  {profile.levelInfo?.rankName || 'Thành viên'} •{' '}
                  {(profile.levelInfo?.xp || 0).toLocaleString('vi-VN')} XP
                </p>
              </div>
            </div>

            {/* XP Bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300"
                style={{ width: `${Math.max(5, profile.levelInfo?.progressPct || 0)}%` }}
              />
            </div>

            {/* 4 Mini Stats */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                  <Clock className="size-3.5 text-cyan-300" />
                  Giờ cày phim
                </div>
                <p className="mt-1 text-sm font-bold text-white">
                  {formatWatchDuration(profile.stats?.totalWatchSeconds || 0)}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                  <Flame className="size-3.5 text-orange-400" />
                  Chuỗi ngày
                </div>
                <p className="mt-1 text-sm font-bold text-white">
                  {profile.stats?.currentStreak || 0} ngày
                  <span className="ml-1 text-[10px] font-normal text-white/50">
                    (Max {profile.stats?.longestStreak || 0})
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                  <Film className="size-3.5 text-fuchsia-300" />
                  Phim hoàn thành
                </div>
                <p className="mt-1 text-sm font-bold text-white">
                  {profile.stats?.completedMoviesCount || 0} bộ
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                  <Trophy className="size-3.5 text-amber-300" />
                  Thành tựu
                </div>
                <p className="mt-1 text-sm font-bold text-white">
                  {profile.stats?.unlockedCount || 0}/{profile.stats?.totalAchievements || 0}
                </p>
              </div>
            </div>

            {/* Recent Movie */}
            {profile.recentMovie && (
              <Link
                href={`/movie/${profile.recentMovie.slug}`}
                onClick={onClose}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 hover:bg-white/[0.09] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-white/50">Đang xem gần đây</p>
                  <p className="text-xs font-semibold text-white truncate">{profile.recentMovie.name}</p>
                </div>
                <Play className="size-4 shrink-0 text-amber-300" />
              </Link>
            )}

            {/* User Wall / 360° Blog link */}
            <Link
              href={`/blog/${encodeURIComponent(profile.name || profile.id)}`}
              onClick={onClose}
              className="flex items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 transition-colors"
            >
              <BookOpen className="size-3.5" aria-hidden="true" />
              Ghé thăm Blog 360° của {profile.name}
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
