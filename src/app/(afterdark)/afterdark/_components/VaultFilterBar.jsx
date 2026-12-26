'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Check, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  VAULT_ORDER_OPTIONS,
  VAULT_DURATION_OPTIONS,
  VAULT_LQ_OPTIONS,
  VAULT_GAY_OPTIONS,
  buildVaultUrl,
} from '../_lib/format';

export default function VaultFilterBar({ filters, categories = [] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const popoverRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const updateFilter = (patch) => {
    router.push(
      buildVaultUrl({
        ...filters,
        ...patch,
        page: 1,
      })
    );
  };

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'Tất cả danh mục' },
      ...categories.map((c) => ({ value: c.slug, label: c.name })),
    ],
    [categories]
  );

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categoryOptions;
    return categoryOptions.filter((o) => o.label.toLowerCase().includes(q));
  }, [categoryOptions, catSearch]);

  const activeFilterCount =
    (filters.cat ? 1 : 0) +
    (filters.dur ? 1 : 0) +
    (filters.lq === '0' ? 1 : 0) +
    (filters.gay && filters.gay !== '0' ? 1 : 0);

  const hasAnyResettable = Boolean(
    filters.q ||
      activeFilterCount > 0 ||
      (filters.order && filters.order !== 'latest')
  );

  return (
    <div className="flex items-center justify-between gap-2.5 border-y border-white/[0.08] py-2">
      {/* Left: Quiet Horizontal Scrollable Order Tabs */}
      <div className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto">
        {VAULT_ORDER_OPTIONS.map((opt) => {
          const active = filters.order === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateFilter({ order: opt.value })}
              aria-pressed={active}
              className={`h-10 shrink-0 cursor-pointer rounded-full px-3.5 text-[14px] transition-colors active:scale-[0.98] ${
                active
                  ? 'vault-pill-active'
                  : 'text-white/55 hover:bg-white/[0.06] hover:text-white/90'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Right: Filter Trigger + Mobile Bottom Sheet / Desktop Glass Popover */}
      <div ref={popoverRef} className="relative flex shrink-0 items-center gap-2">
        {hasAnyResettable && (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              router.push('/afterdark?browse=1');
            }}
            title="Đặt lại bộ lọc"
            className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13.5px] text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white sm:inline-flex"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 rounded-full px-3.5 text-[14px] font-medium transition-colors active:scale-[0.98] ${
            activeFilterCount > 0 || open
              ? 'border border-white/25 bg-white/[0.12] text-white'
              : 'vault-control'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden min-[380px]:inline">Bộ lọc</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[12px] font-semibold tabular-nums text-[#0e0f13]">
              {activeFilterCount}
            </span>
          )}
        </button>

        {open && (
          <>
            {/* Mobile Backdrop Scrim */}
            <div
              aria-hidden="true"
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/65 md:hidden"
            />

            <div
              role="dialog"
              aria-label="Bộ lọc tìm kiếm"
              className="vault-glass-popover vault-sheet-anim md:vault-popover-anim fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-[20px] p-4 md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-12 md:max-h-none md:w-[360px] md:rounded-[16px]"
              style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 0px))' }}
            >
              {/* Mobile drag handle */}
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 md:hidden"
              />

              <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                <span className="text-[16px] font-semibold text-white">
                  Bộ lọc
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng bộ lọc"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white active:scale-95"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto pr-0.5">
                {/* Duration */}
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-white/45">
                    Thời lượng
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {VAULT_DURATION_OPTIONS.map((opt) => {
                      const selected = (filters.dur || '') === opt.value;
                      return (
                        <button
                          key={opt.value || '__all'}
                          type="button"
                          onClick={() => updateFilter({ dur: opt.value })}
                          className={`h-10 cursor-pointer rounded-[10px] px-3 text-left text-[13.5px] transition-colors active:scale-[0.98] ${
                            selected
                              ? 'bg-white font-semibold text-[#0e0f13]'
                              : 'bg-white/[0.05] text-white/75 hover:bg-white/[0.1] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quality */}
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-white/45">
                    Chất lượng
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {VAULT_LQ_OPTIONS.map((opt) => {
                      const selected = (filters.lq || '1') === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateFilter({ lq: opt.value })}
                          className={`h-10 cursor-pointer rounded-[10px] px-3 text-left text-[13.5px] transition-colors active:scale-[0.98] ${
                            selected
                              ? 'bg-white font-semibold text-[#0e0f13]'
                              : 'bg-white/[0.05] text-white/75 hover:bg-white/[0.1] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Content / Gay */}
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-white/45">
                    Nội dung
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {VAULT_GAY_OPTIONS.map((opt) => {
                      const selected = (filters.gay || '0') === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateFilter({ gay: opt.value })}
                          className={`h-10 cursor-pointer rounded-[10px] px-2 text-center text-[13px] transition-colors active:scale-[0.98] ${
                            selected
                              ? 'bg-white font-semibold text-[#0e0f13]'
                              : 'bg-white/[0.05] text-white/75 hover:bg-white/[0.1] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Category (Searchable list, 16px on mobile to avoid iOS zoom) */}
                {categories.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[13px] font-medium text-white/45">
                      Danh mục
                    </p>
                    <div className="relative mb-2">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                      <input
                        type="text"
                        value={catSearch}
                        onChange={(e) => setCatSearch(e.target.value)}
                        placeholder="Lọc danh mục..."
                        className="h-10 w-full rounded-[10px] border border-white/10 bg-white/[0.05] pl-9 pr-3 text-[16px] text-white placeholder:text-white/35 focus:border-white/25 md:text-[13.5px]"
                      />
                    </div>
                    <div className="max-h-44 space-y-0.5 overflow-y-auto pr-0.5">
                      {filteredCategories.length === 0 ? (
                        <p className="py-3 text-center text-[13.5px] text-white/40">
                          Không có danh mục phù hợp
                        </p>
                      ) : (
                        filteredCategories.map((opt) => {
                          const selected = (filters.cat || '') === opt.value;
                          return (
                            <button
                              key={opt.value || '__all'}
                              type="button"
                              onClick={() => {
                                updateFilter({ cat: opt.value });
                                setOpen(false);
                                setCatSearch('');
                              }}
                              className={`flex min-h-10 w-full cursor-pointer items-center justify-between rounded-[8px] px-3 py-2 text-left text-[14px] transition-colors active:bg-white/[0.1] ${
                                selected
                                  ? 'bg-white/[0.12] font-medium text-white'
                                  : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                              }`}
                            >
                              <span className="truncate">{opt.label}</span>
                              {selected && <Check className="h-4 w-4 shrink-0" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer actions (Reset + Mobile Done button) */}
              <div className="mt-4 flex items-center gap-2 border-t border-white/[0.08] pt-3">
                {hasAnyResettable && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push('/afterdark?browse=1');
                    }}
                    className="vault-control flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[14px] font-medium"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Đặt lại
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="vault-pill-active flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full text-[14.5px] md:hidden"
                >
                  Xong
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
