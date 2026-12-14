'use client';

import { getTitleById } from '@/lib/gamification';

const SIZE_CLASSES = {
  xs: 'text-[10px] px-1.5 py-0.5 gap-1',
  sm: 'text-[11px] px-2 py-0.5 gap-1',
  md: 'text-xs px-2.5 py-1 gap-1.5',
};

export default function TitleBadge({ titleId, size = 'sm', className = '' }) {
  const title = getTitleById(titleId);
  if (!title) return null;

  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const rightIcon = title.rightIcon || (title.id === 'admin_sovereign' ? '⚡' : null);

  return (
    <span
      className={`uyn-title-badge ${title.effectClass} ${sizeCls} ${className}`.trim()}
      title={title.description}
    >
      {title.icon && (
        <span className="uyn-title-icon shrink-0" aria-hidden="true">
          {title.icon}
        </span>
      )}
      <span className="uyn-title-text">{title.label}</span>
      {rightIcon && (
        <span className="uyn-title-icon shrink-0" aria-hidden="true">
          {rightIcon}
        </span>
      )}
    </span>
  );
}
