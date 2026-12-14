import { getMoviesByCategory } from '@/lib/movies';
import Link from 'next/link';
import MovieCard from '@/components/MovieCard';
import { ArrowLeft } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

export const revalidate = 300;

// 1. BẢNG TRA CỨU TÊN THỂ LOẠI CÓ DẤU CHUẨN ĐIỆN ẢNH
const categoryMap = {
  'hanh-dong': 'Hành Động',
  'tinh-cam': 'Tình Cảm',
  'hai-huoc': 'Hài Hước',
  'co-trang': 'Cổ Trang',
  'tam-ly': 'Tâm Lý',
  'hinh-su': 'Hình Sự',
  'chien-tranh': 'Chiến Tranh',
  'the-thao': 'Thể Thao',
  'vo-thuat': 'Võ Thuật',
  'vien-tuong': 'Viễn Tưởng',
  'phieu-luu': 'Phiêu Lưu',
  'kinh-di': 'Kinh Dị',
  'hoat-hinh': 'Hoạt Hình',
  'gia-dinh': 'Gia Đình',
  'than-thoai': 'Thần Thoại',
  'tai-lieu': 'Tài Liệu',
  'hoc-duong': 'Học Đường',
  'am-nhac': 'Âm Nhạc',
  'phim-18': 'Phim 18+',
  'kinh-dien': 'Kinh Điển',
  'lang-man': 'Lãng Mạn',
  'khoa-hoc-vien-tuong': 'Khoa Học Viễn Tưởng',
  'lich-su': 'Lịch Sử',
  'gay-can': 'Gây Cấn',
  'gia-tuong': 'Giả Tưởng',
  'nhac': 'Nhạc',
  'mien-tay': 'Miền Tây',
};

// 2. CẬP NHẬT METADATA CHO TAB TRÌNH DUYỆT
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const categoryName = categoryMap[slug] || slug.replace(/-/g, ' ');

  return {
    title: `Thể loại: ${categoryName} | Midnight Cinema`,
  };
}

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const sParams = await searchParams;
  const page = Number(sParams?.page || 1);
  const typeFilter = sParams?.type || ''; 
  
  const displayName = categoryMap[slug] || slug.replace(/-/g, ' ');

  // 1. LẤY DỮ LIỆU BAN ĐẦU
  const initialData = await getMoviesByCategory(slug, page, typeFilter);
  const totalPagesFromAPI = initialData.paginate?.total_pages || initialData.total_pages || (page + 50);

  const filterByType = (items = []) => items.filter(phim => {
    if (typeFilter === '') return true;
    const label = (phim.current_episode || "").toLowerCase();
    const isSeries = label.includes('tập') || label.includes('/') || (phim.episode_total && phim.episode_total !== "1");
    return typeFilter === 'series' ? isSeries : !isSeries;
  });

  let finalItems = filterByType(initialData.items || []);
  const targetCount = 12;
  const maxPage = Math.min(totalPagesFromAPI, page + 9);

  // 2. GOM BATCH SONG SONG KHI LỌC PHIM BỘ / PHIM LẺ (TRÁNH WATERFALL NỐI TIẾP)
  if (typeFilter !== '' && finalItems.length < targetCount && (initialData.items?.length || 0) > 0) {
    const BATCH_SIZE = 3;
    for (let nextPage = page + 1; nextPage <= maxPage && finalItems.length < targetCount; nextPage += BATCH_SIZE) {
      const batchPages = [];
      for (let p = nextPage; p < nextPage + BATCH_SIZE && p <= maxPage; p++) {
        batchPages.push(p);
      }
      const batchResults = await Promise.all(
        batchPages.map(p => getMoviesByCategory(slug, p, typeFilter))
      );
      let exhausted = false;
      for (const data of batchResults) {
        if (!data?.items || data.items.length === 0) {
          exhausted = true;
          break;
        }
        finalItems = [...finalItems, ...filterByType(data.items)];
        if (finalItems.length >= targetCount) break;
      }
      if (exhausted) break;
    }
  }

  const displayItems = finalItems.slice(0, 15);

  return (
    /* 🚀 FIX CHÍ MẠNG: Đổi sang bg-transparent lộ Shader, gạt bỏ hoàn toàn Header/Footer thừa nội bộ */
    <div data-glass-lite="" className="w-full min-h-screen bg-transparent text-[#ffffff] font-sans" style={{ fontFamily: "var(--font-main)" }}>
      
      <div className="mx-auto w-full max-w-[1600px] py-2 md:py-6">
        
        {/* NÚT QUAY LẠI CHUẨN PHA LÊ MOONLIGHT */}
        <Link 
          href="/home" 
          className="text-[#808080] hover:text-[#ffffff] text-[11px] font-bold uppercase tracking-[0.2em] inline-flex min-h-11 items-center gap-2 mb-4 md:mb-6 transition-colors duration-300 group w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" /> Quay lại trang chủ
        </Link>

        {/* TIÊU ĐỀ THỂ LOẠI & THANH LỌC PHIM KÍNH MỜ XANH ĐÊM */}
        <header className="mb-12 border-b border-white/5 pb-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            
            {/* Tiêu đề lấp lánh ánh trăng */}
            <div className="flex items-center gap-3">
              <div className="w-1 h-8 bg-[#e8e8e8] rounded-full "></div>
              <h1 className="text-xl md:text-2xl font-bold text-[#ffffff] uppercase tracking-wider leading-none">
                Thể loại: <span className="text-[#ffffff]" style={{ textShadow: 'none' }}>{displayName}</span>
              </h1>
            </div>
            
            {/* Thanh Tab chuyển đổi Phim Bộ / Phim Lẻ Liquid Glass */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: 'Tất cả', value: '' },
                { label: 'Phim Bộ', value: 'series' },
                { label: 'Phim Lẻ', value: 'single' }
              ].map((item) => (
                <GlassButton
                  key={item.value}
                  asChild
                  size="md"
                  material="tinted"
                  className={typeFilter === item.value ? 'bg-white text-black' : 'bg-white/10 text-white'}
                >
                  <Link href={`/category/${slug}?type=${item.value}&page=1`}>{item.label}</Link>
                </GlassButton>
              ))}
            </div>
          </div>
        </header>

        {/* LƯỚI KHUNG HIỂN THỊ DANH SÁCH MOVIECARD */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 w-full animate-in fade-in duration-300">
          {displayItems.length > 0 ? (
             displayItems.map((phim) => (
              <div key={phim.slug} className="movie-card-cv">
                <MovieCard movie={phim} />
              </div>
            ))
          ) : (
            <div className="col-span-full py-24 text-center text-[10px] text-[#808080] font-bold uppercase tracking-widest italic">
              Hết phim trong danh sách này rồi... 🌌
            </div>
          )}
        </div>

        {/* THANH PHÂN TRANG LIQUID GLASS */}
        {totalPagesFromAPI > 1 && (
          <div className="flex flex-wrap justify-center items-center mt-16 gap-3 pb-10">
            {page > 1 && (
              <GlassButton asChild size="md" material="tinted" className="bg-white/10 text-white">
                <Link href={`/category/${slug}?type=${typeFilter}&page=${page - 1}`}>← Trước</Link>
              </GlassButton>
            )}

            {(() => {
              let pages = [1];
              if (page <= 3) {
                for (let i = 2; i <= Math.min(5, totalPagesFromAPI); i++) pages.push(i);
              } else {
                pages.push(page - 1);
                pages.push(page);
                if (page + 1 <= totalPagesFromAPI) pages.push(page + 1);
              }
              
              if (page + 5 <= totalPagesFromAPI && !pages.includes(page + 5)) pages.push(page + 5);
              if (page + 10 <= totalPagesFromAPI && !pages.includes(page + 10)) pages.push(page + 10);
              if (totalPagesFromAPI > 100 && !pages.includes(500) && 500 <= totalPagesFromAPI) pages.push(500);

              return Array.from(new Set(pages)).filter(p => p <= totalPagesFromAPI).sort((a,b) => a - b).map(p => (
                <Link 
                  key={p} 
                  href={`/category/${slug}?type=${typeFilter}&page=${p}`}
                  className={`w-10 h-10 flex items-center justify-center rounded-full font-bold font-mono text-xs transition-all duration-200 ${
                    page === p 
                      ? 'bg-white text-black' 
                      : 'bg-white/[0.04] border border-white/10 text-[#b8b8b8] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {p}
                </Link>
              ));
            })()}

            {page < totalPagesFromAPI && (
              <GlassButton asChild size="md" material="tinted" className="bg-white/10 text-white">
                <Link href={`/category/${slug}?type=${typeFilter}&page=${page + 1}`}>Sau →</Link>
              </GlassButton>
            )}
          </div>
        )}
      </div>

    </div>
  );
}