import Link from 'next/link';
import { Star } from 'lucide-react';
import MovieArtwork from './MovieArtwork';

function RankNumeral({ rank }) {
  const isDoubleDigit = rank >= 10;
  return (
    <svg
      aria-hidden="true"
      viewBox={isDoubleDigit ? '0 0 184 150' : '0 0 112 150'}
      preserveAspectRatio="xMinYMax meet"
      className={`rank-svg pointer-events-none select-none absolute left-0 bottom-0 z-0 h-[72%] w-auto overflow-visible ${
        isDoubleDigit ? 'max-w-[60%]' : 'max-w-[48%]'
      }`}
    >
      <text
        x={isDoubleDigit ? '88' : '54'}
        y="142"
        textAnchor="middle"
        fontSize={isDoubleDigit ? '146' : '156'}
        letterSpacing={isDoubleDigit ? '-12' : '0'}
        className="rank-svg-text"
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
          className={`relative z-10 overflow-hidden bg-[var(--theme-surface-container)] ${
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
          {episode && (
            <span className={`absolute left-2 top-2 ${quality ? 'max-w-[calc(100%-4.25rem)]' : 'max-w-[calc(100%-1rem)]'} truncate poster-tag px-2 py-1 text-[11px] font-medium`}>
              {episode}
            </span>
          )}
          {quality && (
            <span className="absolute right-2 top-2 poster-tag px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wide">
              {quality}
            </span>
          )}
          {language && (
            <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate poster-tag px-2 py-1 text-[11px] font-medium">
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
        <h3 className={`mt-2.5 break-words text-[14px] font-semibold leading-[1.35] text-white/95 transition-colors group-hover:text-white ${isLandscape ? 'truncate' : 'min-h-[2.375rem] line-clamp-2'}`}>
          {movie.name}
        </h3>
        <div className="mt-1 flex min-h-4 items-center gap-2 text-xs leading-4 text-white/60">
          <span className="min-w-0 flex-1 truncate">{originalName}</span>
          {movie.year && <span>{movie.year}</span>}
          {movie.rating && <span className="inline-flex items-center gap-1"><Star size={11} aria-hidden="true" />{movie.rating}</span>}
        </div>
      </Link>
    </article>
  );
}
