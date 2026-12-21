'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import UserDisplayName from '@/components/UserDisplayName';
import TitleBadge from '@/components/TitleBadge';
import { formatBlogDateTime } from '@/lib/blog';

/**
 * Single flat Blog 360° comment row synced with global theme tokens and user cosmetics.
 */
export default function CommentItem({
  comment,
  isLast = false,
  onDelete,
  onInspectProfile,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const author = comment?.author || { name: 'Thành viên' };

  const handleConfirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onDelete(comment.id);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const inspectPayload = { id: author.id || null, name: author.name || 'Thành viên' };

  return (
    <div
      className={
        !isLast
          ? 'pb-3.5 mb-3.5 border-b border-[var(--theme-border)]'
          : ''
      }
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => onInspectProfile?.(inspectPayload)}
          title={`Xem hồ sơ ${author.name}`}
          className="shrink-0 mt-0.5 cursor-pointer transition-transform hover:scale-105"
        >
          <UserAvatar
            name={author.name}
            avatarUrl={author.avatarUrl || null}
            frameId={author.equippedFrameId || null}
            size="xs"
            isAdmin={author.isAdmin}
          />
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => onInspectProfile?.(inspectPayload)}
                className="text-xs font-semibold text-[var(--theme-text)] hover:underline cursor-pointer min-w-0 max-w-full text-left"
              >
                <UserDisplayName
                  name={author.name}
                  colorId={author.equippedNameColorId || null}
                  className="truncate"
                />
              </button>
              {author.equippedTitleId && (
                <TitleBadge titleId={author.equippedTitleId} size="xs" />
              )}
              <span className="text-[11px] text-[var(--theme-text-muted)] tabular-nums shrink-0">
                · {formatBlogDateTime(comment.createdAt)}
              </span>
            </div>

            {comment.canDelete && !confirmingDelete && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full px-2 text-[11px] font-medium text-[var(--theme-text-muted)] hover:text-rose-400 cursor-pointer shrink-0 transition-colors"
              >
                <Trash2 className="size-3" aria-hidden="true" />
                Xóa
              </button>
            )}
          </div>

          {comment.canDelete && confirmingDelete && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-rose-500/45 text-xs">
              <span className="font-medium text-[var(--theme-text)]">Xóa bình luận này?</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="min-h-[28px] px-2.5 rounded-full bg-rose-600 text-white text-[11px] font-medium cursor-pointer disabled:opacity-50"
                >
                  {deleting ? 'Đang xóa…' : 'Xác nhận'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[28px] px-2.5 rounded-full bg-white/[0.06] text-[var(--theme-text)] border border-[var(--theme-border)] text-[11px] font-medium cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          <p className="text-[13px] leading-relaxed text-[var(--theme-text)]/92 whitespace-pre-line break-words">
            {comment.content}
          </p>
        </div>
      </div>
    </div>
  );
}
