'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, ExternalLink, Pencil, PenSquare, Sparkles } from 'lucide-react';
import { HitCounterBadge } from './HitCounter';

export default function BlogHeader({
  blog,
  owner,
  isOwner,
  embedded = false,
  onOpenEditor,
  onOpenCustomizer,
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);
  const displaySlug = blog?.slug || owner?.name || '';
  const publicPath = `/blog/${encodeURIComponent(displaySlug)}`;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
    const fullUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${publicPath}` : publicPath;
    let ok = false;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = fullUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        ok = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1500);
    }
  };

  const copyButton = (
    <button
      type="button"
      onClick={handleCopyLink}
      aria-label="Sao chép liên kết Blog"
      title={copied ? 'Đã sao chép liên kết' : 'Sao chép liên kết Blog'}
      className={`inline-flex items-center gap-1 rounded-[var(--theme-radius-btn)] border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
        copied
          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
          : 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/75 text-zinc-300 hover:text-white hover:border-[var(--theme-border-strong)]'
      }`}
    >
      {copied ? (
        <>
          <Check className="size-3" aria-hidden="true" />
          <span>Đã chép</span>
        </>
      ) : (
        <>
          <Copy className="size-3" aria-hidden="true" />
          {!isOwner && <span>Sao chép link</span>}
        </>
      )}
    </button>
  );

  return (
    <header className="relative overflow-hidden rounded-[var(--theme-radius-card)] cinema-panel">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--theme-border-strong)] to-transparent"
      />

      {/* Integrated compact top strip: 360° badge + Public Link / Copy + Owner Actions */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-2.5 border-b border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/30 text-xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-[var(--theme-radius-badge)] bg-[var(--theme-surface-elevated)] border border-[var(--theme-border)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-200 shrink-0">
            <Sparkles className="size-3 text-[var(--theme-accent)]" aria-hidden="true" />
            360° Wall
          </span>

          {embedded ? (
            <div className="inline-flex items-center gap-1.5 min-w-0">
              <Link
                href={publicPath}
                className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 hover:text-white hover:underline truncate transition-colors"
              >
                <ExternalLink className="size-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
                <span className="truncate">Link công khai: /blog/{displaySlug}</span>
              </Link>
              {copyButton}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 min-w-0">
              <Link
                href="/account"
                className="inline-flex items-center gap-1 font-semibold text-zinc-200 hover:text-white hover:underline shrink-0 transition-colors"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Về Hồ sơ
              </Link>
              <span className="text-zinc-500">|</span>
              <span className="truncate text-zinc-300 text-[11px] font-medium">
                /blog/{displaySlug}
              </span>
              {isOwner && copyButton}
            </div>
          )}
        </div>

        {isOwner ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenEditor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] text-xs font-semibold cursor-pointer transition hover:opacity-90"
            >
              <PenSquare className="size-3.5" aria-hidden="true" />
              Viết Entry mới
            </button>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] hover:border-[var(--theme-border-strong)] hover:bg-[var(--theme-surface-hover)] text-xs font-semibold cursor-pointer transition-colors"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Sửa thông tin Blog
            </button>
          </div>
        ) : (
          !embedded && <div className="shrink-0">{copyButton}</div>
        )}
      </div>

      {/* Main 360° Wall Title + Hit Counter */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--theme-text)] tracking-tight break-words">
            {blog?.blogTitle || `Góc nhỏ của ${owner?.name}`}
          </h1>

          {blog?.blogSubtitle && (
            <p className="text-xs sm:text-sm text-zinc-300 break-words max-w-2xl leading-relaxed">
              {blog.blogSubtitle}
            </p>
          )}
        </div>

        <div className="shrink-0 self-start sm:self-end">
          <HitCounterBadge count={blog?.visitCount || 0} />
        </div>
      </div>
    </header>
  );
}
