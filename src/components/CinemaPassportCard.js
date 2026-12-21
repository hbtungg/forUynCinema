'use client';

import Link from 'next/link';
import { Calendar, Copy } from 'lucide-react';
import { ThemeButton, toast } from '@/components/theme';
import { formatWatchDuration } from '@/lib/gamification';

export default function CinemaPassportCard({
  userName,
  levelInfo,
  stats,
  monthlyRecap,
}) {
  if (!monthlyRecap) return null;

  const handleCopyRecap = async () => {
    const summary = [
      `HỘ CHIẾU ĐIỆN ẢNH UYNFLIX — THÁNG ${monthlyRecap.monthLabel}`,
      `${userName} • Lv.${levelInfo?.level || 1} (${monthlyRecap.personaTitle})`,
      `Thời lượng tháng này: ${formatWatchDuration(monthlyRecap.watchSeconds)}`,
      `XP tháng này: +${(monthlyRecap.xp || 0).toLocaleString('vi-VN')} XP`,
      `Tập hoàn thành tháng này: ${monthlyRecap.completedCount || 0} tập`,
      `Chuỗi truy cập: ${stats?.currentStreak || 0} ngày (Kỷ lục ${stats?.longestStreak || 0} ngày)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      toast('Đã sao chép tóm tắt Hộ Chiếu Điện Ảnh.');
    } catch {
      toast('Không thể sao chép tự động trên trình duyệt này.');
    }
  };

  return (
    <section className="rounded-[var(--theme-radius-card)] cinema-panel overflow-hidden">
      <div className="p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--theme-text-muted)] tabular-nums">
            <Calendar className="size-3.5 opacity-75" aria-hidden="true" />
            Hộ Chiếu Điện Ảnh · Tháng {monthlyRecap.monthLabel}
          </p>
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--theme-text)]">
            {monthlyRecap.personaTitle}
          </h2>
          <p className="text-xs text-[var(--theme-text-muted)]">
            Tổng kết hoạt động xem phim của bạn trong tháng này.
          </p>
        </div>

        <ThemeButton
          size="sm"
          material="clear"
          icon={<Copy className="size-3.5" aria-hidden="true" />}
          iconPosition="start"
          onClick={handleCopyRecap}
        >
          Chia sẻ tóm tắt
        </ThemeButton>
      </div>

      {/* Unified Horizontal 3-column Stat Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--theme-border)] border-t border-[var(--theme-border)]">
        <div className="px-5 sm:px-6 py-3.5">
          <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">Giờ xem tháng này</p>
          <p className="mt-1 text-lg font-semibold text-[var(--theme-text)] tabular-nums">
            {formatWatchDuration(monthlyRecap.watchSeconds)}
          </p>
        </div>
        <div className="px-5 sm:px-6 py-3.5">
          <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">XP tháng này</p>
          <p className="mt-1 text-lg font-semibold text-[var(--theme-text)] tabular-nums">
            +{(monthlyRecap.xp || 0).toLocaleString('vi-VN')} XP
          </p>
        </div>
        <div className="px-5 sm:px-6 py-3.5">
          <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">Tập hoàn thành</p>
          <p className="mt-1 text-lg font-semibold text-[var(--theme-text)] tabular-nums">
            {(monthlyRecap.completedCount || 0).toLocaleString('vi-VN')} tập
          </p>
        </div>
      </div>

      {/* Recent Movies of the Month */}
      <div className="px-5 sm:px-6 py-4 border-t border-[var(--theme-border)] space-y-2.5">
        <p className="text-xs font-medium text-[var(--theme-text-muted)]">
          Dấu ấn phim gần đây
        </p>
        {Array.isArray(monthlyRecap.recentMovies) && monthlyRecap.recentMovies.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {monthlyRecap.recentMovies.map((mv) => (
              <Link
                key={mv.slug}
                href={`/movie/${mv.slug}`}
                className="inline-flex items-center rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[var(--theme-text)]/90 outline-none hover:bg-white/[0.09] hover:border-[var(--theme-border-strong)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] transition-colors"
              >
                <span className="max-w-[200px] truncate">{mv.name}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--theme-text-muted)]">
            Chưa có bộ phim nào được ghi nhận trong tháng này.
          </p>
        )}
      </div>
    </section>
  );
}
