'use client';

import { useState } from 'react';
import { ChevronUp, Loader2 } from 'lucide-react';
import { BLOG_COMMENT_PAGE_SIZE } from '@/lib/blog';
import { toast } from '@/components/theme';
import UserProfileModal from '@/components/UserProfileModal';
import CommentForm from './CommentForm';
import CommentItem from './CommentItem';

/**
 * Inline preview + expandable comment panel for a Blog 360° entry.
 * - Shows up to 2 latest preview comments by default (populated from entry GET, zero N+1).
 * - Hides the CommentForm until the user clicks the "Bình luận" button (auto-focuses textarea).
 * - Expands to full list with Load More when clicking "Xem tất cả [X] bình luận".
 */
export default function CommentSection({
  blogIdentifier,
  entryId,
  initialPreviewComments = [],
  commentCount = 0,
  composerOpen = false,
  onCommentCountChange,
}) {
  const [comments, setComments] = useState(() =>
    Array.isArray(initialPreviewComments) ? initialPreviewComments : []
  );
  const [expanded, setExpanded] = useState(false);
  const [loadingAll, setLoadingAll] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [profileTarget, setProfileTarget] = useState(null);

  const baseUrl = `/api/blog/${encodeURIComponent(blogIdentifier)}/entries/${encodeURIComponent(entryId)}/comments`;

  const visibleComments = expanded ? comments : comments.slice(0, 2);
  const shouldRenderContainer = composerOpen || visibleComments.length > 0 || commentCount > 0;

  if (!shouldRenderContainer) return null;

  const handleExpandAll = async () => {
    if (loadingAll) return;
    setLoadingAll(true);
    try {
      const params = new URLSearchParams({ limit: String(BLOG_COMMENT_PAGE_SIZE) });
      const res = await fetch(`${baseUrl}?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || 'Không thể tải danh sách bình luận.');
      }
      const incoming = Array.isArray(data.comments) ? data.comments : [];
      setComments(incoming);
      setExpanded(true);
      setHasMore(Boolean(data.hasMore));
      setNextCursor(data.nextCursor || null);
      if (Number.isFinite(Number(data.totalCount))) {
        onCommentCountChange?.(Number(data.totalCount));
      }
    } catch (err) {
      toast(err?.message || 'Lỗi kết nối khi tải bình luận.');
    } finally {
      setLoadingAll(false);
    }
  };

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        limit: String(BLOG_COMMENT_PAGE_SIZE),
        before: nextCursor,
      });
      const res = await fetch(`${baseUrl}?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error(data?.error || 'Không thể tải thêm bình luận.');
      }
      const incoming = Array.isArray(data.comments) ? data.comments : [];
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...incoming.filter((c) => !seen.has(c.id))];
      });
      setHasMore(Boolean(data.hasMore));
      setNextCursor(data.nextCursor || null);
      if (Number.isFinite(Number(data.totalCount))) {
        onCommentCountChange?.(Number(data.totalCount));
      }
    } catch (err) {
      toast(err?.message || 'Không thể tải thêm bình luận.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleCreateComment = async (content) => {
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.comment) {
      throw new Error(data?.error || 'Không thể gửi bình luận.');
    }

    setComments((prev) => [data.comment, ...prev.filter((c) => c.id !== data.comment.id)]);
    if (Number.isFinite(Number(data.commentCount))) {
      onCommentCountChange?.(Number(data.commentCount));
    }
    toast('Đã đăng bình luận! 💬');
  };

  const handleDeleteComment = async (commentId) => {
    const res = await fetch(`${baseUrl}/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      toast(data?.error || 'Không thể xóa bình luận.');
      return;
    }

    setComments((prev) => prev.filter((c) => c.id !== commentId));
    if (Number.isFinite(Number(data?.commentCount))) {
      onCommentCountChange?.(Number(data.commentCount));
    }
    toast('Đã xóa bình luận.');
  };

  return (
    <div className="mt-3 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-container)]/75 border border-[var(--theme-border)] p-3 sm:p-3.5 space-y-3">
      {composerOpen && (
        <div
          className={
            visibleComments.length > 0
              ? 'pb-3 border-b border-dashed border-[var(--theme-border)]'
              : ''
          }
        >
          <CommentForm autoFocus onSubmit={handleCreateComment} />
        </div>
      )}

      {visibleComments.length === 0 ? (
        composerOpen ? (
          <p className="py-1 text-center text-xs text-[var(--theme-text-muted)]">
            Chưa có bình luận nào. Hãy là người đầu tiên để lại lời nhắn nhé!
          </p>
        ) : null
      ) : (
        <div>
          {visibleComments.map((comment, idx) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              isLast={idx === visibleComments.length - 1}
              onDelete={handleDeleteComment}
              onInspectProfile={setProfileTarget}
            />
          ))}

          {/* Expand all / Load more / Collapse controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5">
            {!expanded && commentCount > visibleComments.length ? (
              <button
                type="button"
                disabled={loadingAll}
                onClick={handleExpandAll}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-accent)] hover:underline cursor-pointer disabled:opacity-50"
              >
                {loadingAll ? (
                  <>
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                    <span>Đang tải tất cả bình luận...</span>
                  </>
                ) : (
                  <span>Xem tất cả {commentCount} bình luận</span>
                )}
              </button>
            ) : expanded && hasMore && nextCursor ? (
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="inline-flex items-center gap-1.5 rounded-[var(--theme-radius-btn)] px-3 py-1 text-[11px] font-semibold bg-[var(--theme-surface-elevated)] border border-[var(--theme-border)] text-[var(--theme-text)] hover:border-[var(--theme-border-strong)] cursor-pointer disabled:opacity-50 transition-colors"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                    <span>Đang tải thêm...</span>
                  </>
                ) : (
                  <span>Xem thêm bình luận</span>
                )}
              </button>
            ) : (
              <span />
            )}

            {expanded && commentCount > 2 && (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] cursor-pointer transition-colors"
              >
                <ChevronUp className="size-3" aria-hidden="true" />
                <span>Thu gọn</span>
              </button>
            )}
          </div>
        </div>
      )}

      {profileTarget && (
        <UserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
      )}
    </div>
  );
}
