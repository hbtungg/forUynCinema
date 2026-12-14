'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, HelpCircle, Sparkles, Monitor, Cpu, History, Users } from 'lucide-react';
import {
  ThemeButton as GlassButton,
  ThemeAccordion as GlassAccordion,
  ThemeAccordionItem as GlassAccordionItem,
  ThemeAccordionTrigger as GlassAccordionTrigger,
  ThemeAccordionContent as GlassAccordionContent,
} from '@/components/theme';

const faqs = [
  {
    id: 'watch-party',
    icon: <Users className="w-4 h-4 text-[#e8e8e8]" />,
    question: 'Cách sử dụng tính năng Xem chung (Watch Party) để xem phim cùng bạn bè?',
    answer: '1) Tạo phòng: Bấm "Xem chung" trên thanh menu để tìm phim và tạo phòng ngay, hoặc bấm "Xem chung" ngay trong trang đang xem phim (hệ thống tự giữ đúng tập/giây đang xem và tự copy link mời). 2) Mời bạn bè: Gửi link mời hoặc mã phòng 6 ký tự cho bạn bè nhập vào mục "Xem chung". 3) Đồng bộ phát phim: Chủ phòng (Host) toàn quyền bấm Phát/Tạm dừng/Tua/Đổi tập — mọi người sẽ tự đồng bộ mượt mà. Nếu phim chỉ có nguồn iframe, Chủ phòng bấm "Cùng bấm Play (3-2-1)" hoặc đặt mốc phút để cả phòng kéo khớp giờ. 4) Tương tác: Nhắn bình luận trôi (Danmaku), thả cảm xúc nhanh ❤️ 😂 🔥 😱 👏 😭, hoặc bấm nút "Bình luận" ngay trong chế độ Toàn màn hình.'
  },
  {
    id: 'pwa',
    icon: <Monitor className="w-4 h-4 text-[#e8e8e8]" />,
    question: 'Làm sao để xem phim tràn viền không có thanh địa chỉ Safari?',
    answer: 'Rất đơn giản bạn ơi! Trên iPhone/iPad, bạn chỉ cần nhấn nút "Chia sẻ" (Share) trên trình duyệt Safari, cuộn xuống và chọn "Thêm vào MH chính" (Add to Home Screen). Sau đó, bạn thoát ra màn hình chính và mở app bằng Icon vừa tạo. Uynflix sẽ tự động kích hoạt chế độ Full-Screen IMAX, nuốt trọn thanh công cụ chuẩn đét điện ảnh!'
  },
  {
    id: 'lag',
    icon: <Cpu className="w-4 h-4 text-[#e8e8e8]" />,
    question: 'Phim bị chậm hoặc tải ảnh lâu thì xử lý thế nào?',
    answer: 'Hệ thống của Uynflix sử dụng các đường truyền băng thông cao kết hợp bộ nhớ đệm thông minh. Nếu gặp tình trạng ảnh tải chậm hoặc giật lag, bạn hãy thử kiểm tra lại kết nối Wi-Fi/4G của mình, hoặc đơn giản là F5 (Tải lại trang). Động cơ bọc thép ngầm sẽ tự động làm sạch cache và định tuyến lại luồng stream mượt mà nhất.'
  },
  {
    id: 'history',
    icon: <History className="w-4 h-4 text-[#e8e8e8]" />,
    question: 'Tính năng "Phim Đang Xem" và "Lịch Sử" hoạt động ra sao?',
    answer: 'Khi bạn xem bất kỳ bộ phim nào, hệ thống sẽ tự động ghi nhớ chính xác tập phim và tiến trình xem dở của bạn lên đám mây (đồng bộ qua Email tài khoản). Ở lần vào sau, các khay "Phim Đang Xem" ở trang chủ và bảng phụ Aside bên phải sẽ tự động hiển thị để bạn click vào cày tiếp chỉ trong 1 nốt nhạc.'
  }
];

export default function HelpPage() {
  const router = useRouter();

  useEffect(() => {
    document.title = 'Trợ giúp - Uynflix';
  }, []);

  return (
    <div 
      className="w-full min-h-dvh bg-transparent text-[#ffffff] select-none pb-24 font-sans animate-in fade-in duration-300" 
      style={{ fontFamily: "var(--font-main)" }}
    >
      {/* ── NÚT QUAY LẠI ── */}
      <div className="pt-6 max-w-[1200px] mx-auto px-4 sm:px-6 md:px-8">
        <GlassButton size="md" material="tinted" className="bg-white/10 text-white" icon={<ArrowLeft />} onClick={() => router.back()}>
          Quay lại
        </GlassButton>
      </div>

      {/* ── TIÊU ĐỀ CHÍNH ── */}
      <section className="pt-8 md:pt-12 max-w-[800px] mx-auto px-4 text-center space-y-4">
        <div className="inline-flex items-center gap-2 bg-[#ffffff]/10 px-3.5 py-1 rounded-full border border-[#ffffff]/20 ">
          <HelpCircle className="w-3.5 h-3.5 text-[#e8e8e8]" />
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#ffffff]">Observatory Support</span>
        </div>
        <h1 
          className="text-3xl md:text-4xl font-bold text-white tracking-wide uppercase leading-tight"
          style={{ textShadow: 'none' }}
        >
          Trung Tâm Hỗ Trợ Uynflix
        </h1>
        <p className="text-xs md:text-sm text-[#b8b8b8] font-medium max-w-[500px] mx-auto leading-relaxed">
          Nơi giải đáp mọi tọa độ thắc mắc và tối ưu hóa trải nghiệm.
        </p>
      </section>

      {/* ── DANH SÁCH FAQ LIQUID GLASS ACCORDION ── */}
      <section className="mt-12 max-w-[800px] mx-auto px-4">
        <GlassAccordion variant="tiles" defaultValue={['pwa']} className="w-full">
          {faqs.map((faq) => (
            <GlassAccordionItem key={faq.id} value={faq.id}>
              <GlassAccordionTrigger>
                <span className="inline-flex items-center gap-3 text-left">
                  <span className="shrink-0">{faq.icon}</span>
                  <span>{faq.question}</span>
                </span>
              </GlassAccordionTrigger>
              <GlassAccordionContent>
                <p className="text-xs md:text-sm text-[#d4d4d4] leading-relaxed font-medium">
                  {faq.answer}
                </p>
              </GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordion>
      </section>

      {/* ── FOOTER ── */}
      <div className="mt-16 text-center space-y-2">
        <div className="flex justify-center items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.3em] text-[#808080]">
          <Sparkles className="w-3 h-3 text-[#e8e8e8]/30" /> System Status: Operational
        </div>
      </div>
    </div>
  );
}