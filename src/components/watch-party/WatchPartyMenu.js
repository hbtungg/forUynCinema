'use client';

import { memo, useCallback, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Film, Loader2, Plus, Users } from 'lucide-react';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
  GlassDialogTrigger,
} from '@/components/liquid-glass/glass-dialog';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { toast } from '@/components/liquid-glass/glass-toast';
import { authHref } from '@/lib/authNavigation';

function extractRoomCode(raw = '') {
  const trimmed = String(raw).trim();
  const urlMatch = trimmed.match(/\/watch-party\/([A-Za-z0-9]{6})/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  return trimmed.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
}

function WatchPartyMenu() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const activeMovieSlug = useMemo(() => {
    if (!pathname) return '';
    const match = pathname.match(/^\/(?:watch|movie)\/([^/?#]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  }, [pathname]);

  const normalizedCode = useMemo(() => extractRoomCode(codeInput), [codeInput]);

  const handleJoinRoom = useCallback((event) => {
    event.preventDefault();
    if (normalizedCode.length !== 6) {
      toast.error('Vui lòng nhập đủ 6 ký tự mã phòng (hoặc dán link mời).');
      return;
    }
    setOpen(false);
    setCodeInput('');
    router.push(`/watch-party/${normalizedCode}`);
  }, [normalizedCode, router]);

  const handleCreateFromCurrentMovie = useCallback(async () => {
    if (!activeMovieSlug || isCreating) return;
    if (!session) {
      setOpen(false);
      toast('Vui lòng đăng nhập để tạo phòng xem chung.');
      router.push(authHref('/login', pathname || '/home'));
      return;
    }

    setIsCreating(true);
    try {
      const pageTitle = typeof document !== 'undefined'
        ? document.title.replace(/\s*[-–·]\s*Uynflix$/i, '').replace(/^Xem phim\s+/i, '').trim()
        : '';

      const res = await fetch('/api/watch-party', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movieSlug: activeMovieSlug,
          movieName: pageTitle || activeMovieSlug,
          episodeSlug: '1',
          currentTime: 0,
          isPlaying: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.roomCode) {
        toast.error(data.error || 'Không thể tạo phòng xem chung.');
        return;
      }
      setOpen(false);
      toast.success(`Đã tạo phòng ${data.roomCode}!`);
      router.push(data.invitePath || `/watch-party/${data.roomCode}`);
    } catch {
      toast.error('Lỗi kết nối, chưa tạo được phòng xem chung.');
    } finally {
      setIsCreating(false);
    }
  }, [activeMovieSlug, isCreating, session, router, pathname]);

  return (
    <GlassDialog open={open} onOpenChange={setOpen}>
      <GlassDialogTrigger
        size="md"
        material="clear"
        tint={0.14}
        aria-label="Xem chung"
        icon={<Users className="size-4" />}
        className="w-10 !px-0 sm:w-auto sm:!px-3.5 justify-center [--glass-tint:#ffffff] !text-white"
      >
        <span className="hidden sm:inline">Xem chung</span>
      </GlassDialogTrigger>

      <GlassDialogContent className="text-white">
        <GlassDialogTitle className="flex items-center gap-2">
          <Users className="size-5 text-white/90" aria-hidden="true" />
          <span>Xem chung (Watch Party)</span>
        </GlassDialogTitle>
        <GlassDialogDescription>
          Nhập mã phòng 6 ký tự từ bạn bè hoặc tạo phòng mới để xem phim đồng bộ và chạy bình luận trôi.
        </GlassDialogDescription>

        {/* JOIN BY CODE */}
        <form onSubmit={handleJoinRoom} className="space-y-2.5 pt-1">
          <label htmlFor="header-watch-party-code" className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
            Tham gia phòng bằng mã
          </label>
          <div className="flex items-center gap-2">
            <input
              id="header-watch-party-code"
              type="text"
              value={codeInput}
              onChange={(event) => setCodeInput(event.target.value)}
              placeholder="VD: AB12CD hoặc dán link…"
              autoComplete="off"
              className="min-h-[44px] flex-1 min-w-0 rounded-full border border-white/18 bg-white/[0.08] px-4 text-[16px] sm:text-sm font-mono uppercase tracking-[0.18em] text-white placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-white/40 focus:border-white/40 focus:outline-none"
            />
            <GlassButton
              type="submit"
              size="md"
              material="tinted"
              disabled={normalizedCode.length !== 6}
              className="bg-white text-black shrink-0"
              icon={<ArrowRight className="size-4" />}
            >
              Vào
            </GlassButton>
          </div>
        </form>

        <div className="h-px bg-white/10" aria-hidden="true" />

        {/* CREATE ROOM */}
        <div className="space-y-2.5">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
            Tạo phòng mới
          </span>
          {activeMovieSlug ? (
            <GlassButton
              size="md"
              material="tinted"
              disabled={isCreating}
              onClick={handleCreateFromCurrentMovie}
              className="w-full justify-center bg-white/14 text-white border border-white/15"
              icon={isCreating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            >
              {isCreating ? 'Đang tạo phòng…' : 'Tạo phòng cho phim đang mở'}
            </GlassButton>
          ) : (
            <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-3.5 text-xs text-white/75 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Film className="size-4 text-white/70 shrink-0" aria-hidden="true" />
                <span className="leading-relaxed">Mở bất kỳ bộ phim nào rồi bấm nút <strong>Xem chung</strong> để tạo phòng.</span>
              </div>
              <GlassDialogClose
                variant="quiet"
                className="!h-9 !px-3.5 !text-xs shrink-0"
                onClick={() => router.push('/danh-sach')}
              >
                Chọn phim
              </GlassDialogClose>
            </div>
          )}
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
}

export default memo(WatchPartyMenu);
