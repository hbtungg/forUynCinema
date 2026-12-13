'use client';
import { countryLabels } from "@/lib/countryLabels";

import { useState, useEffect, Suspense, useRef, use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Loader2 } from 'lucide-react';

// Import MovieCard và hàm fetch API gốc của dự án anh
import MovieCard from '@/components/MovieCard';
import { getMovieList } from '@/lib/clientMovies';
import { GlassButton } from '@/components/liquid-glass';
import { GlassSelect } from '@/components/liquid-glass/glass-select';

// Hệ thống danh mục chuẩn của hệ thống
const CATEGORIES = [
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

// 1. LINH KIỆN CON: Chứa toàn bộ logic xử lý dữ liệu danh sách phim
function DanhSachContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  // State điều phối trạng thái đóng/mở của Menu Dropdown thể loại
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Lấy danh mục từ tham số URL, mặc định ban đầu là 'phim-moi-cap-nhat'
  const currentCategory = searchParams.get('type') || 'phim-moi-cap-nhat';
  const currentPage = Number(searchParams.get('page')) || 1;

  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });

  const categories = CATEGORIES;

  // Tìm nhanh tên nhãn phục vụ hiển thị tiêu đề động
  const getActiveCategoryLabel = () => {
    const activeCat = categories.find(cat => cat.id === currentCategory);
    return activeCat ? activeCat.label : 'Điện ảnh';
  };

  // Đổi tên Tab trình duyệt tự động bao quát toàn bộ danh mục dưới Client
  useEffect(() => {
    const activeCat = categories.find(cat => cat.id === currentCategory);
    const categoryLabel = activeCat ? activeCat.label : 'Danh mục';
    document.title = `${categoryLabel} - Uynflix`;
  }, [currentCategory]);

  // Tự động đóng dropdown nếu người dùng click trượt ra ngoài vùng menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getMovieList(currentCategory, currentPage)
      .then((providerData) => {
        if (!active) return;
        const providerItems = providerData.items || providerData.data?.items || [];
        setMovies(providerItems);

        const providerMeta = providerData.paginate || providerData.pagination || {};
        setPagination({
          currentPage: providerMeta.current_page || currentPage,
          totalPages: providerMeta.total_pages || providerMeta.total_page || 1,
        });
      })
      .catch((err) => {
        if (active) {
          console.error('Lỗi kết nối API Nguồn C tại trang Danh Sách:', err);
          setError('Không tải được danh sách phim. Vui lòng kiểm tra kết nối và thử lại.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [currentCategory, currentPage, retryCount]);

  const handleCategoryChange = (categoryId) => {
    setIsOpen(false);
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
    <div className="mx-auto w-full max-w-[1600px] flex flex-col items-center bg-transparent text-[#ffffff]">
      
      {/* ── KHU VỰC HEADER TỐI GIẢN KÈM DROPDOWN PHẲNG MỊN VÀNG MOONLIGHT ── */}
      <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-white/5 pb-8 relative">
        
        {/* Tiêu đề & Nút quay lại nằm đồng trục dọc bên trái */}
        <div className="space-y-4 text-left">
          <div className="space-y-1">
            <p className="text-[#e8e8e8] font-bold uppercase tracking-[0.4em] text-[9px]">
              Premium Categories
            </p>
            <h1 className="text-xl md:text-2xl font-bold uppercase tracking-wider leading-none">
              Danh mục: <span className="text-[#ffffff]" style={{ textShadow: 'none' }}>{getActiveCategoryLabel()}</span>
            </h1>
          </div>
          
          <div>
            <Link 
              href="/home" 
              className="inline-flex min-h-11 items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#808080] hover:text-[#ffffff] transition-colors w-fit group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" /> Quay về trang chủ
            </Link>
          </div>
        </div>

        {/* Bộ chọn danh mục Liquid Glass Select */}
        <div className="w-full sm:w-auto flex-shrink-0">
          <GlassSelect
            label="Chọn danh mục"
            placeholder="Chọn danh mục"
            value={currentCategory}
            onValueChange={(val) => {
              if (val) handleCategoryChange(val);
            }}
            options={categories.map((cat) => ({
              value: cat.id,
              label: cat.label,
            }))}
            className="w-full sm:w-56"
          />
        </div>

      </div>

      {/* ── LƯỚI KHUNG HIỂN THỊ POSTER PHIM CAO CẤP ── */}
      <details className="mb-5 w-full rounded-xl border border-white/10 p-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Lọc theo quốc gia</summary>
        <nav aria-label="Quốc gia" className="flex flex-wrap gap-2">
          {Object.entries(countryLabels).map(([slug, label]) => (
            <Link key={slug} href={'/country/' + slug} prefetch={false}
              className="cinema-panel inline-flex min-h-11 items-center rounded-xl px-3 text-sm text-white/90 hover:bg-white/10 hover:text-white transition-colors">{label}</Link>
          ))}
        </nav>
      </details>

      {error ? (
        <div className="w-full max-w-xl mx-auto my-12 rounded-2xl cinema-panel p-6 text-center space-y-4">
          <p role="alert" className="text-sm text-on-surface-variant">{error}</p>
          <GlassButton
            size="md"
            material="tinted"
            className="bg-white text-black"
            onClick={() => setRetryCount((v) => v + 1)}
          >
            Thử lại
          </GlassButton>
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Đang tải danh sách phim" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 w-full">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} aria-hidden="true" className="animate-pulse">
              <div className="aspect-[2/3] rounded-xl bg-surface-container" />
              <div className="mt-2 h-10 w-4/5 rounded bg-surface-container" />
              <div className="mt-1 h-4 w-1/2 rounded bg-surface-container" />
            </div>
          ))}
        </div>
      ) : movies.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 w-full animate-in fade-in duration-300">
          {movies.map((movie) => (
            <div key={movie.slug}>
              <MovieCard movie={movie} />
            </div>
          ))}
        </div>
      ) : (
        <div className="w-full max-w-2xl mx-auto my-12 rounded-2xl cinema-panel px-6 py-16 text-center space-y-2">
          <p className="text-base font-semibold text-white">Chưa có phim trong danh mục này</p>
          <p className="text-xs text-on-surface-variant">Bạn thử chọn danh mục khác hoặc quay lại sau nhé.</p>
        </div>
      )}

      {/* ── HỆ THỐNG PHÂN TRANG LIQUID GLASS ── */}
      {!loading && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-16 pt-6 border-t border-white/5 w-full max-w-full">
          <GlassButton
            size="md"
            material="tinted"
            disabled={currentPage <= 1}
            onClick={() => handlePageChange(currentPage - 1)}
            className="bg-white/10 text-white"
          >
            ← Trước
          </GlassButton>
          
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {currentPage > 3 && pagination.totalPages > 5 && (
              <span className="text-xs text-[#808080] font-bold px-1">...</span>
            )}

            {renderPageNumbers().map((num) => {
              const isActive = num === currentPage;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handlePageChange(num)}
                  className={`w-10 h-10 rounded-full text-xs font-bold font-mono transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-white text-black'
                      : 'border border-white/10 bg-white/[0.04] text-[#b8b8b8] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {num}
                </button>
              );
            })}

            {currentPage < pagination.totalPages - 2 && pagination.totalPages > 5 && (
              <span className="text-xs text-[#808080] font-bold px-1">...</span>
            )}
          </div>
          
          <GlassButton
            size="md"
            material="tinted"
            disabled={currentPage >= pagination.totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
            className="bg-white/10 text-white"
          >
            Sau →
          </GlassButton>
        </div>
      )}
    </div>
  );
}

// 2. COMPONENT CHA (Gỡ Header/Footer thừa để nhường quyền bao phủ trọn vẹn cho layout.js)
export default function DanhSachPage({ searchParams }) {
  const sParams = use(searchParams);

  return (
    <Suspense fallback={
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 border-2 border-[#e8e8e8]/20 border-t-[#e8e8e8] rounded-full animate-spin text-[#e8e8e8]" />
        <span className="text-[9px] uppercase tracking-widest text-[#808080] font-bold">Khởi tạo môi trường danh mục...</span>
      </div>
    }>
      <DanhSachContent />
    </Suspense>
  );
}