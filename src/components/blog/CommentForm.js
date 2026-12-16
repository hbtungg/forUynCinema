'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Send } from 'lucide-react';
import { BLOG_LIMITS } from '@/lib/blog';
import { authHref } from '@/lib/authNavigation';

/**
 * Retro Blog 360° comment composer (max 500 chars, Ctrl+Enter submit, guest prompt).
 */
export default function CommentForm({ onSubmit }) {
  const { status } = useSession();
  const pathname = usePathname();
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (status !== 'authenticated') {
    return (
      <div
        className="rounded-[4px] px-3 py-2.5 text-[12px] flex flex-wrap items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--blog-box-bg)',
          borderWidth: '1px',
          borderStyle: 'dashed',
          borderColor: 'var(--blog-border)',
        }}
      >
        <span className="opacity-90">
          Bạn cần đăng nhập để viết bình luận vào bài viết này.
        </span>
        <Link
          href={authHref('/login', pathname || '/home')}
          className="px-2.5 py-1 rounded-[3px] text-[11px] font-bold transition hover:brightness-110"
          style={{
            backgroundColor: 'var(--blog-titlebar-bg)',
            color: 'var(--blog-titlebar-text)',
          }}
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
        className="w-full rounded-[4px] px-3 py-2 text-[12.5px] leading-relaxed resize-y focus:outline-none"
        style={{
          backgroundColor: 'var(--blog-box-bg)',
          color: 'var(--blog-text)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--blog-border)',
        }}
      />

      {error && <p className="text-[11px] font-bold text-rose-400">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="opacity-70 font-mono">
          {content.length}/{BLOG_LIMITS.commentContent} ký tự • Ctrl+Enter để gửi
        </span>
        <button
          type="submit"
          disabled={submitting || trimmedLen === 0 || isTooLong}
          className="inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1 font-bold transition hover:brightness-110 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--blog-titlebar-bg)',
            color: 'var(--blog-titlebar-text)',
          }}
        >
          <Send className="size-3" aria-hidden="true" />
          <span>{submitting ? 'Đang gửi...' : 'Gửi'}</span>
        </button>
      </div>
    </form>
  );
}
