'use client';

import dynamic from 'next/dynamic';
import { Input, InputGroup } from '@ui-sdk/react/input';
import { X } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassInput = dynamic(
  () => import('@/components/liquid-glass/glass-input').then((m) => m.GlassInput),
  { ssr: false }
);

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-4 text-[15px] gap-2.5',
};

export function ThemeInput({
  size = 'md',
  start,
  end,
  clearable = true,
  clearLabel = 'Xóa',
  shake,
  material,
  tint,
  blur,
  optics,
  tempo,
  className = '',
  value,
  onValueChange,
  onChange,
  ...rest
}) {
  const glassActive = useGlassActive();
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <LazyGlassInput
        size={size}
        start={start}
        end={end}
        clearable={clearable}
        clearLabel={clearLabel}
        shake={shake}
        material={material}
        tint={tint}
        blur={blur}
        optics={optics}
        tempo={tempo}
        className={className}
        value={value}
        onValueChange={onValueChange}
        onChange={onChange}
        {...rest}
      />
    );
  }

  const fieldStyle =
    theme === 'netflix'
      ? 'bg-[var(--theme-surface)] border border-[var(--theme-border)] focus-within:border-[var(--theme-focus-ring)] focus-within:ring-1 focus-within:ring-[var(--theme-focus-ring)]/50'
      : 'glass-btn-surface focus-within:ring-2 focus-within:ring-[var(--theme-focus-ring)]/55';

  const hasValue = typeof value === 'string' && value.length > 0;

  return (
    <InputGroup
      className={`inline-flex w-full items-center rounded-[var(--theme-radius-control)] text-[var(--theme-text)] transition-[border-color,box-shadow,background-color] ${SIZES[size] || SIZES.md} ${fieldStyle} ${className}`}
    >
      {start && <span className="shrink-0 text-[var(--theme-text-muted)]">{start}</span>}
      <Input
        value={value}
        onValueChange={onValueChange}
        onChange={onChange}
        className="h-full min-w-0 flex-1 bg-transparent text-[var(--theme-text)] outline-none placeholder:text-[var(--theme-text-muted)]/75"
        {...rest}
      />
      {end && <span className="shrink-0 text-[var(--theme-text-muted)]">{end}</span>}
      {clearable && hasValue && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onValueChange?.('');
            if (onChange) {
              onChange({ target: { value: '' } });
            }
          }}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[var(--theme-text-muted)] outline-none hover:bg-white/10 hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </InputGroup>
  );
}

export default ThemeInput;
