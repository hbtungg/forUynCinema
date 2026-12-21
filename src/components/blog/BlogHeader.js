'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, ExternalLink, Pencil, PenSquare } from 'lucide-react';
import { ThemeButton } from '@/components/theme';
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
      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-[var(--theme-radius-control)] border px-2.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
        copied
          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
          : 'border-[var(--theme-border)] bg-white/[0.04] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:border-[var(--theme-border-strong)]'
      }`}
    >
      {copied ? (
        <>
          <Check className="size-3.5" aria-hidden="true" />
          <span>Đã chép</span>
        </>
      ) : (
        <>
          <Copy className="size-3.5" aria-hidden="true" />
          {!isOwner && <span>Sao chép link</span>}
        </>
      )}
    </button>
  );

  return (
    <header className="border-b border-[var(--theme-border)]">
      {/* Integrated compact top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3 border-b border-[var(--theme-border)] bg-white/[0.02] text-xs">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="text-xs font-semibold text-[var(--theme-text)] shrink-0">
            360° Wall
          </span>

          <span className="text-[var(--theme-border-strong)]" aria-hidden="true">·</span>

          {embedded ? (
            <div className="inline-flex items-center gap-2 min-w-0">
              <Link
                href={publicPath}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:underline truncate transition-colors"
              >
                <ExternalLink className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                <span className="truncate">/blog/{displaySlug}</span>
              </Link>
              {copyButton}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 min-w-0">
              <Link
                href="/account"
                className="inline-flex items-center gap-1 font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:underline shrink-0 transition-colors"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Về Hồ sơ
              </Link>
              <span className="text-[var(--theme-border-strong)]" aria-hidden="true">·</span>
              <span className="truncate text-[var(--theme-text-muted)]">
                /blog/{displaySlug}
              </span>
              {isOwner && copyButton}
            </div>
          )}
        </div>

        {isOwner ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ThemeButton
              size="sm"
              material="tinted"
              className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]"
              icon={<PenSquare className="size-3.5" aria-hidden="true" />}
              iconPosition="start"
              onClick={onOpenEditor}
            >
              Viết Entry mới
            </ThemeButton>
            <ThemeButton
              size="sm"
              material="clear"
              icon={<Pencil className="size-3.5" aria-hidden="true" />}
              iconPosition="start"
              onClick={onOpenCustomizer}
            >
              Sửa thông tin
            </ThemeButton>
          </div>
        ) : (
          !embedded && <div className="shrink-0">{copyButton}</div>
        )}
      </div>

      {/* Editorial Journal Title + Minimal Visit Counter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-5 py-5 sm:px-6">
        <div className="min-w-0 space-y-1">
          <h2 className="text-xl sm:text-2xl font-semibold text-[var(--theme-text)] tracking-tight break-words">
            {blog?.blogTitle || `Góc nhỏ của ${owner?.name}`}
          </h2>

          {blog?.blogSubtitle && (
            <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] break-words max-w-2xl leading-relaxed">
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
