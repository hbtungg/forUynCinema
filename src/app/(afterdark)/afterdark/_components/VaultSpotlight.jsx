import Link from 'next/link';
import { Play } from 'lucide-react';
import {
  formatDuration,
  formatRate,
  formatViews,
} from '../_lib/format';

export default function VaultSpotlight({
  video,
  eyebrow = 'Đề cử đáng xem',
}) {
  if (!video?.id) return null;

  const thumb = video.default_thumb;
  const duration = formatDuration(video.length_sec, video.length_min);
  const views = formatViews(video.views);
  const rate = formatRate(video.rate);

  return (
    <section
      aria-label={`Đề cử nổi bật: ${video.title}`}
      className="vault-below-fold mb-11"
    >
      <div className="vault-surface grid grid-cols-1 items-center gap-6 rounded-[14px] p-5 md:grid-cols-12 md:gap-8 md:p-7">
        <div className="space-y-3 md:col-span-7">
          <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-white/45">
            {eyebrow}
          </p>

          <h2 className="line-clamp-3 py-0.5 text-[24px] font-semibold leading-[1.26] tracking-[-0.02em] text-white sm:text-[28px] lg:text-[34px]">
            {video.title}
          </h2>

          <p className="flex flex-wrap items-center gap-2 text-[15px] tabular-nums text-white/55">
            <span>{views} lượt xem</span>
            <span aria-hidden="true">·</span>
            <span>{duration}</span>
            {rate && (
              <>
                <span aria-hidden="true">·</span>
                <span>★ {rate}</span>
              </>
            )}
          </p>

          <div className="pt-2">
            <Link
              href={`/afterdark/watch/${encodeURIComponent(video.id)}`}
              className="vault-pill-active inline-flex h-11 items-center gap-2 rounded-full px-6 text-[15px]"
            >
              <Play className="h-4 w-4 fill-current" />
              Xem ngay
            </Link>
          </div>
        </div>

        {/* Right Clean 16:9 Preview */}
        <div className="md:col-span-5">
          <Link
            href={`/afterdark/watch/${encodeURIComponent(video.id)}`}
            className="group relative block aspect-video w-full overflow-hidden rounded-[10px] border border-white/[0.08] bg-[var(--theme-bg,#0e0f13)] transition-colors hover:border-white/[0.18]"
          >
            {thumb?.src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumb.src}
                alt={video.title || 'Spotlight preview'}
                width={thumb.width || 640}
                height={thumb.height || 360}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.025]"
              />
            )}
            <span className="absolute bottom-2 right-2 rounded-[5px] bg-black/75 px-1.5 py-0.5 font-mono text-[12px] font-medium tabular-nums text-white/95">
              {duration}
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
