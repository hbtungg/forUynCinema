'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';
import { ThemeTabs } from '@/components/theme';

const CATEGORY_TABS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'watch', label: 'Cày phim' },
  { value: 'habit', label: 'Thói quen' },
  { value: 'party', label: 'Watch Party' },
];

function formatUnlockDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN');
}

export default function AccountAchievementsTab({
  achievements = [],
  equippedTitleId = null,
  savingKey = '',
  onEquipTitle,
}) {
  const [category, setCategory] = useState('all');

  const totalCount = achievements.length;
  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements]
  );
  const overallPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const filteredAchievements = useMemo(() => {
    const list =
      category === 'all'
        ? achievements
        : achievements.filter((a) => a.category === category);
    return [...list].sort((a, b) => {
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      return (b.progressPct || 0) - (a.progressPct || 0);
    });
  }, [achievements, category]);

  return (
    <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[var(--theme-text)]">
            Thành tựu
          </h2>
          <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 tabular-nums">
            Đã hoàn thành {unlockedCount}/{totalCount} mốc ({overallPct}%)
          </p>
        </div>

        <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:overflow-visible">
          <ThemeTabs
            aria-label="Lọc nhóm thành tựu"
            options={CATEGORY_TABS}
            value={category}
            onValueChange={setCategory}
            size="sm"
          />
        </div>
      </div>

      {/* Slim monochrome overall progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]/45">
        <div
          className="h-full rounded-full bg-[var(--theme-progress-fill)] transition-all duration-500"
          style={{ width: `${Math.max(overallPct > 0 ? 3 : 0, overallPct)}%` }}
        />
      </div>

      {filteredAchievements.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--theme-text-muted)]">
          Chưa có thành tựu nào trong nhóm này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredAchievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                ach.unlocked
                  ? 'border-[var(--theme-border-strong)] bg-white/[0.04]'
                  : 'border-[var(--theme-border)] bg-white/[0.015]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {ach.unlocked ? (
                      <CheckCircle2 className="size-4 text-emerald-400/90 shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="size-3.5 text-[var(--theme-text-muted)]/75 shrink-0" aria-hidden="true" />
                    )}
                    <h3 className="text-sm font-semibold text-[var(--theme-text)] truncate">{ach.name}</h3>
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1 leading-relaxed">{ach.description}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--theme-border)] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-[var(--theme-text)]/85 tabular-nums">
                  +{ach.xp} XP
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <TitleBadge titleId={ach.titleId} size="xs" />
                <span className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                  {ach.currentDisplay}/{ach.targetDisplay} {ach.unit}
                </span>
              </div>

              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]/45">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    ach.unlocked ? 'bg-emerald-400/80' : 'bg-[var(--theme-progress-fill)]/70'
                  }`}
                  style={{ width: `${ach.progressPct}%` }}
                />
              </div>

              {ach.unlocked && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--theme-border)]">
                  <span className="text-[11px] text-[var(--theme-text-muted)] tabular-nums">
                    {ach.unlockedAt ? `Đạt ngày ${formatUnlockDate(ach.unlockedAt)}` : 'Đã mở khóa'}
                  </span>
                  {ach.titleId && onEquipTitle && (
                    <button
                      type="button"
                      disabled={
                        equippedTitleId === ach.titleId ||
                        savingKey === `ach-title:${ach.titleId}`
                      }
                      onClick={() =>
                        onEquipTitle(ach.titleId, ach.title?.label || ach.name)
                      }
                      className={`min-h-[32px] rounded-[var(--theme-radius-control)] px-3 py-1 text-xs font-medium transition-colors ${
                        equippedTitleId === ach.titleId
                          ? 'bg-white/[0.08] text-[var(--theme-text-muted)] cursor-default'
                          : 'border border-[var(--theme-border)] bg-white/[0.05] text-[var(--theme-text)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)] cursor-pointer disabled:opacity-50'
                      }`}
                    >
                      {equippedTitleId === ach.titleId
                        ? 'Đang đeo'
                        : savingKey === `ach-title:${ach.titleId}`
                          ? 'Đang lưu…'
                          : 'Đeo danh hiệu'}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
