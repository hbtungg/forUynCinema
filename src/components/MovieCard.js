import { useId } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import MovieArtwork from './MovieArtwork';

function RankNumeral({ rank }) {
  const uid = useId().replace(/:/g, '');
  const isDoubleDigit = rank >= 10;
  const xPos = isDoubleDigit ? '88' : '54';
  const fontSize = isDoubleDigit ? '146' : '156';
  const letterSpacing = isDoubleDigit ? '-12' : '0';
  const fillId = `rank-glass-fill-${uid}`;
  const rimId = `rank-glass-rim-${uid}`;
  const sheenId = `rank-glass-sheen-${uid}`;

  return (
    <svg
      aria-hidden="true"
      viewBox={isDoubleDigit ? '0 0 184 150' : '0 0 112 150'}
      preserveAspectRatio="xMinYMax meet"
      className={`rank-svg pointer-events-none select-none absolute left-0 bottom-0 z-0 h-[72%] w-auto overflow-visible motion-safe:transition-[transform,opacity] motion-safe:duration-300 ${
        isDoubleDigit ? 'max-w-[60%]' : 'max-w-[48%]'
      }`}
    >
      <defs>
        {/* Translucent sculpted Liquid Glass body */}
        <linearGradient id={fillId} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
          <stop offset="26%" stopColor="#dce8ff" stopOpacity="0.16" />
          <stop offset="56%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="84%" stopColor="#cfe0ff" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.28" />
        </linearGradient>

        {/* Specular glass rim highlight */}
        <linearGradient id={rimId} x1="8%" y1="0%" x2="92%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="32%" stopColor="#e8f0ff" stopOpacity="0.42" />
          <stop offset="68%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.58" />
        </linearGradient>

        {/* Diagonal glass refraction sheen */}
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.26" />
          <stop offset="22%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="44%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="64%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="78%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Base glass body + specular rim (overridden by Netflix theme CSS) */}
      <text
        x={xPos}
        y="142"
        textAnchor="middle"
        fontSize={fontSize}
        letterSpacing={letterSpacing}
        fill={`url(#${fillId})`}
        stroke={`url(#${rimId})`}
        className="rank-svg-text"
      >
        {rank}
      </text>

      {/* Specular diagonal refraction sheen (Liquid Glass only) */}
      <text
        x={xPos}
        y="142"
        textAnchor="middle"
        fontSize={fontSize}
        letterSpacing={letterSpacing}
        fill={`url(#${sheenId})`}
        className="rank-svg-glass-layer"
      >
        {rank}
      </text>
    </svg>
  );
}

export default function MovieCard({ movie, variant = 'poster', rank = null }) {
  const episode = movie.current_episode || movie.episode_current || movie.sub_doc;
  const language = movie.language || movie.lang;
  const quality = movie.quality;
  const originalName = movie.origin_name || movie.original_name;
  const isLandscape = variant === 'landscape';
  const hasRank = typeof rank === 'number' && rank > 0;
  const rankOffsetClass = hasRank
    ? rank >= 10
      ? 'pl-[38%] sm:pl-[40%]'
      : 'pl-[28%] sm:pl-[30%]'
    : '';

  return (
    <article className="group relative min-w-0">
      <div className={`relative ${rankOffsetClass}`}>
        {hasRank && <RankNumeral rank={rank} />}
        <div
          className={`relative z-10 overflow-hidden bg-[var(--theme-surface-container)] ring-1 ring-inset ring-white/[0.08] transition-[box-shadow] duration-200 [@media(hover:hover)]:group-hover:ring-white/22 ${
            isLandscape
              ? 'aspect-video rounded-[var(--theme-radius-card)]'
              : 'aspect-[2/3] rounded-[var(--theme-radius-poster)]'
          } ${hasRank ? 'rank-poster-elevated' : ''}`}
        >
          <MovieArtwork
            movie={movie}
            landscape={isLandscape}
            decorative
            sizes={
              isLandscape
                ? '(max-width: 639px) 74vw, (max-width: 1023px) 44vw, 320px'
                : '(max-width: 639px) 45vw, (max-width: 1023px) 30vw, 18vw'
            }
            className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 [@media(hover:hover)]:group-hover:scale-[1.03]"
          />
          {language && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/65 via-black/20 to-transparent"
            />
          )}
          {episode && (
            <span className={`absolute left-1.5 top-1.5 sm:left-2 sm:top-2 ${quality ? 'max-w-[calc(100%-3.75rem)]' : 'max-w-[calc(100%-0.75rem)]'} truncate poster-tag px-1.5 py-0.5 text-[10px] font-semibold leading-tight`}>
              {episode}
            </span>
          )}
          {quality && (
            <span className="absolute right-1.5 top-1.5 sm:right-2 sm:top-2 poster-tag px-1.5 py-0.5 text-[10px] font-bold uppercase leading-tight tracking-wide">
              {quality}
            </span>
          )}
          {language && (
            <span className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 max-w-[calc(100%-0.75rem)] truncate poster-tag px-1.5 py-0.5 text-[10px] font-medium leading-tight">
              {language}
            </span>
          )}
        </div>
      </div>
      <Link
        href={'/movie/' + movie.slug}
        prefetch={false}
        className={`block ${rankOffsetClass} ${isLandscape ? 'rounded-[var(--theme-radius-card)]' : 'rounded-[var(--theme-radius-poster)]'} after:absolute after:inset-0 after:z-20 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-[var(--theme-focus-ring)]`}
      >
        <h3 className={`mt-2.5 break-words text-sm font-semibold leading-[1.35] tracking-[-0.01em] text-white/95 transition-colors group-hover:text-white ${isLandscape ? 'truncate' : 'min-h-[2.375rem] line-clamp-2'}`}>
          {movie.name}
        </h3>
        <div className="mt-1 flex min-h-4 items-center gap-2 text-xs leading-4 text-white/60">
          <span className="min-w-0 flex-1 truncate">{originalName}</span>
          {movie.year && <span className="shrink-0">{movie.year}</span>}
          {movie.rating && (
            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-amber-300/95">
              <Star size={11} className="fill-amber-300 text-amber-300" aria-hidden="true" />
              {movie.rating}
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}
