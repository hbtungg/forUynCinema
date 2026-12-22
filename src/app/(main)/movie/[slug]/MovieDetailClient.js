'use client';

import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Film,
  Info,
  Layers,
  ListVideo,
  Play,
  Search,
  Share2,
  Star,
} from 'lucide-react';
import { watchHref } from '@/lib/watchNavigation';
import { formatEpisodeLabel } from '@/lib/formatEpisode';
import { getMovieDetail, getRelatedMovies, primeMovieDetailCache } from '@/lib/movies';
import MovieCard from '@/components/MovieCard';
import SectionHeader from '@/components/SectionHeader';
import { stripHtmlToText } from '@/lib/sanitizeText';
import MovieArtwork from '@/components/MovieArtwork';
import {
  ThemeButton as GlassButton,
  ThemeInput as GlassInput,
  ThemeTabs as GlassTabs,
  toast,
  useTheme,
} from '@/components/theme';

const MovieCommunity = dynamic(() => import('@/components/MovieCommunity'), { ssr: false });

const ITEMS_PER_RANGE = 40;

function isMeaningfulValue(value) {
  if (value === null || value === undefined) return false;
  const str = String(value).trim();
  if (!str) return false;
  return !/^(n\/a|none|null|undefined|\?|đang cập nhật)$/i.test(str);
}

const MovieEpisodeBrowser = memo(function MovieEpisodeBrowser({
  episodes,
  allEpisodes,
  activeServerIdx,
  onServerChange,
  watchUrl,
}) {
  const [searchEpisode, setSearchEpisode] = useState('');
  const [activeRangeTab, setActiveRangeTab] = useState(0);

  const serverTabOptions = useMemo(
    () =>
      (episodes || []).map((server, sIdx) => ({
        value: String(sIdx),
        label: server?.server_name?.trim() || `Nguồn #${sIdx + 1}`,
      })),
    [episodes]
  );

  const filteredEpisodes = useMemo(() => {
    const query = searchEpisode.trim().toLowerCase();
    if (!query) return allEpisodes;
    return allEpisodes.filter((ep) => ep?.name?.toLowerCase().includes(query));
  }, [allEpisodes, searchEpisode]);

  const rangeChunks = useMemo(() => {
    if (filteredEpisodes.length <= ITEMS_PER_RANGE || searchEpisode !== '') return [];
    const chunks = [];
    for (let i = 0; i < filteredEpisodes.length; i += ITEMS_PER_RANGE) {
      chunks.push(filteredEpisodes.slice(i, i + ITEMS_PER_RANGE));
    }
    return chunks;
  }, [filteredEpisodes, searchEpisode]);

  const handleServerValueChange = useCallback(
    (val) => {
      onServerChange(Number(val));
      setSearchEpisode('');
      setActiveRangeTab(0);
    },
    [onServerChange]
  );

  const totalEpisodesCount = filteredEpisodes.length;
  const displayedEpisodes =
    rangeChunks.length > 0 ? rangeChunks[activeRangeTab] || [] : filteredEpisodes;

  const searchControl =
    allEpisodes.length > 10 ? (
      <GlassInput
        size="sm"
        type="search"
        aria-label="Tìm nhanh tập phim"
        placeholder="Tìm nhanh tập..."
        value={searchEpisode}
        clearLabel="Xóa"
        start={<Search size={14} className="opacity-70" />}
        onValueChange={(val) => {
          setSearchEpisode(val);
          setActiveRangeTab(0);
        }}
        className="w-40 sm:w-52"
      />
    ) : null;

  return (
    <section id="episodes-section" className="scroll-mt-24 space-y-4">
      <SectionHeader
        id="heading-episodes"
        title={allEpisodes.length > 1 ? `Danh sách tập (${allEpisodes.length})` : 'Danh sách tập'}
        controls={searchControl}
      />

      {!episodes || episodes.length === 0 ? (
        <div className="detail-glass-panel rounded-[var(--theme-radius-card)] p-5 text-sm text-white/60">
          Đang cập nhật tập phim...
        </div>
      ) : (
        <div className="detail-glass-panel rounded-[var(--theme-radius-card)] p-4 sm:p-5 md:p-6 space-y-5">
          {episodes.length > 1 && (
            <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.08] pb-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/65">
                <Layers className="size-3.5" aria-hidden="true" />
                Nguồn phát
              </span>
              <GlassTabs
                aria-label="Chọn máy chủ phát"
                size="sm"
                value={String(activeServerIdx)}
                onValueChange={handleServerValueChange}
                options={serverTabOptions}
              />
            </div>
          )}

          {rangeChunks.length > 0 && (
            <div className="flex flex-wrap gap-1.5 rounded-xl bg-black/25 p-1.5 border border-white/[0.06]">
              {rangeChunks.map((_, chunkIdx) => {
                const startEp = chunkIdx * ITEMS_PER_RANGE + 1;
                const endEp = Math.min((chunkIdx + 1) * ITEMS_PER_RANGE, totalEpisodesCount);
                const active = activeRangeTab === chunkIdx;
                return (
                  <button
                    key={chunkIdx}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveRangeTab(chunkIdx)}
                    className={`flex-1 min-w-[74px] rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold transition-[background-color,color,box-shadow] cursor-pointer ${
                      active
                        ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)] shadow-sm'
                        : 'text-white/65 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {startEp} – {endEp}
                  </button>
                );
              })}
            </div>
          )}

          {displayedEpisodes.length === 0 ? (
            <p className="py-6 text-center text-sm text-white/55">
              Không tìm thấy tập phim phù hợp.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-7 gap-2 md:gap-2.5">
              {displayedEpisodes.map((ep, eIdx) => (
                <Link
                  key={ep?.slug || `${ep?.name}-${eIdx}`}
                  href={watchUrl(ep?.name)}
                  prefetch={false}
                  className="detail-ep-btn flex min-h-11 items-center justify-center rounded-xl px-2 text-center text-xs font-semibold transition-[transform,background-color,color,box-shadow] duration-150 active:scale-[0.97]"
                >
                  <span className="truncate">{formatEpisodeLabel(ep?.name)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
});

export default function MovieDetailClient({ movieSlug, initialMovieData = null }) {
  const router = useRouter();
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';
  const [movieData, setMovieData] = useState(() => (initialMovieData?.movie ? initialMovieData : null));
  const [relatedMovies, setRelatedMovies] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [activeServerIdx, setActiveServerIdx] = useState(0);
  const [expandSynopsis, setExpandSynopsis] = useState(false);
  const [copied, setCopied] = useState(false);

  const isLoading = movieData === null;

  useEffect(() => {
    let active = true;

    const handleLoaded = (data) => {
      if (!active) return;
      if (!data?.movie) {
        setMovieData(false);
        return;
      }
      primeMovieDetailCache(movieSlug, data);
      setMovieData(data);
      document.title = `${data.movie.name} - Uynflix`;
      const genre =
        data.movie.category?.['2']?.list?.[0]?.slug ||
        data.movie.category?.['3']?.list?.[0]?.slug;
      if (genre) {
        getRelatedMovies(genre, 8)
          .then((items) => {
            if (!active) return;
            const filtered = (items || []).filter((item) => item?.slug && item.slug !== movieSlug);
            setRelatedMovies(filtered.slice(0, 6));
          })
          .catch(() => {});
      }
    };

    if (attempt === 0 && initialMovieData?.movie) {
      handleLoaded(initialMovieData);
      return () => {
        active = false;
      };
    }

    getMovieDetail(movieSlug)
      .then(handleLoaded)
      .catch(() => {
        if (active) setMovieData(false);
      });
    return () => {
      active = false;
    };
  }, [movieSlug, attempt, initialMovieData]);

  const currentServer = movieData?.episodes?.[activeServerIdx];
  const allEpisodes = useMemo(
    () => currentServer?.server_data || currentServer?.items || [],
    [currentServer]
  );

  const movieProvider = movieData?.movie?.provider;
  const currentServerName = currentServer?.server_name;
  const watchUrl = useCallback(
    (episode) =>
      watchHref({
        slug: movieSlug,
        episode: episode || '1',
        provider: movieProvider,
        serverIndex: activeServerIdx,
        serverName: currentServerName,
      }),
    [movieSlug, movieProvider, activeServerIdx, currentServerName]
  );

  const movieName = movieData?.movie?.name;
  const handleShare = useCallback(async () => {
    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: movieName || 'Uynflix', url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast?.success?.('Đã sao chép liên kết phim');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // User cancelled native share or clipboard denied
    }
  }, [movieName]);

  const scrollToEpisodes = useCallback(() => {
    const el = document.getElementById('episodes-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  if (isLoading) {
    return (
      <div aria-busy="true" aria-label="Đang tải thông tin phim" className="w-full py-6 space-y-8">
        <div className="h-10 w-28 rounded-full bg-[var(--theme-surface-container)] animate-pulse" />
        <div className="flex flex-col sm:flex-row gap-6 md:gap-10">
          <div className="aspect-[2/3] w-36 sm:w-48 md:w-56 shrink-0 animate-pulse rounded-[var(--theme-radius-poster)] bg-[var(--theme-surface-container)]" />
          <div className="flex-1 space-y-4 pt-2">
            <div className="h-5 w-44 rounded-full bg-[var(--theme-surface-container)] animate-pulse" />
            <div className="h-11 w-3/4 rounded-xl bg-[var(--theme-surface-container)] animate-pulse" />
            <div className="h-4 w-1/2 rounded bg-[var(--theme-surface-container)] animate-pulse" />
            <div className="flex gap-3 pt-4">
              <div className="h-12 w-36 rounded-full bg-[var(--theme-surface-container)] animate-pulse" />
              <div className="h-12 w-36 rounded-full bg-[var(--theme-surface-container)] animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!movieData || !movieData.movie) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-4 text-center">
        <p role="alert" className="text-sm text-white/70">
          Không tải được thông tin bộ phim.
        </p>
        <GlassButton
          size="md"
          material="tinted"
          className="bg-white text-black"
          onClick={() => {
            setMovieData(null);
            setAttempt((value) => value + 1);
          }}
        >
          Thử lại
        </GlassButton>
      </div>
    );
  }

  const { movie, episodes } = movieData;

  const genreItems = movie.category?.['2']?.list || [];
  const countryItems = movie.category?.['4']?.list || [];
  const formatTypes = (movie.category?.['1']?.list || []).map((i) => i.name).filter(Boolean).join(', ');
  const releaseYear = movie.category?.['3']?.list?.[0]?.name || movie.year || '';
  const countriesList = countryItems.map((i) => i.name).filter(Boolean).join(', ');
  const originalName = movie.original_name || movie.origin_name || '';
  const synopsisText = stripHtmlToText(movie.description || movie.content) || '';
  const isLongSynopsis = synopsisText.length > 420;
  const visibleSynopsis =
    isLongSynopsis && !expandSynopsis ? `${synopsisText.slice(0, 420).trimEnd()}…` : synopsisText;

  const castList = String(movie.casts || movie.actors || '')
    .split(/[,，/]/)
    .map((name) => name.trim())
    .filter((name) => isMeaningfulValue(name))
    .slice(0, 16);

  const formattedModifiedDate = movie.modified
    ? new Date(movie.modified).toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  const infoRows = [
    { label: 'Trạng thái', value: movie.current_episode, isBadge: true },
    { label: 'Đạo diễn', value: movie.director },
    { label: 'Quốc gia', value: countriesList },
    { label: 'Thời lượng', value: movie.time },
    {
      label: 'Số tập',
      value: movie.total_episodes ? `${movie.total_episodes} tập` : '',
    },
    { label: 'Định dạng', value: formatTypes },
    { label: 'Ngôn ngữ', value: movie.language },
    { label: 'Cập nhật', value: formattedModifiedDate },
  ].filter((row) => isMeaningfulValue(row.value));

  const primaryCtaClass = isNetflix
    ? 'w-full sm:w-auto !bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]'
    : 'w-full sm:w-auto';

  const firstGenreSlug = genreItems[0]?.slug || '';

  return (
    <div data-glass-lite="" className="w-full min-h-dvh bg-transparent text-[var(--theme-text)] pb-10 md:pb-14">
      {/* ── 1. FULL-BLEED CINEMATIC BACKDROP (attaches to .app-main for true edge-to-edge bleed behind Header) ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[420px] sm:h-[500px] md:h-[620px] overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, black 0%, black 42%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 42%, transparent 100%)',
        }}
      >
        <MovieArtwork
          movie={movie}
          landscape
          decorative
          sizes="100vw"
          className="h-full w-full object-cover object-[center_20%] opacity-45 md:opacity-42 scale-[1.03]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, var(--theme-bg) 0%, color-mix(in srgb, var(--theme-bg) 72%, transparent) 40%, color-mix(in srgb, var(--theme-bg) 18%, transparent) 78%, color-mix(in srgb, var(--theme-bg) 45%, transparent) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(0deg, var(--theme-bg) 0%, color-mix(in srgb, var(--theme-bg) 70%, transparent) 22%, transparent 60%)',
          }}
        />
      </div>

      {/* ── 2. BACK NAVIGATION ── */}
      <div className="relative z-20 w-full pt-2 md:pt-4">
        <GlassButton
          size="sm"
          material="clear"
          icon={<ArrowLeft className="size-4" />}
          iconPosition="start"
          onClick={() => router.back()}
        >
          Quay lại
        </GlassButton>
      </div>

      {/* ── 3. HERO OVERVIEW ── */}
      <section className="relative z-10 w-full pt-5 sm:pt-7 md:pt-10 lg:pt-12">
        <div className="flex flex-col sm:flex-row items-start gap-5 sm:gap-7 md:gap-10 lg:gap-12">
          {/* Poster */}
          <div className="relative w-32 sm:w-44 md:w-52 lg:w-60 shrink-0 overflow-hidden rounded-[var(--theme-radius-poster)] border border-white/15 bg-[var(--theme-surface-container)] shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
            <MovieArtwork
              movie={movie}
              eager
              sizes="(max-width: 639px) 128px, (max-width: 767px) 176px, (max-width: 1023px) 208px, 240px"
              className="aspect-[2/3] w-full object-cover"
            />
            {isMeaningfulValue(movie.quality) && (
              <span className="poster-tag absolute left-2.5 top-2.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                {movie.quality}
              </span>
            )}
          </div>

          {/* Movie Info & Primary Actions */}
          <div className="min-w-0 flex-1 space-y-3.5 md:space-y-4 lg:pt-2">
            {/* Compact Metadata Line */}
            <div className="flex flex-wrap items-center gap-2 text-xs md:text-[13px] font-medium text-white/80">
              {isMeaningfulValue(movie.rating) && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/15 px-2 py-0.5 font-bold text-amber-300 border border-amber-400/25">
                  <Star className="size-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                  {movie.rating}
                </span>
              )}
              {isMeaningfulValue(releaseYear) && (
                <span className="inline-flex items-center gap-1 text-white/80">
                  <CalendarDays className="size-3.5 text-white/50" aria-hidden="true" />
                  {releaseYear}
                </span>
              )}
              {isMeaningfulValue(movie.time) && (
                <>
                  <span aria-hidden="true" className="text-white/30">•</span>
                  <span className="inline-flex items-center gap-1 text-white/80">
                    <Clock className="size-3.5 text-white/50" aria-hidden="true" />
                    {movie.time}
                  </span>
                </>
              )}
              {isMeaningfulValue(movie.language) && (
                <>
                  <span aria-hidden="true" className="text-white/30">•</span>
                  <span className="rounded-md bg-white/[0.08] px-2 py-0.5 text-[11px] font-semibold text-white/85 border border-white/12">
                    {movie.language}
                  </span>
                </>
              )}
              {isMeaningfulValue(movie.current_episode) && (
                <>
                  <span aria-hidden="true" className="text-white/30">•</span>
                  <span className="inline-flex items-center gap-1 text-white/80">
                    <Film className="size-3.5 text-white/50" aria-hidden="true" />
                    {movie.current_episode}
                  </span>
                </>
              )}
            </div>

            {/* Title + Original Name */}
            <div className="space-y-1.5">
              <h1 className="hero-title-shadow text-2xl sm:text-3xl md:text-4xl lg:text-[44px] font-extrabold tracking-[-0.02em] leading-[1.12] text-white break-words">
                {movie.name}
              </h1>
              {isMeaningfulValue(originalName) && originalName !== movie.name && (
                <p className="text-xs sm:text-sm md:text-[15px] font-medium text-white/58">
                  {originalName}
                </p>
              )}
            </div>

            {/* Clickable Genre Pills */}
            {genreItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {genreItems.slice(0, 6).map((item) => (
                  <Link
                    key={item.slug || item.name}
                    href={item.slug ? `/danh-sach?the-loai=${encodeURIComponent(item.slug)}` : '/danh-sach'}
                    prefetch={false}
                    className="detail-chip rounded-full px-3 py-1 text-xs font-medium transition-[background-color,color,box-shadow]"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Short Synopsis Preview on Desktop */}
            {synopsisText && (
              <p className="hidden md:line-clamp-3 max-w-2xl text-[14.5px] leading-relaxed text-white/75">
                {synopsisText}
              </p>
            )}

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-2">
              <GlassButton
                asChild
                size="lg"
                material="tinted"
                className={primaryCtaClass}
                icon={<Play className="fill-current" />}
                iconPosition="start"
              >
                <Link href={watchUrl(allEpisodes[0]?.name)} prefetch={false}>
                  Xem ngay
                </Link>
              </GlassButton>

              {allEpisodes.length > 1 && (
                <GlassButton
                  size="lg"
                  material="clear"
                  icon={<ListVideo />}
                  iconPosition="start"
                  onClick={scrollToEpisodes}
                >
                  Chọn tập
                </GlassButton>
              )}

              <GlassButton
                size="lg"
                material="clear"
                icon={copied ? <Check className="text-emerald-400" /> : <Share2 />}
                iconPosition="start"
                onClick={handleShare}
                aria-label="Chia sẻ phim"
              >
                {copied ? 'Đã sao chép' : 'Chia sẻ'}
              </GlassButton>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. MAIN BODY: SYNOPSIS, EPISODES, CAST & INFO SIDEBAR ── */}
      <section className="relative z-10 mt-10 md:mt-14 grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 space-y-9 md:space-y-11 min-w-0">
          {/* Episodes (priority right after Hero for quick playback) */}
          <MovieEpisodeBrowser
            episodes={episodes}
            allEpisodes={allEpisodes}
            activeServerIdx={activeServerIdx}
            onServerChange={setActiveServerIdx}
            watchUrl={watchUrl}
          />

          {/* Synopsis */}
          <div className="space-y-3.5">
            <SectionHeader id="heading-synopsis" title="Nội dung phim" />
            <div className="detail-glass-panel rounded-[var(--theme-radius-card)] p-4 sm:p-5 md:p-6">
              <p className="break-words whitespace-pre-line text-sm md:text-[15px] leading-[1.75] text-white/80">
                {visibleSynopsis || 'Đang cập nhật nội dung phim.'}
              </p>
              {isLongSynopsis && (
                <button
                  type="button"
                  onClick={() => setExpandSynopsis((prev) => !prev)}
                  className="mt-3 text-xs font-semibold text-white/75 hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  {expandSynopsis ? 'Thu gọn' : 'Xem thêm'}
                </button>
              )}
            </div>
          </div>

          {/* Cast */}
          {castList.length > 0 && (
            <div className="space-y-3.5">
              <SectionHeader id="heading-cast" title="Diễn viên" />
              <div className="flex flex-wrap gap-2">
                {castList.map((actor) => (
                  <Link
                    key={actor}
                    href={`/search?q=${encodeURIComponent(actor)}`}
                    prefetch={false}
                    className="detail-chip rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-[background-color,color,box-shadow]"
                  >
                    {actor}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (4 cols — Sticky Info Card) */}
        <aside className="lg:col-span-4 min-w-0">
          {infoRows.length > 0 && (
            <div className="detail-glass-panel lg:sticky lg:top-24 rounded-[var(--theme-radius-card)] p-5 md:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
                <Info className="size-4 text-white/65" aria-hidden="true" />
                <h2 className="text-sm font-bold tracking-tight text-white/95">
                  Thông tin chi tiết
                </h2>
              </div>

              <dl className="divide-y divide-white/[0.06] text-sm">
                {infoRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                  >
                    <dt className="shrink-0 text-xs font-medium text-white/55 pt-0.5">
                      {row.label}
                    </dt>
                    <dd className="text-right text-[13px] font-semibold text-white/92 break-words">
                      {row.isBadge ? (
                        <span className="inline-block rounded-md bg-white/[0.09] px-2 py-0.5 text-xs font-semibold text-white border border-white/12">
                          {row.value}
                        </span>
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </aside>
      </section>

      {/* ── 5. RELATED MOVIES (Full-width row aligned with homepage) ── */}
      {relatedMovies.length > 0 && (
        <section className="relative z-10 mt-12 md:mt-16 w-full space-y-4">
          <SectionHeader
            id="heading-related"
            title="Phim tương tự"
            href={firstGenreSlug ? `/danh-sach?the-loai=${encodeURIComponent(firstGenreSlug)}` : '/danh-sach'}
            hrefLabel="Xem thêm"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 md:gap-4">
            {relatedMovies.map((relatedMovie) => (
              <MovieCard key={relatedMovie.slug} movie={relatedMovie} />
            ))}
          </div>
        </section>
      )}

      {/* ── 6. COMMUNITY COMMENTS (Aligned flush with container) ── */}
      {movie?.slug && (
        <div className="relative z-10 mt-12 md:mt-16 w-full">
          <MovieCommunity key={movie.slug} movieSlug={movie.slug} />
        </div>
      )}
    </div>
  );
}
