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
    <article className="py-6">
      {/* Author strip with UserAvatar + UserDisplayName + TitleBadge + Owner actions */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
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
                className="text-sm font-semibold text-[var(--theme-text)] truncate"
              />
              {owner?.equippedTitleId && <TitleBadge titleId={owner.equippedTitleId} size="xs" />}
            </div>
            <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
              {formatBlogDateTime(entry.createdAt)}
            </p>
          </div>
        </div>

        {isOwner && !confirmingDelete && (
          <div className="flex items-center gap-1 shrink-0 text-xs">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--theme-radius-control)] px-2.5 font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-white/[0.06] cursor-pointer transition-colors"
            >
              <Pencil className="size-3" aria-hidden="true" />
              Sửa
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--theme-radius-control)] px-2.5 font-medium text-[var(--theme-text-muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              Xóa
            </button>
          </div>
        )}
      </div>

      {/* Entry Title */}
      <h3 className="mt-3.5 text-base sm:text-lg font-semibold leading-snug text-[var(--theme-text)] break-words">
        {entry.title}
      </h3>

      {/* Clean Category Pill + Mood */}
      <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs">
        <span className="inline-flex items-center rounded-[var(--theme-radius-control)] px-2.5 py-0.5 font-medium bg-white/[0.05] border border-[var(--theme-border)] text-[var(--theme-text)]/85">
          {category.label}
        </span>
        <span className="text-[var(--theme-text-muted)]">
          Tâm trạng: <span className="text-[var(--theme-text)]/90">{mood.emoji} {mood.label}</span>
        </span>
      </div>

      {/* Inline delete confirmation */}
      {isOwner && confirmingDelete && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-rose-500/45 text-xs">
          <span className="font-medium text-[var(--theme-text)]">
            Bạn chắc chắn muốn xóa bài viết này?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="min-h-[32px] px-3 rounded-[var(--theme-radius-control)] bg-rose-600 text-white text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmingDelete(false)}
              className="min-h-[32px] px-3 rounded-[var(--theme-radius-control)] bg-white/[0.06] text-[var(--theme-text)] border border-[var(--theme-border)] text-xs font-medium cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* Entry body */}
      <div className="mt-3.5 space-y-1.5 text-sm leading-relaxed">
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
