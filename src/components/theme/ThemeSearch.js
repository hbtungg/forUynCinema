'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassSearch = dynamic(
  () => import('@/components/liquid-glass/glass-search').then((m) => m.GlassSearch),
  { ssr: false }
);

export function ThemeSearch({
  label = 'Tìm kiếm',
  placeholder = 'Tìm kiếm...',
  layers = [],
  tint,
  blur,
  optics,
  webgl = true,
  className = '',
  onAction,
  onSubmit,
  onQueryChange,
  ...rest
}) {
  const glassActive = useGlassActive() && webgl;
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const activeLayer = layers[activeLayerIdx] || layers[0];

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (glassActive || !open || !activeLayer) return undefined;
    const trimmed = query.trim();

    if (typeof activeLayer.search === 'function') {
      if (trimmed.length < 2) {
        setResults([]);
        setLoading(false);
        return undefined;
      }
      const controller = new AbortController();
      setLoading(true);
      Promise.resolve()
        .then(() => activeLayer.search(trimmed, controller.signal))
        .then((items) => {
          if (!controller.signal.aborted) {
            setResults(Array.isArray(items) ? items : []);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
      return () => {
        controller.abort();
      };
    }

    const staticItems = Array.isArray(activeLayer.items) ? activeLayer.items : [];
    if (!trimmed) {
      setResults(staticItems);
    } else {
      const q = trimmed.toLowerCase();
      setResults(
        staticItems.filter((item) => {
          const hay = [item.label, item.description, ...(item.keywords || [])].join(' ').toLowerCase();
          return hay.includes(q);
        })
      );
    }
    setLoading(false);
    return undefined;
  }, [glassActive, open, query, activeLayer]);

  if (glassActive) {
    return (
      <div
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.defaultPrevented && onSubmit) {
            const trimmed = query.trim();
            if (trimmed) {
              e.preventDefault();
              onSubmit(trimmed);
            }
          }
        }}
      >
        <LazyGlassSearch
          label={label}
          placeholder={placeholder}
          layers={layers}
          tint={tint}
          blur={blur}
          optics={optics}
          className={className}
          onAction={onAction}
          onQueryChange={(next) => {
            setQuery(next);
            onQueryChange?.(next);
          }}
          {...rest}
        />
      </div>
    );
  }

  const inputBoxStyle =
    theme === 'netflix'
      ? 'border border-[var(--theme-border)] bg-[var(--theme-surface)] focus-within:border-[var(--theme-focus-ring)] focus-within:ring-1 focus-within:ring-[var(--theme-focus-ring)]/50'
      : 'glass-btn-surface focus-within:ring-2 focus-within:ring-[var(--theme-focus-ring)]/55';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        className={`flex h-11 w-full items-center gap-2 rounded-[var(--theme-radius-control)] px-4 text-sm text-[var(--theme-text)] transition-[border-color,box-shadow,background-color] ${inputBoxStyle}`}
      >
        <Search className="size-4 shrink-0 text-[var(--theme-text-muted)]" aria-hidden="true" />
        <input
          type="search"
          aria-label={label}
          placeholder={placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            onQueryChange?.(next);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmit) {
              const trimmed = query.trim();
              if (trimmed) {
                e.preventDefault();
                setOpen(false);
                onSubmit(trimmed);
              }
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-[var(--theme-text)] outline-none placeholder:text-[var(--theme-text-muted)]/75"
        />
        {query && (
          <button
            type="button"
            aria-label="Xóa từ khóa"
            onClick={() => setQuery('')}
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[var(--theme-text-muted)] outline-none hover:bg-white/10 hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div className={`${theme === 'netflix' ? 'cinema-panel' : 'glass-popover-surface'} glass-menu-motion absolute right-0 top-[calc(100%+8px)] z-50 w-72 sm:w-80 rounded-[var(--theme-radius-popover)] p-2 text-[var(--theme-text)]`}>
          {layers.length > 1 && (
            <div className="mb-2 flex items-center gap-1 border-b border-[var(--theme-border)] pb-2">
              {layers.map((layer, idx) => (
                <button
                  key={layer.value}
                  type="button"
                  onClick={() => setActiveLayerIdx(idx)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[var(--theme-radius-btn)] px-2.5 py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
                    idx === activeLayerIdx
                      ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
                      : 'text-[var(--theme-text-muted)] hover:bg-white/10 hover:text-[var(--theme-text)]'
                  }`}
                >
                  {layer.icon}
                  <span>{layer.label}</span>
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--theme-text-muted)]">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang tìm...</span>
            </div>
          ) : results.length > 0 ? (
            <ul className="max-h-72 space-y-0.5 overflow-y-auto">
              {results.map((item) => (
                <li key={item.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onAction?.(item, activeLayer);
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[var(--theme-radius-btn)] px-2.5 py-2 text-left outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-focus-ring)]"
                  >
                    <span
                      aria-hidden="true"
                      className={`grid shrink-0 place-items-center overflow-hidden rounded-[var(--theme-radius-badge)] bg-white/[0.06] text-[var(--theme-text-muted)] ${
                        item.icon ? 'h-10 w-7' : 'size-7'
                      }`}
                    >
                      {item.icon ?? activeLayer?.icon}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-xs font-semibold text-[var(--theme-text)]">
                        {item.label}
                      </span>
                      {item.description && (
                        <span className="truncate text-[11px] text-[var(--theme-text-muted)]">
                          {item.description}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-5 text-center text-xs text-[var(--theme-text-muted)]">
              {typeof activeLayer?.search === 'function' && query.trim().length < 2
                ? 'Nhập ít nhất 2 ký tự để tìm phim...'
                : 'Không tìm thấy kết quả phù hợp.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default ThemeSearch;
