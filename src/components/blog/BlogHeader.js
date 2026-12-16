'use client';

import Link from 'next/link';
import { ArrowLeft, ExternalLink, Pencil, PenSquare, Sparkles } from 'lucide-react';
import { HitCounterBadge } from './HitCounter';

export default function BlogHeader({
  blog,
  owner,
  isOwner,
  embedded = false,
  onOpenEditor,
  onOpenCustomizer,
}) {
  const publicPath = `/blog/${encodeURIComponent(blog?.slug || owner?.name || '')}`;

  return (
    <div className="space-y-3.5">
      {/* Compact top toolbar synced with global theme tokens */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-[var(--theme-radius-card)] cinema-panel text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {embedded ? (
            <Link
              href={publicPath}
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--theme-text)] hover:text-[var(--theme-accent)] hover:underline truncate transition-colors"
            >
              <ExternalLink className="size-3.5 shrink-0 text-[var(--theme-text-muted)]" aria-hidden="true" />
              <span className="truncate">Link công khai: /blog/{blog?.slug || owner?.name}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/account"
                className="inline-flex items-center gap-1 font-semibold text-[var(--theme-text)] hover:text-[var(--theme-accent)] hover:underline shrink-0 transition-colors"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Về Hồ sơ
              </Link>
              <span className="text-[var(--theme-text-muted)]/50">|</span>
              <span className="truncate text-[var(--theme-text-muted)] text-[11px] font-medium">
                Blog 360° · /blog/{blog?.slug || owner?.name}
              </span>
            </>
          )}
        </div>

        {isOwner && (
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
        )}
      </div>

      {/* Clean theme-synced Blog Banner */}
      <header className="relative overflow-hidden rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--theme-border-strong)] to-transparent"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded-[var(--theme-radius-badge)] bg-[var(--theme-surface-elevated)] border border-[var(--theme-border)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-muted)]">
              <Sparkles className="size-3 text-[var(--theme-accent)]" aria-hidden="true" />
              360° Wall
            </span>

            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--theme-text)] tracking-tight break-words">
              {blog?.blogTitle || `Góc nhỏ của ${owner?.name}`}
            </h1>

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
    </div>
  );
}
