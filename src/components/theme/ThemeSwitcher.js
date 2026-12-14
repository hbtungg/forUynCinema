'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import { getThemeMeta } from '@/lib/theme';
import { useTheme } from './ThemeProvider';

export default function ThemeSwitcher({ className = '' }) {
  const { theme, defaultTheme, isCustomTheme, themes, setTheme, resetTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeMeta = getThemeMeta(theme);
  const defaultMeta = getThemeMeta(defaultTheme);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={`Đổi giao diện (đang dùng: ${activeMeta.label})`}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`Giao diện: ${activeMeta.label}`}
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex min-h-11 min-w-11 w-11 md:min-h-10 md:min-w-10 md:w-10 items-center justify-center rounded-[var(--theme-radius-control)] border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
      >
        <Palette className="size-4" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute bottom-1.5 right-1.5 size-2 rounded-full border border-black/60"
          style={{ backgroundColor: activeMeta.preview.accent }}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Chọn giao diện"
          className="cinema-panel absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-[var(--theme-radius-card)] p-2 text-white shadow-2xl"
        >
          <div className="px-2.5 py-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
              Giao diện hiển thị
            </p>
          </div>

          <div className="mt-1 space-y-1">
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
                  className={`flex w-full items-center gap-3 rounded-[var(--theme-radius-btn)] px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'bg-white/14 text-white'
                      : 'text-zinc-300 hover:bg-white/[0.07] hover:text-white'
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
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-zinc-300">
                          Mặc định
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-zinc-400">
                      {item.description}
                    </span>
                  </span>

                  {selected && (
                    <Check className="size-4 shrink-0 text-white" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {isCustomTheme && (
            <div className="mt-2 border-t border-white/10 pt-2">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  resetTheme();
                  setOpen(false);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] px-2.5 py-2 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.07] hover:text-white"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Dùng mặc định ({defaultMeta.shortLabel})</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
