'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Heart, MessageSquare } from 'lucide-react';
import { toast } from '@/components/theme';

/**
 * Dashed interaction footer bar for a Blog Entry, synced with Uynflix global theme tokens.
 * Supports Optimistic Like toggle and toggling the Comment Composer.
 */
export default function EntryActionBar({
  blogIdentifier,
  entryId,
  initialLikeCount = 0,
  initialLiked = false,
  commentCount = 0,
  composerOpen = false,
  onToggleComposer,
}) {
  const { status } = useSession();
  const isAuthenticated = status === 'authenticated';

  const [liked, setLiked] = useState(Boolean(initialLiked));
  const [likeCount, setLikeCount] = useState(Number(initialLikeCount) || 0);
  const [togglingLike, setTogglingLike] = useState(false);

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      toast('Vui lòng đăng nhập để thả tim cho bài viết này nhé! ♥');
      return;
    }
    if (togglingLike) return;

    const prevLiked = liked;
    const prevCount = likeCount;
    const nextLiked = !prevLiked;
    const nextCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

    setLiked(nextLiked);
    setLikeCount(nextCount);
    setTogglingLike(true);

    try {
      const res = await fetch(
        `/api/blog/${encodeURIComponent(blogIdentifier)}/entries/${encodeURIComponent(entryId)}/like`,
        { method: 'POST' }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || 'Không thể cập nhật lượt thích.');
      }
      setLiked(Boolean(data.liked));
      if (Number.isFinite(Number(data.likeCount))) {
        setLikeCount(Number(data.likeCount));
      }
    } catch (err) {
      setLiked(prevLiked);
      setLikeCount(prevCount);
      toast(err?.message || 'Lỗi kết nối khi thả tim.');
    } finally {
      setTogglingLike(false);
    }
  };

  return (
    <div className="mt-4 pt-3 flex flex-wrap items-center gap-2 text-xs border-t border-dashed border-[var(--theme-border)]">
      {/* Like Button */}
      <button
        type="button"
        onClick={handleToggleLike}
        aria-pressed={liked}
        className={`inline-flex items-center gap-1.5 rounded-[var(--theme-radius-btn)] px-3 py-1.5 font-semibold border transition-all cursor-pointer active:scale-[0.98] ${
          liked
            ? 'border-[var(--theme-border-strong)] bg-[var(--theme-surface-elevated)] text-[var(--theme-accent)] shadow-sm'
            : 'border-[var(--theme-border)] bg-[var(--theme-surface-container)] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:border-[var(--theme-border-strong)]'
        }`}
      >
        <Heart
          className={`size-3.5 transition-transform ${liked ? 'scale-110 fill-current' : ''}`}
          aria-hidden="true"
        />
        <span>Thích ({likeCount})</span>
      </button>

      {/* Comment Composer Toggle Button */}
      <button
        type="button"
        onClick={onToggleComposer}
        aria-expanded={composerOpen}
        className={`inline-flex items-center gap-1.5 rounded-[var(--theme-radius-btn)] px-3 py-1.5 font-semibold border transition-all cursor-pointer active:scale-[0.98] ${
          composerOpen
            ? 'border-[var(--theme-border-strong)] bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
            : 'border-[var(--theme-border)] bg-[var(--theme-surface-container)] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:border-[var(--theme-border-strong)]'
        }`}
      >
        <MessageSquare className="size-3.5" aria-hidden="true" />
        <span>Bình luận ({commentCount})</span>
      </button>
    </div>
  );
}
