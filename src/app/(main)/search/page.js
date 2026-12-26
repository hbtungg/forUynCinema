"use client";

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Clock, Compass, Film, Search, SearchX, X } from 'lucide-react';
import { searchMovies } from '@/lib/movies';
import MovieCard from '@/components/MovieCard';
import { ThemeButton as GlassButton, ThemeInput as GlassInput, useTheme } from '@/components/theme';

const RECENT_SEARCH_KEY = 'uynflix.recent_searches.v1';
const MAX_RECENT = 6;

const QUICK_GENRES = [
  { label: 'Đang thịnh hành', href: '/danh-sach?type=dang-thinh-hanh' },
  { label: 'Phim Lẻ', href: '/danh-sach?type=phim-le' },
  { label: 'Phim Bộ', href: '/danh-sach?type=phim-bo' },
  { label: 'Hành động', href: '/danh-sach?type=hanh-dong' },
  { label: 'Kinh dị', href: '/danh-sach?type=kinh-di' },
  { label: 'Tình cảm', href: '/danh-sach?type=tinh-cam' },
  { label: 'Hoạt hình', href: '/danh-sach?type=hoat-hinh' },
  { label: 'Phim Hàn Quốc', href: '/danh-sach?type=han-quoc' },
];

function readRecentSearches() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCH_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string' && s.trim()).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term) {
  if (typeof window === 'undefined' || !term) return [];
  try {
    const prev = readRecentSearches().filter((item) => item.toLowerCase() !== term.toLowerCase());
    const next = [term, ...prev].slice(0, MAX_RECENT);
    window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export default function SearchPage({ searchParams }) {
  const sParams = use(searchParams);
  const router = useRouter();
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';

  const keyword = typeof sParams?.q === 'string' ? sParams.q.trim() : '';
  const requestedPage = Number(sParams?.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [attempt, setAttempt] = useState(0);
  const [recentSearches, setRecentSearches] = useState([]);
  const requestKey = JSON.stringify([keyword, page, attempt]);

  const [result, setResult] = useState(null);
  const current = result?.key === requestKey ? result : null;
  const movies = current?.items || [];
  const totalPages = current?.total || 1;
  const isFetching = Boolean(keyword && !current);
  const error = current?.error;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRecentSearches(keyword ? saveRecentSearch(keyword) : readRecentSearches());
    }, 0);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    document.title = keyword ? `Tìm phim: ${keyword} - Uynflix` : 'Tìm kiếm - Uynflix';
    if (!keyword) return;
    const controller = new AbortController();

    searchMovies(keyword, page, { signal: controller.signal, distinguishUnavailable: true })
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            items: data.items || [],
            total: data.paginate?.total_pages || data.paginate?.total_page || 1,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, error: 'Không tải được kết quả tìm kiếm. Vui lòng thử lại.' });
        }
      });
    return () => controller.abort();
  }, [keyword, page, requestKey]);

  const handleLocalSubmit = (e) => {
    e.preventDefault();
    const cleanKeyword = String(new FormData(e.currentTarget).get('q') || '').trim();
    if (!cleanKeyword) return;
    if (cleanKeyword.toLowerCase() === 'segg') {
      router.push('/afterdark');
      return;
    }
    router.push(`/search?q=${encodeURIComponent(cleanKeyword)}&page=1`);
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCH_KEY);
    } catch {}
  };

  const handleRemoveRecent = (term) => {
    const next = recentSearches.filter((item) => item !== term);
    setRecentSearches(next);
    try {
      window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    } catch {}
  };

  const subtitle = !keyword
    ? 'Tìm nhanh theo tên phim tiếng Việt, tên gốc hoặc diễn viên'
    : isFetching
      ? 'Đang tìm kiếm trong kho phim…'
      : error
        ? 'Đã xảy ra sự cố kết nối khi tìm kiếm'
        : movies.length > 0
          ? `Hiển thị ${movies.length} kết quả${totalPages > 1 ? ` · Trang ${page}/${totalPages}` : ''}`
          : 'Không có kết quả trùng khớp với từ khóa này';

  return (
    <div data-glass-lite="" className="w-full min-h-dvh bg-transparent text-[var(--theme-text)]">
      <div className="w-full space-y-6 pb-8">
        {!keyword ? (
          /* ── TRẠNG THÁI CHƯA NHẬP TỪ KHÓA: SEARCH HERO CĂN GIỮA CÂN ĐỐI ── */
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center pt-6 sm:pt-12 md:pt-16 text-center space-y-7">
            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-tight text-[var(--theme-text)]">
                Tìm kiếm phim
              </h1>
              <p className="text-xs sm:text-sm text-[var(--theme-text-muted)]">
                {subtitle}
              </p>
            </div>

            <form
              role="search"
              aria-label="Tìm phim trên Uynflix"
              key={keyword}
              onSubmit={handleLocalSubmit}
              className="flex w-full min-w-0 items-center gap-2.5"
            >
              <GlassInput
                size="lg"
                material={isNetflix ? 'clear' : 'tinted'}
                type="search"
                name="q"
                aria-label="Tên phim hoặc từ khóa"
                defaultValue={keyword}
                enterKeyHint="search"
                autoComplete="off"
                clearLabel="Xóa từ khóa"
                placeholder="Nhập tên phim, tên gốc hoặc diễn viên..."
                start={<Search className="size-[18px] opacity-70" aria-hidden="true" />}
                className={`min-w-0 flex-1 ${isNetflix ? '' : '!bg-[#14161b] !border !border-white/15 !text-white'}`}
              />
              <GlassButton
                type="submit"
                size="lg"
                material="tinted"
                className={`shrink-0 !px-5 sm:!px-6 ${
                  isNetflix
                    ? '!bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]'
                    : 'hero-cta-primary'
                }`}
              >
                Tìm
              </GlassButton>
            </form>

            {recentSearches.length > 0 && (
              <section aria-label="Tìm kiếm gần đây" className="w-full space-y-3 pt-1">
                <div className="flex items-center justify-center gap-3">
                  <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--theme-text-muted)]">
                    <Clock className="size-3.5" aria-hidden="true" />
                    <span>Tìm kiếm gần đây</span>
                  </h2>
                  <button
                    type="button"
                    onClick={handleClearRecent}
                    className="text-xs font-medium text-white/50 hover:text-white transition-colors cursor-pointer"
                  >
                    Xóa tất cả
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {recentSearches.map((term) => (
                    <div
                      key={term}
                      className="inline-flex items-center rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] pl-3.5 pr-1.5 h-9 text-xs sm:text-[13px] text-white/85 transition-colors hover:bg-white/10"
                    >
                      <button
                        type="button"
                        onClick={() => router.push(`/search?q=${encodeURIComponent(term)}&page=1`)}
                        className="cursor-pointer pr-1.5 font-medium outline-none"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa "${term}"`}
                        onClick={() => handleRemoveRecent(term)}
                        className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-white/50 hover:bg-white/12 hover:text-white transition-colors"
                      >
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section aria-label="Khám phá nhanh theo thể loại" className="w-full space-y-3">
              <h2 className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--theme-text-muted)]">
                <Compass className="size-3.5" aria-hidden="true" />
                <span>Khám phá nhanh</span>
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {QUICK_GENRES.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    className="inline-flex h-9 items-center rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] px-4 text-xs sm:text-[13px] font-medium text-white/85 outline-none transition-colors hover:border-[var(--theme-border-strong)] hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <>
            {/* ── HEADER KẾT QUẢ: CÂN ĐỐI 2 BÊN TRẢI ĐỀU BỀ RỘNG ── */}
            <header className="w-full pb-5 border-b border-[var(--theme-border)]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className="section-heading-accent mt-1 h-7 sm:h-8 w-1 shrink-0 rounded-full"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <h1 className="min-w-0 break-words text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight text-[var(--theme-text)]">
                      Kết quả cho &ldquo;{keyword}&rdquo;
                    </h1>
                    <p className="text-xs sm:text-sm text-[var(--theme-text-muted)]">
                      {subtitle}
                    </p>
                  </div>
                </div>

                <form
                  role="search"
                  aria-label="Tìm phim trên Uynflix"
                  key={keyword}
                  onSubmit={handleLocalSubmit}
                  className="flex w-full lg:max-w-md min-w-0 items-center gap-2 shrink-0"
                >
                  <GlassInput
                    size="md"
                    material={isNetflix ? 'clear' : 'tinted'}
                    type="search"
                    name="q"
                    aria-label="Tên phim hoặc từ khóa"
                    defaultValue={keyword}
                    enterKeyHint="search"
                    autoComplete="off"
                    clearLabel="Xóa từ khóa"
                    placeholder="Tìm phim khác..."
                    start={<Search className="size-4 opacity-70" aria-hidden="true" />}
                    className={`min-w-0 flex-1 ${isNetflix ? '' : '!bg-[#14161b] !border !border-white/15 !text-white'}`}
                  />
                  <GlassButton
                    type="submit"
                    size="md"
                    material="tinted"
                    className={`shrink-0 !px-4 ${
                      isNetflix
                        ? '!bg-[var(--theme-accent)] !border-[var(--theme-accent)] !text-[var(--theme-on-accent)] hover:!bg-[var(--theme-accent-hover)]'
                        : 'hero-cta-primary'
                    }`}
                  >
                    Tìm
                  </GlassButton>
                </form>
              </div>
            </header>

            {/* ── KHỐI BÁO LỖI ── */}
            {error && (
              <div className="w-full max-w-xl mx-auto my-8 rounded-[var(--theme-radius-card)] cinema-panel p-6 text-center space-y-3.5">
                <p role="alert" className="text-sm text-[var(--theme-text-muted)]">{error}</p>
                <GlassButton
                  size="md"
                  material="tinted"
                  className="bg-white/15 text-white"
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  Thử lại
                </GlassButton>
              </div>
            )}

            {error ? null : isFetching ? (
              <div
                aria-busy="true"
                aria-label="Đang tải kết quả"
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5"
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} aria-hidden="true" className="animate-pulse">
                    <div className="aspect-[2/3] rounded-[var(--theme-radius-poster)] bg-surface-container" />
                    <div className="mt-2 h-10 w-4/5 rounded bg-surface-container" />
                    <div className="mt-1 h-4 w-1/2 rounded bg-surface-container" />
                  </div>
                ))}
              </div>
            ) : movies.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5">
                {movies.map((phim) => (
                  <div key={phim.slug} className="movie-card-cv">
                    <MovieCard movie={phim} />
                  </div>
                ))}
              </div>
            ) : (
              /* TRẠNG THÁI KHÔNG TÌM THẤY PHIM */
              <div className="w-full max-w-lg mx-auto my-10 rounded-[var(--theme-radius-card)] cinema-panel px-6 py-12 text-center flex flex-col items-center gap-3.5">
                <span className="grid size-12 place-items-center rounded-2xl border border-[var(--theme-border)] bg-white/[0.05] text-[var(--theme-text-muted)]">
                  <SearchX className="size-6" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="text-lg font-bold tracking-[-0.01em] text-[var(--theme-text)]">
                    Không tìm thấy phim phù hợp
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] max-w-sm">
                    Thử tìm bằng tên tiếng Anh, rút gọn từ khóa hoặc duyệt kho phim mới cập nhật nhé.
                  </p>
                </div>
                <GlassButton
                  asChild
                  size="md"
                  material="tinted"
                  icon={<Film className="size-4" />}
                  iconPosition="start"
                  className="mt-1 bg-white/10 text-white"
                >
                  <Link href="/danh-sach" prefetch={false}>Khám phá kho phim</Link>
                </GlassButton>
              </div>
            )}

            {/* ── PHÂN TRANG ── */}
            {!error && !isFetching && Number(totalPages) > 1 && (
              <div className="flex items-center justify-center gap-2.5 sm:gap-3 mt-10 pt-6 border-t border-[var(--theme-border)]">
                <GlassButton
                  asChild={page > 1}
                  size="md"
                  material="tinted"
                  disabled={page <= 1}
                  aria-label="Trang trước"
                  icon={<ChevronLeft className="size-4" />}
                  iconPosition="start"
                  className="min-h-10 !px-3.5 bg-white/10 text-white"
                >
                  {page > 1 ? (
                    <Link href={`/search?q=${encodeURIComponent(keyword)}&page=${page - 1}`} prefetch={false}>
                      Trước
                    </Link>
                  ) : (
                    'Trước'
                  )}
                </GlassButton>

                <span className="rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--theme-text)]">
                  {page} / {totalPages}
                </span>

                <GlassButton
                  asChild={page < Number(totalPages)}
                  size="md"
                  material="tinted"
                  disabled={page >= Number(totalPages)}
                  aria-label="Trang sau"
                  icon={<ChevronRight className="size-4" />}
                  iconPosition="end"
                  className="min-h-10 !px-3.5 bg-white/10 text-white"
                >
                  {page < Number(totalPages) ? (
                    <Link href={`/search?q=${encodeURIComponent(keyword)}&page=${page + 1}`} prefetch={false}>
                      Sau
                    </Link>
                  ) : (
                    'Sau'
                  )}
                </GlassButton>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
