import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildVaultUrl } from '../_lib/format';

function buildPageRange(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set([1, total, current]);
  for (let delta = -2; delta <= 2; delta += 1) {
    const p = current + delta;
    if (p > 1 && p < total) pages.add(p);
  }
  const sorted = Array.from(pages).sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push('ellipsis');
    }
    result.push(sorted[i]);
  }
  return result;
}

export default function VaultPagination({ page, totalPages, filters }) {
  if (!totalPages || totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const items = buildPageRange(safePage, totalPages);

  return (
    <nav aria-label="Phân trang" className="mt-10">
      {/* Mobile Compact Thumb-Friendly Row (< sm) */}
      <div className="flex items-center justify-between gap-2 sm:hidden">
        {safePage > 1 ? (
          <Link
            href={buildVaultUrl({ ...filters, page: safePage - 1 })}
            aria-label="Trang trước"
            className="vault-control inline-flex h-11 min-w-[96px] items-center justify-center gap-1 rounded-full px-4 text-[14.5px] font-medium"
          >
            <ChevronLeft className="h-4 w-4" />
            Trước
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-11 min-w-[96px] items-center justify-center gap-1 rounded-full border border-white/[0.06] px-4 text-[14.5px] text-white/25"
          >
            <ChevronLeft className="h-4 w-4" />
            Trước
          </span>
        )}

        <span className="text-[14px] font-medium tabular-nums text-white/60">
          Trang {safePage.toLocaleString('en-US')} /{' '}
          {totalPages.toLocaleString('en-US')}
        </span>

        {safePage < totalPages ? (
          <Link
            href={buildVaultUrl({ ...filters, page: safePage + 1 })}
            aria-label="Trang sau"
            className="vault-control inline-flex h-11 min-w-[96px] items-center justify-center gap-1 rounded-full px-4 text-[14.5px] font-medium"
          >
            Sau
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-11 min-w-[96px] items-center justify-center gap-1 rounded-full border border-white/[0.06] px-4 text-[14.5px] text-white/25"
          >
            Sau
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>

      {/* Desktop Numbered Pagination (sm+) */}
      <div className="hidden flex-wrap items-center justify-center gap-1.5 sm:flex">
        {safePage > 1 ? (
          <Link
            href={buildVaultUrl({ ...filters, page: safePage - 1 })}
            aria-label="Trang trước"
            className="vault-control inline-flex h-10 items-center gap-1 rounded-full px-4 text-[14px] font-medium"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Trước</span>
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-10 items-center gap-1 rounded-full border border-white/[0.06] px-4 text-[14px] text-white/25"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Trước</span>
          </span>
        )}

        {items.map((item, idx) => {
          if (item === 'ellipsis') {
            return (
              <span
                key={`e-${idx}`}
                className="inline-flex h-10 w-8 items-center justify-center text-sm text-white/35"
              >
                …
              </span>
            );
          }
          const isCurrent = item === safePage;
          return (
            <Link
              key={item}
              href={buildVaultUrl({ ...filters, page: item })}
              aria-current={isCurrent ? 'page' : undefined}
              className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-[14px] tabular-nums transition-colors ${
                isCurrent ? 'vault-pill-active' : 'vault-control font-medium'
              }`}
            >
              {item.toLocaleString('en-US')}
            </Link>
          );
        })}

        {safePage < totalPages ? (
          <Link
            href={buildVaultUrl({ ...filters, page: safePage + 1 })}
            aria-label="Trang sau"
            className="vault-control inline-flex h-10 items-center gap-1 rounded-full px-4 text-[14px] font-medium"
          >
            <span>Sau</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-10 items-center gap-1 rounded-full border border-white/[0.06] px-4 text-[14px] text-white/25"
          >
            <span>Sau</span>
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </nav>
  );
}
