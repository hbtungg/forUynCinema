'use client';

import dynamic from 'next/dynamic';
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassTabs = dynamic(
  () => import('@/components/liquid-glass/glass-tabs').then((m) => m.GlassTabs),
  { ssr: false }
);

const SIZES = {
  sm: 'h-7 px-3 text-xs gap-1.5 [&_svg]:size-3.5',
  md: 'h-8 px-3.5 text-[13px] gap-1.5 [&_svg]:size-4',
  lg: 'h-10 px-4 text-sm gap-2 [&_svg]:size-4',
};

export function ThemeTabs({
  options,
  value,
  onValueChange,
  orientation = 'horizontal',
  name,
  size = 'md',
  highlightClassName = 'bg-white dark:bg-neutral-700',
  className = '',
  ...aria
}) {
  const glassActive = useGlassActive();
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <LazyGlassTabs
        options={options}
        value={value}
        onValueChange={onValueChange}
        orientation={orientation}
        name={name}
        size={size}
        highlightClassName={highlightClassName}
        className={className}
        {...aria}
      />
    );
  }

  const vertical = orientation === 'vertical';
  const trackStyle =
    theme === 'netflix'
      ? 'bg-[var(--theme-surface-elevated)] border border-[var(--theme-border)]'
      : 'glass-btn-surface';

  const activePillStyle =
    theme === 'netflix'
      ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
      : 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)] shadow-[0_2px_10px_rgb(0_0_0/0.25)]';

  return (
    <SegmentedControl
      aria-label={aria['aria-label']}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
      orientation={orientation}
      name={name}
      className={`relative isolate inline-flex ${vertical ? 'flex-col items-stretch' : 'items-center'} gap-1 rounded-[var(--theme-radius-control)] p-1 ${trackStyle} ${className}`}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <SegmentedControlItem
            key={o.value}
            value={o.value}
            aria-label={o['aria-label']}
            className={`relative inline-flex cursor-pointer items-center justify-center rounded-[var(--theme-radius-control)] font-semibold whitespace-nowrap transition-colors duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] [&_svg]:shrink-0 ${SIZES[size] || SIZES.md} ${
              selected ? activePillStyle : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
            }`}
          >
            {o.icon}
            {o.label}
          </SegmentedControlItem>
        );
      })}
    </SegmentedControl>
  );
}

export default ThemeTabs;
