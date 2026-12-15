'use client';

import Link from 'next/link';
import { Calendar, Clock, Copy, Film, Flame, Sparkles } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import TitleBadge from '@/components/TitleBadge';
import { toast } from '@/components/theme';
import { formatWatchDuration } from '@/lib/gamification';

export default function CinemaPassportCard({
  userName,
  avatarUrl = null,
  isAdmin = false,
  equippedTitleId = null,
  equippedFrameId = null,
  levelInfo,
  stats,
  monthlyRecap,
}) {
  if (!monthlyRecap) return null;

  const handleCopyRecap = async () => {
    const summary = [
      `🎬 HỘ CHIẾU ĐIỆN ẢNH UYNFLIX — THÁNG ${monthlyRecap.monthLabel}`,
      `👤 ${userName} • Lv.${levelInfo?.level || 1} (${monthlyRecap.personaTitle})`,
      `⏱️ Thời lượng tháng này: ${formatWatchDuration(monthlyRecap.watchSeconds)}`,
      `✨ XP tháng này: +${(monthlyRecap.xp || 0).toLocaleString('vi-VN')} XP`,
      `🔥 Chuỗi truy cập: ${stats?.currentStreak || 0} ngày (Kỷ lục ${stats?.longestStreak || 0} ngày)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      toast('Đã sao chép Hộ Chiếu Điện Ảnh để khoe bạn bè! 🎬');
    } catch {
      toast('Không thể sao chép tự động trên trình duyệt này.');
    }
  };

  return (
    <section className="relative overflow-hidden rounded-[var(--theme-radius-card)] border border-fuchsia-400/35 bg-gradient-to-br from-[#1d1035] via-[#121024] to-[#0c1c2e] p-5 sm:p-7 text-white shadow-[0_16px_44px_rgba(0,0,0,0.45)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-fuchsia-500/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-12 size-56 rounded-full bg-cyan-400/15 blur-3xl"
      />

      <div className="relative space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-fuchsia-300">
              <Calendar className="size-3.5" aria-hidden="true" />
              Hộ Chiếu Điện Ảnh • Tháng {monthlyRecap.monthLabel}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              {monthlyRecap.personaTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCopyRecap}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <Copy className="size-3.5" aria-hidden="true" />
            <span>Chia sẻ tóm tắt</span>
          </button>
        </div>

        {/* Identity Strip */}
        <div className="flex items-center gap-3.5 rounded-xl border border-white/12 bg-black/25 p-3.5">
          <UserAvatar
            name={userName}
            avatarUrl={avatarUrl}
            frameId={equippedFrameId}
            size="lg"
            isAdmin={isAdmin}
          />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-white truncate">{userName}</span>
              {equippedTitleId && <TitleBadge titleId={equippedTitleId} size="xs" />}
            </div>
            <p className="text-xs text-white/65">
              Cấp {levelInfo?.level || 1} • {levelInfo?.rankName || 'Thành viên'}
            </p>
          </div>
        </div>

        {/* 4 Monthly Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
            <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-cyan-200/80">
              <Clock className="size-3" /> Giờ tháng này
            </p>
            <p className="mt-1 text-base font-extrabold text-white">
              {formatWatchDuration(monthlyRecap.watchSeconds)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
            <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-amber-200/80">
              <Sparkles className="size-3" /> XP tháng này
            </p>
            <p className="mt-1 text-base font-extrabold text-amber-300 font-mono">
              +{(monthlyRecap.xp || 0).toLocaleString('vi-VN')}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
            <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-fuchsia-200/80">
              <Film className="size-3" /> Tập hoàn thành
            </p>
            <p className="mt-1 text-base font-extrabold text-white">
              {monthlyRecap.completedCount || 0} tập
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
            <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-orange-200/80">
              <Flame className="size-3" /> Kỷ lục chuỗi
            </p>
            <p className="mt-1 text-base font-extrabold text-white">
              {stats?.longestStreak || 0} ngày
            </p>
          </div>
        </div>

        {/* Recent Movies of the Month */}
        {Array.isArray(monthlyRecap.recentMovies) && monthlyRecap.recentMovies.length > 0 && (
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
              Dấu ấn phim gần đây
            </p>
            <div className="flex flex-wrap gap-2">
              {monthlyRecap.recentMovies.map((mv) => (
                <Link
                  key={mv.slug}
                  href={`/movie/${mv.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-medium text-white/90 hover:bg-white/15 transition-colors"
                >
                  <span>🎬</span>
                  <span className="max-w-[180px] truncate">{mv.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
