'use client';

import Link from 'next/link';
import { Info, Play, Sparkles } from 'lucide-react';
import MovieArtwork from './MovieArtwork';
import { ThemeButton as GlassButton, useTheme } from '@/components/theme';

const HTML_ENTITY_MAP = {
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&apos;': "'",
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
};

function cleanDescription(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:quot|#0?39|apos|amp|lt|gt|nbsp);/gi, (m) => HTML_ENTITY_MAP[m.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

export default function HomeSpotlight({ movie, eyebrow = 'Đề cử đáng xem' }) {
  const { theme } = useTheme();
  if (!movie?.slug) return null;

  const episode = movie.current_episode || movie.episode_current;
  const language = movie.language || movie.lang;
  const meta = [movie.year, movie.quality, episode, language, movie.time].filter(Boolean);
  const description = cleanDescription(movie.description || movie.content);
  const originalName = movie.origin_name || movie.original_name;

  const primaryCtaClass =
    theme === 'netflix'
      ? '!h-11 !px-5 !text-sm !bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]'
      : '!h-11 !px-5 !text-sm bg-white text-black';

  return (
    <section data-glass-lite="" aria-label={`Đề cử nổi bật: ${movie.name}`} className="home-section-cv">
      <div className="relative min-h-[260px] md:min-h-[340px] overflow-hidden rounded-[var(--theme-radius-shell)] border border-[var(--theme-border)] bg-[var(--theme-surface-container)] flex items-end md:items-center">
        <MovieArtwork
          movie={movie}
          landscape
          decorative
          sizes="(min-width: 1600px) 1550px, 95vw"
          className="absolute inset-0 h-full w-full object-cover object-[center_28%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[var(--theme-bg)] via-[var(--theme-bg)]/82 to-transparent md:bg-gradient-to-r md:from-[var(--theme-bg)] md:via-[var(--theme-bg)]/85 md:to-transparent"
        />

        <div className="relative z-10 w-full max-w-xl p-5 md:p-9 space-y-2.5 md:space-y-3.5">
          <div className="inline-flex items-center gap-1.5 rounded-[var(--theme-radius-badge)] bg-white/10 border border-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/90">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>{eyebrow}</span>
          </div>

          <h2 className="hero-title-shadow line-clamp-2 text-2xl font-extrabold leading-[1.18] tracking-[-0.015em] text-white md:text-4xl md:leading-[1.16]">
            {movie.name}
          </h2>

          {originalName && originalName !== movie.name && (
            <p className="truncate text-xs font-medium text-white/65 md:text-sm">{originalName}</p>
          )}

          {meta.length > 0 && (
            <p className="text-xs font-medium text-white/85 md:text-sm">{meta.join(' · ')}</p>
          )}

          {description && (
            <p className="hidden md:line-clamp-2 text-sm leading-relaxed text-white/75">
              {description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <GlassButton
              asChild
              size="md"
              material="tinted"
              className={primaryCtaClass}
              icon={<Play />}
            >
              <Link prefetch={false} href={`/watch/${movie.slug}`}>Xem ngay</Link>
            </GlassButton>
            <GlassButton
              asChild
              size="md"
              material="clear"
              className="!h-11 !px-5 !text-sm"
              icon={<Info />}
            >
              <Link prefetch={false} href={`/movie/${movie.slug}`}>Chi tiết</Link>
            </GlassButton>
          </div>
        </div>
      </div>
    </section>
  );
}
