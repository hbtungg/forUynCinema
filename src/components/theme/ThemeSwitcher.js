'use client';

import { useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import { getThemeMeta } from '@/lib/theme';
import { useTheme } from './ThemeProvider';
import {
  ThemeDropdownMenu as GlassDropdownMenu,
  ThemeDropdownMenuContent as GlassDropdownMenuContent,
  ThemeDropdownMenuTrigger as GlassDropdownMenuTrigger,
} from './ThemeDropdownMenu';

export default function ThemeSwitcher({ className = '' }) {
  const { theme, defaultTheme, isCustomTheme, themes, setTheme, resetTheme } = useTheme();
  const [open, setOpen] = useState(false);

  const activeMeta = getThemeMeta(theme);
  const defaultMeta = getThemeMeta(defaultTheme);

  return (
    <div className={className}>
      <GlassDropdownMenu tempo="quick" open={open} onOpenChange={setOpen}>
        <GlassDropdownMenuTrigger
          aria-label={`Đổi giao diện (đang dùng: ${activeMeta.label})`}
          title={`Giao diện: ${activeMeta.label}`}
          className={`relative !size-12 !min-h-0 !min-w-0 !px-0 !rounded-full justify-center [--glass-tint:#ffffff] !text-white transition-all ${
            open ? '[--glass-cover:0.24]' : '[--glass-cover:0.14]'
          }`}
        >
          <Palette
            strokeWidth={1.75}
            className={`size-[18px] transition-transform duration-200 ${
              open ? 'scale-105' : ''
            }`}
            aria-hidden="true"
          />
        </GlassDropdownMenuTrigger>

        <GlassDropdownMenuContent align="end" className="w-64 p-2 space-y-1">
          <div className="px-2.5 py-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500 group-data-[glass-tone=dark]/glass:text-zinc-400">
              Giao diện hiển thị
            </p>
          </div>

          <div className="space-y-1">
            {themes.map((item) => {
              const selected = theme === item.id;
              const isSystemDefault = defaultTheme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setTheme(item.id);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-[var(--theme-radius-btn)] px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'bg-black/10 text-neutral-900 group-data-[glass-tone=dark]/glass:bg-white/14 group-data-[glass-tone=dark]/glass:text-white'
                      : 'text-neutral-700 hover:bg-black/5 hover:text-neutral-900 group-data-[glass-tone=dark]/glass:text-zinc-300 group-data-[glass-tone=dark]/glass:hover:bg-white/[0.08] group-data-[glass-tone=dark]/glass:hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="relative flex size-7 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      backgroundColor: item.preview.bg,
                      borderColor: item.preview.border,
                    }}
                  >
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: item.preview.accent }}
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <span className="truncate">{item.label}</span>
                      {isSystemDefault && (
                        <span className="rounded bg-black/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-neutral-700 group-data-[glass-tone=dark]/glass:bg-white/12 group-data-[glass-tone=dark]/glass:text-zinc-300">
                          Mặc định
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-neutral-500 group-data-[glass-tone=dark]/glass:text-zinc-400">
                      {item.description}
                    </span>
                  </span>

                  {selected && (
                    <Check className="size-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {isCustomTheme && (
            <div className="mt-1.5 border-t border-black/10 pt-1.5 group-data-[glass-tone=dark]/glass:border-white/10">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  resetTheme();
                  setOpen(false);
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] px-2.5 py-2 text-[11px] font-medium text-neutral-600 transition-colors hover:bg-black/5 hover:text-neutral-900 group-data-[glass-tone=dark]/glass:text-zinc-300 group-data-[glass-tone=dark]/glass:hover:bg-white/[0.08] group-data-[glass-tone=dark]/glass:hover:text-white"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Dùng mặc định ({defaultMeta.shortLabel})</span>
              </button>
            </div>
          )}
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
    </div>
  );
}
