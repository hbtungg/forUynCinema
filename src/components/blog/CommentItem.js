'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import UserDisplayName from '@/components/UserDisplayName';
import TitleBadge from '@/components/TitleBadge';
import { formatBlogDateTime } from '@/lib/blog';

/**
 * Single flat Blog 360° comment row synced with Avatar Frame, UserDisplayName, and TitleBadge.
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
      className={!isLast ? 'pb-3 mb-3' : ''}
      style={
        !isLast
          ? {
              borderBottomWidth: '1px',
              borderBottomStyle: 'dashed',
              borderBottomColor: 'var(--blog-border)',
            }
          : undefined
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
                className="text-[12px] font-bold hover:underline cursor-pointer min-w-0 max-w-full text-left"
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
              <span className="text-[10px] opacity-70 shrink-0">
                • {formatBlogDateTime(comment.createdAt)}
              </span>
            </div>

            {comment.canDelete && !confirmingDelete && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 hover:underline cursor-pointer shrink-0"
              >
                <Trash2 className="size-3" aria-hidden="true" />
                Xóa
              </button>
            )}
          </div>

          {comment.canDelete && confirmingDelete && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] text-[11px]"
              style={{
                backgroundColor: 'var(--blog-box-bg)',
                borderWidth: '1px',
                borderStyle: 'dashed',
                borderColor: '#f43f5e',
              }}
            >
              <span className="font-bold">Xóa bình luận này?</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-2 py-0.5 rounded-[3px] bg-rose-600 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                >
                  {deleting ? 'Đang xóa...' : 'Xác nhận'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="px-2 py-0.5 rounded-[3px] text-[10px] font-bold cursor-pointer"
                  style={{
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    borderColor: 'var(--blog-border)',
                  }}
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          <p className="text-[12.5px] leading-relaxed whitespace-pre-line break-words">
            {comment.content}
          </p>
        </div>
      </div>
    </div>
  );
}
