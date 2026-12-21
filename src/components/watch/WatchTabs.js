'use client';

import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Play, Layers, Server } from 'lucide-react';
import MovieArtwork from '../MovieArtwork';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeButtonGroup as GlassButtonGroup,
  ThemeButtonGroupItem as GlassButtonGroupItem,
  ThemeTabs as GlassTabs,
  ThemeDropdownMenu as GlassDropdownMenu,
  ThemeDropdownMenuContent as GlassDropdownMenuContent,
  ThemeDropdownMenuItem as GlassDropdownMenuItem,
  ThemeDropdownMenuTrigger as GlassDropdownMenuTrigger,
} from '@/components/theme';
import { formatEpisodeLabel, formatEpisodeRange } from '@/lib/formatEpisode';

function PlaybackIndicator() {
  return (
    <span className="flex items-end gap-[2px] h-2.5 shrink-0 pt-0.5">
      <span className="w-[1.5px] rounded-full bg-current animate-[sb_0.8s_ease-in-out_infinite]" style={{ height: '100%' }} />
      <span className="w-[1.5px] rounded-full bg-current animate-[sb_0.8s_ease-in-out_0.2s_infinite]" style={{ height: '60%' }} />
      <span className="w-[1.5px] rounded-full bg-current animate-[sb_0.8s_ease-in-out_0.4s_infinite]" style={{ height: '80%' }} />
    </span>
  );
}

const PROVIDER_OPTIONS = [
  { value: 'auto', label: 'Tự động' },
  { value: 'nguonc', label: 'Nguồn C' },
  { value: 'kkphim', label: 'KKPhim' },
];

function WatchTabs({
  episodeChunks,
  activeChunk,
  setActiveChunk,
  servers,
  selectedServer,
  handleServerChange,
  currentEpisodes,
  selectedEpisode,
  handleEpisodeChange,
  movie,
  selectedProvider,
  activeProvider,
  setSelectedProvider,
  autoNext = true,
  onToggleAutoNext,
  showAutoNext = false,
  autoNextHint = '',
  actions = null,
}) {
  const episodeRailRef = useRef(null);
  const activeEpisodeRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');

  const chunkOptions = useMemo(
    () =>
      episodeChunks.map((chunk, i) => ({
        value: String(i),
        label: formatEpisodeRange(chunk[0]?.name, chunk[chunk.length - 1]?.name, { withPrefix: false }),
      })),
    [episodeChunks]
  );

  const handleChunkTabChange = useCallback(
    (val) => {
      setActiveChunk(Number(val));
    },
    [setActiveChunk]
  );

  const displayEpisodes = episodeChunks[activeChunk] || currentEpisodes;
  const chunkOffset = episodeChunks[activeChunk] ? activeChunk * 20 : 0;

  useEffect(() => {
    activeEpisodeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [selectedEpisode, activeChunk]);

  const scrollEpisodeRail = useCallback((dir) => {
    episodeRailRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  }, []);

  return (
    <div className="detail-glass-panel rounded-[var(--theme-radius-card)] p-3.5 sm:p-4 space-y-4">
      {/* ── THANH ĐIỀU KHIỂN NGUỒN PHÁT, SERVER & TỰ ĐỘNG CHUYỂN TẬP ── */}
      <div className="flex flex-wrap items-center gap-2.5 w-full">
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 mr-0.5">
          <Layers className="size-3.5" aria-hidden="true" />
          Nguồn
        </span>

        <GlassTabs
          aria-label="Chọn nguồn phim"
          size="sm"
          value={selectedProvider}
          onValueChange={setSelectedProvider}
          options={PROVIDER_OPTIONS}
        />

        {servers.length > 1 ? (
          <GlassDropdownMenu tempo="quick">
            <GlassDropdownMenuTrigger
              aria-label="Đổi máy chủ phát"
              className="!min-h-11 sm:!min-h-0 !h-11 sm:!h-9 !px-3.5 !text-xs"
            >
              <span className="inline-flex items-center gap-1.5">
                <Server className="size-3.5 opacity-70 shrink-0" aria-hidden="true" />
                <span>{servers[selectedServer]?.server_name || `Mùa ${selectedServer + 1}`}</span>
                <ChevronDown className="size-3.5 opacity-70 shrink-0" />
              </span>
            </GlassDropdownMenuTrigger>
            <GlassDropdownMenuContent align="start">
              {servers.map((s, i) => {
                const isSelected = selectedServer === i;
                return (
                  <GlassDropdownMenuItem
                    key={i}
                    onSelect={() => handleServerChange(i)}
                    className={isSelected ? 'bg-white/10 font-semibold text-white' : ''}
                  >
                    <span className="flex w-full items-center justify-between gap-3">
                      <span className="truncate">{s.server_name || `Mùa ${i + 1}`}</span>
                      {isSelected && (
                        <Check className="size-3.5 shrink-0 text-[var(--theme-accent)]" aria-hidden="true" />
                      )}
                    </span>
                  </GlassDropdownMenuItem>
                );
              })}
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>
        ) : servers.length === 1 && servers[0]?.server_name ? (
          <span
            aria-label={`Máy chủ phát: ${servers[0].server_name}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] px-3 text-xs font-medium text-white/80"
          >
            <Server className="size-3.5 opacity-70 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[160px]">{servers[0].server_name}</span>
          </span>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {showAutoNext && typeof onToggleAutoNext === 'function' && (
            <button
              type="button"
              role="switch"
              aria-checked={autoNext}
              onClick={onToggleAutoNext}
              title={autoNextHint || 'Tự động chuyển sang tập tiếp theo khi xem hết tập'}
              className="inline-flex min-h-11 sm:min-h-0 sm:h-9 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:bg-white/[0.09] cursor-pointer"
            >
              <span>Tự động chuyển tập</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                  autoNext ? 'bg-white/90' : 'bg-white/20'
                }`}
              >
                <span
                  className={`inline-block size-3.5 rounded-full transition-transform duration-200 ${
                    autoNext ? 'translate-x-[18px] bg-black' : 'translate-x-[3px] bg-white/80'
                  }`}
                />
              </span>
            </button>
          )}
          {actions}
        </div>
      </div>

      {selectedProvider !== 'auto' && activeProvider && activeProvider !== selectedProvider && (
        <p role="status" className="text-xs text-white/60">
          Đang dùng nguồn dự phòng {activeProvider === 'kkphim' ? 'KKPhim' : 'Nguồn C'}.
        </p>
      )}

      {/* ── DANH SÁCH TẬP NGANG CHO MOBILE / TABLET (< lg; Desktop đã có danh sách tập sticky bên phải) ── */}
      {currentEpisodes.length > 1 && (
        <div className="lg:hidden space-y-3 border-t border-white/[0.08] pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="section-heading-accent h-4 w-[3px] shrink-0 rounded-full" />
              <span className="text-sm font-bold text-white/95">
                Danh sách tập ({currentEpisodes.length})
              </span>
            </div>

            {episodeChunks.length > 4 ? (
              <GlassDropdownMenu tempo="quick">
                <GlassDropdownMenuTrigger aria-label="Chọn khoảng tập" className="!h-9 !px-3.5 !text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span>
                      {formatEpisodeRange(
                        episodeChunks[activeChunk]?.[0]?.name,
                        episodeChunks[activeChunk]?.[episodeChunks[activeChunk].length - 1]?.name
                      )}
                    </span>
                    <ChevronDown className="size-3.5 opacity-70" />
                  </span>
                </GlassDropdownMenuTrigger>
                <GlassDropdownMenuContent align="end">
                  {episodeChunks.map((chunk, i) => (
                    <GlassDropdownMenuItem key={i} onSelect={() => setActiveChunk(i)}>
                      <span className="flex w-full items-center justify-between gap-3">
                        <span>{formatEpisodeRange(chunk[0]?.name, chunk[chunk.length - 1]?.name)}</span>
                        {activeChunk === i && <span className="text-[8px]">●</span>}
                      </span>
                    </GlassDropdownMenuItem>
                  ))}
                </GlassDropdownMenuContent>
              </GlassDropdownMenu>
            ) : (
              episodeChunks.length > 1 && (
                <GlassTabs
                  aria-label="Chọn khoảng tập"
                  size="sm"
                  value={String(activeChunk)}
                  onValueChange={handleChunkTabChange}
                  options={chunkOptions}
                />
              )
            )}

            {isMd === true && displayEpisodes.length > 3 && (
              <div className="hidden md:flex">
                <GlassButtonGroup size="sm" material="tinted" className="text-white" aria-label="Cuộn danh sách tập">
                  <GlassButtonGroupItem aria-label="Cuộn trái danh sách tập" onClick={() => scrollEpisodeRail(-1)}>
                    <ChevronLeft />
                  </GlassButtonGroupItem>
                  <GlassButtonGroupItem aria-label="Cuộn phải danh sách tập" onClick={() => scrollEpisodeRail(1)}>
                    <ChevronRight />
                  </GlassButtonGroupItem>
                </GlassButtonGroup>
              </div>
            )}
          </div>

          <div className="w-full relative">
            <div
              ref={episodeRailRef}
              className="w-full overflow-x-auto overscroll-x-contain snap-x snap-proximity [touch-action:pan-x_pan-y] flex items-center gap-3 px-0.5 pb-1.5 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth"
            >
              {displayEpisodes.map((ep, localIdx) => {
                const idx = chunkOffset + localIdx;
                const isActive = selectedEpisode === idx;
                const label = formatEpisodeLabel(ep.name);

                return (
                  <button
                    key={idx}
                    ref={isActive ? activeEpisodeRef : null}
                    type="button"
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => handleEpisodeChange(idx, ep.name)}
                    className={`snap-start shrink-0 w-[138px] sm:w-[156px] aspect-[16/10] rounded-xl overflow-hidden relative border transition-all duration-200 group flex flex-col justify-end text-left cursor-pointer ${
                      isActive
                        ? 'border-white/70 ring-1 ring-white/30'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <MovieArtwork
                      movie={movie}
                      landscape
                      decorative
                      sizes="156px"
                      className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:opacity-70 group-hover:scale-105 transition-all duration-300 pointer-events-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-0" />

                    <div
                      className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 border border-white/20 flex items-center justify-center transition-all duration-200 z-10 ${
                        isActive
                          ? 'opacity-100 scale-100 bg-white/20 border-white/40'
                          : 'opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100'
                      }`}
                    >
                      {isActive ? <PlaybackIndicator /> : <Play className="w-2.5 h-2.5 text-white fill-current pl-[1px]" />}
                    </div>

                    <div className="relative z-10 p-2.5 w-full">
                      <p className="text-xs font-bold leading-none text-white truncate">{label}</p>
                      {movie?.time && (
                        <p className="text-[10px] font-medium text-white/65 mt-1 truncate">{movie.time}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes sb {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}

export default memo(WatchTabs);
