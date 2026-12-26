import Link from 'next/link';
import {
  formatDuration,
  formatViews,
  formatRate,
  formatAddedDate,
} from '../_lib/format';

export default function VaultVideoCard({ video }) {
  const thumb = video?.default_thumb;
  const duration = formatDuration(video?.length_sec, video?.length_min);
  const views = formatViews(video?.views);
  const rate = formatRate(video?.rate);
  const addedDate = formatAddedDate(video?.added);

  return (
    <article className="group relative min-w-0">
      <Link
        href={`/afterdark/watch/${encodeURIComponent(video.id)}`}
        className="block rounded-[12px] transition-opacity active:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--theme-bg,#0e0f13)]"
      >
        {/* Clean 16:9 Thumbnail — duration pill only, zero visual clutter */}
        <div className="relative aspect-video w-full overflow-hidden rounded-[10px] border border-white/[0.08] bg-[var(--theme-surface,#14161b)] transition-colors duration-200 sm:rounded-[12px] [@media(hover:hover)]:group-hover:border-white/[0.16]">
          {thumb?.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumb.src}
              alt={video.title || 'Video thumbnail'}
              width={thumb.width || 427}
              height={thumb.height || 240}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:scale-[1.025]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-white/30">
              No preview
            </div>
          )}

          {/* Minimal duration badge (bottom-right only) */}
          <span className="absolute bottom-1.5 right-1.5 rounded-[5px] bg-black/75 px-1.5 py-0.5 font-mono text-[11.5px] font-medium tabular-nums tracking-tight text-white/95 sm:bottom-2 sm:right-2 sm:text-[12px]">
            {duration}
          </span>
        </div>

        {/* SF Pro Typography Hierarchy: crisp title + single muted metadata line */}
        <div className="mt-2 flex flex-col gap-1 sm:mt-2.5">
          <h3 className="line-clamp-2 pb-0.5 text-[14.5px] font-medium leading-[1.42] tracking-[-0.01em] text-white/92 transition-colors min-[380px]:text-[14px] sm:text-[16px] [@media(hover:hover)]:group-hover:text-white">
            {video.title}
          </h3>
          <p className="flex items-center gap-1 truncate text-[12.5px] tabular-nums text-white/48 sm:gap-1.5 sm:text-[13.5px]">
            <span>{views} lượt xem</span>
            {rate && (
              <>
                <span aria-hidden="true">·</span>
                <span>★ {rate}</span>
              </>
            )}
            {addedDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{addedDate}</span>
              </>
            )}
          </p>
        </div>
      </Link>
    </article>
  );
}
