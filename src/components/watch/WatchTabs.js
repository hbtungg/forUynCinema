'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Play, MessageSquare, Film, Send } from 'lucide-react';
import MovieArtwork from '../MovieArtwork';
import {
  GlassButton,
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
  GlassInput,
  GlassTabs,
  toast,
} from '@/components/liquid-glass';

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

// ── Mock data bình luận (Giữ nguyên vẹn của anh) ──────────────────────
const MOCK_COMMENTS = [
  { id: 1, avatar: '🧑‍💻', name: 'minhduc.99', time: '2 giờ trước', text: 'Phim hay vãi, tập này căng thẳng quá xem mà tim đập loạn 😭🔥' },
  { id: 2, avatar: '👩‍🦰', name: 'linh_xinh_gai', time: '5 giờ trước', text: 'Ôi trời diễn xuất của nam chính ở tập này đỉnh thật sự, xúc động đến chảy nước mắt luôn 😢❤️' },
  { id: 3, avatar: '🎬', name: 'phimmaniac', time: '1 ngày trước', text: 'Đã xem đi xem lại 3 lần rồi mà vẫn không chán. Đỉnh nóc kịch trần!' },
  { id: 4, avatar: '🕵️', name: 'anonymous_kun', time: '2 ngày trước', text: 'Plot twist tập 12 ai đoán được không? Mình bị sốc hoàn toàn 😤' },
  { id: 5, avatar: '🌸', name: 'hana.watch', time: '3 ngày trước', text: 'Sub Vietsub dịch mượt lắm, cảm ơn team đã làm việc chăm chỉ ❤️🙏' },
];

// ── Component Sóng nhạc nhấp nháy màu vàng Moonlight Gold ──
function PlaybackIndicator() {
  return (
    <span className="flex items-end gap-[2px] h-2.5 shrink-0 pt-0.5">
      <span className="w-[1.5px] rounded-full bg-[#e8e8e8]  animate-[sb_0.8s_ease-in-out_infinite]" style={{ height: '100%' }} />
      <span className="w-[1.5px] rounded-full bg-[#e8e8e8]  animate-[sb_0.8s_ease-in-out_0.2s_infinite]" style={{ height: '60%' }} />
      <span className="w-[1.5px] rounded-full bg-[#e8e8e8]  animate-[sb_0.8s_ease-in-out_0.4s_infinite]" style={{ height: '80%' }} />
    </span>
  );
}

export default function WatchTabs({
  activeTab,
  setActiveTab,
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
}) {
  const episodeRailRef = useRef(null);
  const activeEpisodeRef = useRef(null);
  const [comments, setComments] = useState(MOCK_COMMENTS);
  const [commentInput, setCommentInput] = useState('');

  const TABS = [
    { id: 'episodes', label: 'Tập phim', icon: <Film className="w-3.5 h-3.5" /> },
    { id: 'comments', label: 'Bình luận', icon: <MessageSquare className="w-3.5 h-3.5" />, badge: comments.length },
  ];

  const displayEpisodes = episodeChunks[activeChunk] || currentEpisodes;

  useEffect(() => {
    if (activeTab !== 'episodes') return;
    activeEpisodeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [selectedEpisode, activeChunk, activeTab]);

  const scrollEpisodeRail = (dir) => {
    episodeRailRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    const text = commentInput.trim();
    if (!text) return;
    setComments((prev) => [
      { id: Date.now(), avatar: '🍿', name: 'Bạn', time: 'Vừa xong', text },
      ...prev,
    ]);
    setCommentInput('');
    toast.success('Đã gửi bình luận!');
  };

  return (
    <div className="space-y-5 font-sans" style={{ fontFamily: "var(--font-main)" }}>
      
      {/* ── LIQUID GLASS TAB BAR ── */}
      <div className="flex flex-wrap items-center gap-3 border-b border-white/5 pb-3">
        <GlassTabs
          aria-label="Nội dung trang xem phim"
          size="md"
          value={activeTab}
          onValueChange={setActiveTab}
          options={TABS.map(tab => ({
            value: tab.id,
            icon: tab.icon,
            label: tab.badge ? `${tab.label} (${tab.badge})` : tab.label,
          }))}
        />
      </div>

      {/* ══════════════════════════════════════════
          TAB: TẬP PHIM (GIAO DIỆN THỂ NGANG CAO CẤP)
          ══════════════════════════════════════════ */}
      {activeTab === 'episodes' && (
        <div className="space-y-4 w-full animate-in fade-in duration-300">

          {/* Top Toolbar căn góc trái mượt mà */}
          <div className="flex flex-wrap items-center gap-2 w-full border-b border-white/5 pb-3">

            {/* Bộ chọn nguồn phát (Provider) bằng GlassTabs */}
            <GlassTabs
              aria-label="Chọn nguồn phim"
              size="sm"
              value={selectedProvider}
              onValueChange={setSelectedProvider}
              options={[
                { value: 'auto', label: 'Tự động' },
                { value: 'nguonc', label: 'Nguồn C' },
                { value: 'kkphim', label: 'KKPhim' },
              ]}
            />

            {selectedProvider !== 'auto' && activeProvider && activeProvider !== selectedProvider && (
              <p role="status" className="text-xs text-on-surface-variant">
                Đang dùng nguồn dự phòng {activeProvider === 'kkphim' ? 'KKPhim' : 'Nguồn C'}.
              </p>
            )}

            {/* Bộ chọn Mùa / Server — GlassDropdownMenu chính chủ */}
            {servers.length > 1 && (
              <GlassDropdownMenu tempo="quick">
                <GlassDropdownMenuTrigger
                  aria-label="Đổi máy chủ phát"
                  className="!h-9 !px-3.5 text-xs"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span>{servers[selectedServer]?.server_name || `Mùa ${selectedServer + 1}`}</span>
                    <ChevronDown className="size-3.5 opacity-70" />
                  </span>
                </GlassDropdownMenuTrigger>
                <GlassDropdownMenuContent align="start">
                  {servers.map((s, i) => (
                    <GlassDropdownMenuItem
                      key={i}
                      onSelect={() => handleServerChange(i)}
                    >
                      <span className="flex w-full items-center justify-between gap-3">
                        <span>{s.server_name || `Mùa ${i + 1}`}</span>
                        {selectedServer === i && <span className="text-[8px]">●</span>}
                      </span>
                    </GlassDropdownMenuItem>
                  ))}
                </GlassDropdownMenuContent>
              </GlassDropdownMenu>
            )}

            {/* Cụm nút chọn nhóm tập phân mảnh (gom Dropdown khi > 4 nhóm để tránh vỡ dòng trên phim dài tập) */}
            {episodeChunks.length > 4 ? (
              <GlassDropdownMenu tempo="quick">
                <GlassDropdownMenuTrigger aria-label="Chọn khoảng tập" className="!h-9 !px-3.5 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span>
                      Tập {episodeChunks[activeChunk]?.[0]?.name} – {episodeChunks[activeChunk]?.[episodeChunks[activeChunk].length - 1]?.name}
                    </span>
                    <ChevronDown className="size-3.5 opacity-70" />
                  </span>
                </GlassDropdownMenuTrigger>
                <GlassDropdownMenuContent align="start">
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
            ) : episodeChunks.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {episodeChunks.map((chunk, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveChunk(i)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-300 border cursor-pointer ${
                      activeChunk === i
                        ? 'bg-[#e8e8e8]/15 border-[#e8e8e8]/45 text-[#ffffff]'
                        : 'bg-white/[0.02] border-white/10 text-[#b8b8b8] hover:text-[#ffffff] hover:bg-white/5'
                    }`}
                  >
                    {chunk[0].name}–{chunk[chunk.length - 1].name}
                  </button>
                ))}
              </div>
            )}

            {/* Nút cuộn ngang cho chuột Desktop */}
            {displayEpisodes.length > 3 && (
              <div className="ml-auto hidden md:flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Cuộn trái danh sách tập"
                  onClick={() => scrollEpisodeRail(-1)}
                  className="cinema-panel grid size-10 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Cuộn phải danh sách tập"
                  onClick={() => scrollEpisodeRail(1)}
                  className="cinema-panel grid size-10 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}
          </div>

          {/* KHO LƯU TRÚ DẠNG THẺ THUMBNAIL NGANG MƯỢT MÀ */}
          <div className="w-full relative">
            <div ref={episodeRailRef} className="w-full overflow-x-auto flex items-center gap-3 md:gap-4 pb-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth">
              {displayEpisodes.map((ep) => {
                const idx = currentEpisodes.indexOf(ep);
                const isActive = selectedEpisode === idx;
                const label = formatEpisodeLabel(ep.name);

                return (
                  <button
                    key={idx}
                    ref={isActive ? activeEpisodeRef : null}
                    type="button"
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => handleEpisodeChange(idx, ep.name)}
                    className={`shrink-0 w-[144px] sm:w-[164px] aspect-[16/10] rounded-xl overflow-hidden relative border transition-all duration-300 group flex flex-col justify-end text-left cursor-pointer ${
                      isActive
                        ? 'border-white/60 ring-1 ring-white/30'
                        : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <MovieArtwork
                      movie={movie}
                      landscape
                      decorative
                      sizes="164px"
                      className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:opacity-70 group-hover:scale-105 transition-all duration-300 pointer-events-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-[#0b0b0b]/40 to-transparent z-0" />

                    {/* Biểu tượng Play / Sóng âm tâm card */}
                    <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 border border-white/20 flex items-center justify-center transition-all duration-300 z-10 ${
                      isActive ? 'opacity-100 scale-100 bg-white/20 border-white/40' : 'opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100'
                    }`}>
                      {isActive ? <PlaybackIndicator /> : <Play className="w-2.5 h-2.5 text-white fill-current pl-[1px]" />}
                    </div>

                    <div className="relative z-10 p-2.5 sm:p-3 w-full">
                      <p className="text-xs font-bold tracking-wide leading-none text-[#ffffff] truncate">
                        {label}
                      </p>
                      <p className="text-[10px] font-semibold text-[#b8b8b8] mt-1 truncate">
                        {movie?.time ? `${label} · ${movie.time}` : label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ghi chú trạng thái tinh tế dưới chân khay thẻ */}
          {selectedEpisode !== null && currentEpisodes[selectedEpisode] && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#e8e8e8]/5 border border-[#e8e8e8]/10 w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e8e8e8]  animate-pulse shrink-0" />
              <p className="text-[9px] font-bold text-[#ffffff]/80 uppercase tracking-widest">
                Đang phát: {formatEpisodeLabel(currentEpisodes[selectedEpisode].name)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── TAB: BÌNH LUẬN KÍNH MỜ SANG TRỌNG ── */}
      {activeTab === 'comments' && (
        <div className="space-y-2.5 animate-in fade-in duration-300">
          
          {/* Ô nhập bình luận Liquid Glass */}
          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 mb-4">
            <GlassInput
              size="md"
              type="text"
              value={commentInput}
              onValueChange={setCommentInput}
              placeholder="Viết bình luận..."
              aria-label="Viết bình luận"
              clearLabel="Xóa bình luận"
              start={<span className="text-sm">😊</span>}
              className="flex-1"
            />
            <GlassButton type="submit" size="md" material="tinted" disabled={!commentInput.trim()} className="w-10 !px-0 bg-white text-black" aria-label="Gửi bình luận">
              <Send />
            </GlassButton>
          </form>

          {/* Khay danh sách các bình luận */}
          <div className="space-y-1">
            {comments.map(c => (
              <div key={c.id} className="group flex items-start gap-3.5 px-3 py-3 rounded-2xl hover:bg-white/[0.02] border border-transparent hover:border-white/5 transition-all duration-300">
                <div className="shrink-0 w-9 h-9 rounded-full bg-white/[0.04] border border-white/5 flex items-center justify-center text-base shadow-inner">
                  {c.avatar}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-[11px] font-bold text-[#ffffff]">{c.name}</span>
                    <span className="text-[9px] text-[#808080] font-semibold uppercase font-mono tracking-wider">{c.time}</span>
                  </div>
                  <p className="text-xs text-[#b8b8b8] leading-relaxed font-medium">{c.text}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ANIMATION SÓNG NHẠC CHỐNG LỖI COMPILER TRÊN NHIỀU TRÌNH DUYỆT */}
      <style jsx global>{`
        @keyframes sb {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}