import Link from 'next/link';
import { ArrowLeft, Film, Eye, Gem, Sparkles } from 'lucide-react';

export const metadata = {
  title: 'Giới thiệu',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    /* 🚀 FIX CHÍ MẠNG: Đổi sang bg-transparent lộ Shader, gạt bỏ hoàn toàn Header/Footer thừa nội bộ */
    <div className="w-full min-h-dvh bg-transparent text-[var(--theme-text)]">
      
      <div className="w-full px-4 md:px-12 pt-6 pb-20 max-w-6xl mx-auto flex flex-col items-center">
        
        {/* NÚT QUAY LẠI */}
        <div className="w-full flex justify-start mb-6">
          <Link 
            href="/home" 
            className="text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] text-[11px] font-bold uppercase tracking-[0.2em] inline-flex min-h-11 items-center gap-2 transition-colors duration-300 group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
            Quay lại trang chủ
          </Link>
        </div>

        {/* BỐ CỤC GRID 2 CỘT */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-5 gap-12 items-start mt-4">
          
          {/* CỘT TRÁI (2/5) */}
          <div className="lg:col-span-2 lg:sticky lg:top-24 space-y-5">
            <header className="border-l-4 border-[var(--theme-accent)] pl-5 text-left space-y-1">
              <p className="text-[var(--theme-text-muted)] font-bold uppercase tracking-[0.35em] text-[10px]">
                Premium Streaming
              </p>
              <h1 className="text-xl md:text-2xl font-bold uppercase tracking-wider leading-none">
                Giới thiệu: <span className="text-[var(--theme-text)]">Uynflix</span>
              </h1>
              <p className="text-[var(--theme-text-muted)] font-bold uppercase tracking-[0.25em] text-[10px] pt-1">
                Beyond Streaming System
              </p>
            </header>
            
            <p className="text-[var(--theme-text-muted)] text-xs md:text-sm leading-relaxed font-medium pl-6 max-w-sm text-justify">
              Chào mừng bạn đến với <span className="text-[var(--theme-text)] font-bold italic tracking-wide">Uynflix</span>. 
              Đây không chỉ là một nền tảng xem phim trực tuyến thông thường, mà là một không gian giải trí cá nhân hóa 
              được xây dựng trọn vẹn với niềm đam mê sâu sắc dành cho điện ảnh nghệ thuật và công nghệ tối ưu cốt lõi.
            </p>
          </div>

          {/* CỘT PHẢI (3/5) */}
          <div className="lg:col-span-3 space-y-6">
            
            <div className="cinema-panel p-6 md:p-8 rounded-[var(--theme-radius-card)] space-y-3">
               <h3 className="text-[var(--theme-text-muted)] font-bold uppercase text-[10px] tracking-[0.3em] flex items-center gap-1.5">
                 <Sparkles className="w-3.5 h-3.5 text-[var(--theme-accent)]" /> Sứ mệnh cốt lõi
               </h3>
               <p className="italic text-[var(--theme-text)]/90 text-sm md:text-base font-medium leading-relaxed text-justify">
                 &ldquo;Mang đến trải nghiệm xem phim mượt mà, tối giản và lãng mạn nhất. 
                 Nơi mỗi khung hình đều là một kỷ niệm thiên văn dành riêng cho bạn.&rdquo;
               </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              <div className="cinema-panel p-5 rounded-[var(--theme-radius-card)] space-y-2 transition-colors duration-300 hover:border-[var(--theme-border-strong)] group">
                <Film className="w-4 h-4 text-[var(--theme-text-muted)] group-hover:text-[var(--theme-text)] transition-colors" />
                <h4 className="text-xs font-bold text-[var(--theme-text)] uppercase tracking-wider">Kho phim chọn lọc</h4>
                <p className="text-xs text-[var(--theme-text-muted)] font-medium leading-relaxed text-justify">Dữ liệu nguồn điện ảnh uy tín được đồng bộ liên tục theo thời gian thực, đảm bảo luồng phát mượt mà kịch trần.</p>
              </div>

              <div className="cinema-panel p-5 rounded-[var(--theme-radius-card)] space-y-2 transition-colors duration-300 hover:border-[var(--theme-border-strong)] group">
                <Eye className="w-4 h-4 text-[var(--theme-text-muted)] group-hover:text-[var(--theme-text)] transition-colors" />
                <h4 className="text-xs font-bold text-[var(--theme-text)] uppercase tracking-wider">Lưu vết lịch sử</h4>
                <p className="text-xs text-[var(--theme-text-muted)] font-medium leading-relaxed text-justify">Hệ thống ghi vết tự động chính xác tiến trình tập phim đang xem dở, giúp bạn tiếp nối hành trình bất cứ lúc nào.</p>
              </div>

              <div className="cinema-panel p-5 rounded-[var(--theme-radius-card)] space-y-2 sm:col-span-2 transition-colors duration-300 hover:border-[var(--theme-border-strong)] group">
                <Gem className="w-4 h-4 text-[var(--theme-text-muted)] group-hover:text-[var(--theme-text)] transition-colors" />
                <h4 className="text-xs font-bold text-[var(--theme-text)] uppercase tracking-wider">Thiết kế tối giản kịch trần</h4>
                <p className="text-xs text-[var(--theme-text-muted)] font-medium leading-relaxed text-justify">Ngôn ngữ kén mỏng phẳng lỳ sang trọng, loại bỏ hoàn toàn các chi tiết thừa thãi để bạn tập trung trọn vẹn vào nội dung phim.</p>
              </div>

            </div>

          </div>
        </div>

        {/* LỜI KẾT THƯƠNG HIỆU */}
        <footer className="w-full text-center pt-6 border-t border-[var(--theme-border)] mt-16">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--theme-text-muted)] font-bold">
            Cảm ơn bạn đã đồng hành cùng không gian <span className="text-[var(--theme-text)] transition-colors">Uynflix</span>.
          </p>
        </footer>

      </div>
    </div>
  );
}