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
      ? 'bg-[#181818] border border-white/15 focus-within:border-[#e50914]'
      : theme === 'retro-80s'
        ? 'bg-[#130926] border-[1.5px] border-[#00f0ff]/55 focus-within:border-[#ff2a85] focus-within:shadow-[0_0_12px_rgba(255,42,133,0.3)]'
        : theme === 'wap-9x'
          ? 'bg-white border border-[#6b9ce8] text-[#0f2447] focus-within:border-[#2463c9] focus-within:ring-2 focus-within:ring-[#7ab3ff]/50'
          : 'bg-white/10 border border-white/15 backdrop-blur-md focus-within:border-white/35';

  const hasValue = typeof value === 'string' && value.length > 0;

  return (
    <InputGroup
      className={`inline-flex w-full items-center rounded-[var(--theme-radius-control)] text-[var(--theme-text)] transition-colors ${SIZES[size] || SIZES.md} ${fieldStyle} ${className}`}
    >
      {start && <span className="shrink-0 text-zinc-400">{start}</span>}
      <Input
        value={value}
        onValueChange={onValueChange}
        onChange={onChange}
        className="h-full min-w-0 flex-1 bg-transparent text-[var(--theme-text)] outline-none placeholder:text-zinc-500"
        {...rest}
      />
      {end && <span className="shrink-0 text-zinc-400">{end}</span>}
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
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </InputGroup>
  );
}

export default ThemeInput;
