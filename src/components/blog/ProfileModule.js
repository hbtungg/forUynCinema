'use client';

import { Clock, Film, Flame, Trophy } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import TitleBadge from '@/components/TitleBadge';
import UserDisplayName from '@/components/UserDisplayName';
import { formatWatchDuration } from '@/lib/gamification';

/**
 * Public Profile Sidebar Card for /blog/[username].
 * Mirrors /account's left sticky profile column (framed avatar, level, title badge,
 * XP bar, 4 stats + blog bio/motto/hobbies) while hiding owner-only account controls.
 */
export default function ProfileModule({ owner, blog }) {
  const displayName = owner?.name || 'Thành viên';
  const levelInfo = owner?.levelInfo || {
    level: 1,
    xp: 0,
    rankName: 'Khán Giả Mới',
    progressPct: 0,
    xpNeededForNext: 60,
  };
  const stats = owner?.stats || {
    totalWatchSeconds: 0,
    completedMoviesCount: 0,
    currentStreak: 0,
    longestStreak: 0,
    unlockedCount: 0,
    totalAchievements: 15,
  };
  const joinedYear = owner?.joinedAt ? new Date(owner.joinedAt).getFullYear() : null;

  return (
    <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 xl:flex-col xl:items-center xl:text-center">
        <div className="relative shrink-0 self-start sm:self-center">
          <UserAvatar
            name={displayName}
            avatarUrl={owner?.avatarUrl || null}
            frameId={owner?.equippedFrameId || null}
            size="xl"
            isAdmin={owner?.isAdmin}
          />
          <span className="absolute -bottom-1 -right-1 z-30 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-black shadow">
            Lv.{levelInfo.level}
          </span>
        </div>

        <div className="min-w-0 space-y-1 xl:w-full">
          <div className="flex flex-wrap items-center gap-2 xl:justify-center">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--theme-text)] min-w-0 max-w-full">
              <UserDisplayName
                name={displayName}
                colorId={owner?.equippedNameColorId || null}
                className="truncate"
              />
            </h2>
            {owner?.equippedTitleId && <TitleBadge titleId={owner.equippedTitleId} size="sm" />}
          </div>
          <p className="text-xs text-[var(--theme-text-muted)]">
            {levelInfo.rankName}
            {joinedYear ? ` • Gia nhập ${joinedYear}` : ''}
          </p>
        </div>
      </div>

      {/* XP Progress Bar */}
      <div className="rounded-xl bg-[var(--theme-surface-elevated)]/55 border border-[var(--theme-border)] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
          <span className="font-semibold text-[var(--theme-text)]">
            Cấp {levelInfo.level} — <span className="text-amber-500 dark:text-amber-300">{levelInfo.rankName}</span>
          </span>
          <span className="font-mono text-[11px] text-[var(--theme-text-muted)]">
            {(levelInfo.xp || 0).toLocaleString('vi-VN')} XP
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-500"
            style={{ width: `${Math.max(4, levelInfo.progressPct || 0)}%` }}
          />
        </div>
      </div>

      {/* 4 Gamification Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2.5">
        <MiniStat
          icon={<Clock className="size-4 text-cyan-400" />}
          label="Tổng thời lượng"
          value={formatWatchDuration(stats.totalWatchSeconds)}
        />
        <MiniStat
          icon={<Film className="size-4 text-fuchsia-400" />}
          label="Phim hoàn thành"
          value={`${stats.completedMoviesCount} bộ`}
        />
        <MiniStat
          icon={<Flame className="size-4 text-orange-400" />}
          label="Chuỗi ngày"
          value={`${stats.currentStreak} ngày`}
          sub={`Kỷ lục: ${stats.longestStreak} ngày`}
        />
        <MiniStat
          icon={<Trophy className="size-4 text-amber-400" />}
          label="Thành tựu"
          value={`${stats.unlockedCount}/${stats.totalAchievements}`}
        />
      </div>

      {/* Optional Blog Bio / Motto / Hobbies */}
      {(blog?.bio || blog?.motto || blog?.hobbies) && (
        <div className="border-t border-[var(--theme-border)] pt-4 space-y-2.5 text-xs">
          {blog.bio && (
            <p className="text-[var(--theme-text)] leading-relaxed whitespace-pre-line break-words">
              {blog.bio}
            </p>
          )}
          {blog.motto && (
            <div className="rounded-lg bg-[var(--theme-surface-elevated)]/40 border border-[var(--theme-border)] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-muted)]">
                Châm ngôn
              </p>
              <p className="mt-0.5 italic text-[var(--theme-text)] break-words">&ldquo;{blog.motto}&rdquo;</p>
            </div>
          )}
          {blog.hobbies && (
            <div className="rounded-lg bg-[var(--theme-surface-elevated)]/40 border border-[var(--theme-border)] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-muted)]">
                Sở thích
              </p>
              <p className="mt-0.5 text-[var(--theme-text)] break-words">{blog.hobbies}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function MiniStat({ icon, label, value, sub }) {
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
