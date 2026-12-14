// src/app/(main)/layout.js
'use client';

import { useCallback, useState } from 'react';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer'; // 🚀 1. ĐÃ THÊM: Import Footer vào Layout tổng
import AchievementToast from '@/components/AchievementToast';
import Wap9xBanner from '@/components/theme/Wap9xBanner';

export default function MainLayout({ children }) {
  // Quản lý trạng thái thu gọn Sidebar tập trung (w-16 thu nhỏ = true)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);
  const handleCloseSidebar = useCallback(() => {
    setSidebarCollapsed(true);
  }, []);

  return (
    <div data-rail-expanded={!sidebarCollapsed} className="app-shell relative min-h-dvh text-[#FAFAFA] font-sans antialiased bg-transparent selection:bg-[#e8e8e8]/30">
      
      {/* 1. Thanh Header thắp sáng trọn vẹn kịch trần trên cùng (fixed h-[72px]) */}
      <Header />

      {/* 2. Thanh Sidebar trái (Cố thủ fixed dưới gầm h-[72px], không bao giờ che khuất Header) */}
      <Sidebar 
        collapsed={sidebarCollapsed} 
        onToggleSidebar={handleToggleSidebar} 
        onCloseSidebar={handleCloseSidebar}
      />

      {/* 3. 🚀 KHỐI NỘI DUNG CHÍNH (Nằm hoàn toàn bên phải Sidebar và cuộn dọc tự nhiên) */}
      <div 
        className="app-content mobile-nav-clearance min-h-dvh flex flex-col"
      >
        {/* Ruột nội dung chính chứa các khay phim */}
        <main className="app-main flex-grow relative">
          <div className="wap-portal-frame">
            <Wap9xBanner />
            {children}
          </div>
        </main>

        {/* 🚀 2. ĐÃ THÊM VỊ TRÍ MỚI: Footer chốt chặn dưới cùng, trải rộng 100% bên phải Sidebar */}
        <div className="app-footer-offset">
          <Footer />
        </div>
      </div>

      <AchievementToast />
    </div>
  );
}