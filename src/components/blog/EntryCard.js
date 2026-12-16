'use client';

import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  BLOG_CATEGORY_MAP,
  BLOG_MOOD_MAP,
  formatBlogDateTime,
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
              className="underline hover:opacity-80"
              style={{ color: 'var(--blog-link)' }}
            >
              {tok.label}
            </a>
          );
        }
        if (tok.type === 'image') {
          return (
            <span key={idx} className="block my-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tok.src}
                alt={tok.alt}
                loading="lazy"
                className="max-w-full max-h-[460px] object-contain rounded-[2px]"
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
  isOwner,
  isLast = false,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
      {/* Title & Owner actions */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-[16px] font-bold leading-snug break-words" style={{ color: 'var(--blog-link)' }}>
          {entry.title}
        </h3>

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
              className="inline-flex items-center gap-1 font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              Xóa
            </button>
          </div>
        )}
      </div>

      {/* Inline delete confirmation */}
      {isOwner && confirmingDelete && (
        <div
          className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-[2px] text-[12px]"
          style={{
            backgroundColor: 'var(--blog-page-bg)',
            borderWidth: '1px',
            borderStyle: 'dashed',
            borderColor: '#d9534f',
          }}
        >
          <span className="font-bold">Bạn chắc chắn muốn xóa entry này?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="px-2.5 py-0.5 rounded-[2px] bg-rose-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmingDelete(false)}
              className="px-2.5 py-0.5 rounded-[2px] text-[11px] font-bold cursor-pointer"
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

      {/* Detailed timestamp & Mood | Category line */}
      <div className="mt-1 space-y-0.5 text-[11px] opacity-80">
        <p>{formatBlogDateTime(entry.createdAt)}</p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span>
            <strong>Tâm trạng:</strong> {mood.emoji} {mood.label}
          </span>
          <span className="opacity-45">|</span>
          <span>
            <strong>Chuyên mục:</strong> {category.label}
          </span>
        </p>
      </div>

      {/* Entry body */}
      <div className="mt-3 space-y-1 text-[13px]">
        {lines.map((line, idx) => renderFormattedLine(line, idx))}
      </div>
    </article>
  );
}
