'use client';

import Link from 'next/link';
import { ArrowLeft, ExternalLink, Paintbrush, PenSquare } from 'lucide-react';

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
    <div className="space-y-2.5">
      {/* Classic compact top utility strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-[2px] text-[12px]"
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
              className="inline-flex items-center gap-1 font-bold hover:underline"
              style={{ color: 'var(--blog-link)' }}
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              Link công khai: /blog/{blog?.slug || owner?.name}
            </Link>
          ) : (
            <>
              <Link
                href="/account"
                className="inline-flex items-center gap-1 font-bold hover:underline"
                style={{ color: 'var(--blog-link)' }}
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Về Hồ sơ
              </Link>
              <span className="opacity-45">|</span>
              <span className="truncate opacity-75 text-[11px]">
                360° Blog · /blog/{blog?.slug || owner?.name}
              </span>
            </>
          )}
        </div>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenEditor}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[11px] font-bold cursor-pointer hover:opacity-90 transition-opacity"
              style={{
                backgroundColor: 'var(--blog-titlebar-bg)',
                color: 'var(--blog-titlebar-text)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-border)',
              }}
            >
              <PenSquare className="size-3" aria-hidden="true" />
              Viết Entry mới
            </button>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] text-[11px] font-bold cursor-pointer hover:opacity-85 transition-opacity"
              style={{
                backgroundColor: 'var(--blog-box-bg)',
                color: 'var(--blog-text)',
                borderWidth: '1px',
                borderStyle: 'var(--blog-border-style)',
                borderColor: 'var(--blog-border)',
              }}
            >
              <Paintbrush className="size-3" aria-hidden="true" />
              Trang trí Blog
            </button>
          </div>
        )}
      </div>

      {/* Classic Blog Banner Box */}
      <header
        className="overflow-hidden rounded-[2px]"
        style={{
          backgroundColor: 'var(--blog-box-bg)',
          borderWidth: '1px',
          borderStyle: 'var(--blog-border-style)',
          borderColor: 'var(--blog-border)',
        }}
      >
        {bannerUrl ? (
          <div className="relative h-[160px] sm:h-[210px] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bannerUrl}
              alt={blog?.blogTitle || 'Ảnh bìa blog'}
              className="h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 flex flex-col justify-end p-4 sm:p-5"
              style={{
                background: 'linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.22) 60%, transparent 100%)',
              }}
            >
              <h1 className="text-xl sm:text-2xl font-bold text-white drop-shadow-sm break-words">
                {blog?.blogTitle || `Góc nhỏ của ${owner?.name}`}
              </h1>
              {blog?.blogSubtitle && (
                <p className="mt-0.5 text-[12px] sm:text-[13px] text-white/90 drop-shadow-sm break-words">
                  {blog.blogSubtitle}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div
            className="px-4 py-5 sm:px-6 sm:py-6"
            style={{
              backgroundColor: 'var(--blog-titlebar-bg)',
              color: 'var(--blog-titlebar-text)',
            }}
          >
            <h1 className="text-xl sm:text-2xl font-bold break-words">
              {blog?.blogTitle || `Góc nhỏ của ${owner?.name}`}
            </h1>
            {blog?.blogSubtitle && (
              <p className="mt-1 text-[12px] sm:text-[13px] opacity-90 break-words">
                {blog.blogSubtitle}
              </p>
            )}
          </div>
        )}
      </header>
    </div>
  );
}
