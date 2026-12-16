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
  isLightHexColor,
  tokenizeInlineFormatting,
} from '@/lib/blog';

function renderFormattedLine(line, lineIndex) {
  if (!line.trim()) {
    return <div key={lineIndex} className="h-3" aria-hidden="true" />;
  }

  const tokens = tokenizeInlineFormatting(line);
  return (
    <p key={lineIndex} className="break-words leading-relaxed">
      {tokens.map((tok, idx) => {
        if (tok.type === 'bold') {
          return <strong key={idx} className="font-bold">{tok.value}</strong>;
        }
        if (tok.type === 'italic') {
          return <em key={idx} className="italic">{tok.value}</em>;
        }
        if (tok.type === 'link') {
          return (
            <a
              key={idx}
              href={tok.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold hover:opacity-80"
              style={{ color: 'var(--blog-link)' }}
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
                className="max-w-full max-h-[460px] object-contain rounded-[4px]"
                style={{
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--blog-border)',
                }}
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
  moduleBgColor = '#1A0F33',
  isOwner,
  isLast = false,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(Number(entry.commentCount) || 0);

  const mood = BLOG_MOOD_MAP[entry.mood] || BLOG_MOOD_MAP.thoughtful;
  const category = BLOG_CATEGORY_MAP[entry.category] || BLOG_CATEGORY_MAP['nhat-ky'];
  const isLightSurface = isLightHexColor(moduleBgColor);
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
      className={!isLast ? 'pb-5 mb-5' : 'pb-1'}
      style={
        !isLast
          ? {
              borderBottomWidth: '1px',
              borderBottomStyle: 'var(--blog-border-style)',
              borderBottomColor: 'var(--blog-border)',
            }
          : undefined
      }
    >
      {/* Author strip with mini framed UserAvatar + TitleBadge + Owner actions */}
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
                className="text-[12px] font-bold truncate"
              />
              {owner?.equippedTitleId && <TitleBadge titleId={owner.equippedTitleId} size="xs" />}
            </div>
            <p className="text-[11px] opacity-75">{formatBlogDateTime(entry.createdAt)}</p>
          </div>
        </div>

        {isOwner && !confirmingDelete && (
          <div className="flex items-center gap-2 shrink-0 text-[11px]">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="inline-flex items-center gap-1 font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--blog-link)' }}
            >
              <Pencil className="size-3" aria-hidden="true" />
              Sửa
            </button>
            <span className="opacity-40">|</span>
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1 font-bold text-rose-400 hover:underline cursor-pointer"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              Xóa
            </button>
          </div>
        )}
      </div>

      {/* Entry Title */}
      <h3
        className="mt-2.5 text-[16px] sm:text-[17px] font-extrabold leading-snug break-words"
        style={{ color: 'var(--blog-link)' }}
      >
        {entry.title}
      </h3>

      {/* Colorful Category Badge + Mood Pill */}
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
        <span
          className="inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 font-bold"
          style={{
            backgroundColor: category.bg,
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: category.border,
            color: isLightSurface ? category.lightText : category.text,
          }}
        >
          ✦ {category.label}
        </span>
        <span className="opacity-85">
          <strong>Tâm trạng:</strong> {mood.emoji} {mood.label}
        </span>
      </div>

      {/* Inline delete confirmation */}
      {isOwner && confirmingDelete && (
        <div
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[4px] text-[12px]"
          style={{
            backgroundColor: 'var(--blog-page-bg)',
            borderWidth: '1px',
            borderStyle: 'dashed',
            borderColor: '#f43f5e',
          }}
        >
          <span className="font-bold">Bạn chắc chắn muốn xóa entry này?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="px-2.5 py-0.5 rounded-[3px] bg-rose-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmingDelete(false)}
              className="px-2.5 py-0.5 rounded-[3px] text-[11px] font-bold cursor-pointer"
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

      {/* Entry body */}
      <div className="mt-3 space-y-1 text-[13px]">
        {lines.map((line, idx) => renderFormattedLine(line, idx))}
      </div>

      {/* Retro Dashed Like & Comment Action Bar */}
      {blogIdentifier && (
        <EntryActionBar
          blogIdentifier={blogIdentifier}
          entryId={entry.id}
          initialLikeCount={entry.likeCount}
          initialLiked={entry.viewerLiked}
          commentCount={commentCount}
          commentsOpen={commentsOpen}
          onToggleComments={() => setCommentsOpen((open) => !open)}
        />
      )}

      {/* Collapsible Flat Comments Panel */}
      {blogIdentifier && commentsOpen && (
        <CommentSection
          blogIdentifier={blogIdentifier}
          entryId={entry.id}
          onCommentCountChange={setCommentCount}
        />
      )}
    </article>
  );
}
