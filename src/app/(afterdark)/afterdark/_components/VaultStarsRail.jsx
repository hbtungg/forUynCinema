import Link from 'next/link';
import { buildVaultUrl } from '../_lib/format';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'V';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function VaultStarsRail({ stars = [] }) {
  const list = stars.slice(0, 10);
  if (list.length === 0) return null;

  return (
    <section className="vault-below-fold mb-11">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-white sm:text-[24px]">
            Diễn viên nổi bật
          </h2>
          <p className="mt-0.5 text-[14.5px] text-white/45">
            Được tìm kiếm nhiều nhất
          </p>
        </div>

        <Link
          href="/afterdark/stars"
          className="text-[14.5px] font-medium text-white/55 transition-colors hover:text-white"
        >
          Xem tất cả
        </Link>
      </div>

      <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-1 pb-2">
        {list.map((star, idx) => (
          <Link
            key={star.id}
            href={buildVaultUrl({ q: star.name, browse: true })}
            className="group flex w-[176px] shrink-0 snap-start flex-col sm:w-[196px]"
          >
            {/* Clean 4:3 Portrait Frame */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-white/[0.08] bg-[var(--theme-surface,#14161b)] transition-colors group-hover:border-white/[0.16]">
              {star.thumbSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={star.thumbSrc}
                  alt={star.name}
                  width={427}
                  height={240}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-white/[0.04] text-xl font-semibold tracking-tight text-white/50">
                  {getInitials(star.name)}
                </div>
              )}
            </div>

            {/* Clean Info */}
            <div className="mt-2.5 flex flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="truncate text-[15.5px] font-medium tracking-[-0.01em] text-white/92 group-hover:text-white">
                  {star.name}
                </h3>
                <span className="shrink-0 font-mono text-[12.5px] tabular-nums text-white/35">
                  #{idx + 1}
                </span>
              </div>
              <p className="text-[13.5px] tabular-nums text-white/45">
                {Number(star.videos || 0).toLocaleString('en-US')} video
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
