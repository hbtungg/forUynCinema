'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Send } from 'lucide-react';
import { BLOG_LIMITS } from '@/lib/blog';
import { authHref } from '@/lib/authNavigation';

/**
 * Theme-synced Blog 360° comment composer (max 500 chars, Ctrl+Enter submit, auto-focus support).
 */
export default function CommentForm({ onSubmit, autoFocus = false }) {
  const { status } = useSession();
  const pathname = usePathname();
  const textareaRef = useRef(null);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (autoFocus && status === 'authenticated') {
      textareaRef.current?.focus();
    }
  }, [autoFocus, status]);

  if (status !== 'authenticated') {
    return (
      <div className="rounded-[var(--theme-radius-btn)] px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 bg-[var(--theme-surface-elevated)]/60 border border-dashed border-[var(--theme-border)]">
        <span className="text-[var(--theme-text-muted)]">
          Bạn cần đăng nhập để viết bình luận vào bài viết này.
        </span>
        <Link
          href={authHref('/login', pathname || '/home')}
          className="px-3 py-1 rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] text-[11px] font-semibold transition hover:opacity-90"
        >
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  const trimmedLen = content.trim().length;
  const isTooLong = content.length > BLOG_LIMITS.commentContent;

  const submitNow = async () => {
    if (submitting || trimmedLen === 0 || isTooLong) return;
    setSubmitting(true);
    setError('');
    try {
      await onSubmit(content);
      setContent('');
    } catch (err) {
      setError(err?.message || 'Không thể gửi bình luận.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void submitNow();
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    void submitNow();
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-2">
      <textarea
        ref={textareaRef}
        rows={2}
        value={content}
        maxLength={BLOG_LIMITS.commentContent}
        onChange={(e) => {
          setContent(e.target.value);
          if (error) setError('');
        }}
        onKeyDown={handleKeyDown}
        placeholder="Viết vài dòng chia sẻ... (Ctrl + Enter để gửi nhanh)"
        disabled={submitting}
        className="w-full rounded-[var(--theme-radius-btn)] px-3 py-2 text-xs leading-relaxed resize-y bg-[var(--theme-surface)] text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)] border border-[var(--theme-border)] focus:outline-none focus:border-[var(--theme-border-strong)] disabled:opacity-50"
      />

      {error && <p className="text-[11px] font-semibold text-rose-400">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-[var(--theme-text-muted)] font-mono">
          {content.length}/{BLOG_LIMITS.commentContent} ký tự • Ctrl+Enter để gửi
        </span>
        <button
          type="submit"
          disabled={submitting || trimmedLen === 0 || isTooLong}
          className="inline-flex items-center gap-1.5 rounded-[var(--theme-radius-btn)] px-3 py-1 bg-[var(--theme-accent)] text-[var(--theme-on-accent)] font-semibold transition hover:opacity-90 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Send className="size-3" aria-hidden="true" />
          <span>{submitting ? 'Đang gửi...' : 'Gửi'}</span>
        </button>
      </div>
    </form>
  );
}
