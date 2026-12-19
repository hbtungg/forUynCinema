import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function SectionHeader({
  id,
  title,
  href,
  hrefLabel = 'Xem tất cả',
  controls = null,
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5 md:gap-3">
        <span
          aria-hidden="true"
          className="section-heading-accent h-5 w-[3px] shrink-0 rounded-full md:h-[22px]"
        />
        {href ? (
          <Link
            href={href}
            prefetch={false}
            className="group/heading inline-flex min-h-11 min-w-0 items-center gap-2 rounded-md"
          >
            <h2
              id={id}
              className="truncate text-[19px] font-bold leading-[1.3] tracking-[-0.015em] text-white/95 transition-colors group-hover/heading:text-white md:text-[23px] md:leading-[1.25]"
            >
              {title}
            </h2>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-white/55 transition-colors group-hover/heading:text-white/95 md:text-[13px]">
              <span className="hidden sm:inline">{hrefLabel}</span>
              <ChevronRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover/heading:translate-x-0.5"
              />
            </span>
          </Link>
        ) : (
          <h2
            id={id}
            className="min-w-0 truncate py-1 text-[19px] font-bold leading-[1.3] tracking-[-0.015em] text-white/95 md:text-[23px] md:leading-[1.25]"
          >
            {title}
          </h2>
        )}
      </div>
      {controls && <div className="flex shrink-0 items-center">{controls}</div>}
    </div>
  );
}
