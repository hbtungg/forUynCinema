import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { buildVaultUrl } from '../_lib/format';

export default function VaultTopicGrid({ categories = [] }) {
  const featured = categories.slice(0, 7);
  if (featured.length === 0) return null;

  return (
    <section className="vault-below-fold mb-11">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-white sm:text-[24px]">
            Chủ đề nổi bật
          </h2>
          <p className="mt-0.5 text-[14.5px] text-white/45">
            Chọn nhanh theo danh mục
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {featured.map((cat) => (
          <Link
            key={cat.id}
            href={buildVaultUrl({ cat: cat.slug, browse: true })}
            className="vault-surface group flex min-h-[54px] items-center justify-between gap-2 rounded-[10px] px-4 py-3 transition-colors hover:border-white/[0.16] hover:bg-white/[0.06]"
          >
            <span className="truncate text-[15.5px] font-medium tracking-[-0.01em] text-white/90 group-hover:text-white">
              {cat.name}
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-white/35 transition-colors group-hover:text-white/80" />
          </Link>
        ))}

        {/* + All Categories */}
        <Link
          href="/afterdark?browse=1"
          className="vault-surface group flex min-h-[54px] items-center justify-between gap-2 rounded-[10px] px-4 py-3 transition-colors hover:border-white/[0.16] hover:bg-white/[0.06]"
        >
          <span className="truncate text-[15.5px] font-medium text-white/60 group-hover:text-white">
            Tất cả (+{Math.max(0, categories.length - 7)})
          </span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-white/35 transition-colors group-hover:text-white/80" />
        </Link>
      </div>
    </section>
  );
}
