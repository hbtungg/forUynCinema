'use client';

import { getTitleById } from '@/lib/gamification';

const SIZE_CLASSES = {
  xs: 'text-[11px] px-2 py-[2.5px] gap-1',
  sm: 'text-[12px] px-2.5 py-[3.5px] gap-1.5',
  md: 'text-[13px] px-3 py-1 gap-1.5',
};

const ICON_SIZE_CLASSES = {
  xs: 'size-3',
  sm: 'size-3.5',
  md: 'size-4',
};

/**
 * Crisp vector SVG glyphs matching our custom SVG avatar frame language.
 * Falls back to title.icon if a future title doesn't have a custom glyph.
 */
function TitleGlyph({ titleId, position = 'left', size = 'sm' }) {
  const cls = `${ICON_SIZE_CLASSES[size] || ICON_SIZE_CLASSES.sm} shrink-0`;

  switch (titleId) {
    case 'admin_sovereign':
      // Sovereign Obsidian-Gold-Crimson Diadem (left) & Blade Diamond (right)
      if (position === 'right') {
        return (
          <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
            <path d="M8 1.5L13 8L8 14.5L3 8L8 1.5Z" fill="#dc2626" stroke="#fde68a" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M8 4.8L10.2 8L8 11.2L5.8 8L8 4.8Z" fill="#fff7d6" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M2 12L3.5 5.5L6.5 8.5L8 2.5L9.5 8.5L12.5 5.5L14 12H2Z" fill="#09090b" stroke="#fde68a" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="8,7.2 9.4,9.2 8,11.2 6.6,9.2" fill="#ef4444" />
        </svg>
      );

    case 'limited_vo_iu_tung':
      if (position === 'right') {
        return (
          <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
            <path
              d="M8 13.8C8 13.8 2.2 10.2 2.2 6.2C2.2 4.3 3.7 2.8 5.5 2.8C6.6 2.8 7.5 3.4 8 4.3C8.5 3.4 9.4 2.8 10.5 2.8C12.3 2.8 13.8 4.3 13.8 6.2C13.8 10.2 8 13.8 8 13.8Z"
              fill="#ff2a85"
              stroke="#fef08a"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M2 12.2L3.4 5.5L6.4 8.5L8 3L9.6 8.5L12.6 5.5L14 12.2H2Z" fill="#f9a8d4" stroke="#fef08a" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="8" cy="2.6" r="1.2" fill="#ffffff" />
        </svg>
      );

    case 'weekly_king':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M2 12.5L3.5 5L6.5 8.5L8 2.5L9.5 8.5L12.5 5L14 12.5H2Z" fill="#d6b87a" stroke="#fef3c7" strokeWidth="1.1" strokeLinejoin="round" />
        </svg>
      );

    case 'weekly_xp_king':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M9.2 1.8L3.4 9H7.6L6.8 14.2L12.6 7H8.4L9.2 1.8Z" fill="#7dd3fc" stroke="#e0f2fe" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    case 'monthly_watch_king':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M4.5 2.5H11.5V6.5C11.5 8.4 9.9 10 8 10C6.1 10 4.5 8.4 4.5 6.5V2.5Z" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1" strokeLinejoin="round" />
          <path d="M8 10V13M5.5 13.5H10.5" stroke="#e2e8f0" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'monthly_xp_king':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M8 1.4L9.9 6.1L14.6 8L9.9 9.9L8 14.6L6.1 9.9L1.4 8L6.1 6.1L8 1.4Z" fill="#c4b5fd" stroke="#f5f3ff" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    case 'alltime_watch_king':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M1.8 12.2L3.2 4.8L6.4 8.2L8 2.2L9.6 8.2L12.8 4.8L14.2 12.2H1.8Z" fill="#eab308" stroke="#fef9c3" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="8" cy="10.2" r="1.1" fill="#18181b" />
        </svg>
      );

    case 'alltime_xp_king':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M8 1.5L13.5 6.2L8 14.5L2.5 6.2L8 1.5Z" fill="#e2e8f0" stroke="#fef3c7" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M2.5 6.2H13.5M8 1.5L6.2 6.2L8 14.5L9.8 6.2L8 1.5Z" stroke="#94a3b8" strokeWidth="0.7" />
        </svg>
      );

    case 'title_director':
      // Art Deco 5-point Prestige Star
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M8 1.5L9.9 5.8L14.5 6.2L11 9.3L12.1 14L8 11.5L3.9 14L5 9.3L1.5 6.2L6.1 5.8L8 1.5Z" fill="#fcd34d" stroke="#78350f" strokeWidth="0.9" strokeLinejoin="round" />
        </svg>
      );

    case 'title_night_owl':
      // Cursed Domain Seal Crescent
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M11.8 10.6A5.2 5.2 0 0 1 5.4 4.2A5.2 5.2 0 1 0 11.8 10.6Z" fill="#c4b5fd" stroke="#8b5cf6" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="11.5" cy="4.2" r="1.2" fill="#ffffff" />
        </svg>
      );

    case 'title_marathon':
    case 'title_streak_7':
    case 'title_streak_30':
    case 'title_streak_3':
      // Sculpted Flame Crest
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path
            d="M8.4 1.6C8.8 4.4 12.6 5.9 12.6 9.6C12.6 12.3 10.6 14.3 8 14.3C5.4 14.3 3.4 12.3 3.4 9.6C3.4 7.7 4.4 6 5.7 4.9C5.5 6.5 6.4 7.4 7.1 7.6C6.7 5.5 7.2 3.3 8.4 1.6Z"
            fill="currentColor"
          />
          <path d="M8 9.2C9.2 10.1 9.6 11.1 9.6 12C9.6 13 8.9 13.7 8 13.7C7.1 13.7 6.4 13 6.4 12C6.4 11.1 6.8 10.1 8 9.2Z" fill="#fef9c3" />
        </svg>
      );

    case 'title_legend':
      // Cosmic 4-point Astral Star
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M8 1.2L9.8 6.2L14.8 8L9.8 9.8L8 14.8L6.2 9.8L1.2 8L6.2 6.2L8 1.2Z" fill="#93c5fd" stroke="#ffffff" strokeWidth="0.9" strokeLinejoin="round" />
        </svg>
      );

    case 'title_wp_crowd':
    case 'title_wp_host':
      // Mecha / Cinema Signal Hexagon
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <polygon points="8,1.6 13.5,4.8 13.5,11.2 8,14.4 2.5,11.2 2.5,4.8" stroke="currentColor" strokeWidth="1.4" fill="none" />
          <polygon points="6.6,5.6 11,8 6.6,10.4" fill="currentColor" />
        </svg>
      );

    case 'title_wp_chat':
      // Neon Cyber Pulse Bolt
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M9.2 1.5L3.5 9H8L6.8 14.5L12.5 7H8L9.2 1.5Z" fill="#22d3ee" stroke="#f472b6" strokeWidth="0.8" strokeLinejoin="round" />
        </svg>
      );

    case 'title_newbie':
    case 'title_binge_rookie':
    case 'title_collector':
    case 'title_binge_pro':
    case 'title_dedicated':
      // Sleek Cinema Film Clapper / Play Emblem
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <rect x="2" y="3" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
          <polygon points="6.5,5.6 11,8 6.5,10.4" fill="currentColor" />
        </svg>
      );

    case 'limited_noel_2026':
      if (position === 'right') {
        return (
          <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
            <path d="M8 1.5L12.8 8H9.8L13.5 13H2.5L6.2 8H3.2L8 1.5Z" fill="#22c55e" stroke="#fde047" strokeWidth="0.9" strokeLinejoin="round" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M8 1.5V14.5M1.5 8H14.5M3.4 3.4L12.6 12.6M12.6 3.4L3.4 12.6" stroke="#bae6fd" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'limited_tet_2027':
      if (position === 'right') {
        return (
          <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
            <circle cx="8" cy="4.2" r="2.4" fill="#fde047" />
            <circle cx="11.6" cy="6.8" r="2.4" fill="#facc15" />
            <circle cx="10.2" cy="11.1" r="2.4" fill="#fde047" />
            <circle cx="5.8" cy="11.1" r="2.4" fill="#facc15" />
            <circle cx="4.4" cy="6.8" r="2.4" fill="#fde047" />
            <circle cx="8" cy="8" r="1.4" fill="#dc2626" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <rect x="6" y="1.8" width="4" height="1.5" rx="0.7" fill="#facc15" />
          <ellipse cx="8" cy="7.8" rx="4.8" ry="4.4" fill="#dc2626" stroke="#fde047" strokeWidth="1" />
          <rect x="6.2" y="12" width="3.6" height="1.4" rx="0.6" fill="#facc15" />
          <line x1="8" y1="13.4" x2="8" y2="15" stroke="#ef4444" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'limited_vip_founder':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <polygon points="4.5,2.5 11.5,2.5 14.2,6.2 8,14 1.8,6.2" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.1" strokeLinejoin="round" />
        </svg>
      );

    case 'limited_soulmate':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
          <path d="M11.6 10.6A5 5 0 0 1 5.4 4.4A5 5 0 1 0 11.6 10.6Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
        </svg>
      );

    default:
      return null;
  }
}

export default function TitleBadge({ titleId, size = 'sm', className = '', showTooltip = false }) {
  const title = getTitleById(titleId);
  if (!title) return null;

  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const hasRightGlyph = Boolean(
    title.rightIcon ||
      title.id === 'admin_sovereign' ||
      title.id === 'limited_vo_iu_tung' ||
      title.id === 'limited_noel_2026' ||
      title.id === 'limited_tet_2027'
  );
  const leftSvg = TitleGlyph({ titleId: title.id, position: 'left', size });
  const rightSvg = hasRightGlyph ? TitleGlyph({ titleId: title.id, position: 'right', size }) : null;
  const shouldRenderTooltip = Boolean(showTooltip && title.description);

  const badge = (
    <span
      data-rarity={title.rarity || 'common'}
      className={`uyn-title-badge ${title.effectClass} ${sizeCls} ${className}`.trim()}
      title={shouldRenderTooltip ? undefined : title.description}
    >
      {(leftSvg || title.icon) && (
        <span className="uyn-title-icon inline-flex items-center justify-center shrink-0" aria-hidden="true">
          {leftSvg || title.icon}
        </span>
      )}
      <span className="uyn-title-text">{title.label}</span>
      {(rightSvg || title.rightIcon) && (
        <span className="uyn-title-icon inline-flex items-center justify-center shrink-0" aria-hidden="true">
          {rightSvg || title.rightIcon}
        </span>
      )}
    </span>
  );

  if (!shouldRenderTooltip) return badge;

  return (
    <span className="uyn-title-tooltip-wrap relative inline-flex items-center align-middle group/title-badge">
      {badge}
      <span
        role="tooltip"
        className="uyn-title-tooltip pointer-events-none invisible opacity-0 group-hover/title-badge:visible group-hover/title-badge:opacity-100 group-focus-within/title-badge:visible group-focus-within/title-badge:opacity-100"
      >
        {title.description}
      </span>
    </span>
  );
}
