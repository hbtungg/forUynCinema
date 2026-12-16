'use client';

import { BLOG_FONT_MAP, normalizeBlogTheme } from '@/lib/blog';

/**
 * Reusable classic Yahoo! 360° framed module box with colored title bar
 * and crisp 1px border (solid or dashed, 0-4px radius).
 */
export function BlogModuleBox({ title, rightSlot = null, children, className = '', bodyClassName = '' }) {
  return (
    <section
      className={`overflow-hidden rounded-[2px] ${className}`}
      style={{
        backgroundColor: 'var(--blog-box-bg)',
        borderWidth: '1px',
        borderStyle: 'var(--blog-border-style)',
        borderColor: 'var(--blog-border)',
        color: 'var(--blog-text)',
      }}
    >
      {title && (
        <header
          className="flex items-center justify-between gap-2 px-3 py-1.5 text-[12px] font-bold tracking-wide select-none"
          style={{
            backgroundColor: 'var(--blog-titlebar-bg)',
            color: 'var(--blog-titlebar-text)',
            borderBottomWidth: '1px',
            borderBottomStyle: 'var(--blog-border-style)',
            borderBottomColor: 'var(--blog-border)',
          }}
        >
          <span className="truncate">{title}</span>
          {rightSlot && <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div>}
        </header>
      )}
      <div className={`p-3 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/**
 * Isolated Yahoo! 360° page shell:
 * - Full-viewport custom background (solid color + optional tiled background image)
 * - Centered 960px framed blog container
 * - Classic 2-column layout: 260px sidebar (left) + ~680px main column (right), 1-col on mobile
 * - Theme controlled purely via local CSS variables (never affects rest of Uynflix)
 */
export default function BlogShell({ theme, header, sidebar, main, footer = null }) {
  const t = normalizeBlogTheme(theme);
  const fontCss = BLOG_FONT_MAP[t.fontFamily]?.cssValue || BLOG_FONT_MAP.tahoma.cssValue;

  const cssVars = {
    '--blog-page-bg': t.pageBgColor,
    '--blog-box-bg': t.moduleBgColor,
    '--blog-titlebar-bg': t.titleBarBgColor,
    '--blog-titlebar-text': t.titleBarTextColor,
    '--blog-text': t.textColor,
    '--blog-link': t.linkColor,
    '--blog-border': t.borderColor,
    '--blog-border-style': t.borderStyle,
    '--blog-font': fontCss,
  };

  return (
    <div
      className="min-h-dvh w-full py-3 px-2.5 sm:px-4 sm:py-5"
      style={{
        ...cssVars,
        backgroundColor: 'var(--blog-page-bg)',
        backgroundImage: t.pageBgImageUrl ? `url("${t.pageBgImageUrl}")` : undefined,
        backgroundRepeat: t.pageBgImageUrl ? 'repeat' : undefined,
        backgroundPosition: 'top left',
        color: 'var(--blog-text)',
        fontFamily: 'var(--blog-font)',
        fontSize: '13px',
        lineHeight: 1.55,
      }}
    >
      <div className="mx-auto w-full max-w-[960px] space-y-3">
        {header}

        <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] gap-3 items-start">
          <aside className="space-y-3 min-w-0">{sidebar}</aside>
          <main className="space-y-3 min-w-0">{main}</main>
        </div>

        {footer}
      </div>
    </div>
  );
}
