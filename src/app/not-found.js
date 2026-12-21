'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Hourglass, ArrowRight } from 'lucide-react';
import { ThemeButton as GlassButton } from '@/components/theme';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Không tìm thấy trang - Uynflix';
  }, []);
  return (
    /* 🚀 ĐÃ SỬA: Sử dụng bg-transparent để lộ Shader chạy ngầm lộng lẫy dưới gầm trang */
    <div className="min-h-dvh w-full bg-transparent text-[var(--theme-text)] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.04)_0%,transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-md w-full text-center space-y-6 px-6 py-10 cinema-panel rounded-[var(--theme-radius-card)] animate-in fade-in zoom-in-95 duration-300">
        
        <div className="w-16 h-16 rounded-full bg-white/10 text-[var(--theme-accent)] flex items-center justify-center mx-auto border border-[var(--theme-border)]">
          <Hourglass className="w-5 h-5 animate-[spin_4s_linear_infinite]" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold uppercase tracking-[0.18em] text-[var(--theme-text)]">
            Không tìm thấy trang
          </h1>
          <p className="text-xs font-medium text-[var(--theme-text-muted)] tracking-wide leading-relaxed max-w-xs mx-auto">
            Trang này hiện không tồn tại hoặc đang được hoàn thiện. Hãy quay lại trang chủ nhé!
          </p>
        </div>

        <div className="pt-2 flex justify-center">
          <GlassButton asChild size="md" material="tinted" className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]" icon={<ArrowRight />} iconPosition="end">
            <Link href="/home">Quay về trang chủ</Link>
          </GlassButton>
        </div>
      </div>

      <p className="absolute bottom-6 text-[10px] font-bold uppercase tracking-[0.35em] text-[var(--theme-text-muted)] font-mono">
        Uynflix · 2026 © All Rights Reserved
      </p>
    </div>
  );
}