'use client';

import { memo, useCallback, useState } from 'react';
import { Star, Calendar } from 'lucide-react';
import { ThemeActionButton as GlassActionButton, toast } from '@/components/theme';
import { stripHtmlToText } from '@/lib/sanitizeText';

function WatchMetadata({ 
  movie, 
  genre, 
  country, 
}) {
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const directorText = movie.director || 'Đang cập nhật';
  const rawDescription = movie.description || movie.content || movie.desc || movie.summary || movie.overview || '';
  const descriptionText = stripHtmlToText(rawDescription);

  const handleShareClick = useCallback(async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Đã sao chép liên kết phim!');
    } catch {
      toast.error('Không thể tự động sao chép liên kết.');
    }
  }, []);

  return (
    <div className="space-y-6 relative font-sans" style={{ fontFamily: "var(--font-main)" }}>

      {/* ── 🎬 TITLE & RATING LAYER (BO GÓC & MỜ SƯƠNG) ── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/5 pb-6">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            {movie.year && (
              <span className="text-[10px] font-bold font-mono bg-[#e8e8e8]/10 border border-[#e8e8e8]/20 px-2 py-0.5 rounded-md text-[#ffffff] flex items-center gap-1">
                <Calendar className="w-3 h-3 opacity-60" /> {movie.year}
              </span>
            )}
          </div>

          {movie.original_name && (
            <p className="text-[#808080] text-[11px] font-semibold tracking-wider uppercase leading-none">
              Tên gốc: {movie.original_name}
            </p>
          )}

          {/* Hệ thống Badge kính mờ gọn gàng */}
          {(movie.quality || movie.language) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {movie.quality && (
                <span className="text-[10px] font-bold uppercase tracking-widest bg-white/[0.04] border border-white/10 px-2.5 py-0.5 rounded-md text-[#b8b8b8]">
                  {movie.quality}
                </span>
              )}
              {movie.language && (
                <span className="text-[10px] font-bold uppercase tracking-widest bg-white/[0.04] border border-white/10 px-2.5 py-0.5 rounded-md text-[#b8b8b8]">
                  {movie.language}
                </span>
              )}
            </div>
          )}

          <p className="text-[#808080] text-[11px] font-medium tracking-wide">
            {[genre, country, movie.time].filter(Boolean).join(' · ')}
          </p>
        </div>

        {movie.rating && (
          <div className="shrink-0 text-left sm:text-right group bg-white/[0.01] border border-white/5 p-2.5 rounded-2xl min-w-[110px]">
            <div className="flex items-center sm:justify-end gap-1.5 text-[#ffffff] font-bold text-xl  transition-transform duration-300 group-hover:scale-105">
              <Star className="w-4 h-4 fill-current text-[#e8e8e8]" />
              <span className="font-mono">{movie.rating}</span>
              <span className="text-[#808080] text-xs font-normal font-sans">/10</span>
            </div>
            <p className="text-[8px] text-[#808080] font-bold uppercase tracking-widest mt-1">Đánh giá</p>
          </div>
        )}
      </div>

      {/* ── ACTION BUTTONS LIQUID GLASS ── */}
      <div className="flex flex-wrap items-center gap-3">
        <GlassActionButton
          size="md"
          material="tinted"
          className="bg-white/10 text-white"
          pendingLabel="Đang chép"
          successLabel="Đã chép"
          resetAfter={2500}
          onAction={handleShareClick}
        >
          Chia sẻ
        </GlassActionButton>
      </div>

      {/* ── 📖 DESCRIPTION KÍNH MỜ ── */}
      <div className="border-t border-white/5 pt-5">
        <div className={`text-[#b8b8b8] text-xs md:text-sm font-medium leading-relaxed overflow-hidden transition-all duration-300 ease-out text-justify ${isDescExpanded ? '' : 'max-h-[3.6rem]'}`}>
          {descriptionText ? (
            <p className="html-content whitespace-pre-line">{descriptionText}</p>
          ) : (
            <p className="text-[#808080] italic">Đang cập nhật nội dung phim.</p>
          )}
        </div>
        {descriptionText && (
          <button
            type="button"
            onClick={() => setIsDescExpanded(v => !v)}
            className="inline-flex min-h-11 items-center gap-1 mt-1 text-[10px] font-bold uppercase tracking-widest text-[#808080] hover:text-[#ffffff] transition-colors cursor-pointer"
          >
            {isDescExpanded ? 'Thu gọn cốt truyện ▲' : 'Hiển thị thêm cốt truyện ▼'}
          </button>
        )}
      </div>

      {/* ── 🎬 PRODUCTION LAYERS TỐI GIẢN ── */}
      <div className="border-t border-white/5 pt-5 flex flex-col gap-3 text-xs text-[#b8b8b8] font-medium tracking-wide">
        <p className="flex flex-wrap items-center">
          <span className="text-[#808080] font-bold uppercase tracking-widest text-[9px] mr-4 min-w-[70px]">Đạo diễn:</span>
          <span className="text-[#ffffff] font-bold">{directorText}</span>
        </p>
        {movie.casts && (
          <p className="flex flex-wrap items-start">
            <span className="text-[#808080] font-bold uppercase tracking-widest text-[9px] mr-4 min-w-[70px] pt-0.5">Diễn viên:</span>
            <span className="text-[#ffffff]/70 flex-1 font-semibold italic leading-relaxed">
              {movie.casts}
            </span>
          </p>
        )}
      </div>

    </div>
  );
}

export default memo(WatchMetadata);