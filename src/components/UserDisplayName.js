'use client';

import { getNameColorById } from '@/lib/gamification';

/**
 * Shared username renderer synced with the Cosmetics (Trang bị) Name Color system.
 * Falls back cleanly to inherited/default text color when colorId is null or invalid.
 */
export default function UserDisplayName({
  name,
  colorId = null,
  as: Component = 'span',
  className = '',
  title,
  ...rest
}) {
  const displayText = name || 'Thành viên';
  const preset = getNameColorById(colorId);
  const effectClass = preset ? `uyn-name-color ${preset.effectClass}` : '';

  return (
    <Component
      data-name-color={preset?.id || 'default'}
      className={`${effectClass} ${className}`.trim()}
      title={title}
      {...rest}
    >
      {displayText}
    </Component>
  );
}
