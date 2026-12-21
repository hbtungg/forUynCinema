'use client';

import { memo, useState } from 'react';
import Link from 'next/link';
import { Star, CalendarDays, Clock } from 'lucide-react';
import { stripHtmlToText } from '@/lib/sanitizeText';

function isMeaningful(val) {
  if (val === null || val === undefined) return false;
  const s = String(val).trim();
  return Boolean(s) && !/^(n\/a|none|null|undefined|\?|đang cập nhật)$/i.test(s);
}

function WatchMetadata({ movie, genre, country }) {
  const [isDescExpanded, setIsDescExpanded] = useState(false);

  const rawDescription =
    movie.description || movie.content || movie.desc || movie.summary || movie.overview || '';
  const descriptionText = stripHtmlToText(rawDescription);
  const isLongDesc = descriptionText.length > 280;
  const visibleDesc =
    isLongDesc && !isDescExpanded ? `${descriptionText.slice(0, 280).trimEnd()}…` : descriptionText;

  const originalName = movie.original_name || movie.origin_name || '';
  const castList = String(movie.casts || movie.actors || '')
    .split(/[,，/]/)
    .map((n) => n.trim())
    .filter((n) => isMeaningful(n))
    .slice(0, 12);

  const metaParts = [genre, country].filter((v) => isMeaningful(v));

  return (
    <section className="detail-glass-panel rounded-[var(--theme-radius-card)] p-4 sm:p-5 md:p-6 space-y-4">
      {/* ── METADATA COMPACT HEADER ── */}
      <div className="space-y-2 border-b border-[var(--theme-border)] pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] font-medium text-white/85">
          {isMeaningful(movie.rating) && (
            <span className="inline-flex items-center gap-1 rounded-[var(--theme-radius-badge)] bg-amber-400/15 px-2 py-0.5 font-bold text-amber-300 border border-amber-400/25">
              <Star className="size-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
              {movie.rating}
            </span>
          )}
          {isMeaningful(movie.year) && (
            <span className="inline-flex items-center gap-1 text-white/85">
              <CalendarDays className="size-3.5 text-[var(--theme-text-muted)]" aria-hidden="true" />
              {movie.year}
            </span>
          )}
          {isMeaningful(movie.time) && (
            <>
              <span aria-hidden="true" className="text-white/40">•</span>
              <span className="inline-flex items-center gap-1 text-white/85">
                <Clock className="size-3.5 text-[var(--theme-text-muted)]" aria-hidden="true" />
                {movie.time}
              </span>
            </>
          )}
          {isMeaningful(movie.quality) && (
            <>
              <span aria-hidden="true" className="text-white/40">•</span>
              <span className="rounded-[var(--theme-radius-badge)] bg-white/[0.08] border border-[var(--theme-border)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white/90">
                {movie.quality}
              </span>
            </>
          )}
          {isMeaningful(movie.language) && (
            <span className="rounded-[var(--theme-radius-badge)] bg-white/[0.08] border border-[var(--theme-border)] px-2 py-0.5 text-[11px] font-semibold text-white/90">
              {movie.language}
            </span>
          )}
        </div>

        {(isMeaningful(originalName) || metaParts.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] text-[var(--theme-text-muted)]">
            {isMeaningful(originalName) && originalName !== movie.name && (
              <span className="font-medium text-white/72">{originalName}</span>
            )}
            {isMeaningful(originalName) && originalName !== movie.name && metaParts.length > 0 && (
              <span aria-hidden="true" className="text-white/25">·</span>
            )}
            {metaParts.length > 0 && <span>{metaParts.join(' · ')}</span>}
          </div>
        )}
      </div>

      {/* ── NỘI DUNG PHIM ── */}
      {descriptionText && (
        <div className="space-y-1.5">
          <p className="html-content whitespace-pre-line text-sm leading-[1.7] text-white/78 break-words">
            {visibleDesc}
          </p>
          {isLongDesc && (
            <button
              type="button"
              onClick={() => setIsDescExpanded((v) => !v)}
              className="text-xs font-semibold text-white/75 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              {isDescExpanded ? 'Thu gọn' : 'Xem thêm'}
            </button>
          )}
        </div>
      )}

      {/* ── ĐẠO DIỄN & DIỄN VIÊN ── */}
      {(isMeaningful(movie.director) || castList.length > 0) && (
        <div className="space-y-2.5 border-t border-white/[0.08] pt-3.5 text-xs sm:text-[13px]">
          {isMeaningful(movie.director) && (
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-white/50 font-medium">Đạo diễn:</span>
              <span className="text-white/90 font-semibold">{movie.director}</span>
            </div>
          )}
          {castList.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-white/50 font-medium mr-1">Diễn viên:</span>
              {castList.map((actor) => (
                <Link
                  key={actor}
                  href={`/search?q=${encodeURIComponent(actor)}`}
                  prefetch={false}
                  className="detail-chip rounded-full px-2.5 py-0.5 text-xs font-medium transition-all"
                >
                  {actor}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default memo(WatchMetadata);
