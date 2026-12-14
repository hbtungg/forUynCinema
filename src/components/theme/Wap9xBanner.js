'use client';

import { useTheme } from './ThemeProvider';

export default function Wap9xBanner() {
  const { theme } = useTheme();
  if (theme !== 'wap-9x') return null;

  const tickerText =
    '★ ~*~ Chào mừng bạn đến với Góc Nhỏ Uynflix 9x ~*~ ★ Kho phim lẻ, phim bộ, hoạt hình cập nhật mỗi ngày ★ Rủ bạn bè vào Phòng Xem Chung cực vui ★ Chúc các bạn xem phim vui vẻ ^^ ★';

  return (
    <div className="wap-marquee mb-3 overflow-hidden border border-[#5f97e8] bg-[#0a0c12] px-2 py-1 text-[11px] font-bold text-[#ffe600] select-none">
      <div className="wap-marquee-track flex w-max items-center gap-12 whitespace-nowrap">
        <span>{tickerText}</span>
        <span aria-hidden="true">{tickerText}</span>
      </div>
    </div>
  );
}
