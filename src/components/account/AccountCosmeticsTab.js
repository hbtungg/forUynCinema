'use client';

import { useEffect, useMemo, useState } from 'react';
import { Eye, Frame, LayoutTemplate, Lock, Palette, Quote, RotateCcw, Sparkles } from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import UserDisplayName from '@/components/UserDisplayName';
import ProfileCardFrameOverlay from '@/components/ProfileCardFrameOverlay';
import {
  AVATAR_FRAMES,
  NAME_COLORS,
  NAME_COLOR_GROUPS,
  PROFILE_CARD_THEMES,
  RARITY_META,
  TITLES,
  getAvatarFrameById,
  getNameColorById,
  getProfileCardThemeById,
  getTitleById,
} from '@/lib/gamification';

const FILTER_OPTIONS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unlocked', label: 'Đã mở khóa' },
];

export default function AccountCosmeticsTab({
  userName,
  avatarUrl,
  isAdmin,
  level = 1,
  equippedTitleId,
  unlockedTitleIds = [],
  equippedFrameId,
  unlockedFrameIds = [],
  equippedNameColorId = null,
  unlockedNameColorIds = [],
  equippedCardThemeId = null,
  unlockedCardThemeIds = [],
  profileBio = '',
  savingKey,
  onUpdateSettings,
  onPreviewChange,
}) {
  const [filter, setFilter] = useState('all');
  const [previewColorId, setPreviewColorId] = useState(undefined);
  const [previewTitleId, setPreviewTitleId] = useState(undefined);
  const [previewFrameId, setPreviewFrameId] = useState(undefined);
  const [previewCardThemeId, setPreviewCardThemeId] = useState(undefined);
  const [draftBio, setDraftBio] = useState(null);
  const displayName = userName || 'Thành viên';
  const activePreviewColorId = previewColorId !== undefined ? previewColorId : equippedNameColorId;
  const activePreviewTitleId = previewTitleId !== undefined ? previewTitleId : equippedTitleId;
  const activePreviewFrameId = previewFrameId !== undefined ? previewFrameId : equippedFrameId;
  const activePreviewCardThemeId =
    previewCardThemeId !== undefined ? previewCardThemeId : equippedCardThemeId;
  const activePreviewColor = getNameColorById(activePreviewColorId);
  const activePreviewFrame = getAvatarFrameById(activePreviewFrameId);
  const activePreviewTitle = getTitleById(activePreviewTitleId);
  const activePreviewCardTheme = getProfileCardThemeById(activePreviewCardThemeId);
  const isPreviewingDifferentColor =
    previewColorId !== undefined && previewColorId !== equippedNameColorId;
  const isPreviewingDifferentTitle =
    previewTitleId !== undefined && previewTitleId !== equippedTitleId;
  const isPreviewingDifferentFrame =
    previewFrameId !== undefined && previewFrameId !== equippedFrameId;
  const isPreviewingDifferentCardTheme =
    previewCardThemeId !== undefined && previewCardThemeId !== equippedCardThemeId;
  const isPreviewingAnything =
    isPreviewingDifferentColor ||
    isPreviewingDifferentTitle ||
    isPreviewingDifferentFrame ||
    isPreviewingDifferentCardTheme;

  const currentBioText = draftBio !== null ? draftBio : profileBio;
  const trimmedBio = currentBioText.replace(/\s+/g, ' ').trim();
  const bioChanged = trimmedBio !== (profileBio || '').trim();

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

  const visibleCardThemes = useMemo(() => {
    const unlockedSet = new Set(unlockedCardThemeIds);
    return Object.values(PROFILE_CARD_THEMES)
      .filter((t) => {
        if (t.special === 'admin') return isAdmin || unlockedSet.has(t.id);
        return true;
      })
      .sort((a, b) => {
        const aUnlocked = unlockedSet.has(a.id) ? 1 : 0;
        const bUnlocked = unlockedSet.has(b.id) ? 1 : 0;
        if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
        return (RARITY_META[b.rarity]?.order || 0) - (RARITY_META[a.rarity]?.order || 0);
      });
  }, [unlockedCardThemeIds, isAdmin]);

  const displayedCardThemes = useMemo(() => {
    if (filter === 'unlocked') {
      return visibleCardThemes.filter((t) => unlockedCardThemeIds.includes(t.id));
    }
    return visibleCardThemes;
  }, [visibleCardThemes, unlockedCardThemeIds, filter]);

  const unlockedCardThemeCount = visibleCardThemes.filter((t) => unlockedCardThemeIds.includes(t.id)).length;

  const unlockedTitleCount = visibleTitles.filter((t) => unlockedTitleIds.includes(t.id)).length;
  const unlockedFrameCount = visibleFrames.filter((f) => unlockedFrameIds.includes(f.id)).length;
  const allNameColors = useMemo(() => Object.values(NAME_COLORS), []);
  const unlockedNameColorSet = useMemo(() => new Set(unlockedNameColorIds), [unlockedNameColorIds]);
  const unlockedNameColorCount = useMemo(
    () => allNameColors.filter((c) => unlockedNameColorSet.has(c.id)).length,
    [allNameColors, unlockedNameColorSet]
  );

  const groupedNameColors = useMemo(() => {
    return NAME_COLOR_GROUPS.map((group) => {
      const items = allNameColors.filter((c) => {
        if (c.group !== group.id) return false;
        if (filter === 'unlocked') return unlockedNameColorSet.has(c.id);
        return true;
      });
      return { ...group, items };
    });
  }, [allNameColors, filter, unlockedNameColorSet]);

  const handleEquipNameColor = (colorId, label) => {
    setPreviewColorId(undefined);
    onUpdateSettings(
      { equippedNameColorId: colorId },
      colorId ? `color:${colorId}` : 'unequip-color',
      colorId ? `Đã trang bị màu tên "${label}"!` : 'Đã đưa màu tên về mặc định'
    );
  };

  const handleEquipTitle = (titleId, label) => {
    setPreviewTitleId(undefined);
    onUpdateSettings(
      { equippedTitleId: titleId },
      titleId || 'unequip',
      titleId ? `Đã đeo danh hiệu "${label}"!` : 'Đã tháo danh hiệu'
    );
  };

  const handleEquipFrame = (frameId, label) => {
    setPreviewFrameId(undefined);
    onUpdateSettings(
      { equippedFrameId: frameId },
      frameId || 'unequip-frame',
      frameId ? `Đã đeo khung "${label}"!` : 'Đã tháo khung avatar'
    );
  };

  const handleEquipCardTheme = (cardThemeId, label) => {
    setPreviewCardThemeId(undefined);
    onUpdateSettings(
      { equippedCardThemeId: cardThemeId },
      cardThemeId ? `card:${cardThemeId}` : 'unequip-card',
      cardThemeId ? `Đã trang bị khung thẻ "${label}"!` : 'Đã đưa khung thẻ về mặc định'
    );
  };

  const handleSaveBio = (event) => {
    event.preventDefault();
    if (!bioChanged || savingKey === 'bio') return;
    setDraftBio(null);
    onUpdateSettings(
      { profileBio: trimmedBio },
      'bio',
      trimmedBio ? 'Đã cập nhật giới thiệu trên thẻ hồ sơ!' : 'Đã xóa giới thiệu cá nhân'
    );
  };

  const canApplyPreview =
    isPreviewingAnything &&
    (!isPreviewingDifferentColor || !activePreviewColorId || unlockedNameColorSet.has(activePreviewColorId)) &&
    (!isPreviewingDifferentTitle || !activePreviewTitleId || unlockedTitleIds.includes(activePreviewTitleId)) &&
    (!isPreviewingDifferentFrame || !activePreviewFrameId || unlockedFrameIds.includes(activePreviewFrameId)) &&
    (!isPreviewingDifferentCardTheme ||
      !activePreviewCardThemeId ||
      unlockedCardThemeIds.includes(activePreviewCardThemeId));

  const handleApplyPreview = () => {
    const payload = {};
    if (isPreviewingDifferentColor) payload.equippedNameColorId = activePreviewColorId || null;
    if (isPreviewingDifferentTitle) payload.equippedTitleId = activePreviewTitleId || null;
    if (isPreviewingDifferentFrame) payload.equippedFrameId = activePreviewFrameId || null;
    if (isPreviewingDifferentCardTheme) payload.equippedCardThemeId = activePreviewCardThemeId || null;
    if (Object.keys(payload).length === 0) return;
    setPreviewColorId(undefined);
    setPreviewTitleId(undefined);
    setPreviewFrameId(undefined);
    setPreviewCardThemeId(undefined);
    onUpdateSettings(payload, 'apply-preview', 'Đã áp dụng trang bị đang xem thử!');
  };

  const handleResetPreview = () => {
    setPreviewColorId(undefined);
    setPreviewTitleId(undefined);
    setPreviewFrameId(undefined);
    setPreviewCardThemeId(undefined);
  };

  useEffect(() => {
    onPreviewChange?.({
      nameColorId: previewColorId,
      titleId: previewTitleId,
      frameId: previewFrameId,
      cardThemeId: previewCardThemeId,
    });
  }, [previewColorId, previewTitleId, previewFrameId, previewCardThemeId, onPreviewChange]);

  useEffect(() => {
    return () => {
      onPreviewChange?.(null);
    };
  }, [onPreviewChange]);

  return (
    <div className="space-y-6">
      {/* COMBINED LIVE PREVIEW CARD (Mirrors the Leaderboard / Community Profile Popup) */}
      <div className="relative">
        <ProfileCardFrameOverlay cardThemeId={activePreviewCardTheme.id} />
        <section
          className={`relative overflow-hidden rounded-[var(--theme-radius-card)] border text-white transition-all ${activePreviewCardTheme.cardClass}`}
        >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-14 -top-14 size-44 rounded-full blur-3xl ${activePreviewCardTheme.glowPrimary}`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-16 -left-10 size-44 rounded-full blur-3xl ${activePreviewCardTheme.glowSecondary}`}
        />
        {/* Live Banner Strip */}
        <div className={`relative h-14 sm:h-16 w-full overflow-hidden ${activePreviewCardTheme.bannerClass}`}>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(255,255,255,0.22),transparent_55%),radial-gradient(circle_at_85%_75%,rgba(0,0,0,0.35),transparent_55%)]"
          />
          <span className="absolute left-4 top-3 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/85 backdrop-blur-md">
            <Eye className="size-3 text-cyan-300" aria-hidden="true" />
            {isPreviewingAnything ? 'Đang xem thử thẻ hồ sơ' : 'Xem trước thẻ hồ sơ công khai'}
          </span>
        </div>

        <div className="relative p-5 sm:p-6 pt-0 sm:pt-0 -mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4 min-w-0">
            <div className={`relative shrink-0 rounded-full p-1 bg-[#101018] ring-2 ${activePreviewCardTheme.ringClass} shadow-xl`}>
              <UserAvatar
                name={displayName}
                avatarUrl={avatarUrl}
                frameId={activePreviewFrameId}
                size="xl"
                isAdmin={isAdmin}
              />
              <span className="absolute -bottom-0.5 -right-0.5 z-30 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-black shadow">
                Lv.{level}
              </span>
            </div>

            <div className="min-w-0 space-y-1.5 pt-7">
              <div className="flex flex-wrap items-center gap-2">
                <UserDisplayName
                  name={displayName}
                  colorId={activePreviewColorId}
                  className="text-xl sm:text-2xl font-extrabold tracking-tight text-white"
                />
                {activePreviewTitleId && <TitleBadge titleId={activePreviewTitleId} size="sm" />}
              </div>
              {trimmedBio && (
                <p className="text-xs text-white/80 italic truncate max-w-md">
                  “{trimmedBio}”
                </p>
              )}
              <p className="text-[11px] text-white/60 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span>
                  Thẻ: <strong className="text-white/90">{activePreviewCardTheme.label}</strong>
                </span>
                <span>•</span>
                <span>
                  Màu tên: <strong className="text-white/90">{activePreviewColor?.label || 'Mặc định'}</strong>
                </span>
                <span>•</span>
                <span>
                  Khung: <strong className="text-white/90">{activePreviewFrame?.label || 'Mặc định'}</strong>
                </span>
                <span>•</span>
                <span>
                  Danh hiệu: <strong className="text-white/90">{activePreviewTitle?.label || 'Chưa đeo'}</strong>
                </span>
              </p>
            </div>
          </div>

          {isPreviewingAnything && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {canApplyPreview ? (
                <button
                  type="button"
                  disabled={savingKey === 'apply-preview'}
                  onClick={handleApplyPreview}
                  className="inline-flex items-center gap-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--theme-on-accent)] hover:brightness-110 transition cursor-pointer disabled:opacity-50"
                >
                  {savingKey === 'apply-preview' ? 'Đang lưu…' : 'Áp dụng trang bị'}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-[var(--theme-radius-btn)] border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-200">
                  <Lock className="size-3" aria-hidden="true" />
                  Có món chưa mở khóa
                </span>
              )}
              <button
                type="button"
                onClick={handleResetPreview}
                className="inline-flex items-center gap-1 rounded-[var(--theme-radius-btn)] border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/15 transition cursor-pointer"
              >
                Hủy xem thử
              </button>
            </div>
          )}
        </div>
        </section>
      </div>

      {/* BIO / QUOTE EDITOR FOR PROFILE CARD */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-4 sm:p-5">
        <form onSubmit={handleSaveBio} className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 min-w-0 space-y-1">
            <label htmlFor="account-profile-bio" className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--theme-text)]">
              <span className="inline-flex items-center gap-1.5">
                <Quote className="size-3.5 text-cyan-400" aria-hidden="true" />
                Câu giới thiệu trên thẻ hồ sơ (Bio)
              </span>
              <span className="font-mono text-[10px] font-normal text-[var(--theme-text-muted)]">
                {currentBioText.length}/120
              </span>
            </label>
            <input
              id="account-profile-bio"
              type="text"
              value={currentBioText}
              onChange={(e) => setDraftBio(e.target.value.slice(0, 120))}
              maxLength={120}
              placeholder="Ví dụ: Mọt phim hành động & anime xuyên đêm 🍿"
              disabled={savingKey === 'bio'}
              className="h-9 w-full rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-[var(--theme-surface-container)] px-3.5 text-xs text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)]/70 focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!bioChanged || savingKey === 'bio'}
            className="sm:self-end h-9 shrink-0 rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] px-4 text-xs font-semibold text-[var(--theme-on-accent)] hover:brightness-110 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {savingKey === 'bio' ? 'Đang lưu…' : 'Lưu Bio'}
          </button>
        </form>
      </section>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--theme-text-muted)]">
          Màu tên, danh hiệu và khung avatar hiển thị đồng bộ trên Hồ sơ, Blog 360°, Bảng xếp hạng, Watch Party và Bình luận.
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

      {/* 0. KHO KHUNG & NỀN THẺ HỒ SƠ (POPUP BXH / CỘNG ĐỒNG) */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[var(--theme-text)]">
              <LayoutTemplate className="size-5 text-violet-400" aria-hidden="true" />
              Kho Khung &amp; Nền Thẻ Hồ Sơ ({unlockedCardThemeCount}/{visibleCardThemes.length})
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
              Hiển thị khi người khác bấm xem hồ sơ của bạn trên Bảng Xếp Hạng, Bình luận hoặc Watch Party. Bấm thẻ bất kỳ để xem thử.
            </p>
          </div>
          {equippedCardThemeId && equippedCardThemeId !== 'card_midnight' && (
            <button
              type="button"
              disabled={savingKey === 'unequip-card'}
              onClick={() => handleEquipCardTheme(null, '')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] underline underline-offset-4 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Về mặc định
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayedCardThemes.map((card) => {
            const isUnlocked = unlockedCardThemeIds.includes(card.id);
            const isEquipped = (equippedCardThemeId || 'card_midnight') === card.id;
            const isPreviewing = activePreviewCardThemeId === card.id && isPreviewingDifferentCardTheme;
            const isSaving = savingKey === `card:${card.id}`;
            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                onClick={() => setPreviewCardThemeId(card.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPreviewCardThemeId(card.id);
                  }
                }}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  isEquipped
                    ? 'border-violet-400/70 bg-violet-500/[0.08]'
                    : isPreviewing
                      ? 'border-fuchsia-400/70 bg-fuchsia-400/[0.08]'
                      : isUnlocked
                        ? 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/60 hover:border-[var(--theme-border-strong)]'
                        : 'border-[var(--theme-border)]/60 bg-[var(--theme-surface-container)]/50 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="space-y-2.5">
                  {/* Mini card preview swatch with sculpted corners */}
                  <div className="relative">
                    <ProfileCardFrameOverlay cardThemeId={card.id} compact />
                    <div className={`relative h-14 w-full overflow-hidden rounded-lg border ${card.cardClass}`}>
                      <div className={`h-7 w-full ${card.bannerClass}`} />
                      <div className="flex items-center gap-2 px-2.5 -mt-2.5">
                        <span className={`size-5 rounded-full bg-zinc-900 ring-2 ${card.ringClass}`} />
                        <span className="h-2 w-16 rounded-full bg-white/25 mt-2" />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--theme-text)] truncate">
                      {card.label}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-muted)] shrink-0">
                      {RARITY_META[card.rarity]?.label || card.rarity}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--theme-text-muted)] leading-snug">
                    {card.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!isUnlocked || isEquipped || isSaving}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEquipCardTheme(card.id, card.label);
                  }}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] py-1.5 text-xs font-semibold transition-colors ${
                    isEquipped
                      ? 'bg-violet-400/20 text-violet-500 dark:text-violet-200 cursor-default'
                      : isUnlocked
                        ? 'bg-[var(--theme-surface-hover)] text-[var(--theme-text)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)] cursor-pointer'
                        : 'bg-[var(--theme-surface-container)] text-[var(--theme-text-muted)] cursor-not-allowed'
                  }`}
                >
                  {isEquipped ? (
                    '✓ Đang trang bị'
                  ) : !isUnlocked ? (
                    <>
                      <Lock className="size-3" aria-hidden="true" />
                      Chưa mở khóa
                    </>
                  ) : isSaving ? (
                    'Đang lưu…'
                  ) : (
                    'Trang bị thẻ'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 1. KHO MÀU TÊN NGƯỜI DÙNG */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[var(--theme-text)]">
              <Palette className="size-5 text-cyan-400" aria-hidden="true" />
              Kho Màu Tên ({unlockedNameColorCount}/{allNameColors.length})
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
              Bấm vào thẻ bất kỳ để xem thử trực tiếp trên khung Preview phía trên. Nhóm Đơn sắc mở sẵn từ Cấp 1.
            </p>
          </div>
          {equippedNameColorId && (
            <button
              type="button"
              disabled={savingKey === 'unequip-color'}
              onClick={() => handleEquipNameColor(null, '')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] underline underline-offset-4 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Về mặc định
            </button>
          )}
        </div>

        <div className="space-y-5">
          {groupedNameColors.map((group) => {
            if (group.items.length === 0) return null;
            return (
              <div key={group.id} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--theme-text)]">
                    {group.label}
                  </h3>
                  <span className="text-[11px] text-[var(--theme-text-muted)]">{group.subtitle}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {group.items.map((preset) => {
                    const isUnlocked = unlockedNameColorSet.has(preset.id);
                    const isEquipped = equippedNameColorId === preset.id;
                    const isPreviewing = activePreviewColorId === preset.id && isPreviewingDifferentColor;
                    const isSaving = savingKey === `color:${preset.id}`;

                    return (
                      <div
                        key={preset.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setPreviewColorId(preset.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPreviewColorId(preset.id);
                          }
                        }}
                        className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors cursor-pointer ${
                          isEquipped
                            ? 'border-cyan-400/70 bg-cyan-400/[0.08]'
                            : isPreviewing
                              ? 'border-fuchsia-400/70 bg-fuchsia-400/[0.08]'
                              : isUnlocked
                                ? 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/60 hover:border-[var(--theme-border-strong)]'
                                : 'border-[var(--theme-border)]/60 bg-[var(--theme-surface-container)]/50 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <div className="space-y-2">
                          {/* Dark preview stage showing the user's actual name */}
                          <div className="flex items-center justify-center rounded-lg border border-white/10 bg-[#0b0b12] px-3 py-2.5 min-h-[44px]">
                            <UserDisplayName
                              name={displayName}
                              colorId={preset.id}
                              className="text-sm sm:text-base font-extrabold tracking-wide truncate"
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--theme-text)] truncate">
                              {preset.label}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-muted)] shrink-0">
                              {RARITY_META[preset.rarity]?.label || preset.rarity}
                            </span>
                          </div>

                          <p className="text-[11px] text-[var(--theme-text-muted)] leading-snug">
                            {preset.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!isUnlocked || isEquipped || isSaving}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEquipNameColor(preset.id, preset.label);
                          }}
                          className={`w-full inline-flex items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] py-1.5 text-xs font-semibold transition-colors ${
                            isEquipped
                              ? 'bg-cyan-400/20 text-cyan-500 dark:text-cyan-200 cursor-default'
                              : isUnlocked
                                ? 'bg-[var(--theme-surface-hover)] text-[var(--theme-text)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)] cursor-pointer'
                                : 'bg-[var(--theme-surface-container)] text-[var(--theme-text-muted)] cursor-not-allowed'
                          }`}
                        >
                          {isEquipped ? (
                            '✓ Đang trang bị'
                          ) : !isUnlocked ? (
                            <>
                              <Lock className="size-3" aria-hidden="true" />
                              Chưa mở khóa
                            </>
                          ) : isSaving ? (
                            'Đang lưu…'
                          ) : (
                            'Trang bị'
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 1. KHO DANH HIỆU */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[var(--theme-text)]">
              <Sparkles className="size-5 text-amber-400" aria-hidden="true" />
              Kho Danh Hiệu ({unlockedTitleCount}/{visibleTitles.length})
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
              Bấm vào thẻ bất kỳ để xem thử trên khung Preview phía trên. Hoàn thành thành tựu để mở khóa thêm.
            </p>
          </div>
          {equippedTitleId && (
            <button
              type="button"
              disabled={savingKey === 'unequip'}
              onClick={() => handleEquipTitle(null, '')}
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
              const isPreviewing = activePreviewTitleId === title.id && isPreviewingDifferentTitle;
              return (
                <div
                  key={title.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setPreviewTitleId(title.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewTitleId(title.id);
                    }
                  }}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    isEquipped
                      ? 'border-amber-400/65 bg-amber-400/[0.08]'
                      : isPreviewing
                        ? 'border-fuchsia-400/70 bg-fuchsia-400/[0.08]'
                        : isUnlocked
                          ? 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/60 hover:border-[var(--theme-border-strong)]'
                          : 'border-[var(--theme-border)]/60 bg-[var(--theme-surface-container)]/50 opacity-75 hover:opacity-100'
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEquipTitle(title.id, title.label);
                    }}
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
              Bấm vào thẻ bất kỳ để xem thử trên khung Preview phía trên. Tăng cấp hoặc đạt mốc thành tựu để mở khóa.
            </p>
          </div>
          {equippedFrameId && (
            <button
              type="button"
              disabled={savingKey === 'unequip-frame'}
              onClick={() => handleEquipFrame(null, '')}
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
              const isPreviewing = activePreviewFrameId === frame.id && isPreviewingDifferentFrame;
              return (
                <div
                  key={frame.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setPreviewFrameId(frame.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewFrameId(frame.id);
                    }
                  }}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    isEquipped
                      ? 'border-pink-400/65 bg-pink-500/[0.08]'
                      : isPreviewing
                        ? 'border-fuchsia-400/70 bg-fuchsia-400/[0.08]'
                        : isUnlocked
                          ? 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/60 hover:border-[var(--theme-border-strong)]'
                          : 'border-[var(--theme-border)]/60 bg-[var(--theme-surface-container)]/50 opacity-75 hover:opacity-100'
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEquipFrame(frame.id, frame.label);
                    }}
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
