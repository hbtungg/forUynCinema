"use client";

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { searchMovies } from '@/lib/clientMovies';
import MovieCard from '@/components/MovieCard';
import Link from 'next/link';
import { ArrowLeft, HelpCircle, Search } from 'lucide-react';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { GlassButton } from '@/components/liquid-glass/glass-button';

export default function SearchPage({ searchParams }) {
  const sParams = use(searchParams);
  const router = useRouter();
  
  // Đồng bộ bắt tham số q từ URL
  const keyword = typeof sParams?.q === 'string' ? sParams.q.trim() : '';
  const requestedPage = Number(sParams?.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [attempt, setAttempt] = useState(0);
  const requestKey = JSON.stringify([keyword, page, attempt]);

  const [result, setResult] = useState(null);
  const current = result?.key === requestKey ? result : null;
  const movies = current?.items || [];
  const totalPages = current?.total || 1;
  const isFetching = Boolean(keyword && !current);
  const error = current?.error;

  useEffect(() => {
    document.title = keyword ? 'Tìm phim: ' + keyword + ' - Uynflix' : 'Tìm kiếm - Uynflix';
    if (!keyword) return;
    const controller = new AbortController();

    searchMovies(keyword, page, { signal: controller.signal, distinguishUnavailable: true }).then(data => {
      if (!controller.signal.aborted) setResult({
        key: requestKey,
        items: data.items || [],
        total: data.paginate?.total_pages || data.paginate?.total_page || 1,
      });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key: requestKey, error: 'Không tải được kết quả tìm kiếm.' });
    });
    return () => controller.abort();
  }, [keyword, page, requestKey]);

  // Luồng kích hoạt tìm kiếm khi bấm nút hoặc gõ Enter
  const handleLocalSubmit = (e) => {
    e.preventDefault();
    const cleanKeyword = String(new FormData(e.currentTarget).get("q") || "").trim();
    if (cleanKeyword) {
      router.push(`/search?q=${encodeURIComponent(cleanKeyword)}&page=1`);
    }
  };

  return (
    <div className="w-full min-h-screen bg-transparent text-[#ffffff]" style={{ fontFamily: "var(--font-main)" }}>

      <div className="mx-auto w-full max-w-[1600px] py-2 md:py-6">
        
        {/* NÚT QUAY LẠI CHUẨN PHA LÊ MOONLIGHT */}
        <Link
          href="/home"
          className="text-[#808080] hover:text-[#ffffff] text-[11px] font-bold uppercase tracking-[0.2em] inline-flex min-h-11 items-center gap-2 mb-4 md:mb-6 transition-colors duration-300 group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          Quay lại trang chủ
        </Link>

        <header className="mb-4 border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-[#e8e8e8] rounded-full " />
            <h1 className="min-w-0 break-words text-xl font-semibold leading-tight md:text-2xl">
              {keyword ? <>Kết quả cho &quot;{keyword}&quot;</> : "Tìm kiếm phim"}
            </h1>
          </div>
        </header>

        {/* ── THANH TÌM KIẾM LIQUID GLASS (48px row) ── */}
        <div className="mb-6 max-w-2xl">
          <form role="search" aria-label="Tìm phim trong danh mục" key={keyword} onSubmit={handleLocalSubmit} className="flex w-full min-w-0 items-center gap-3">
            <GlassInput
              size="lg"
              type="search"
              name="q"
              aria-label="Tên phim hoặc từ khóa"
              defaultValue={keyword}
              enterKeyHint="search"
              autoComplete="off"
              clearLabel="Xóa từ khóa"
              placeholder="Tên phim hoặc từ khóa"
              start={<Search size={18} className="opacity-70" />}
              className="min-w-0 flex-1"
            />
            <GlassButton type="submit" size="lg" material="tinted" className="shrink-0 bg-white text-black">
              Tìm
            </GlassButton>
          </form>
        </div>

        {/* KHỐI BÁO LỖI */}
        {error && (
          <div className="mb-8 rounded-2xl border border-neutral-600/20 bg-neutral-950/10 px-5 py-4 text-xs font-semibold text-neutral-300 tracking-wide backdrop-blur-md">
            <p role="alert">{error}</p>
            <GlassButton size="md" material="tinted" className="mt-2 bg-white/15 text-white" onClick={() => setAttempt(value => value + 1)}>
              Thử lại
            </GlassButton>
          </div>
        )}

        {/* KHU VỰC HIỂN THỊ DANH SÁCH PHIM (GRID MƯỢT MÀ CHỐNG BLUR) */}
        {!keyword ? <p className="py-8 text-sm text-on-surface-variant">Nhập tên phim để bắt đầu tìm kiếm.</p> : error ? null : isFetching ? (
          <div aria-busy="true" aria-label="Đang tải kết quả" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} aria-hidden="true" className="animate-pulse">
                <div className="aspect-[2/3] rounded-xl bg-surface-container" />
                <div className="mt-2 h-10 w-4/5 rounded bg-surface-container" />
                <div className="mt-1 h-4 w-1/2 rounded bg-surface-container" />
              </div>
            ))}
          </div>
        ) : (
          <div>
            {movies.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
                {movies.map((phim) => (
                  <div key={phim.slug} className="animate-in fade-in duration-300">
                    <MovieCard movie={phim} />
                  </div>
                ))}
              </div>
            ) : (
              /* TRẠNG THÁI KHÔNG TÌM THẤY PHIM */
              <div className="py-12 text-center flex flex-col items-center justify-center gap-3 rounded-2xl cinema-panel max-w-4xl mx-auto px-6">
                <HelpCircle className="w-10 h-10 text-[#808080]" />
                <p className="text-[#808080] text-3xl md:text-5xl font-semibold uppercase tracking-tighter leading-none select-none">
                  Không thấy phim
                </p>
                <p className="text-[#808080] font-semibold uppercase tracking-[0.2em] text-[10px] leading-relaxed max-w-md">
                  Không tìm thấy từ khóa phù hợp. Bạn thử lại hoặc sử dụng từ khóa khác nhé.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ── KHỐI ĐIỀU HƯỚNG PHÂN TRANG LIQUID GLASS ── */}
        {keyword && !error && !isFetching && Number(totalPages) > 1 && (
          <div className="flex justify-center items-center mt-16 gap-4 pb-10">
            {page > 1 && (
              <GlassButton asChild size="md" material="tinted" className="bg-white/10 text-white">
                <Link href={`/search?q=${encodeURIComponent(keyword)}&page=${page - 1}`}>← Trước</Link>
              </GlassButton>
            )}

            <div className="flex flex-col items-center gap-1 min-w-[60px]">
              <span className="text-[#808080] font-bold text-[9px] tracking-widest uppercase">
                Uynflix
              </span>
              <span className="text-[#ffffff] font-mono font-bold text-xs">
                {page} / {totalPages}
              </span>
            </div>

            {page < Number(totalPages) && (
              <GlassButton asChild size="md" material="tinted" className="bg-white/10 text-white">
                <Link href={`/search?q=${encodeURIComponent(keyword)}&page=${page + 1}`}>Sau →</Link>
              </GlassButton>
            )}
          </div>
        )}
      </div>

    </div>
  );
}