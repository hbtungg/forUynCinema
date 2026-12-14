'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Hourglass, ArrowRight } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Không tìm thấy trang - Uynflix';
  }, []);
  return (
    /* 🚀 ĐÃ SỬA: Sử dụng bg-transparent để lộ Shader chạy ngầm lộng lẫy dưới gầm trang */
    <div className="min-h-screen w-full bg-transparent text-[#ffffff] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans" style={{ fontFamily: "var(--font-main)" }}>
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(232,232,232,0.03)_0%,transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-md w-full text-center space-y-6 px-6 py-10 cinema-panel rounded-3xl animate-in fade-in zoom-in-95 duration-300">
        
        <div className="w-16 h-16 rounded-full bg-[#e8e8e8]/10 text-[#e8e8e8] flex items-center justify-center mx-auto border border-[#e8e8e8]/20">
          <Hourglass className="w-5 h-5 text-[#e8e8e8] animate-[spin_4s_linear_infinite]" />
        </div>

        <div className="space-y-2">
          <h1 
            className="text-xl font-bold uppercase tracking-[0.2em] text-[#e8e8e8]"
            style={{ textShadow: 'none' }}
          >
            Không tìm thấy trang
          </h1>
          <p className="text-xs font-medium text-on-surface-variant tracking-wide leading-relaxed max-w-xs mx-auto">
            Trang này hiện không tồn tại hoặc đang được hoàn thiện. Hãy quay lại trang chủ nhé!
          </p>
        </div>

        <div className="pt-2 flex justify-center">
          <GlassButton asChild size="md" material="tinted" className="bg-white text-black" icon={<ArrowRight />} iconPosition="end">
            <Link href="/home">Quay về trang chủ</Link>
          </GlassButton>
        </div>
      </div>

      {/* Dấu ấn bản quyền mờ tinh tế dưới gầm dùng font mono tăm tắp */}
      <p className="absolute bottom-6 text-[9px] font-bold uppercase tracking-[0.45em] text-[#808080] font-mono">
        Uynflix · 2026 © All Rights Reserved
      </p>
    </div>
  );
}