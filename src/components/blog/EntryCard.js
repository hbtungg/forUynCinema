'use client';

import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import TitleBadge from '@/components/TitleBadge';
import UserDisplayName from '@/components/UserDisplayName';
import EntryActionBar from './EntryActionBar';
import CommentSection from './CommentSection';
import {
  BLOG_CATEGORY_MAP,
  BLOG_MOOD_MAP,
  formatBlogDateTime,
  tokenizeInlineFormatting,
} from '@/lib/blog';

function renderFormattedLine(line, lineIndex) {
  if (!line.trim()) {
    return <div key={lineIndex} className="h-2.5" aria-hidden="true" />;
  }

  const tokens = tokenizeInlineFormatting(line);
  return (
    <p key={lineIndex} className="leading-relaxed break-words text-[var(--theme-text)]/95">
      {tokens.map((tok, idx) => {
        if (tok.type === 'bold') {
          return (
            <strong key={idx} className="font-bold text-[var(--theme-text)]">
              {tok.value}
            </strong>
          );
        }
        if (tok.type === 'italic') {
          return (
            <em key={idx} className="italic">
              {tok.value}
            </em>
          );
        }
        if (tok.type === 'link') {
          return (
            <a
              key={idx}
              href={tok.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-[var(--theme-accent)] hover:opacity-85"
            >
              {tok.label}
            </a>
          );
        }
        if (tok.type === 'image') {
          return (
            <span key={idx} className="block my-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tok.src}
                alt={tok.alt}
                loading="lazy"
                className="max-h-[420px] max-w-full rounded-[var(--theme-radius-btn)] object-contain border border-[var(--theme-border)]"
              />
            </span>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </p>
  );
}

export default function EntryCard({
  entry,
  owner,
  blogIdentifier,
  isOwner,
  isLast = false,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(Number(entry.commentCount) || 0);

  const mood = BLOG_MOOD_MAP[entry.mood] || BLOG_MOOD_MAP.thoughtful;
  const category = BLOG_CATEGORY_MAP[entry.category] || BLOG_CATEGORY_MAP['nhat-ky'];
  const lines = String(entry.content || '').split('\n');

  const handleConfirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onDelete(entry.id);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <article
      className={
        !isLast
          ? 'pb-5 mb-5 border-b border-[var(--theme-border)]'
          : 'pb-1'
      }
    >
      {/* Author strip with framed UserAvatar + UserDisplayName + TitleBadge + Owner actions */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {owner && (
            <div className="shrink-0">
              <UserAvatar
                name={owner.name}
                avatarUrl={owner.avatarUrl || null}
                frameId={owner.equippedFrameId || null}
                size="sm"
                isAdmin={owner.isAdmin}
              />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <UserDisplayName
                name={owner?.name || 'Thành viên'}
                colorId={owner?.equippedNameColorId || null}
                className="text-xs font-bold text-[var(--theme-text)] truncate"
              />
              {owner?.equippedTitleId && <TitleBadge titleId={owner.equippedTitleId} size="xs" />}
            </div>
            <p className="text-[11px] text-[var(--theme-text-muted)]">
              {formatBlogDateTime(entry.createdAt)}
            </p>
          </div>
        </div>

        {isOwner && !confirmingDelete && (
          <div className="flex items-center gap-2 shrink-0 text-[11px]">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="inline-flex items-center gap-1 font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:underline cursor-pointer transition-colors"
            >
              <Pencil className="size-3" aria-hidden="true" />
              Sửa
            </button>
            <span className="text-[var(--theme-text-muted)]/40">|</span>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1 font-semibold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              Xóa
            </button>
          </div>
        )}
      </div>

      {/* Entry Title */}
      <h3 className="mt-3 text-base sm:text-[17px] font-extrabold leading-snug text-[var(--theme-text)] break-words">
        {entry.title}
      </h3>

      {/* Clean Category Badge + Mood */}
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1 rounded-[var(--theme-radius-badge)] px-2 py-0.5 font-semibold bg-[var(--theme-surface-elevated)] border border-[var(--theme-border)] text-[var(--theme-text-muted)]">
          {category.label}
        </span>
        <span className="text-[var(--theme-text-muted)]">
          <strong className="text-[var(--theme-text)]/85">Tâm trạng:</strong> {mood.emoji} {mood.label}
        </span>
      </div>

      {/* Inline delete confirmation */}
      {isOwner && confirmingDelete && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-container)] border border-dashed border-rose-500/70 text-xs">
          <span className="font-semibold text-[var(--theme-text)]">
            Bạn chắc chắn muốn xóa entry này?
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="px-2.5 py-1 rounded-[var(--theme-radius-badge)] bg-rose-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmingDelete(false)}
              className="px-2.5 py-1 rounded-[var(--theme-radius-badge)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] text-[11px] font-semibold cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* Entry body */}
      <div className="mt-3 space-y-1 text-[13px]">
        {lines.map((line, idx) => renderFormattedLine(line, idx))}
      </div>

      {/* Dashed Like & Comment Action Bar */}
      {blogIdentifier && (
        <EntryActionBar
          blogIdentifier={blogIdentifier}
          entryId={entry.id}
          initialLikeCount={entry.likeCount}
          initialLiked={entry.viewerLiked}
          commentCount={commentCount}
          composerOpen={composerOpen}
          onToggleComposer={() => setComposerOpen((open) => !open)}
        />
      )}

      {/* Default 2-comment preview + on-demand Composer & Expand All */}
      {blogIdentifier && (
        <CommentSection
          blogIdentifier={blogIdentifier}
          entryId={entry.id}
          initialPreviewComments={entry.previewComments}
          commentCount={commentCount}
          composerOpen={composerOpen}
          onCommentCountChange={setCommentCount}
        />
      )}
    </article>
  );
}
