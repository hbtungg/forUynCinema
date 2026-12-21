'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { countryLabels } from '@/lib/countryLabels';
import MovieCard from '@/components/MovieCard';
import { getMovieList } from '@/lib/movies';
import { ThemeButton as GlassButton, ThemeSelect as GlassSelect } from '@/components/theme';

export const DANH_SACH_CATEGORIES = [
  { id: 'dang-thinh-hanh', label: 'Đang thịnh hành' },
  { id: 'phim-bo-thinh-hanh', label: 'Phim bộ đang thịnh hành' },
  { id: 'phim-moi-cap-nhat', label: 'Mới cập nhật' },
  { id: 'phim-le', label: 'Phim Lẻ' },
  { id: 'phim-bo', label: 'Phim Bộ' },
  { id: 'han-quoc', label: 'Phim Hàn Quốc' },
  { id: 'trung-quoc', label: 'Phim Trung Quốc' },
  { id: 'hanh-dong', label: 'Hành động' },
  { id: 'kinh-di', label: 'Kinh dị' },
  { id: 'tam-ly', label: 'Tâm lý' },
  { id: 'vien-tuong', label: 'Viễn tưởng' },
  { id: 'hinh-su', label: 'Hình sự' },
  { id: 'tinh-cam', label: 'Tình cảm' },
  { id: 'hoat-hinh', label: 'Hoạt hình' },
  { id: 'tai-lieu', label: 'Tài liệu' },
];

const CATEGORY_OPTIONS = DANH_SACH_CATEGORIES.map((cat) => ({
  value: cat.id,
  label: cat.label,
}));

function extractListState(providerData, fallbackPage) {
  const providerItems = providerData?.items || providerData?.data?.items || [];
  const providerMeta = providerData?.paginate || providerData?.pagination || {};
  return {
    items: providerItems,
    pagination: {
      currentPage: providerMeta.current_page || fallbackPage,
      totalPages: providerMeta.total_pages || providerMeta.total_page || 1,
    },
  };
}

export default function DanhSachClient({ initialCategory = 'phim-moi-cap-nhat', initialPage = 1, initialData = null }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentCategory = searchParams.get('type') || initialCategory || 'phim-moi-cap-nhat';
  const parsedPage = Number(searchParams.get('page'));
  const currentPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : initialPage || 1;

  const [fetched, setFetched] = useState(null);
  const [errorState, setErrorState] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const hasInitialMatch = Boolean(
    retryCount === 0 &&
    initialData &&
    initialData.source !== 'empty' &&
    currentCategory === initialCategory &&
    currentPage === initialPage
  );
  const initialState = hasInitialMatch ? extractListState(initialData, currentPage) : null;

  const requestKey = `${currentCategory}:${currentPage}:${retryCount}`;
  const hasFetchedMatch = fetched?.key === requestKey;
  const error = errorState?.key === requestKey ? errorState.message : '';
  const movies = hasInitialMatch ? initialState.items : hasFetchedMatch ? fetched.items : [];
  const pagination = hasInitialMatch
    ? initialState.pagination
    : hasFetchedMatch
      ? fetched.pagination
      : { currentPage: 1, totalPages: 1 };
  const loading = !hasInitialMatch && !hasFetchedMatch && !error;

  const getActiveCategoryLabel = () => {
    const activeCat = DANH_SACH_CATEGORIES.find((cat) => cat.id === currentCategory);
    if (activeCat) return activeCat.label;
    if (countryLabels[currentCategory]) return `Phim ${countryLabels[currentCategory]}`;
    return 'Điện ảnh';
  };

  useEffect(() => {
    const activeCat = DANH_SACH_CATEGORIES.find((cat) => cat.id === currentCategory);
    const categoryLabel = activeCat
      ? activeCat.label
      : countryLabels[currentCategory]
        ? `Phim ${countryLabels[currentCategory]}`
        : 'Danh mục';
    document.title = `${categoryLabel} - Uynflix`;
  }, [currentCategory]);

  useEffect(() => {
    if (hasInitialMatch) return;

    let active = true;
    const loader = currentCategory === 'dang-thinh-hanh'
      ? fetch('/api/trending?limit=24').then((res) => (res.ok ? res.json() : { items: [], source: 'empty' }))
      : currentCategory === 'phim-bo-thinh-hanh'
        ? fetch('/api/trending?type=series&limit=24').then((res) => (res.ok ? res.json() : { items: [], source: 'empty' }))
        : getMovieList(currentCategory, currentPage);

    loader
      .then((providerData) => {
        if (!active) return;
        if (!providerData || providerData.source === 'empty') {
          setErrorState({
            key: requestKey,
            message: 'Nguồn phim đang bận hoặc không phản hồi. Vui lòng thử lại sau giây lát.',
          });
          return;
        }
        const nextState = extractListState(providerData, currentPage);
        setErrorState(null);
        setFetched({ key: requestKey, ...nextState });
      })
      .catch((err) => {
        if (active) {
          console.error('Lỗi kết nối API phim tại trang Danh Sách:', err);
          setErrorState({
            key: requestKey,
            message: 'Không tải được danh sách phim. Vui lòng kiểm tra kết nối và thử lại.',
          });
        }
      });
    return () => { active = false; };
  }, [hasInitialMatch, currentCategory, currentPage, requestKey]);

  const handleCategoryChange = (categoryId) => {
    router.push(`/danh-sach?type=${categoryId}&page=1`);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    router.push(`/danh-sach?type=${currentCategory}&page=${newPage}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPageNumbers = () => {
    const total = pagination.totalPages;
    const current = currentPage;
    const pages = [];

    let startPage = Math.max(1, current - 2);
    let endPage = Math.min(total, current + 2);

    if (current <= 3) endPage = Math.min(total, 5);
    if (current > total - 2) startPage = Math.max(1, total - 4);

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div data-glass-lite="" className="w-full flex flex-col items-center bg-transparent text-[var(--theme-text)]">
      {/* ── KHU VỰC HEADER DANH MỤC ── */}
      <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-[var(--theme-border)] pb-8 relative">
        <div className="space-y-4 text-left">
          <div className="space-y-1">
            <p className="text-[var(--theme-text-muted)] font-bold uppercase tracking-[0.3em] text-[10px]">
              Premium Categories
            </p>
            <h1 className="text-xl md:text-2xl font-bold uppercase tracking-wider leading-none">
              Danh mục: <span className="text-[var(--theme-text)]">{getActiveCategoryLabel()}</span>
            </h1>
          </div>

          <div>
            <Link
              href="/home"
              className="inline-flex min-h-11 items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] transition-colors w-fit group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" /> Quay về trang chủ
            </Link>
          </div>
        </div>

        <div className="w-full sm:w-auto flex-shrink-0">
          <GlassSelect
            label="Chọn danh mục"
            placeholder="Chọn danh mục"
            value={currentCategory}
            onValueChange={(val) => {
              if (val) handleCategoryChange(val);
            }}
            options={CATEGORY_OPTIONS}
            className="w-full sm:w-56"
          />
        </div>
      </div>

      {/* ── LƯỚI KHUNG HIỂN THỊ POSTER PHIM CAO CẤP ── */}
      <details className="cinema-panel mb-5 w-full rounded-[var(--theme-radius-card)] p-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Lọc theo quốc gia</summary>
        <nav aria-label="Quốc gia" className="flex flex-wrap gap-2 pt-2">
          {Object.entries(countryLabels).map(([slug, label]) => (
            <Link key={slug} href={'/danh-sach?type=' + slug} prefetch={false}
              aria-current={currentCategory === slug ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center rounded-[var(--theme-radius-control)] border px-3.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
                currentCategory === slug
                  ? 'border-transparent bg-[var(--theme-accent)] text-[var(--theme-on-accent)] font-semibold'
                  : 'border-[var(--theme-border)] bg-white/[0.04] text-white/90 hover:bg-white/10 hover:text-white'
              }`}>{label}</Link>
          ))}
        </nav>
      </details>

      {error ? (
        <div className="w-full max-w-xl mx-auto my-12 rounded-[var(--theme-radius-card)] cinema-panel p-6 text-center space-y-4">
          <p role="alert" className="text-sm text-[var(--theme-text-muted)]">{error}</p>
          <GlassButton
            size="md"
            material="tinted"
            className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]"
            onClick={() => setRetryCount((v) => v + 1)}
          >
            Thử lại
          </GlassButton>
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Đang tải danh sách phim" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 w-full">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} aria-hidden="true" className="animate-pulse">
              <div className="aspect-[2/3] rounded-[var(--theme-radius-poster)] bg-surface-container" />
              <div className="mt-2 h-10 w-4/5 rounded bg-surface-container" />
              <div className="mt-1 h-4 w-1/2 rounded bg-surface-container" />
            </div>
          ))}
        </div>
      ) : movies.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 w-full animate-in fade-in duration-300">
          {movies.map((movie) => (
            <div key={movie.slug} className="movie-card-cv">
              <MovieCard movie={movie} />
            </div>
          ))}
        </div>
      ) : (
        <div className="w-full max-w-2xl mx-auto my-12 rounded-[var(--theme-radius-card)] cinema-panel px-6 py-16 text-center space-y-2">
          <p className="text-base font-semibold text-[var(--theme-text)]">Chưa có phim trong danh mục này</p>
          <p className="text-xs text-[var(--theme-text-muted)]">Bạn thử chọn danh mục khác hoặc quay lại sau nhé.</p>
        </div>
      )}

      {/* ── HỆ THỐNG PHÂN TRANG LIQUID GLASS ── */}
      {!loading && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-16 pt-6 border-t border-[var(--theme-border)] w-full max-w-full">
          <GlassButton
            size="md"
            material="tinted"
            disabled={currentPage <= 1}
            onClick={() => handlePageChange(currentPage - 1)}
            className="min-h-11 sm:min-h-10 bg-white/10 text-white"
          >
            ← Trước
          </GlassButton>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {currentPage > 3 && pagination.totalPages > 5 && (
              <span className="text-xs text-[var(--theme-text-muted)] font-bold px-1">...</span>
            )}

            {renderPageNumbers().map((num) => {
              const isActive = num === currentPage;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handlePageChange(num)}
                  className={`min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 sm:w-10 sm:h-10 rounded-[var(--theme-radius-control)] text-xs font-bold font-mono outline-none transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
                    isActive
                      ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]'
                      : 'border border-[var(--theme-border)] bg-white/[0.04] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-white/10'
                  }`}
                >
                  {num}
                </button>
              );
            })}

            {currentPage < pagination.totalPages - 2 && pagination.totalPages > 5 && (
              <span className="text-xs text-[var(--theme-text-muted)] font-bold px-1">...</span>
            )}
          </div>

          <GlassButton
            size="md"
            material="tinted"
            disabled={currentPage >= pagination.totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
            className="min-h-11 sm:min-h-10 bg-white/10 text-white"
          >
            Sau →
          </GlassButton>
        </div>
      )}
    </div>
  );
}
