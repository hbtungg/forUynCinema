'use client';

import { useState, useEffect } from 'react';
import { Share, PlusSquare, Sparkles } from 'lucide-react';
import {
  ThemeDialog as GlassDialog,
  ThemeDialogClose as GlassDialogClose,
  ThemeDialogContent as GlassDialogContent,
  ThemeDialogDescription as GlassDialogDescription,
  ThemeDialogFooter as GlassDialogFooter,
  ThemeDialogTitle as GlassDialogTitle,
  toast,
} from '@/components/theme';

export default function IOSInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);

  const markDismissed = () => {
    try {
      localStorage.setItem('uynflix_ios_prompt_dismissed', 'true');
    } catch {}
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    markDismissed();
  };

  useEffect(() => {
    const ua = navigator.userAgent || '';
    const isIOS = (/iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)) && !window.MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || window.navigator.standalone === true;
    let isDismissed = false;
    try {
      isDismissed = Boolean(localStorage.getItem('uynflix_ios_prompt_dismissed'));
    } catch {}

    if (isIOS && !isStandalone && !isDismissed) {
      const timer = setTimeout(() => {
        toast('Cài đặt Uynflix App', {
          description: 'Thêm ra màn hình chính để xem phim toàn màn hình.',
          duration: 10000,
          action: {
            label: 'Hướng dẫn',
            onClick: () => setShowPrompt(true),
          },
          onDismiss: markDismissed,
        });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <GlassDialog open={showPrompt} onOpenChange={(open) => { if (!open) handleDismiss(); }}>
      <GlassDialogContent>
        <GlassDialogTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-white" />
          Cài đặt Uynflix App
        </GlassDialogTitle>
        <GlassDialogDescription>
          Mang Uynflix ra màn hình chính để xem phim toàn màn hình mượt mà hơn.
        </GlassDialogDescription>

        <div className="mt-2 rounded-2xl border border-white/10 bg-black/25 p-3.5 space-y-3 text-xs text-[#d4d4d4]">
          <div className="flex items-center gap-3">
            <div className="size-7 rounded-lg bg-white/10 flex items-center justify-center text-white shrink-0">
              <Share className="size-3.5" />
            </div>
            <span>1. Bấm nút <strong className="text-white">Chia sẻ (Share)</strong> trên thanh công cụ Safari.</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="size-7 rounded-lg bg-white/10 flex items-center justify-center text-white shrink-0">
              <PlusSquare className="size-3.5" />
            </div>
            <span>2. Chọn <strong className="text-white">Thêm vào MH chính (Add to Home Screen)</strong>.</span>
          </div>
        </div>

        <GlassDialogFooter>
          <GlassDialogClose variant="solid" onClick={handleDismiss}>
            Đã hiểu
          </GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}