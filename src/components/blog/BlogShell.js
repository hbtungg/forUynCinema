'use client';

import { BLOG_FONT_MAP, BLOG_PRESETS, normalizeBlogTheme } from '@/lib/blog';

/**
 * Classic Yahoo! 360° framed module box with colored title bar
 * and crisp 1px border (solid or dashed, 2-4px radius) + subtle Y2K glow.
 */
export function BlogModuleBox({ title, rightSlot = null, children, className = '', bodyClassName = '' }) {
  return (
    <section
      className={`overflow-hidden rounded-[4px] ${className}`}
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
          className="flex items-center justify-between gap-2 px-3.5 py-2 text-[12px] font-bold tracking-wide select-none"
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
      <div className={`p-3.5 sm:p-4 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/**
 * Full-width Yahoo! 360° / Y2K blog workspace wrapper.
 * - Spans 100% of its parent column (flush with /account tabs or public blog main column)
 * - Injects all --blog-* CSS variables locally so it never leaks to other Uynflix pages
 */
export default function BlogShell({ theme, children }) {
  const t = normalizeBlogTheme(theme);
  const presetMeta = BLOG_PRESETS[t.preset] || BLOG_PRESETS['cyber-neon'];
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
    '--blog-banner-gradient':
      presetMeta.bannerGradient ||
      `linear-gradient(125deg, ${t.titleBarBgColor} 0%, ${t.borderColor} 100%)`,
    '--blog-blast-gradient':
      presetMeta.blastGradient ||
      'linear-gradient(90deg, rgba(236,72,153,0.18) 0%, rgba(34,211,238,0.14) 100%)',
    '--blog-glow': presetMeta.glowColor || 'rgba(236, 72, 153, 0.28)',
  };

  return (
    <div
      className="w-full rounded-[6px] p-3 sm:p-4 space-y-3.5 overflow-hidden"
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
        borderWidth: '1px',
        borderStyle: 'var(--blog-border-style)',
        borderColor: 'var(--blog-border)',
        boxShadow: '0 0 24px var(--blog-glow)',
      }}
    >
      {children}
    </div>
  );
}
