'use client';

import dynamic from 'next/dynamic';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectList,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select';
import { ChevronDown } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassSelect = dynamic(
  () => import('@/components/liquid-glass/glass-select').then((m) => m.GlassSelect),
  { ssr: false }
);

export function ThemeSelect({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  disabled,
  name,
  tempo,
  className = '',
}) {
  const glassActive = useGlassActive();
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <LazyGlassSelect
        label={label}
        options={options}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        placeholder={placeholder}
        disabled={disabled}
        name={name}
        tempo={tempo}
        className={className}
      />
    );
  }

  const controlled = value !== undefined ? { value } : {};
  const initial = defaultValue !== undefined ? { defaultValue } : {};
  const triggerStyle =
    theme === 'netflix'
      ? 'border border-white/15 bg-[#1f1f1f] text-white hover:bg-[#2a2a2a]'
      : theme === 'retro-80s'
        ? 'border-[1.5px] border-[#00f0ff]/60 bg-[#130926] text-[#f7f2ff] hover:border-[#ff2a85]'
        : theme === 'wap-9x'
          ? 'border border-[#6b9ce8] bg-white text-[#0f2447] hover:border-[#2463c9]'
          : 'border border-white/15 bg-white/10 text-white backdrop-blur-md hover:bg-white/16';

  return (
    <Select
      {...controlled}
      {...initial}
      onValueChange={(next) => onValueChange?.(next ?? null)}
      placeholder={placeholder}
      disabled={disabled}
      name={name}
    >
      <div className={`flex w-64 flex-col gap-2 ${className}`}>
        {label ? <SelectLabel className="text-sm font-medium text-[var(--theme-text)]">{label}</SelectLabel> : null}
        <SelectTrigger
          className={`flex h-12 w-full cursor-pointer items-center justify-between rounded-[var(--theme-radius-control)] pr-4 pl-5 text-[15px] font-medium outline-none select-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] disabled:cursor-not-allowed disabled:opacity-40 ${triggerStyle}`}
        >
          <SelectValue />
          <ChevronDown className="size-4 shrink-0 opacity-70" aria-hidden="true" />
        </SelectTrigger>
      </div>
      <SelectContent
        sideOffset={8}
        className="cinema-panel z-50 min-w-[var(--reference-width,14rem)] rounded-[var(--theme-radius-card)] p-1.5 text-[15px] text-[var(--theme-text)] outline-none"
      >
        <SelectList className="max-h-72 overflow-y-auto outline-none">
          {options.map((o) => (
            <SelectItem
              key={o.value}
              value={o.value}
              disabled={o.disabled}
              className="relative flex h-10 cursor-pointer items-center rounded-[var(--theme-radius-btn)] px-3.5 font-medium outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[highlighted]:bg-white/12 data-[selected]:font-semibold"
            >
              {o.label}
            </SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  );
}

export default ThemeSelect;
