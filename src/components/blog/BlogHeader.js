'use client';

import Link from 'next/link';
import { ArrowLeft, ExternalLink, Paintbrush, PenSquare, Sparkles } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import TitleBadge from '@/components/TitleBadge';
import { HitCounterBadge } from './HitCounter';

export default function BlogHeader({
  blog,
  owner,
  isOwner,
  embedded = false,
  onOpenEditor,
  onOpenCustomizer,
}) {
  const bannerUrl = blog?.theme?.headerBannerUrl || '';
  const publicPath = `/blog/${encodeURIComponent(blog?.slug || owner?.name || '')}`;

  return (
    <div className="space-y-3">
      {/* Consolidated single toolbar (public link + 1 Write Entry + 1 Customize Blog) */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 rounded-[4px] text-[12px]"
        style={{
          backgroundColor: 'var(--blog-box-bg)',
          borderWidth: '1px',
          borderStyle: 'var(--blog-border-style)',
          borderColor: 'var(--blog-border)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {embedded ? (
            <Link
              href={publicPath}
              className="inline-flex items-center gap-1.5 font-bold hover:underline truncate"
              style={{ color: 'var(--blog-link)' }}
            >
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Link công khai: /blog/{blog?.slug || owner?.name}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/account"
                className="inline-flex items-center gap-1 font-bold hover:underline shrink-0"
                style={{ color: 'var(--blog-link)' }}
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Về Hồ sơ
              </Link>
              <span className="opacity-45">|</span>
              <span className="truncate opacity-80 text-[11px] font-semibold">
                ✦ 360° Blog · /blog/{blog?.slug || owner?.name}
              </span>
            </>
          )}
        </div>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenEditor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[12px] font-bold cursor-pointer transition-transform hover:-translate-y-0.5"
              style={{
                background: 'var(--blog-banner-gradient)',
                color: '#FFFFFF',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'rgba(255,255,255,0.35)',
                boxShadow: '0 0 12px var(--blog-glow)',
              }}
            >
              <PenSquare className="size-3.5" aria-hidden="true" />
              Viết Entry mới
            </button>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[12px] font-bold cursor-pointer hover:opacity-85 transition-opacity"
              style={{
                backgroundColor: 'var(--blog-titlebar-bg)',
                color: 'var(--blog-titlebar-text)',
                borderWidth: '1px',
                borderStyle: 'var(--blog-border-style)',
                borderColor: 'var(--blog-border)',
              }}
            >
              <Paintbrush className="size-3.5" aria-hidden="true" />
              Trang trí Blog
            </button>
          </div>
        )}
      </div>

      {/* Vibrant Y2K Blog Banner with Owner Avatar+Frame, TitleBadge & LED Hit Counter */}
      <header
        className="relative overflow-hidden rounded-[4px]"
        style={{
          background: 'var(--blog-banner-gradient)',
          borderWidth: '1px',
          borderStyle: 'var(--blog-border-style)',
          borderColor: 'var(--blog-border)',
          boxShadow: '0 0 22px var(--blog-glow)',
        }}
      >
        {bannerUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bannerUrl}
              alt={blog?.blogTitle || 'Ảnh bìa blog'}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(105deg, rgba(10,6,24,0.78) 0%, rgba(10,6,24,0.48) 55%, rgba(10,6,24,0.68) 100%)',
              }}
            />
          </>
        )}

        {/* Decorative Y2K sparkle dots */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 right-36 text-white/40 text-xs select-none hidden sm:inline"
        >
          ✦ ✧ ⋆
        </span>

        <div className="relative z-10 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="shrink-0 hidden sm:block">
              <UserAvatar
                name={owner?.name || 'Thành viên'}
                avatarUrl={owner?.avatarUrl || null}
                frameId={owner?.equippedFrameId || null}
                size="lg"
                isAdmin={owner?.isAdmin}
              />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-[3px] bg-black/40 border border-white/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  <Sparkles className="size-3 text-amber-300" aria-hidden="true" />
                  360° Wall
                </span>
                {owner?.equippedTitleId && (
                  <TitleBadge titleId={owner.equippedTitleId} size="xs" />
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] break-words">
                {blog?.blogTitle || `Góc nhỏ của ${owner?.name}`}
              </h1>

              {blog?.blogSubtitle && (
                <p className="text-[12px] sm:text-[13px] text-white/90 drop-shadow-sm break-words max-w-2xl">
                  {blog.blogSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0 self-start sm:self-end">
            <HitCounterBadge count={blog?.visitCount || 0} />
          </div>
        </div>
      </header>
    </div>
  );
}
