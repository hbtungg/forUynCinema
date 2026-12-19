'use client';

import { memo, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  ThemeDropdownMenu as GlassDropdownMenu,
  ThemeDropdownMenuContent as GlassDropdownMenuContent,
  ThemeDropdownMenuItem as GlassDropdownMenuItem,
  ThemeDropdownMenuTrigger as GlassDropdownMenuTrigger,
} from '@/components/theme';
import { formatEpisodeLabel, formatEpisodeRange } from '@/lib/formatEpisode';

function WatchRightEpList({ 
  currentEpisodes, 
  episodeChunks, 
  activeChunk, 
  setActiveChunk, 
  selectedEpisode, 
  handleEpisodeChange 
}) {
  const activeItemRef = useRef(null);
  const visibleEpisodes = episodeChunks.length > 1 ? (episodeChunks[activeChunk] || []) : currentEpisodes;
  const chunkOffset = episodeChunks.length > 1 ? activeChunk * 20 : 0;

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selectedEpisode, activeChunk]);

  return (
    <div className="w-full bg-transparent font-sans" style={{ fontFamily: "var(--font-main)" }}>
      
      {/* TIÊU ĐỀ KHAY TẬP & BỘ CHỌN KHOẢNG TẬP */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-white/[0.08]">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden="true" className="section-heading-accent h-4 w-[3px] shrink-0 rounded-full" />
          <h2 className="text-sm font-bold tracking-tight text-white/95 truncate">
            Danh sách tập
          </h2>
          {currentEpisodes.length > 1 && (
            <span className="text-xs font-medium text-white/45">({currentEpisodes.length})</span>
          )}
        </div>
        
        {episodeChunks.length > 1 && (
          <GlassDropdownMenu tempo="quick">
            <GlassDropdownMenuTrigger aria-label="Khoảng tập" className="!h-8 !px-3 !text-xs">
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
        )}
      </div>

      {/* LƯỚI TẬP PHIM GỌN ĐẸP (3 CỘT ĐỒNG BỘ TRANG CHI TIẾT, KHÔNG DƯ KHOẢNG TRỐNG) */}
      <div
        className={`overflow-y-auto max-h-[280px] xl:max-h-[340px] pr-1 custom-scrollbar ${
          visibleEpisodes.length === 1 ? 'grid grid-cols-1' : 'grid grid-cols-3 gap-2'
        }`}
      >
        {visibleEpisodes.map((ep, localIdx) => {
          const idx = chunkOffset + localIdx;
          const isActive = selectedEpisode === idx;
          const epLabel = formatEpisodeLabel(ep.name);

          return (
            <button
              key={ep.slug || `${ep.name}-${idx}`}
              ref={isActive ? activeItemRef : null}
              type="button"
              aria-current={isActive ? 'true' : undefined}
              onClick={() => handleEpisodeChange(idx, ep.name)}
              className={`group flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                isActive ? 'detail-ep-btn-active' : 'detail-ep-btn'
              }`}
            >
              {isActive && (
                <span aria-hidden="true" className="flex items-end gap-[2px] h-2.5 shrink-0">
                  <span className="w-[1.5px] rounded-full bg-current animate-[sb_0.8s_ease-in-out_infinite]" style={{ height: '100%' }} />
                  <span className="w-[1.5px] rounded-full bg-current animate-[sb_0.8s_ease-in-out_0.2s_infinite]" style={{ height: '60%' }} />
                  <span className="w-[1.5px] rounded-full bg-current animate-[sb_0.8s_ease-in-out_0.4s_infinite]" style={{ height: '80%' }} />
                </span>
              )}
              <span className="truncate">{epLabel}</span>
            </button>
          );
        })}
      </div>

      {/* TẬP HỢP KÝ TỰ ANIMATION SÓNG ÂM MƯỢT MÀ CHỐNG GIẬT LAG */}
      <style jsx global>{`
        @keyframes sb {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}

export default memo(WatchRightEpList);