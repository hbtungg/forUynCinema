'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { BLOG_COMMENT_PAGE_SIZE } from '@/lib/blog';
import { toast } from '@/components/theme';
import UserProfileModal from '@/components/UserProfileModal';
import CommentForm from './CommentForm';
import CommentItem from './CommentItem';

/**
 * Collapsible flat comment panel for a Blog 360° entry.
 * Lazy-loads the 5 latest comments on open and supports Load More pagination.
 */
export default function CommentSection({
  blogIdentifier,
  entryId,
  onCommentCountChange,
}) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [profileTarget, setProfileTarget] = useState(null);

  const baseUrl = `/api/blog/${encodeURIComponent(blogIdentifier)}/entries/${encodeURIComponent(entryId)}/comments`;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const params = new URLSearchParams({ limit: String(BLOG_COMMENT_PAGE_SIZE) });

    fetch(`${baseUrl}?${params.toString()}`, { cache: 'no-store', signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!active) return;
        if (!res.ok || !data) {
          throw new Error(data?.error || 'Không thể tải danh sách bình luận.');
        }
        const incoming = Array.isArray(data.comments) ? data.comments : [];
        setComments(incoming);
        setHasMore(Boolean(data.hasMore));
        setNextCursor(data.nextCursor || null);
        setError('');
        if (Number.isFinite(Number(data.totalCount))) {
          onCommentCountChange?.(Number(data.totalCount));
        }
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return;
        setError(err?.message || 'Lỗi kết nối khi tải bình luận.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [baseUrl, reloadTick, onCommentCountChange]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  };

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError('');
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
    <div
      className="mt-3 rounded-[4px] p-3 sm:p-3.5 space-y-3.5"
      style={{
        backgroundColor: 'var(--blog-page-bg)',
        borderWidth: '1px',
        borderStyle: 'var(--blog-border-style)',
        borderColor: 'var(--blog-border)',
      }}
    >
      <CommentForm onSubmit={handleCreateComment} />

      {loading ? (
        <div className="py-4 flex items-center justify-center gap-2 text-[12px] opacity-75">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          <span>Đang tải bình luận...</span>
        </div>
      ) : error ? (
        <div className="py-3 text-center space-y-2 text-[12px]">
          <p className="text-rose-400 font-semibold">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-2.5 py-1 rounded-[3px] text-[11px] font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--blog-titlebar-bg)',
              color: 'var(--blog-titlebar-text)',
            }}
          >
            Thử lại
          </button>
        </div>
      ) : comments.length === 0 ? (
        <p className="py-2 text-center text-[12px] opacity-70">
          Chưa có bình luận nào. Hãy là người đầu tiên để lại lời nhắn nhé!
        </p>
      ) : (
        <div>
          {comments.map((comment, idx) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              isLast={idx === comments.length - 1}
              onDelete={handleDeleteComment}
              onInspectProfile={setProfileTarget}
            />
          ))}

          {hasMore && nextCursor && (
            <div className="pt-3 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1 text-[11px] font-bold transition hover:brightness-110 cursor-pointer disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--blog-box-bg)',
                  borderWidth: '1px',
                  borderStyle: 'var(--blog-border-style)',
                  borderColor: 'var(--blog-border)',
                  color: 'var(--blog-link)',
                }}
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
            </div>
          )}
        </div>
      )}

      {profileTarget && (
        <UserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
      )}
    </div>
  );
}
