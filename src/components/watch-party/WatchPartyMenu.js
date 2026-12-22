'use client';

import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Film, Loader2, Plus, Search, Users } from 'lucide-react';
import {
  ThemeActionButton as GlassActionButton,
  ThemeButton as GlassButton,
  ThemeDialog as GlassDialog,
  ThemeDialogContent as GlassDialogContent,
  ThemeDialogDescription as GlassDialogDescription,
  ThemeDialogTitle as GlassDialogTitle,
  ThemeDialogTrigger as GlassDialogTrigger,
  toast,
  useTheme,
} from '@/components/theme';
import { authHref } from '@/lib/authNavigation';
import { searchMovies } from '@/lib/movies';

function extractRoomCode(raw = '') {
  const trimmed = String(raw).trim();
  const urlMatch = trimmed.match(/\/watch-party\/([A-Za-z0-9]{6})/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  return trimmed.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6);
}

async function copyInviteSilently(invitePath) {
  if (typeof window === 'undefined' || !navigator?.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(`${window.location.origin}${invitePath}`);
    return true;
  } catch {
    return false;
  }
}

function WatchPartyMenu() {
  const { data: session } = useSession();
  const { theme } = useTheme();
  const isNetflix = theme === 'netflix';
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [creatingSlug, setCreatingSlug] = useState('');
  const [movieQuery, setMovieQuery] = useState('');
  const [movieResults, setMovieResults] = useState([]);
  const [isSearchingMovies, setIsSearchingMovies] = useState(false);

  const activeMovieSlug = useMemo(() => {
    if (!pathname) return '';
    const match = pathname.match(/^\/(?:watch|movie)\/([^/?#]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  }, [pathname]);

  const normalizedCode = useMemo(() => extractRoomCode(codeInput), [codeInput]);

  useEffect(() => {
    const trimmed = movieQuery.trim();
    if (!open || trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearchingMovies(true);
      try {
        const res = await searchMovies(trimmed, 1, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setMovieResults(Array.isArray(res?.items) ? res.items.slice(0, 5) : []);
        }
      } catch {
        if (!controller.signal.aborted) setMovieResults([]);
      } finally {
        if (!controller.signal.aborted) setIsSearchingMovies(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [movieQuery, open]);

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

  const createRoom = useCallback(async ({ movieSlug, movieName, episodeSlug = '1', provider = 'auto', serverName = '' }) => {
    if (!movieSlug || isCreating) return;
    if (!session) {
      setOpen(false);
      toast('Vui lòng đăng nhập để tạo phòng xem chung.');
      router.push(authHref('/login', pathname || '/home'));
      return;
    }

    setIsCreating(true);
    setCreatingSlug(movieSlug);
    try {
      const res = await fetch('/api/watch-party', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movieSlug,
          movieName: movieName || movieSlug,
          episodeSlug,
          provider,
          serverName,
          currentTime: 0,
          isPlaying: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.roomCode) {
        toast.error(data.error || 'Không thể tạo phòng xem chung.');
        return false;
      }
      if (Array.isArray(data.newlyUnlocked) && data.newlyUnlocked.length > 0) {
        window.dispatchEvent(new CustomEvent('uyn:achievement-unlocked', { detail: data.newlyUnlocked }));
      }
      const invitePath = data.invitePath || `/watch-party/${data.roomCode}`;
      const copied = await copyInviteSilently(invitePath);
      setOpen(false);
      setMovieQuery('');
      setMovieResults([]);
      toast.success(
        copied
          ? `Đã tạo phòng ${data.roomCode} & copy link mời!`
          : `Đã tạo phòng ${data.roomCode}!`
      );
      router.push(invitePath);
      return true;
    } catch {
      toast.error('Lỗi kết nối, chưa tạo được phòng xem chung.');
      return false;
    } finally {
      setIsCreating(false);
      setCreatingSlug('');
    }
  }, [isCreating, session, router, pathname]);

  const handleCreateFromCurrentMovie = useCallback(async () => {
    if (!activeMovieSlug) throw new Error('Không tìm thấy phim');
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const episodeFromUrl = params?.get('ep') || params?.get('tap') || params?.get('episode') || '1';
    const providerFromUrl = params?.get('provider') || 'auto';
    const serverFromUrl = params?.get('serverName') || '';
    const pageTitle = typeof document !== 'undefined'
      ? document.title
        .replace(/\s*[-–·]\s*Uynflix$/i, '')
        .replace(/^Xem phim\s+/i, '')
        .replace(/\s*·\s*Tập\s+.*$/i, '')
        .trim()
      : '';
    const ok = await createRoom({
      movieSlug: activeMovieSlug,
      movieName: pageTitle || activeMovieSlug,
      episodeSlug: episodeFromUrl,
      provider: providerFromUrl === 'kkphim' ? 'kkphim' : 'auto',
      serverName: providerFromUrl === 'kkphim' ? serverFromUrl : '',
    });
    if (!ok) throw new Error('Create room failed');
  }, [activeMovieSlug, createRoom]);

  const handleOpenChange = useCallback((nextOpen) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setMovieQuery('');
      setMovieResults([]);
      setIsSearchingMovies(false);
    }
  }, []);

  const handleMovieQueryChange = useCallback((event) => {
    const value = event.target.value;
    setMovieQuery(value);
    if (value.trim().length < 2) {
      setMovieResults([]);
      setIsSearchingMovies(false);
    }
  }, []);

  return (
    <GlassDialog open={open} onOpenChange={handleOpenChange}>
      <GlassDialogTrigger
        size="lg"
        material={isNetflix ? 'clear' : 'tinted'}
        pull
        iconPosition="start"
        aria-label="Xem chung"
        icon={<Users strokeWidth={1.75} className="size-[18px]" />}
        className={`!h-10 !w-10 !px-0 lg:!w-auto lg:!px-4 md:!h-12 md:!w-12 xl:!px-5 justify-center !text-white ${isNetflix ? '' : '!rounded-full !bg-[#14161b] !border !border-white/15'}`}
      >
        <span className="hidden lg:inline">Xem chung</span>
      </GlassDialogTrigger>

      <GlassDialogContent className="text-[var(--theme-text)]">
        <GlassDialogTitle className="flex items-center gap-2">
          <Users className="size-5 text-white/90" aria-hidden="true" />
          <span>Xem chung (Watch Party)</span>
        </GlassDialogTitle>
        <GlassDialogDescription>
          Nhập mã phòng từ bạn bè hoặc tìm nhanh một bộ phim để mở phòng xem đồng bộ ngay.
        </GlassDialogDescription>

        {/* JOIN BY CODE */}
        <form onSubmit={handleJoinRoom} className="space-y-2.5 pt-1">
          <label htmlFor="header-watch-party-code" className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--theme-text-muted)]">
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
              className="min-h-[44px] flex-1 min-w-0 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.07] px-4 text-[16px] sm:text-sm font-mono uppercase tracking-[0.18em] text-[var(--theme-text)] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[var(--theme-text-muted)]/75 transition-[border-color,box-shadow] focus:border-[var(--theme-focus-ring)] focus:ring-2 focus:ring-[var(--theme-focus-ring)]/40 focus:outline-none"
            />
            <GlassButton
              type="submit"
              size="md"
              material="tinted"
              disabled={normalizedCode.length !== 6}
              className="min-h-[44px] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] hover:bg-[var(--theme-accent-hover)] shrink-0"
              icon={<ArrowRight className="size-4" />}
            >
              Vào
            </GlassButton>
          </div>
        </form>

        <div className="h-px bg-[var(--theme-border)]" aria-hidden="true" />

        {/* CREATE ROOM */}
        <div className="space-y-2.5">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--theme-text-muted)]">
            Tạo phòng mới
          </span>

          {activeMovieSlug && (
            <GlassActionButton
              size="md"
              material="tinted"
              disabled={isCreating}
              pendingLabel="Đang tạo phòng"
              successLabel="Đã tạo phòng"
              errorLabel="Thử tạo lại"
              resetAfter={1600}
              onAction={handleCreateFromCurrentMovie}
              className="w-full"
            >
              Tạo phòng cho phim đang mở
            </GlassActionButton>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-text-muted)]" aria-hidden="true" />
            <input
              type="text"
              value={movieQuery}
              onChange={handleMovieQueryChange}
              placeholder={activeMovieSlug ? 'Hoặc tìm phim khác để mở phòng…' : 'Tìm tên phim để tạo phòng ngay…'}
              aria-label="Tìm phim tạo phòng xem chung"
              className="min-h-[44px] w-full rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.06] pl-10 pr-9 text-[16px] sm:text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)]/75 transition-[border-color,box-shadow] focus:border-[var(--theme-focus-ring)] focus:ring-2 focus:ring-[var(--theme-focus-ring)]/40 focus:outline-none"
            />
            {isSearchingMovies && (
              <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 size-4 animate-spin text-[var(--theme-text-muted)]" aria-hidden="true" />
            )}
          </div>

          {movieResults.length > 0 && (
            <div className="max-h-52 overflow-y-auto overscroll-contain space-y-1.5 rounded-[var(--theme-radius-card)] border border-[var(--theme-border)] bg-black/35 p-1.5">
              {movieResults.map((item) => {
                const isItemCreating = isCreating && creatingSlug === item.slug;
                return (
                  <button
                    key={`${item.provider || 'auto'}-${item.slug}`}
                    type="button"
                    disabled={isCreating}
                    onClick={() => createRoom({
                      movieSlug: item.slug,
                      movieName: item.name || item.slug,
                      provider: 'auto',
                    })}
                    className="flex w-full items-center gap-3 rounded-[var(--theme-radius-btn)] px-2.5 py-2 text-left outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-focus-ring)] disabled:opacity-50 cursor-pointer"
                  >
                    {item.thumb_url || item.poster_url ? (
                      <Image
                        src={item.thumb_url || item.poster_url}
                        alt=""
                        width={32}
                        height={44}
                        unoptimized
                        className="h-11 w-8 rounded-lg object-cover shrink-0 bg-white/10"
                      />
                    ) : (
                      <div className="flex h-11 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0">
                        <Film className="size-4 text-[var(--theme-text-muted)]" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--theme-text)]">{item.name}</p>
                      <p className="truncate text-[11px] text-[var(--theme-text-muted)]">
                        {[item.year, item.episode_current].filter(Boolean).join(' · ') || 'Sẵn sàng xem chung'}
                      </p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-[var(--theme-radius-control)] bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-white">
                      {isItemCreating ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                      Tạo
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {movieQuery.trim().length >= 2 && !isSearchingMovies && movieResults.length === 0 && (
            <p className="px-1 text-xs text-[var(--theme-text-muted)]">Không tìm thấy phim phù hợp. Thử từ khóa ngắn hơn nhé.</p>
          )}
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
}

export default memo(WatchPartyMenu);
