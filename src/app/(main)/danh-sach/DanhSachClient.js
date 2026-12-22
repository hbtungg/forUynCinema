'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Globe, SlidersHorizontal } from 'lucide-react';
import { countryLabels } from '@/lib/countryLabels';
import MovieCard from '@/components/MovieCard';
import { getMovieList } from '@/lib/movies';
import {
  ThemeButton as GlassButton,
  ThemeDropdownMenu,
  ThemeDropdownMenuContent,
  ThemeDropdownMenuItem,
  ThemeDropdownMenuTrigger,
  useTheme,
} from '@/components/theme';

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

const CATEGORY_SUBTITLES = {
  'dang-thinh-hanh': 'Những tựa phim được tìm kiếm và xem nhiều nhất hiện nay',
  'phim-bo-thinh-hanh': 'Các series phim bộ đang gây sốt và được theo dõi nhiều nhất',
  'phim-moi-cap-nhat': 'Phim vừa lên sóng và cập nhật tập mới liên tục mỗi ngày',
  'phim-le': 'Tuyển chọn phim điện ảnh trọn bộ xem liền mạch',
  'phim-bo': 'Kho phim bộ dài tập đa dạng thể loại và quốc gia',
  'han-quoc': 'Tuyển chọn phim Hàn Quốc mới nhất và được yêu thích',
  'trung-quoc': 'Cổ trang, ngôn tình và hành động Hoa ngữ đặc sắc',
  'hanh-dong': 'Những pha hành động mãn nhãn, gay cấn đến phút cuối',
  'kinh-di': 'Rùng rợn, ám ảnh và kịch tính dành cho tín đồ kinh dị',
  'tam-ly': 'Những câu chuyện chiều sâu, cảm xúc và nhiều nút thắt',
  'vien-tuong': 'Thế giới tương lai, vũ trụ và công nghệ đầy trí tưởng tượng',
  'hinh-su': 'Phá án, đấu trí căng thẳng và điều tra tội phạm hấp dẫn',
  'tinh-cam': 'Lãng mạn, ngọt ngào và sâu lắng cho mọi cung bậc cảm xúc',
  'hoat-hinh': 'Anime và phim hoạt hình chọn lọc sắc nét cho mọi lứa tuổi',
  'tai-lieu': 'Góc nhìn chân thực về cuộc sống, lịch sử và thế giới quanh ta',
};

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
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';

  const currentCategory = searchParams.get('type') || initialCategory || 'phim-moi-cap-nhat';
  const parsedPage = Number(searchParams.get('page'));
  const currentPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : initialPage || 1;

  const [fetched, setFetched] = useState(null);
  const [errorState, setErrorState] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const activeCategoryObj = DANH_SACH_CATEGORIES.find((cat) => cat.id === currentCategory);
  const activeCountryLabel = countryLabels[currentCategory] || '';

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

  const getActiveCategorySubtitle = () => {
    if (CATEGORY_SUBTITLES[currentCategory]) return CATEGORY_SUBTITLES[currentCategory];
    if (activeCountryLabel) return `Tuyển chọn phim ${activeCountryLabel} mới nhất và được yêu thích`;
    return 'Khám phá kho phim tuyển chọn đa dạng thể loại trên Uynflix';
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
    <div data-glass-lite="" className="w-full flex flex-col bg-transparent text-[var(--theme-text)]">
      {/* ── KHU VỰC HEADER DANH MỤC ── */}
      <header className="w-full pb-5 mb-6 border-b border-[var(--theme-border)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="section-heading-accent mt-1 h-7 sm:h-8 w-1 shrink-0 rounded-full"
            />
            <div className="space-y-0.5 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight text-[var(--theme-text)]">
                {getActiveCategoryLabel()}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] line-clamp-1">
                {getActiveCategorySubtitle()}
              </p>
            </div>
          </div>

          {/* 2 nút Dropdown: Thể loại & Quốc gia (WebGL2 dark tinted morph trên Desktop liquid-glass — 0 drawDom khi cuộn) */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
            <ThemeDropdownMenu over="edge" from="top" tempo="quick">
              <ThemeDropdownMenuTrigger
                data-glass-fill={isNetflix ? undefined : ''}
                aria-label="Chọn thể loại"
                className={`!h-10 !px-3.5 !text-xs sm:!text-[13px] justify-between sm:min-w-[164px] !text-white ${
                  isNetflix ? '' : '!rounded-full !bg-[#14161b] !border !border-white/15'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <SlidersHorizontal className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                  <span className="truncate">
                    {activeCategoryObj && !activeCountryLabel ? activeCategoryObj.label : 'Thể loại'}
                  </span>
                </span>
                <ChevronDown className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
              </ThemeDropdownMenuTrigger>
              <ThemeDropdownMenuContent align="end" className="w-56 max-h-72 overflow-y-auto">
                {DANH_SACH_CATEGORIES.map((cat) => {
                  const active = currentCategory === cat.id;
                  return (
                    <ThemeDropdownMenuItem
                      key={cat.id}
                      onClick={() => handleCategoryChange(cat.id)}
                      className={active ? 'bg-white/12 font-semibold text-white' : ''}
                    >
                      <span className="flex-1 truncate">{cat.label}</span>
                      {active && <Check className="size-3.5 shrink-0 text-[var(--theme-accent)]" aria-hidden="true" />}
                    </ThemeDropdownMenuItem>
                  );
                })}
              </ThemeDropdownMenuContent>
            </ThemeDropdownMenu>

            <ThemeDropdownMenu over="edge" from="top" tempo="quick">
              <ThemeDropdownMenuTrigger
                data-glass-fill={isNetflix ? undefined : ''}
                aria-label="Lọc theo quốc gia"
                className={`!h-10 !px-3.5 !text-xs sm:!text-[13px] justify-between sm:min-w-[148px] !text-white ${
                  isNetflix ? '' : '!rounded-full !bg-[#14161b] !border !border-white/15'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Globe className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                  <span className="truncate">{activeCountryLabel || 'Quốc gia'}</span>
                </span>
                <ChevronDown className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
              </ThemeDropdownMenuTrigger>
              <ThemeDropdownMenuContent align="end" className="w-48 max-h-72 overflow-y-auto">
                {Object.entries(countryLabels).map(([slug, label]) => {
                  const active = currentCategory === slug;
                  return (
                    <ThemeDropdownMenuItem
                      key={slug}
                      onClick={() => handleCategoryChange(slug)}
                      className={active ? 'bg-white/12 font-semibold text-white' : ''}
                    >
                      <span className="flex-1 truncate">{label}</span>
                      {active && <Check className="size-3.5 shrink-0 text-[var(--theme-accent)]" aria-hidden="true" />}
                    </ThemeDropdownMenuItem>
                  );
                })}
              </ThemeDropdownMenuContent>
            </ThemeDropdownMenu>
          </div>
        </div>
      </header>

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
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 mt-10 sm:mt-12 pt-6 border-t border-[var(--theme-border)] w-full max-w-full">
          <GlassButton
            size="md"
            material="tinted"
            aria-label="Trang trước"
            disabled={currentPage <= 1}
            onClick={() => handlePageChange(currentPage - 1)}
            icon={<ChevronLeft className="size-4" />}
            iconPosition="start"
            className="min-h-10 !px-2.5 sm:!px-3.5 bg-white/10 text-white"
          >
            <span className="hidden sm:inline">Trước</span>
          </GlassButton>

          <div className="flex items-center justify-center gap-1 sm:gap-1.5">
            {currentPage > 3 && pagination.totalPages > 5 && (
              <span className="hidden sm:inline text-xs text-[var(--theme-text-muted)] font-bold px-1">…</span>
            )}

            {renderPageNumbers().map((num) => {
              const isActive = num === currentPage;
              return (
                <button
                  key={num}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handlePageChange(num)}
                  className={`min-w-9 min-h-9 sm:min-w-10 sm:min-h-10 rounded-[var(--theme-radius-control)] text-xs font-bold font-mono outline-none transition-colors duration-150 cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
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
              <span className="hidden sm:inline text-xs text-[var(--theme-text-muted)] font-bold px-1">…</span>
            )}
          </div>

          <GlassButton
            size="md"
            material="tinted"
            aria-label="Trang sau"
            disabled={currentPage >= pagination.totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
            icon={<ChevronRight className="size-4" />}
            iconPosition="end"
            className="min-h-10 !px-2.5 sm:!px-3.5 bg-white/10 text-white"
          >
            <span className="hidden sm:inline">Sau</span>
          </GlassButton>
        </div>
      )}
    </div>
  );
}
