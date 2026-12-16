'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Heart, MessageSquare } from 'lucide-react';
import { toast } from '@/components/theme';

/**
 * Classic Yahoo! 360° / Y2K dashed interaction footer bar for a Blog Entry.
 * Supports Optimistic Like toggle with theme glow and collapsible Comment toggle.
 */
export default function EntryActionBar({
  blogIdentifier,
  entryId,
  initialLikeCount = 0,
  initialLiked = false,
  commentCount = 0,
  commentsOpen = false,
  onToggleComments,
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

    // Optimistic UI update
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
      // Rollback on failure
      setLiked(prevLiked);
      setLikeCount(prevCount);
      toast(err?.message || 'Lỗi kết nối khi thả tim.');
    } finally {
      setTogglingLike(false);
    }
  };

  return (
    <div
      className="mt-4 pt-3 flex flex-wrap items-center gap-2 text-[12px]"
      style={{
        borderTopWidth: '1px',
        borderTopStyle: 'dashed',
        borderTopColor: 'var(--blog-border)',
      }}
    >
      {/* Like Button */}
      <button
        type="button"
        onClick={handleToggleLike}
        aria-pressed={liked}
        className="inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 font-bold transition-all cursor-pointer active:scale-[0.98]"
        style={
          liked
            ? {
                backgroundColor: 'var(--blog-page-bg)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-link)',
                color: 'var(--blog-link)',
                boxShadow: '0 0 12px var(--blog-glow)',
              }
            : {
                backgroundColor: 'var(--blog-page-bg)',
                borderWidth: '1px',
                borderStyle: 'var(--blog-border-style)',
                borderColor: 'var(--blog-border)',
                color: 'var(--blog-text)',
              }
        }
      >
        <Heart
          className={`size-3.5 transition-transform ${liked ? 'scale-110 fill-current' : ''}`}
          aria-hidden="true"
        />
        <span>
          ♥ Thích ({likeCount})
        </span>
      </button>

      {/* Comment Toggle Button */}
      <button
        type="button"
        onClick={onToggleComments}
        aria-expanded={commentsOpen}
        className="inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 font-bold transition-all cursor-pointer active:scale-[0.98]"
        style={
          commentsOpen
            ? {
                backgroundColor: 'var(--blog-titlebar-bg)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-border)',
                color: 'var(--blog-titlebar-text)',
              }
            : {
                backgroundColor: 'var(--blog-page-bg)',
                borderWidth: '1px',
                borderStyle: 'var(--blog-border-style)',
                borderColor: 'var(--blog-border)',
                color: 'var(--blog-text)',
              }
        }
      >
        <MessageSquare className="size-3.5" aria-hidden="true" />
        <span>Bình luận ({commentCount})</span>
      </button>
    </div>
  );
}
