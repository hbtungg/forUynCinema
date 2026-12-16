'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Crown, Lock } from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';

const CATEGORY_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'watch', label: 'Cày phim' },
  { id: 'habit', label: 'Thói quen' },
  { id: 'party', label: 'Watch Party' },
];

export default function AccountAchievementsTab({ achievements = [] }) {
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
          <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[var(--theme-text)]">
            <Crown className="size-5 text-amber-400" aria-hidden="true" />
            Hệ Thống Thành Tựu
          </h2>
          <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
            Đã hoàn thành {unlockedCount}/{totalCount} mốc ({overallPct}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-[var(--theme-radius-control)] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                category === tab.id
                  ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
                  : 'bg-[var(--theme-surface-elevated)] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overall progress strip */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 transition-all duration-500"
          style={{ width: `${Math.max(overallPct > 0 ? 4 : 0, overallPct)}%` }}
        />
      </div>

      {filteredAchievements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--theme-border)] bg-[var(--theme-surface-container)] p-6 text-center text-xs text-[var(--theme-text-muted)]">
          Chưa có thành tựu nào trong nhóm này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3.5">
          {filteredAchievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                ach.unlocked
                  ? 'border-emerald-500/40 bg-emerald-500/[0.07]'
                  : 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/45'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {ach.unlocked ? (
                      <CheckCircle2 className="size-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="size-3.5 text-[var(--theme-text-muted)] shrink-0" aria-hidden="true" />
                    )}
                    <h3 className="text-sm font-bold text-[var(--theme-text)] truncate">{ach.name}</h3>
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">{ach.description}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface-container)] px-2 py-0.5 font-mono text-[11px] font-bold text-amber-500 dark:text-amber-300">
                  +{ach.xp} XP
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <TitleBadge titleId={ach.titleId} size="xs" />
                <span className="font-mono text-[11px] text-[var(--theme-text-muted)]">
                  {ach.currentDisplay}/{ach.targetDisplay} {ach.unit}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    ach.unlocked
                      ? 'bg-emerald-400'
                      : 'bg-gradient-to-r from-cyan-400/75 to-amber-300/90'
                  }`}
                  style={{ width: `${ach.progressPct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
