'use client';

import { useMemo, useState } from 'react';
import { Frame, Lock, Sparkles } from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import { AVATAR_FRAMES, RARITY_META, TITLES } from '@/lib/gamification';

const FILTER_OPTIONS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unlocked', label: 'Đã mở khóa' },
];

export default function AccountCosmeticsTab({
  userName,
  avatarUrl,
  isAdmin,
  equippedTitleId,
  unlockedTitleIds = [],
  equippedFrameId,
  unlockedFrameIds = [],
  savingKey,
  onUpdateSettings,
}) {
  const [filter, setFilter] = useState('all');

  const visibleTitles = useMemo(() => {
    const unlockedSet = new Set(unlockedTitleIds);
    return Object.values(TITLES)
      .filter((t) => {
        if (t.limited) return unlockedSet.has(t.id);
        if (t.special === 'admin') return isAdmin || unlockedSet.has(t.id);
        if (t.special === 'weekly_king') return unlockedSet.has(t.id);
        return true;
      })
      .sort((a, b) => {
        const aUnlocked = unlockedSet.has(a.id) ? 1 : 0;
        const bUnlocked = unlockedSet.has(b.id) ? 1 : 0;
        if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
        return (RARITY_META[b.rarity]?.order || 0) - (RARITY_META[a.rarity]?.order || 0);
      });
  }, [unlockedTitleIds, isAdmin]);

  const visibleFrames = useMemo(() => {
    const unlockedSet = new Set(unlockedFrameIds);
    return Object.values(AVATAR_FRAMES)
      .filter((f) => {
        if (f.limited) return unlockedSet.has(f.id);
        if (f.special === 'admin') return isAdmin || unlockedSet.has(f.id);
        return true;
      })
      .sort((a, b) => {
        const aUnlocked = unlockedSet.has(a.id) ? 1 : 0;
        const bUnlocked = unlockedSet.has(b.id) ? 1 : 0;
        if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
        return (RARITY_META[b.rarity]?.order || 0) - (RARITY_META[a.rarity]?.order || 0);
      });
  }, [unlockedFrameIds, isAdmin]);

  const displayedTitles = useMemo(() => {
    if (filter === 'unlocked') {
      return visibleTitles.filter((t) => unlockedTitleIds.includes(t.id));
    }
    return visibleTitles;
  }, [visibleTitles, unlockedTitleIds, filter]);

  const displayedFrames = useMemo(() => {
    if (filter === 'unlocked') {
      return visibleFrames.filter((f) => unlockedFrameIds.includes(f.id));
    }
    return visibleFrames;
  }, [visibleFrames, unlockedFrameIds, filter]);

  const unlockedTitleCount = visibleTitles.filter((t) => unlockedTitleIds.includes(t.id)).length;
  const unlockedFrameCount = visibleFrames.filter((f) => unlockedFrameIds.includes(f.id)).length;

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--theme-text-muted)]">
          Danh hiệu và khung avatar hiển thị đồng bộ trên Menu tài khoản, Bảng xếp hạng và Phòng Xem Chung.
        </p>
        <div className="inline-flex items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-[var(--theme-surface-container)] p-1">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-[var(--theme-radius-control)] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                filter === opt.id
                  ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. KHO DANH HIỆU */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[var(--theme-text)]">
              <Sparkles className="size-5 text-amber-400" aria-hidden="true" />
              Kho Danh Hiệu ({unlockedTitleCount}/{visibleTitles.length})
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
              Hoàn thành các mốc thành tựu để mở khóa thêm danh hiệu hiệu ứng độc quyền.
            </p>
          </div>
          {equippedTitleId && (
            <button
              type="button"
              disabled={savingKey === 'unequip'}
              onClick={() => onUpdateSettings({ equippedTitleId: null }, 'unequip', 'Đã tháo danh hiệu')}
              className="text-xs font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] underline underline-offset-4 cursor-pointer disabled:opacity-50"
            >
              Tháo danh hiệu
            </button>
          )}
        </div>

        {displayedTitles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--theme-border)] bg-[var(--theme-surface-container)] p-5 text-center text-xs text-[var(--theme-text-muted)]">
            Bạn chưa mở khóa danh hiệu nào. Xem phim ít nhất 10 phút hoặc mở phòng Watch Party để nhận danh hiệu đầu tiên nhé!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {displayedTitles.map((title) => {
              const isUnlocked = unlockedTitleIds.includes(title.id);
              const isEquipped = equippedTitleId === title.id;
              return (
                <div
                  key={title.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    isEquipped
                      ? 'border-amber-400/65 bg-amber-400/[0.08]'
                      : isUnlocked
                        ? 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/60 hover:border-[var(--theme-border-strong)]'
                        : 'border-[var(--theme-border)]/60 bg-[var(--theme-surface-container)]/50 opacity-75'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <TitleBadge titleId={title.id} size="sm" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-muted)] shrink-0">
                        {RARITY_META[title.rarity]?.label || title.rarity}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                      {title.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!isUnlocked || isEquipped || savingKey === title.id}
                    onClick={() =>
                      onUpdateSettings(
                        { equippedTitleId: title.id },
                        title.id,
                        `Đã đeo danh hiệu "${title.label}"!`
                      )
                    }
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] py-1.5 text-xs font-semibold transition-colors ${
                      isEquipped
                        ? 'bg-amber-400/20 text-amber-500 dark:text-amber-200 cursor-default'
                        : isUnlocked
                          ? 'bg-[var(--theme-surface-hover)] text-[var(--theme-text)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)] cursor-pointer'
                          : 'bg-[var(--theme-surface-container)] text-[var(--theme-text-muted)] cursor-not-allowed'
                    }`}
                  >
                    {isEquipped ? (
                      '✓ Đang đeo'
                    ) : !isUnlocked ? (
                      <>
                        <Lock className="size-3" aria-hidden="true" />
                        Chưa mở khóa
                      </>
                    ) : savingKey === title.id ? (
                      'Đang lưu…'
                    ) : (
                      'Đeo danh hiệu'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. KHO KHUNG AVATAR */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[var(--theme-text)]">
              <Frame className="size-5 text-pink-400" aria-hidden="true" />
              Kho Khung Avatar ({unlockedFrameCount}/{visibleFrames.length})
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
              Tăng cấp hoặc đạt mốc chuỗi ngày truy cập để mở khóa khung viền nổi bật.
            </p>
          </div>
          {equippedFrameId && (
            <button
              type="button"
              disabled={savingKey === 'unequip-frame'}
              onClick={() => onUpdateSettings({ equippedFrameId: null }, 'unequip-frame', 'Đã tháo khung avatar')}
              className="text-xs font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] underline underline-offset-4 cursor-pointer disabled:opacity-50"
            >
              Tháo khung
            </button>
          )}
        </div>

        {displayedFrames.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--theme-border)] bg-[var(--theme-surface-container)] p-5 text-center text-xs text-[var(--theme-text-muted)]">
            Bạn chưa mở khóa khung avatar nào. Đạt Cấp 3 để nhận khung đầu tiên nhé!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {displayedFrames.map((frame) => {
              const isUnlocked = unlockedFrameIds.includes(frame.id);
              const isEquipped = equippedFrameId === frame.id;
              return (
                <div
                  key={frame.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    isEquipped
                      ? 'border-pink-400/65 bg-pink-500/[0.08]'
                      : isUnlocked
                        ? 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/60 hover:border-[var(--theme-border-strong)]'
                        : 'border-[var(--theme-border)]/60 bg-[var(--theme-surface-container)]/50 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      name={userName || 'U'}
                      avatarUrl={avatarUrl}
                      frameId={frame.id}
                      size="md"
                      isAdmin={isAdmin}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--theme-text)] truncate">
                          {frame.label}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-muted)] shrink-0">
                          {RARITY_META[frame.rarity]?.label || frame.rarity}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--theme-text-muted)] leading-snug">
                        {frame.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isUnlocked || isEquipped || savingKey === frame.id}
                    onClick={() =>
                      onUpdateSettings(
                        { equippedFrameId: frame.id },
                        frame.id,
                        `Đã đeo khung "${frame.label}"!`
                      )
                    }
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] py-1.5 text-xs font-semibold transition-colors ${
                      isEquipped
                        ? 'bg-pink-400/20 text-pink-500 dark:text-pink-200 cursor-default'
                        : isUnlocked
                          ? 'bg-[var(--theme-surface-hover)] text-[var(--theme-text)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)] cursor-pointer'
                          : 'bg-[var(--theme-surface-container)] text-[var(--theme-text-muted)] cursor-not-allowed'
                    }`}
                  >
                    {isEquipped ? (
                      '✓ Đang đeo'
                    ) : !isUnlocked ? (
                      <>
                        <Lock className="size-3" aria-hidden="true" />
                        Chưa mở khóa
                      </>
                    ) : savingKey === frame.id ? (
                      'Đang lưu…'
                    ) : (
                      'Đeo khung'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
