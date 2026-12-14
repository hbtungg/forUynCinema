'use client';

import { memo, useEffect, useRef } from 'react';
import { ChevronDown, Play } from 'lucide-react';
import {
  ThemeDropdownMenu as GlassDropdownMenu,
  ThemeDropdownMenuContent as GlassDropdownMenuContent,
  ThemeDropdownMenuItem as GlassDropdownMenuItem,
  ThemeDropdownMenuTrigger as GlassDropdownMenuTrigger,
} from '@/components/theme';

function formatEpisodeLabel(name) {
  if (!name || name === 'Full' || name === 'FULL') return 'FULL';
  const text = String(name).trim();
  if (/^tập\s+/i.test(text)) {
    return text.replace(/^tập\s*/i, 'Tập ');
  }
  if (/^ep\s*\d+/i.test(text)) {
    return text.replace(/^ep\s*/i, 'Tập ');
  }
  if (/^\d+$/i.test(text)) {
    return `Tập ${text}`;
  }
  return text.startsWith('Tập ') ? text : `Tập ${text}`;
}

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
    /* 🚀 ĐÃ SỬA: Đưa về bg-transparent, gộp mượt mà vào lòng khay pha lê aside bọc ngoài */
    <div className="w-full bg-transparent border border-white/10 rounded-2xl font-sans" style={{ fontFamily: "var(--font-main)" }}>
      
      {/* TIÊU ĐỀ KHAY TẬP & BỘ CHỌN CHUNKS CAO CẤP */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/5 bg-white/[0.01] rounded-t-2xl">
        <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#808080]">Danh sách tập</span>
        
        {episodeChunks.length > 1 && (
          <GlassDropdownMenu tempo="quick">
            <GlassDropdownMenuTrigger aria-label="Khoảng tập">
              <span className="inline-flex items-center gap-1.5">
                <span>
                  Tập {episodeChunks[activeChunk]?.[0]?.name} – {episodeChunks[activeChunk]?.[episodeChunks[activeChunk].length - 1]?.name}
                </span>
                <ChevronDown className="size-3.5 opacity-70" />
              </span>
            </GlassDropdownMenuTrigger>
            <GlassDropdownMenuContent align="end">
              {episodeChunks.map((chunk, i) => (
                <GlassDropdownMenuItem key={i} onSelect={() => setActiveChunk(i)}>
                  <span className="flex w-full items-center justify-between gap-3">
                    <span>Tập {chunk[0].name} – {chunk[chunk.length - 1].name}</span>
                    {activeChunk === i && <span className="text-[8px]">●</span>}
                  </span>
                </GlassDropdownMenuItem>
              ))}
            </GlassDropdownMenuContent>
          </GlassDropdownMenu>
        )}
      </div>

      {/* DANH SÁCH CÁC TẬP PHIM CUỘN TRƠN TRU */}
      <div className="overflow-y-auto max-h-[260px] xl:max-h-[340px] px-2 py-2 space-y-1 custom-scrollbar">
        {visibleEpisodes.map((ep, localIdx) => {
          const idx = chunkOffset + localIdx;
          const isActive = selectedEpisode === idx;
          const epLabel = formatEpisodeLabel(ep.name);

          return (
            <button 
              key={ep.slug || `${ep.name}-${idx}`}
              ref={isActive ? activeItemRef : null}
              type="button"
              aria-current={isActive ? "true" : undefined}
              onClick={() => handleEpisodeChange(idx, ep.name)} 
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all duration-300 group cursor-pointer ${
                isActive 
                  ? 'bg-[#e8e8e8]/10 border border-[#e8e8e8]/20 text-[#ffffff] ' 
                  : 'text-[#b8b8b8] border border-transparent hover:text-white hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 w-full">
                <span className="shrink-0 w-5 h-5 flex items-center justify-center">
                  {isActive ? (
                    /* 🚀 HIỆU ỨNG SÓNG ÂM MOONLIGHT GOLD NHẤP NHÁY SANG CHẢNH */
                    <span className="flex items-end gap-[2px] h-2.5 shrink-0 pt-0.5">
                      <span className="w-[1.5px] rounded-full bg-[#e8e8e8]  animate-[sb_0.8s_ease-in-out_infinite]" style={{ height: '100%' }} />
                      <span className="w-[1.5px] rounded-full bg-[#e8e8e8]  animate-[sb_0.8s_ease-in-out_0.2s_infinite]" style={{ height: '60%' }} />
                      <span className="w-[1.5px] rounded-full bg-[#e8e8e8]  animate-[sb_0.8s_ease-in-out_0.4s_infinite]" style={{ height: '80%' }} />
                    </span>
                  ) : (
                    <Play className="w-2.5 h-2.5 text-[#808080] group-hover:text-[#ffffff] transition-colors fill-current opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100 transition-all duration-300" />
                  )}
                </span>
                
                {/* Tên tập phim dùng font mono cho các chữ số đều tăm tắp */}
                <span className={`text-xs font-bold truncate ${isActive ? 'font-sans' : 'font-sans opacity-80 group-hover:opacity-100'}`}>
                  {epLabel}
                </span>
              </div>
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