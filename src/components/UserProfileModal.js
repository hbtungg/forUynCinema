'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  CalendarDays,
  Clock,
  Film,
  Flame,
  Loader2,
  Play,
  Quote,
  Trophy,
  X,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import TitleBadge from '@/components/TitleBadge';
import UserDisplayName from '@/components/UserDisplayName';
import ProfileCardFrameOverlay from '@/components/ProfileCardFrameOverlay';
import { formatWatchDuration, getProfileCardThemeById } from '@/lib/gamification';

function formatJoinedDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN');
}

export default function UserProfileModal({ target, onClose }) {
  const targetKey = target ? `${target.id || ''}|${target.name || ''}` : '';
  const [fetchState, setFetchState] = useState({ key: '', profile: null, error: '' });

  useEffect(() => {
    if (!target || !targetKey) return undefined;
    const controller = new AbortController();

    const params = new URLSearchParams();
    if (target.id) params.set('id', target.id);
    if (target.name) params.set('name', target.name);

    fetch(`/api/users/public-profile?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.profile) {
          throw new Error(data?.error || 'Không tìm thấy hồ sơ');
        }
        return data.profile;
      })
      .then((p) => {
        if (!controller.signal.aborted) {
          setFetchState({ key: targetKey, profile: p, error: '' });
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setFetchState({ key: targetKey, profile: null, error: err?.message || 'Không thể tải hồ sơ' });
      });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      controller.abort();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [target, targetKey, onClose]);

  if (!target) return null;

  const loading = fetchState.key !== targetKey;
  const profile = loading ? null : fetchState.profile;
  const error = loading ? '' : fetchState.error;

  const cardTheme = getProfileCardThemeById(profile?.equippedCardThemeId);
  const joinedLabel = formatJoinedDate(profile?.joinedAt);
  const showcaseTitleIds = Array.isArray(profile?.showcaseTitleIds) ? profile.showcaseTitleIds : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Hồ sơ ${target.name || 'thành viên'}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="glass-backdrop-motion fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="glass-dialog-motion relative w-full max-w-md">
        <ProfileCardFrameOverlay cardThemeId={cardTheme.id} />
        <div
          className={`relative w-full overflow-hidden rounded-[var(--theme-radius-dialog)] border text-white transition-all ${cardTheme.cardClass}`}
        >
        {/* Ambient corner glows */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-12 -top-12 size-44 rounded-full blur-3xl ${cardTheme.glowPrimary}`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-16 -left-12 size-44 rounded-full blur-3xl ${cardTheme.glowSecondary}`}
        />

        {/* Close button */}
        <button
          type="button"
          aria-label="Đóng hồ sơ"
          onClick={onClose}
          className="glass-btn-surface absolute right-3.5 top-3.5 z-30 inline-flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/85 outline-none hover:bg-black/70 hover:text-white focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] transition cursor-pointer"
        >
          <X className="size-4" />
        </button>

        {loading ? (
          <div className="relative z-10 flex flex-col items-center justify-center gap-2 py-16 text-xs text-white/65">
            <Loader2 className="size-6 animate-spin text-amber-300" />
            <span>Đang tải hồ sơ thành viên…</span>
          </div>
        ) : error ? (
          <div className="relative z-10 py-14 px-6 text-center text-xs text-rose-300">{error}</div>
        ) : profile ? (
          <div className="relative z-10">
            {/* PERSONALIZED CARD BANNER */}
            <div className={`relative h-24 w-full overflow-hidden ${cardTheme.bannerClass}`}>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(255,255,255,0.22),transparent_55%),radial-gradient(circle_at_85%_75%,rgba(0,0,0,0.35),transparent_55%)]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/55 to-transparent"
              />
              {joinedLabel && (
                <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 px-2.5 py-0.5 text-[10px] font-semibold text-white/85 backdrop-blur-md">
                  <CalendarDays className="size-3" aria-hidden="true" />
                  Tham gia {joinedLabel}
                </span>
              )}
            </div>

            {/* BODY */}
            <div className="px-5 pb-5 sm:px-6 sm:pb-6 space-y-4">
              {/* Overlapping Avatar + Name + Title */}
              <div className="flex flex-col items-center text-center -mt-11 gap-2">
                <div className={`relative rounded-full p-1 bg-[#101018] ring-2 ${cardTheme.ringClass} shadow-xl`}>
                  <UserAvatar
                    name={profile.name}
                    avatarUrl={profile.avatarUrl || null}
                    frameId={profile.equippedFrameId}
                    size="xl"
                    isAdmin={profile.isAdmin}
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 z-30 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-black shadow">
                    Lv.{profile.levelInfo?.level || 1}
                  </span>
                </div>

                <div className="space-y-1.5 max-w-full">
                  <h3 className="text-lg sm:text-xl font-extrabold text-white truncate">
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
                  <p className="text-xs text-white/60">
                    <span className={`font-semibold ${cardTheme.accentTextClass}`}>
                      {profile.levelInfo?.rankName || 'Thành viên'}
                    </span>{' '}
                    • {(profile.levelInfo?.xp || 0).toLocaleString('vi-VN')} XP
                  </p>
                </div>
              </div>

              {/* Bio / Personal Quote */}
              {profile.profileBio && (
                <div className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs text-white/85 ${cardTheme.statClass}`}>
                  <Quote className={`size-3.5 mt-0.5 shrink-0 opacity-75 ${cardTheme.accentTextClass}`} aria-hidden="true" />
                  <p className="leading-relaxed break-words">{profile.profileBio}</p>
                </div>
              )}

              {/* XP Bar */}
              {!profile.levelInfo?.hidden && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-white/75">
                    <span>Tiến độ Cấp {profile.levelInfo?.level || 1}</span>
                    <span>{profile.levelInfo?.progressPct || 0}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-500"
                      style={{ width: `${Math.max(5, profile.levelInfo?.progressPct || 0)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* 4 Mini Stats */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className={`rounded-xl border p-3 ${cardTheme.statClass}`}>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/75">
                    <Clock className="size-3.5 text-cyan-300" />
                    Giờ cày phim
                  </div>
                  <p className="mt-1 text-sm font-bold text-white tabular-nums">
                    {profile.stats?.hidden
                      ? 'Đã ẩn'
                      : formatWatchDuration(profile.stats?.totalWatchSeconds || 0)}
                  </p>
                </div>
                <div className={`rounded-xl border p-3 ${cardTheme.statClass}`}>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/75">
                    <Flame className="size-3.5 text-orange-400" />
                    Chuỗi ngày
                  </div>
                  <p className="mt-1 text-sm font-bold text-white tabular-nums">
                    {profile.stats?.hidden ? (
                      'Đã ẩn'
                    ) : (
                      <>
                        {profile.stats?.currentStreak || 0} ngày
                        <span className="ml-1 text-[10px] font-normal text-white/70">
                          (Max {profile.stats?.longestStreak || 0})
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <div className={`rounded-xl border p-3 ${cardTheme.statClass}`}>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/75">
                    <Film className="size-3.5 text-fuchsia-300" />
                    Phim hoàn thành
                  </div>
                  <p className="mt-1 text-sm font-bold text-white tabular-nums">
                    {profile.stats?.hidden ? 'Đã ẩn' : `${profile.stats?.completedMoviesCount || 0} bộ`}
                  </p>
                </div>
                <div className={`rounded-xl border p-3 ${cardTheme.statClass}`}>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/75">
                    <Trophy className="size-3.5 text-amber-300" />
                    Thành tựu
                  </div>
                  <p className="mt-1 text-sm font-bold text-white tabular-nums">
                    {profile.stats?.hidden
                      ? 'Đã ẩn'
                      : `${profile.stats?.unlockedCount || 0}/${profile.stats?.totalAchievements || 0}`}
                  </p>
                </div>
              </div>

              {/* Showcase Badges */}
              {showcaseTitleIds.length > 0 && (
                <div className={`rounded-xl border p-3 space-y-2 ${cardTheme.statClass}`}>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/75">
                    <Award className={`size-3.5 ${cardTheme.accentTextClass}`} aria-hidden="true" />
                    Tủ danh hiệu nổi bật
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {showcaseTitleIds.map((tid) => (
                      <TitleBadge key={tid} titleId={tid} size="xs" />
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Movie with Poster Thumb */}
              {profile.recentMovie && (
                <Link
                  href={`/movie/${profile.recentMovie.slug}`}
                  onClick={onClose}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 hover:bg-white/[0.09] transition-colors ${cardTheme.statClass}`}
                >
                  {profile.recentMovie.thumbUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={profile.recentMovie.thumbUrl}
                      alt={profile.recentMovie.name}
                      className="h-11 w-8 shrink-0 rounded-md object-cover border border-white/15"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-white/70">
                      Đang xem gần đây
                      {profile.recentMovie.episode ? ` • ${profile.recentMovie.episode}` : ''}
                    </p>
                    <p className="text-xs font-semibold text-white truncate">{profile.recentMovie.name}</p>
                  </div>
                  <Play className={`size-4 shrink-0 ${cardTheme.accentTextClass}`} />
                </Link>
              )}

              {/* User Wall / 360° Blog link */}
              <Link
                href={`/blog/${encodeURIComponent(profile.name || profile.id)}`}
                onClick={onClose}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${cardTheme.ctaClass}`}
              >
                <BookOpen className="size-3.5" aria-hidden="true" />
                Ghé thăm Blog 360° của {profile.name}
              </Link>
            </div>
          </div>
        ) : null}
        </div>
      </div>
    </div>
  );
}
