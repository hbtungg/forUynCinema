'use client';

import { memo, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { formatEpisodeLabel } from '@/lib/formatEpisode';
import {
  ArrowLeft,
  Check,
  Crown,
  HelpCircle,
  Link2,
  ListVideo,
  Loader2,
  Lock,
  Maximize2,
  MessageSquareOff,
  MessageSquareText,
  MessagesSquare,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  Power,
  RefreshCw,
  Send,
  SkipForward,
  Timer,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import WatchPlayer from '@/components/watch/WatchPlayer';
import { StillWatchingOverlay, useStillWatchingGuard } from '@/components/watch/StillWatchingGuard';
import WatchTabs from '@/components/watch/WatchTabs';
import WatchMetadata from '@/components/watch/WatchMetadata';
import DanmakuOverlay, {
  DANMAKU_LANE_COUNT,
  DANMAKU_MOBILE_LANE_COUNT,
} from '@/components/watch-party/DanmakuOverlay';
import WatchPartyChat, { QUICK_REACTIONS } from '@/components/watch-party/WatchPartyChat';
import {
  ThemeButton as GlassButton,
  ThemeDialog as GlassDialog,
  ThemeDialogClose as GlassDialogClose,
  ThemeDialogContent as GlassDialogContent,
  ThemeDialogDescription as GlassDialogDescription,
  ThemeDialogFooter as GlassDialogFooter,
  ThemeDialogTitle as GlassDialogTitle,
  ThemeDropdownMenu as GlassDropdownMenu,
  ThemeDropdownMenuContent as GlassDropdownMenuContent,
  ThemeDropdownMenuItem as GlassDropdownMenuItem,
  ThemeDropdownMenuSeparator as GlassDropdownMenuSeparator,
  ThemeDropdownMenuTrigger as GlassDropdownMenuTrigger,
  toast,
} from '@/components/theme';
import { getMovieDetailWithHls, primeMovieDetailCache } from '@/lib/movies';
import { authHref } from '@/lib/authNavigation';
import { watchHref } from '@/lib/watchNavigation';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { combineAbortSignals } from '@/lib/abortSignal';

const POLL_INTERVAL_MS = 10000;
const POLL_IDLE_INTERVAL_MS = 15000;
const POLL_BURST_INTERVAL_MS = 2500;
const POLL_BURST_WINDOW_MS = 12000;
const AUTO_NEXT_STORAGE_KEY = 'uynflix:autoNextEpisode';
const AUTO_NEXT_CHANGE_EVENT = 'uyn:auto-next-change';
const AUTO_NEXT_COUNTDOWN_SECONDS = 5;

function subscribeAutoNext(callback) {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event) => {
    if (!event.key || event.key === AUTO_NEXT_STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(AUTO_NEXT_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(AUTO_NEXT_CHANGE_EVENT, callback);
  };
}

function getAutoNextSnapshot() {
  try {
    const saved = window.localStorage.getItem(AUTO_NEXT_STORAGE_KEY);
    return saved !== '0' && saved !== 'false';
  } catch {
    return true;
  }
}

function getAutoNextServerSnapshot() {
  return true;
}

const DANMAKU_PREFS_STORAGE_KEY = 'uyn_danmaku_prefs';
const DANMAKU_PREFS_CHANGE_EVENT = 'uyn:danmaku-prefs-change';
const DEFAULT_DANMAKU_PREFS = {
  color: '#ffffff',
  size: 'md',
  mode: 'pill',
  speed: 'normal',
  opacity: 0.95,
};
let cachedDanmakuPrefsRaw = null;
let cachedDanmakuPrefsValue = DEFAULT_DANMAKU_PREFS;

function subscribeDanmakuPrefs(callback) {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event) => {
    if (!event.key || event.key === DANMAKU_PREFS_STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(DANMAKU_PREFS_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(DANMAKU_PREFS_CHANGE_EVENT, callback);
  };
}

function getDanmakuPrefsSnapshot() {
  try {
    const raw = window.localStorage.getItem(DANMAKU_PREFS_STORAGE_KEY);
    if (raw === cachedDanmakuPrefsRaw) return cachedDanmakuPrefsValue;
    cachedDanmakuPrefsRaw = raw;
    if (!raw) {
      cachedDanmakuPrefsValue = DEFAULT_DANMAKU_PREFS;
      return cachedDanmakuPrefsValue;
    }
    const parsed = JSON.parse(raw);
    cachedDanmakuPrefsValue = parsed && typeof parsed === 'object'
      ? { ...DEFAULT_DANMAKU_PREFS, ...parsed }
      : DEFAULT_DANMAKU_PREFS;
    return cachedDanmakuPrefsValue;
  } catch {
    return DEFAULT_DANMAKU_PREFS;
  }
}

function getDanmakuPrefsServerSnapshot() {
  return DEFAULT_DANMAKU_PREFS;
}

const POLL_MAX_BACKOFF_MS = 20000;
const POLL_TIMEOUT_MS = 5000;
const HOST_HEARTBEAT_MS = 30000;
const HOST_PAUSE_DEBOUNCE_MS = 150;
const HOST_SEEK_DEBOUNCE_MS = 250;
const VIEWER_SYNC_OK_SEC = 0.35;
const VIEWER_HARD_SEEK_SEC = 2.2;
const MAX_CHAT_ITEMS = 120;
const MAX_ACTIVE_DANMAKU = 36;

const EmbedVirtualClock = memo(function EmbedVirtualClock({
  playback,
  hostIsPlaying,
  active,
  serverClockOffsetRef,
}) {
  const computeSec = useCallback(() => {
    const base = Number(playback?.currentTime) || 0;
    if (!hostIsPlaying) return Math.max(0, base);
    const estNow = Date.now() + (serverClockOffsetRef?.current || 0);
    const updatedMs = playback?.updatedAt ? new Date(playback.updatedAt).getTime() : estNow;
    return Math.max(0, base + Math.max(0, (estNow - updatedMs) / 1000));
  }, [playback?.currentTime, playback?.updatedAt, hostIsPlaying, serverClockOffsetRef]);

  const [displaySec, setDisplaySec] = useState(computeSec);

  useEffect(() => {
    setDisplaySec(computeSec());
    if (!active || !hostIsPlaying) return undefined;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setDisplaySec(computeSec());
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [active, hostIsPlaying, computeSec]);

  return <>{formatClockTime(displaySec)}</>;
});

const EmbedCountdownOverlay = memo(function EmbedCountdownOverlay({
  countdownAt,
  active,
  serverClockOffsetRef,
}) {
  const countdownAtMs = countdownAt ? new Date(countdownAt).getTime() : 0;
  const computeState = useCallback(() => {
    if (!countdownAtMs) return { displayNumber: 0, showFlash: false };
    const estNow = Date.now() + (serverClockOffsetRef?.current || 0);
    const remainingMs = countdownAtMs - estNow;
    return {
      displayNumber: remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0,
      showFlash: remainingMs <= 0 && remainingMs >= -1400,
    };
  }, [countdownAtMs, serverClockOffsetRef]);

  const [state, setState] = useState(computeState);

  useEffect(() => {
    const initial = computeState();
    setState(initial);
    if (!active || !countdownAtMs || (!initial.displayNumber && !initial.showFlash)) return undefined;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const next = computeState();
      setState(next);
      if (!next.displayNumber && !next.showFlash) {
        window.clearInterval(id);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [active, countdownAtMs, computeState]);

  if (!state.displayNumber && !state.showFlash) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4">
      <div className="rounded-3xl border border-white/25 bg-black/75 px-7 py-5 text-center backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.7)]">
        {state.displayNumber > 0 ? (
          <>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
              Chuẩn bị bấm Play cùng phòng
            </p>
            <p className="mt-1 text-5xl sm:text-6xl font-bold tabular-nums text-white">
              {state.displayNumber}
            </p>
          </>
        ) : (
          <div className="flex items-center gap-2.5 text-emerald-300">
            <Play className="size-6 fill-current" aria-hidden="true" />
            <span className="text-xl sm:text-2xl font-bold tracking-wide">BẤM PLAY NGAY!</span>
          </div>
        )}
      </div>
    </div>
  );
});

function chunkEpisodes(eps, size = 20) {
  const out = [];
  for (let i = 0; i < eps.length; i += size) out.push(eps.slice(i, i + size));
  return out;
}

function normalizeEpisodeMatchKey(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^(tập|ep)\s*/i, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function findEpisodeIndex(items = [], target = '') {
  const targetKey = normalizeEpisodeMatchKey(target);
  if (!targetKey) return -1;
  return items.findIndex((item) => {
    const keys = [item?.name, item?.title, item?.slug, item?.episode]
      .filter(Boolean)
      .map(normalizeEpisodeMatchKey);
    return keys.includes(targetKey);
  });
}

function mapMovieServers(rawMovie) {
  const rawEps = rawMovie?.episodes || [];
  return rawEps.map((srv) => ({
    server_name: srv.server_name || 'Thuyết Minh',
    items: srv.server_data || srv.items || [],
  }));
}

function movieHasM3u8(rawMovie) {
  const rawEps = rawMovie?.episodes || [];
  return rawEps.some((srv) => {
    const items = srv?.server_data || srv?.items || [];
    return items.some((ep) => Boolean(ep?.m3u8 || ep?.link_m3u8));
  });
}

function formatClockTime(totalSec = 0) {
  const safe = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

function parseClockTime(raw = '') {
  const parts = String(raw).trim().split(':').map((p) => Number(p));
  if (!parts.length || parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 1) return Math.min(86400, parts[0]);
  if (parts.length === 2) return Math.min(86400, parts[0] * 60 + parts[1]);
  if (parts.length === 3) return Math.min(86400, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  return null;
}

function epHasM3u8(ep) {
  return Boolean(ep?.m3u8 || ep?.link_m3u8);
}

function resolveEpisodeSelection(mappedServers, targetEpisode, targetServerName) {
  if (!mappedServers.length) return { serverIndex: 0, episodeIndex: 0 };

  const preferredServer = targetServerName
    ? mappedServers.findIndex((s) => s.server_name === targetServerName)
    : -1;

  if (preferredServer !== -1) {
    const epIdx = findEpisodeIndex(mappedServers[preferredServer].items, targetEpisode);
    if (epIdx !== -1 && epHasM3u8(mappedServers[preferredServer].items[epIdx])) {
      return { serverIndex: preferredServer, episodeIndex: epIdx };
    }
  }

  // Prefer a matching episode that has a direct HLS (m3u8) stream for Watch Party sync
  for (let i = 0; i < mappedServers.length; i += 1) {
    const epIdx = findEpisodeIndex(mappedServers[i].items, targetEpisode);
    if (epIdx !== -1 && epHasM3u8(mappedServers[i].items[epIdx])) {
      return { serverIndex: i, episodeIndex: epIdx };
    }
  }

  if (preferredServer !== -1) {
    const epIdx = findEpisodeIndex(mappedServers[preferredServer].items, targetEpisode);
    if (epIdx !== -1) return { serverIndex: preferredServer, episodeIndex: epIdx };
  }

  for (let i = 0; i < mappedServers.length; i += 1) {
    const epIdx = findEpisodeIndex(mappedServers[i].items, targetEpisode);
    if (epIdx !== -1) return { serverIndex: i, episodeIndex: epIdx };
  }

  const firstHlsServer = mappedServers.findIndex((s) => s.items.some(epHasM3u8));
  return {
    serverIndex: firstHlsServer !== -1 ? firstHlsServer : (preferredServer !== -1 ? preferredServer : 0),
    episodeIndex: 0,
  };
}

function WatchPartySkeleton() {
  return (
    <div className="w-full min-h-[75dvh] max-w-[1720px] mx-auto pt-2 pb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="h-11 w-28 rounded-full bg-white/[0.06] border border-white/10 animate-pulse" />
          <div className="h-9 w-32 rounded-full bg-white/[0.05] border border-white/10 animate-pulse" />
        </div>
        <div className="hidden md:flex items-center gap-2">
          <div className="h-11 w-28 rounded-full bg-white/[0.05] border border-white/10 animate-pulse" />
          <div className="h-11 w-28 rounded-full bg-white/[0.05] border border-white/10 animate-pulse" />
          <div className="h-11 w-32 rounded-full bg-white/[0.05] border border-white/10 animate-pulse" />
        </div>
      </div>
      <div className="wp-main-grid" data-chat-open="true">
        <div className="space-y-4">
          <div className="w-full aspect-video rounded-xl bg-white/[0.05] border border-white/10 animate-pulse" />
          <div className="h-14 rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse" />
        </div>
        <div className="wp-chat-panel rounded-2xl bg-white/[0.04] border border-white/10 animate-pulse" />
      </div>
    </div>
  );
}

const QuickDanmakuForm = memo(function QuickDanmakuForm({
  onSend,
  isSending,
  sendError,
  onClearError,
  placeholder,
  ariaLabel,
  formClassName,
  inputClassName,
  variant = 'plain',
}) {
  const [text, setText] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const toSend = text;
    if (!toSend.trim() || isSending) return;
    setText('');
    const ok = await onSend?.(toSend);
    if (!ok) {
      setText((prev) => (prev ? prev : toSend));
    }
  };

  return (
    <form onSubmit={handleSubmit} className={formClassName}>
      <input
        type="text"
        value={text}
        maxLength={200}
        onChange={(event) => {
          if (sendError) onClearError?.();
          setText(event.target.value);
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={inputClassName}
      />
      {variant === 'glass' ? (
        <GlassButton
          type="submit"
          size="sm"
          material="tinted"
          disabled={isSending || text.trim().length === 0}
          className="min-h-[44px] bg-white text-black shrink-0"
          icon={<Send className="size-3.5" />}
        >
          Gửi
        </GlassButton>
      ) : (
        <button
          type="submit"
          disabled={isSending || text.trim().length === 0}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-semibold text-black disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Send className="size-3.5" aria-hidden="true" />
          Gửi
        </button>
      )}
    </form>
  );
});

export default function WatchPartyClient({ roomCode, initialRoomMeta = null, initialMovieDetail = null }) {
  const { data: session, status: sessionStatus } = useSession();
  const isMobile = useMediaQuery('(max-width: 767px)') === true;

  const [roomStatus, setRoomStatus] = useState(() => (initialRoomMeta ? 'active' : 'closed'));
  const [room, setRoom] = useState(() => (initialRoomMeta ? {
    ...initialRoomMeta,
    isHost: Boolean(initialRoomMeta.isHost),
    playback: initialRoomMeta.playback || { isPlaying: false, currentTime: 0, seq: 0, updatedAt: new Date().toISOString() },
  } : null));
  const [syncDriftSec, setSyncDriftSec] = useState(null);

  const [movie, setMovie] = useState(() => initialMovieDetail?.movie || null);
  const [servers, setServers] = useState(() => (initialMovieDetail?.movie ? mapMovieServers(initialMovieDetail.movie) : []));
  const [selectedProvider, setSelectedProvider] = useState(() => (
    ['nguonc', 'kkphim'].includes(initialRoomMeta?.provider) ? initialRoomMeta.provider : 'auto'
  ));
  const [isLoadingMovie, setIsLoadingMovie] = useState(() => Boolean(initialRoomMeta && !initialMovieDetail?.movie));

  const initialSelection = useMemo(
    () => resolveEpisodeSelection(
      initialMovieDetail?.movie ? mapMovieServers(initialMovieDetail.movie) : [],
      initialRoomMeta?.episodeSlug || '',
      initialRoomMeta?.serverName || ''
    ),
    [initialMovieDetail, initialRoomMeta]
  );

  const [selectedServer, setSelectedServer] = useState(initialSelection.serverIndex);
  const [selectedEpisode, setSelectedEpisode] = useState(initialSelection.episodeIndex);
  const [activeChunk, setActiveChunk] = useState(() => Math.floor(initialSelection.episodeIndex / 20));
  const [hostSwitchResume, setHostSwitchResume] = useState(null);
  const pendingHostSwitchResumeRef = useRef(null);
  const hostPendingProviderPatchRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [danmakuItems, setDanmakuItems] = useState([]);
  const [danmakuEnabled, setDanmakuEnabled] = useState(true);
  const danmakuPrefs = useSyncExternalStore(
    subscribeDanmakuPrefs,
    getDanmakuPrefsSnapshot,
    getDanmakuPrefsServerSnapshot
  );

  const handleDanmakuPrefsChange = useCallback((nextPrefs) => {
    const merged = nextPrefs && typeof nextPrefs === 'object'
      ? { ...DEFAULT_DANMAKU_PREFS, ...nextPrefs }
      : DEFAULT_DANMAKU_PREFS;
    try {
      const serialized = JSON.stringify(merged);
      cachedDanmakuPrefsRaw = serialized;
      cachedDanmakuPrefsValue = merged;
      window.localStorage.setItem(DANMAKU_PREFS_STORAGE_KEY, serialized);
    } catch {
      cachedDanmakuPrefsValue = merged;
    }
    window.dispatchEvent(new Event(DANMAKU_PREFS_CHANGE_EVENT));
  }, []);
  const [chatOpen, setChatOpen] = useState(true);
  const [fsChatOpen, setFsChatOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isClosingRoom, setIsClosingRoom] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [playerMode, setPlayerMode] = useState('hls');
  const [needsUnmuteSync, setNeedsUnmuteSync] = useState(false);
  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [embedClockInput, setEmbedClockInput] = useState('');

  const playerFrameRef = useRef(null);
  const episodesSectionRef = useRef(null);
  const videoElRef = useRef(null);
  const videoCleanupRef = useRef(null);
  const seenMessageIdsRef = useRef(new Set());
  const lastMessageAtRef = useRef(null);
  const initializedMessagesRef = useRef(false);
  const laneFreeAtRef = useRef(Array.from({ length: DANMAKU_LANE_COUNT }, () => 0));
  const patchTimerRef = useRef(null);
  const pendingPatchRef = useRef(null);
  const latestRemotePlaybackRef = useRef(null);
  const hasInitialSyncedRef = useRef(false);
  const isApplyingRemoteSyncRef = useRef(false);
  const chatOpenRef = useRef(chatOpen);
  const viewerControlToastAtRef = useRef(0);
  const remoteSyncUnlockTimerRef = useRef(null);
  const isHostRef = useRef(Boolean(initialRoomMeta?.isHost));
  const hostSeqRef = useRef(Number(initialRoomMeta?.playback?.seq) || 1);
  const hostPatchControllerRef = useRef(null);
  const serverClockOffsetRef = useRef(0);
  const loadedRoomSlugRef = useRef(initialMovieDetail?.movie ? (initialRoomMeta?.movieSlug || '') : '');
  const syncedHostProviderRef = useRef('');
  const danmakuEnabledRef = useRef(danmakuEnabled);
  const roomPlaybackRef = useRef(room?.playback || null);
  const pollIdleRef = useRef(false);
  const pollBurstUntilRef = useRef(0);
  const pendingOptimisticRef = useRef([]);
  const myChatMetaRef = useRef({
    userTitleId: null,
    userFrameId: null,
    userNameColorId: null,
    userAvatarUrl: null,
    isAdmin: false,
  });
  const [mountTimeMs] = useState(() => Date.now());
  const wpHistoryRef = useRef({ lastSig: '', lastPos: null, accSec: 0 });

  useEffect(() => {
    roomPlaybackRef.current = room?.playback || null;
  }, [room?.playback]);

  useEffect(() => {
    danmakuEnabledRef.current = danmakuEnabled;
  }, [danmakuEnabled]);

  const isAsideChatLayout = useMediaQuery(
    '(min-width: 768px) and (max-width: 1023px) and (orientation: landscape), (min-width: 1024px)'
  );
  const handleClearSendError = useCallback(() => setSendError(''), []);

  const currentUserId = session?.user?.id || session?.user?.email || '';
  const isHost = Boolean(room?.isHost);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);
  const currentEpisodes = useMemo(() => servers[selectedServer]?.items || [], [servers, selectedServer]);
  const episodeChunks = useMemo(() => chunkEpisodes(currentEpisodes, 20), [currentEpisodes]);
  const currentEp = useMemo(() => currentEpisodes[selectedEpisode] || null, [currentEpisodes, selectedEpisode]);
  const nextEpisode = useMemo(() => currentEpisodes[selectedEpisode + 1] || null, [currentEpisodes, selectedEpisode]);
  const autoNext = useSyncExternalStore(subscribeAutoNext, getAutoNextSnapshot, getAutoNextServerSnapshot);
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false);
  const [nextCountdownState, setNextCountdownState] = useState(null);
  const currentEpKey = `${roomCode}|${selectedServer}|${selectedEpisode}`;
  const nextCountdown =
    isHost && roomStatus === 'active' && autoNext && nextEpisode && nextCountdownState?.key === currentEpKey
      ? nextCountdownState.seconds
      : null;
  const epName = currentEp?.name || room?.episodeSlug || '';
  const accountEmail = session?.user?.email || '';
  const loginHref = useMemo(() => authHref('/login', `/watch-party/${encodeURIComponent(roomCode)}`), [roomCode]);

  const pausePartyForAfk = useCallback(() => {
    if (isHostRef.current) {
      videoElRef.current?.pause?.();
    }
  }, []);

  const {
    promptState: afkPromptState,
    isPromptOpen: isAfkPromptOpen,
    resetActivity: resetAfkActivity,
    shouldPauseAccrual,
    recordActivePlayback,
    checkBeforeAutoNext,
    noteAutoAdvance,
    confirmStillWatching,
    dismissPrompt: dismissAfkPrompt,
  } = useStillWatchingGuard({
    enabled: roomStatus === 'active',
    onPausePlayback: pausePartyForAfk,
  });

  // Persist watch history & accumulate XP/achievements for all logged-in users in the room
  useEffect(() => {
    if (!accountEmail || roomStatus !== 'active' || !movie || !currentEp) return undefined;

    const movieSlug = movie.slug || room?.movieSlug || '';
    if (!movieSlug) return undefined;

    const serverName = servers[selectedServer]?.server_name || room?.serverName || '';
    const epNameValue = currentEp.name || room?.episodeSlug || '1';
    wpHistoryRef.current = { lastSig: '', lastPos: null, lastWallMs: null, accSec: 0 };

    let saveInFlight = false;

    const getPlaybackSnapshot = () => {
      const video = videoElRef.current;
      if (playerMode === 'hls' && video && Number.isFinite(video.currentTime)) {
        const positionSeconds = Math.max(0, Math.floor(video.currentTime));
        const durationSeconds = Number.isFinite(video.duration) && video.duration > 0
          ? Math.floor(video.duration)
          : undefined;
        return { positionSeconds, durationSeconds };
      }
      const remote = roomPlaybackRef.current;
      if (remote && Number.isFinite(Number(remote.currentTime))) {
        return {
          positionSeconds: Math.max(0, Math.floor(Number(remote.currentTime))),
          durationSeconds: undefined,
        };
      }
      return { positionSeconds: 0, durationSeconds: undefined };
    };

    const sampleProgress = () => {
      if (document.visibilityState !== 'visible') return;
      const track = wpHistoryRef.current;
      const nowMs = Date.now();
      const pauseAccrual = shouldPauseAccrual();
      if (playerMode === 'hls') {
        const video = videoElRef.current;
        if (video && !video.paused && !video.ended && Number.isFinite(video.currentTime)) {
          const pos = video.currentTime;
          if (!pauseAccrual && track.lastPos !== null && track.lastWallMs !== null) {
            const diff = pos - track.lastPos;
            const wallElapsedSec = Math.max(0, (nowMs - track.lastWallMs) / 1000);
            if (diff > 0 && diff <= 5 && wallElapsedSec > 0) {
              const credited = Math.min(diff, wallElapsedSec * 1.15);
              track.accSec += credited;
              recordActivePlayback(credited);
            }
          }
          track.lastPos = pos;
          track.lastWallMs = nowMs;
        } else if (video && Number.isFinite(video.currentTime)) {
          track.lastPos = video.currentTime;
          track.lastWallMs = nowMs;
        }
      } else if (roomPlaybackRef.current?.isPlaying) {
        if (!pauseAccrual) {
          const wallElapsedSec = track.lastWallMs !== null ? Math.max(0, (nowMs - track.lastWallMs) / 1000) : 1;
          const credited = Math.min(1, wallElapsedSec);
          track.accSec += credited;
          recordActivePlayback(credited);
        }
        track.lastWallMs = nowMs;
      } else {
        track.lastWallMs = nowMs;
      }
    };

    const persistProgress = (useKeepalive = false, { isPageUnload = false } = {}) => {
      if (!useKeepalive && saveInFlight) return;
      const track = wpHistoryRef.current;
      const snap = getPlaybackSnapshot();
      const deltaSeconds = Math.floor(track.accSec);
      const signature = `${movieSlug}|${epNameValue}|${selectedServer}|${snap.positionSeconds}`;

      if (signature === track.lastSig && deltaSeconds <= 0) return;
      const prevSig = track.lastSig;
      if (useKeepalive) {
        track.lastSig = signature;
      }
      if (deltaSeconds > 0) {
        track.accSec = Math.max(0, track.accSec - deltaSeconds);
      }

      const item = {
        slug: movieSlug,
        provider: movie.provider || 'nguonc',
        providerSlug: movie.providerSlug || movieSlug,
        canonicalKey: movie.canonicalKey || `${movie.origin_name || movie.name || movieSlug}-${movie.year || ''}`,
        name: movie.name || room?.movieName || movieSlug,
        origin_name: movie.origin_name || movie.original_name || '',
        year: movie.year || '',
        thumb_url: movie.thumb_url || movie.poster_url || '',
        poster_url: movie.poster_url || movie.thumb_url || '',
        time: new Date().toLocaleDateString('vi-VN'),
        episode: epNameValue,
        episodeIndex: selectedEpisode,
        serverIndex: selectedServer,
        serverName,
        positionSeconds: snap.positionSeconds,
        ...(snap.durationSeconds !== undefined ? { durationSeconds: snap.durationSeconds } : {}),
      };

      saveInFlight = true;
      const controller = useKeepalive ? null : new AbortController();
      const timeoutId = controller ? window.setTimeout(() => controller.abort(), 8000) : null;

      fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movie: item, watchedDeltaSeconds: deltaSeconds }),
        keepalive: useKeepalive,
        ...(controller ? { signal: controller.signal } : {}),
      })
        .then(async (res) => {
          if (res.ok) {
            track.lastSig = signature;
            window.dispatchEvent(new Event('historyUpdated'));
            if (!useKeepalive) {
              try {
                const payload = await res.json();
                const unlocked = payload?.gamification?.newlyUnlocked;
                if (Array.isArray(unlocked) && unlocked.length > 0) {
                  window.dispatchEvent(new CustomEvent('uyn:achievement-unlocked', { detail: unlocked }));
                }
              } catch {}
            }
          } else if (!isPageUnload) {
            track.lastSig = prevSig;
            if (deltaSeconds > 0) track.accSec += deltaSeconds;
          }
        })
        .catch(() => {
          if (!isPageUnload) {
            track.lastSig = prevSig;
            if (deltaSeconds > 0) track.accSec += deltaSeconds;
          }
        })
        .finally(() => {
          if (timeoutId) window.clearTimeout(timeoutId);
          saveInFlight = false;
        });
    };

    const flushProgress = (isPageUnload = false) => {
      const snap = getPlaybackSnapshot();
      if (snap.positionSeconds > 0 || wpHistoryRef.current.accSec >= 5 || wpHistoryRef.current.lastSig !== '') {
        persistProgress(true, { isPageUnload });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushProgress(false);
    };

    const handlePageHide = () => {
      flushProgress(true);
    };

    const sampleTimer = window.setInterval(sampleProgress, 1000);
    const saveTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') persistProgress(false, { isPageUnload: false });
    }, 180000);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.clearInterval(sampleTimer);
      window.clearInterval(saveTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      flushProgress(false);
    };
  }, [accountEmail, roomStatus, movie, currentEp, servers, selectedServer, selectedEpisode, playerMode, room?.movieSlug, room?.movieName, room?.serverName, room?.episodeSlug, shouldPauseAccrual, recordActivePlayback]);

  const enqueueDanmaku = useCallback((incomingMessages) => {
    if (!danmakuEnabledRef.current || !incomingMessages.length) return;
    const now = Date.now();
    const activeLaneCount = isMobile ? DANMAKU_MOBILE_LANE_COUNT : DANMAKU_LANE_COUNT;
    const additions = incomingMessages.map((msg) => {
      const lanes = laneFreeAtRef.current;
      let chosenLane = 0;
      let earliestTime = Infinity;
      for (let i = 0; i < activeLaneCount; i += 1) {
        if (lanes[i] <= now) {
          chosenLane = i;
          earliestTime = lanes[i];
          break;
        }
        if (lanes[i] < earliestTime) {
          earliestTime = lanes[i];
          chosenLane = i;
        }
      }
      const baseSpeed = isMobile ? 7.4 : 8.4;
      const durationSec = Math.max(7.2, Math.min(12, baseSpeed + msg.content.length * 0.035));
      lanes[chosenLane] = now + Math.max(2200, Math.min(4800, 1800 + msg.content.length * 38));

      return {
        ...msg,
        lane: chosenLane,
        durationSec: Number(durationSec.toFixed(2)),
        renderKey: `${msg.id}-${now}-${Math.random().toString(36).slice(2, 7)}`,
      };
    });

    setDanmakuItems((prev) => [...prev, ...additions].slice(-MAX_ACTIVE_DANMAKU));
  }, [isMobile]);

  useEffect(() => {
    const handleFsChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      setIsFullscreen(Boolean(fsEl && playerFrameRef.current && fsEl === playerFrameRef.current));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const frame = playerFrameRef.current;
    if (!frame) return;
    try {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else if (frame.requestFullscreen) {
        await frame.requestFullscreen();
      } else if (frame.webkitRequestFullscreen) {
        frame.webkitRequestFullscreen();
      }
    } catch {
      toast.error('Trình duyệt không hỗ trợ phóng to toàn màn hình cho khung này.');
    }
  }, []);

  const handleDanmakuComplete = useCallback((renderKey) => {
    setDanmakuItems((prev) => prev.filter((item) => item.renderKey !== renderKey));
  }, []);

  // Load movie details if SSR did not have it or host switches provider
  useEffect(() => {
    const slug = room?.movieSlug;
    if (!slug) return;
    const alreadyLoadedForRoom = Boolean(movie && (movie.slug === slug || loadedRoomSlugRef.current === slug));
    if (alreadyLoadedForRoom && (selectedProvider === 'auto' || selectedProvider === movie.provider)) {
      return;
    }

    let active = true;
    const loadMovie = async () => {
      setIsLoadingMovie(true);
      try {
        // Always prefer KKPhim HLS (with title-search fallback if NguonC slug differs) unless user explicitly forced nguonc.
        const preferred = selectedProvider === 'auto' ? null : selectedProvider;
        const detail = await getMovieDetailWithHls(slug, room?.movieName || '', preferred);
        if (!active) return;
        if (!detail?.movie) {
          if (hostPendingProviderPatchRef.current) {
            hostPendingProviderPatchRef.current = null;
            pendingHostSwitchResumeRef.current = null;
            setHostSwitchResume(null);
            toast.error('Không thể tải phim từ nguồn đã chọn, vẫn giữ nguồn hiện tại.');
          }
          return;
        }
        loadedRoomSlugRef.current = slug;
        primeMovieDetailCache(slug, detail);
        const mapped = mapMovieServers(detail.movie);
        const targetEpSlug = room?.episodeSlug || '';
        const resolved = resolveEpisodeSelection(mapped, targetEpSlug, room?.serverName || '');

        if (isHostRef.current && hostPendingProviderPatchRef.current) {
          const resolvedItems = mapped[resolved.serverIndex]?.items || [];
          const matchedTargetEp = targetEpSlug ? findEpisodeIndex(resolvedItems, targetEpSlug) !== -1 : true;
          if (!matchedTargetEp) {
            pendingHostSwitchResumeRef.current = null;
            setHostSwitchResume(null);
            setShouldAutoPlay(false);
            hostPendingProviderPatchRef.current.episodeMissing = true;
            const missingLabel = formatEpisodeLabel(targetEpSlug);
            const fallbackLabel = formatEpisodeLabel(resolvedItems[resolved.episodeIndex]?.name || '1');
            toast(`Nguồn mới chưa có ${missingLabel}, đã chuyển về ${fallbackLabel}.`);
          }
          hostPendingProviderPatchRef.current.ready = true;
        }

        setMovie(detail.movie);
        setServers(mapped);
        setSelectedServer(resolved.serverIndex);
        setSelectedEpisode(resolved.episodeIndex);
        setActiveChunk(Math.floor(resolved.episodeIndex / 20));
      } catch (err) {
        console.error('[watch-party] Movie load error:', err);
        if (active && hostPendingProviderPatchRef.current) {
          hostPendingProviderPatchRef.current = null;
          pendingHostSwitchResumeRef.current = null;
          setHostSwitchResume(null);
          toast.error('Lỗi kết nối khi đổi nguồn phim.');
        }
      } finally {
        if (active) setIsLoadingMovie(false);
      }
    };

    loadMovie();
    return () => { active = false; };
  }, [room?.movieSlug, room?.movieName, room?.episodeSlug, room?.serverName, selectedProvider, movie]);

  // Apply remote playback state to viewer's <video> element with RTT compensation,
  // smooth playbackRate micro-sync (0.35s–2.2s), and hard-seek fallback (>2.2s)
  const syncViewerVideo = useCallback(async (playback, serverTimeIso, options = {}) => {
    if (!playback || isHostRef.current) return;
    const { force = false, unmute = false, rttMs = 0 } = options;

    const serverMs = serverTimeIso ? new Date(serverTimeIso).getTime() : Date.now();
    const updatedMs = playback.updatedAt ? new Date(playback.updatedAt).getTime() : serverMs;
    const oneWayLatencySec = playback.isPlaying ? Math.min(1.5, Math.max(0, rttMs / 2000)) : 0;
    const elapsedSec = playback.isPlaying ? Math.max(0, (serverMs - updatedMs) / 1000) + oneWayLatencySec : 0;
    const targetTime = Math.max(0, (Number(playback.currentTime) || 0) + elapsedSec);

    latestRemotePlaybackRef.current = {
      isPlaying: Boolean(playback.isPlaying),
      targetTime,
      updatedAt: playback.updatedAt || serverTimeIso || new Date().toISOString(),
      syncedAt: Date.now(),
    };

    const video = videoElRef.current;
    if (!video || video.readyState < 1) return;

    if (remoteSyncUnlockTimerRef.current) {
      clearTimeout(remoteSyncUnlockTimerRef.current);
      remoteSyncUnlockTimerRef.current = null;
    }
    isApplyingRemoteSyncRef.current = true;
    let didSeek = false;

    const unlockRemoteSync = () => {
      if (remoteSyncUnlockTimerRef.current) {
        clearTimeout(remoteSyncUnlockTimerRef.current);
        remoteSyncUnlockTimerRef.current = null;
      }
      isApplyingRemoteSyncRef.current = false;
    };

    try {
      const signedDrift = targetTime - video.currentTime; // > 0: viewer is behind host
      const absDrift = Math.abs(signedDrift);
      setSyncDriftSec(Number(absDrift.toFixed(1)));

      const needsHardSeek = force
        || (!hasInitialSyncedRef.current && absDrift > 0.5)
        || (!playback.isPlaying && absDrift > 0.5)
        || absDrift > VIEWER_HARD_SEEK_SEC;

      if (needsHardSeek && Number.isFinite(targetTime)) {
        if (!video.seeking) {
          const clampedTime = Number.isFinite(video.duration) && video.duration > 1
            ? Math.min(targetTime, Math.max(0, video.duration - 0.5))
            : targetTime;
          if (video.playbackRate !== 1) video.playbackRate = 1;
          didSeek = true;
          video.addEventListener('seeked', unlockRemoteSync, { once: true });
          video.currentTime = clampedTime;
          hasInitialSyncedRef.current = true;
          setSyncDriftSec(0);
        }
      } else {
        hasInitialSyncedRef.current = true;
        if (playback.isPlaying && !video.paused) {
          if (absDrift <= VIEWER_SYNC_OK_SEC) {
            if (video.playbackRate !== 1) video.playbackRate = 1;
          } else {
            const desiredRate = signedDrift > 0 ? 1.06 : 0.94;
            if (video.playbackRate !== desiredRate) video.playbackRate = desiredRate;
          }
        } else if (video.playbackRate !== 1) {
          video.playbackRate = 1;
        }
      }

      if (unmute) {
        video.muted = false;
      }

      if (playback.isPlaying) {
        if (video.paused || unmute) {
          try {
            await video.play();
            setNeedsUnmuteSync(video.muted);
          } catch {
            // Browser blocked unmuted autoplay (NotAllowedError) -> fallback to muted autoplay + floating unmute CTA
            try {
              video.muted = true;
              await video.play();
              setNeedsUnmuteSync(true);
            } catch {
              setNeedsUnmuteSync(true);
            }
          }
        } else if (!video.muted) {
          setNeedsUnmuteSync(false);
        }
      } else if (!video.paused) {
        video.pause();
        if (video.playbackRate !== 1) video.playbackRate = 1;
        setNeedsUnmuteSync(false);
      }
    } finally {
      remoteSyncUnlockTimerRef.current = window.setTimeout(unlockRemoteSync, didSeek ? 1500 : 250);
    }
  }, []);

  const handleVideoElement = useCallback((el) => {
    if (videoCleanupRef.current) {
      videoCleanupRef.current();
      videoCleanupRef.current = null;
    }

    videoElRef.current = el;
    hasInitialSyncedRef.current = false;
    if (!el) return;

    const applyLatestRemote = () => {
      if (isHostRef.current || !latestRemotePlaybackRef.current) return;
      const { isPlaying, targetTime, syncedAt } = latestRemotePlaybackRef.current;
      const extraElapsed = isPlaying ? Math.max(0, (Date.now() - syncedAt) / 1000) : 0;
      const nowIso = new Date().toISOString();
      syncViewerVideo(
        { isPlaying, currentTime: targetTime + extraElapsed, updatedAt: nowIso },
        nowIso,
        { force: true }
      );
    };

    const handleCanPlay = () => {
      if (!hasInitialSyncedRef.current) applyLatestRemote();
    };

    el.addEventListener('loadedmetadata', applyLatestRemote);
    el.addEventListener('canplay', handleCanPlay);
    videoCleanupRef.current = () => {
      el.removeEventListener('loadedmetadata', applyLatestRemote);
      el.removeEventListener('canplay', handleCanPlay);
    };

    if (el.readyState >= 1) {
      applyLatestRemote();
    }
  }, [syncViewerVideo]);

  useEffect(() => {
    return () => {
      if (videoCleanupRef.current) videoCleanupRef.current();
      if (remoteSyncUnlockTimerRef.current) clearTimeout(remoteSyncUnlockTimerRef.current);
      if (hostPatchControllerRef.current) hostPatchControllerRef.current.abort();
    };
  }, []);

  const hostPatchInFlightRef = useRef(false);

  // Host PATCH helper (cancels stale in-flight PATCHes and stamps monotonic seq)
  const sendHostPatch = useCallback(async (payload, { isHeartbeat = false } = {}) => {
    if (!roomCode) return;
    if (isHeartbeat && (hostPatchInFlightRef.current || pendingPatchRef.current || patchTimerRef.current)) return;

    if (!isHeartbeat && hostPatchControllerRef.current) {
      hostPatchControllerRef.current.abort();
      hostPatchControllerRef.current = null;
    }

    const requestBody = isHeartbeat
      ? { currentTime: payload?.currentTime, isHeartbeat: true }
      : (() => {
          const nextSeq = hostSeqRef.current + 1;
          hostSeqRef.current = nextSeq;
          return { ...payload, seq: nextSeq };
        })();
    hostPatchInFlightRef.current = true;
    const controller = new AbortController();
    hostPatchControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), POLL_TIMEOUT_MS);
    try {
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
      if (res.status === 404) {
        setRoomStatus('closed');
      } else if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.serverTime) {
          serverClockOffsetRef.current = new Date(data.serverTime).getTime() - Date.now();
        }
        if (data?.playback) {
          setRoom((prev) => (prev ? { ...prev, playback: data.playback } : prev));
        }
      }
    } catch {
      // Next heartbeat or action will re-sync
    } finally {
      clearTimeout(timeoutId);
      if (hostPatchControllerRef.current === controller) {
        hostPatchControllerRef.current = null;
        hostPatchInFlightRef.current = false;
      }
    }
  }, [roomCode]);

  const scheduleHostPatch = useCallback((payload, immediate = false, delayMs = HOST_SEEK_DEBOUNCE_MS) => {
    pollBurstUntilRef.current = Date.now() + POLL_BURST_WINDOW_MS;
    pendingPatchRef.current = { ...(pendingPatchRef.current || {}), ...payload };
    if (patchTimerRef.current) {
      clearTimeout(patchTimerRef.current);
      patchTimerRef.current = null;
    }

    if (immediate) {
      const next = pendingPatchRef.current;
      pendingPatchRef.current = null;
      sendHostPatch(next);
      return;
    }

    patchTimerRef.current = setTimeout(() => {
      const next = pendingPatchRef.current;
      pendingPatchRef.current = null;
      patchTimerRef.current = null;
      if (next) sendHostPatch(next);
    }, delayMs);
  }, [sendHostPatch]);

  useEffect(() => {
    return () => {
      if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
    };
  }, []);

  const handlePlayStateChange = useCallback(({ isPlaying, currentTime, reason }) => {
    if (isApplyingRemoteSyncRef.current || roomStatus !== 'active') return;
    if (!isHostRef.current) {
      if (reason === 'seek' || reason === 'pause') {
        const now = Date.now();
        if (now - viewerControlToastAtRef.current > 10000) {
          viewerControlToastAtRef.current = now;
          toast('Chủ phòng đang điều khiển phát phim — video sẽ tự đồng bộ lại.');
        }
      }
      return;
    }
    const safeTime = Number.isFinite(currentTime) ? currentTime : (videoElRef.current?.currentTime || 0);
    if (reason === 'play' || reason === 'seek') {
      setNextCountdownState(null);
    }
    if (reason === 'play') {
      scheduleHostPatch({ isPlaying: true, currentTime: safeTime }, true);
    } else if (reason === 'pause') {
      // Brief debounce so scrubbing (pause -> seeked -> play) doesn't falsely pause viewers
      scheduleHostPatch({ isPlaying: false, currentTime: safeTime }, false, HOST_PAUSE_DEBOUNCE_MS);
    } else {
      scheduleHostPatch({ isPlaying: Boolean(isPlaying), currentTime: safeTime }, false, HOST_SEEK_DEBOUNCE_MS);
    }
  }, [roomStatus, scheduleHostPatch]);

  // Host heartbeat every 30s while playing and tab is visible (halted when tab is hidden)
  useEffect(() => {
    if (!isHost || roomStatus !== 'active' || sessionStatus !== 'authenticated') return;

    let cancelled = false;
    let timerId = null;

    const clearTimer = () => {
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const scheduleNext = () => {
      if (cancelled || document.hidden) return;
      clearTimer();
      timerId = setTimeout(async () => {
        timerId = null;
        if (cancelled || document.hidden) return;
        const video = videoElRef.current;
        if (video && !video.paused && Number.isFinite(video.currentTime)) {
          await sendHostPatch(
            {
              isPlaying: true,
              currentTime: video.currentTime,
            },
            { isHeartbeat: true }
          );
        }
        scheduleNext();
      }, HOST_HEARTBEAT_MS);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        clearTimer();
      } else {
        scheduleNext();
      }
    };

    if (!document.hidden) {
      scheduleNext();
    }
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      clearTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isHost, roomStatus, sessionStatus, sendHostPatch]);

  // Smart Polling (recursive setTimeout with timeout + exponential backoff) for room state + incremental chat/danmaku
  const pollRoom = useEffectEvent(async (signal) => {
    if (!roomCode || sessionStatus !== 'authenticated') return true;
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), POLL_TIMEOUT_MS);
    const { signal: combinedSignal, cleanup: cleanupSignal } = combineAbortSignals(
      signal,
      timeoutController.signal
    );
    try {
      const reqStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const afterQuery = lastMessageAtRef.current
        ? `?after=${encodeURIComponent(lastMessageAtRef.current)}`
        : '';
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}${afterQuery}`, {
        cache: 'no-store',
        signal: combinedSignal,
      });

      if (res.status === 404) {
        setRoomStatus('closed');
        return true;
      }
      if (!res.ok) return false;

      const data = await res.json();
      const rttMs = Math.min(3000, Math.max(0, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - reqStart));
      if (data?.serverTime) {
        serverClockOffsetRef.current = new Date(data.serverTime).getTime() + rttMs / 2 - Date.now();
      }
      if (data.status === 'closed' || !data.room) {
        setRoomStatus('closed');
        return true;
      }

      if (Array.isArray(data.newlyUnlocked) && data.newlyUnlocked.length > 0) {
        window.dispatchEvent(new CustomEvent('uyn:achievement-unlocked', { detail: data.newlyUnlocked }));
      }
      setRoomStatus('active');
      isHostRef.current = Boolean(data.room.isHost);
      const isPlayingNow = Boolean(data.room.playback?.isPlaying);
      const hostOnlineNow =
        Boolean(data.room.isHost) ||
        (Array.isArray(data.room.participants) &&
          data.room.participants.some(
            (p) => p.isHost || (data.room.hostId && p.id === data.room.hostId)
          ));
      pollIdleRef.current = !isPlayingNow || !hostOnlineNow;
      const remoteSeq = Number(data.room.playback?.seq) || 0;
      const isStaleHostPoll = Boolean(data.room.isHost) && remoteSeq < hostSeqRef.current;
      if (remoteSeq > hostSeqRef.current) {
        hostSeqRef.current = remoteSeq;
        pollBurstUntilRef.current = Date.now() + POLL_BURST_WINDOW_MS;
      }
      if (isStaleHostPoll) {
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                participants: data.room.participants,
                viewerCount: data.room.viewerCount,
                lastActiveAt: data.room.lastActiveAt,
              }
            : data.room
        );
      } else {
        setRoom(data.room);
      }

      // Viewer sync: provider (never downgrade active HLS to iframe) + server + episode + playback
      if (!data.room.isHost) {
        const remoteProvider = data.room.provider;
        const viewerHasHls = Boolean(movie && movieHasM3u8(movie));
        const shouldSwitchProvider = Boolean(
          remoteProvider &&
          ['nguonc', 'kkphim'].includes(remoteProvider) &&
          remoteProvider !== selectedProvider &&
          movie?.provider !== remoteProvider &&
          (remoteProvider === 'kkphim' || !viewerHasHls)
        );
        if (shouldSwitchProvider) {
          setSelectedProvider(remoteProvider);
        }

        let switchedSource = false;
        if (servers.length > 0 && (data.room.episodeSlug || data.room.serverName)) {
          const currentMatchKey = normalizeEpisodeMatchKey(currentEp?.name || currentEp?.slug || '');
          const remoteMatchKey = normalizeEpisodeMatchKey(data.room.episodeSlug || '');
          const currentServerName = (servers[selectedServer]?.server_name || '').trim().toLowerCase();
          const remoteServerName = (data.room.serverName || '').trim().toLowerCase();
          const episodeChanged = Boolean(remoteMatchKey && remoteMatchKey !== currentMatchKey);
          const serverChanged = Boolean(remoteServerName && currentServerName && remoteServerName !== currentServerName);

          if (episodeChanged || serverChanged) {
            const resolved = resolveEpisodeSelection(
              servers,
              data.room.episodeSlug || currentEp?.name || '',
              data.room.serverName || ''
            );
            if (resolved.serverIndex !== selectedServer || resolved.episodeIndex !== selectedEpisode) {
              setSelectedServer(resolved.serverIndex);
              setSelectedEpisode(resolved.episodeIndex);
              setActiveChunk(Math.floor(resolved.episodeIndex / 20));
              switchedSource = true;
              if (episodeChanged) {
                toast(`Chủ phòng đã chuyển sang tập ${data.room.episodeSlug}`);
              } else if (serverChanged) {
                toast(`Chủ phòng đã đổi máy chủ sang ${data.room.serverName}`);
              }
            }
          }
        }
        syncViewerVideo(data.room.playback, data.serverTime, { force: switchedSource, rttMs });
      }

      // Messages + Danmaku
      const incoming = Array.isArray(data.messages) ? data.messages : [];
      if (incoming.length > 0) {
        for (const msg of incoming) {
          if (currentUserId && msg?.userId === currentUserId) {
            myChatMetaRef.current = {
              userTitleId: msg.userTitleId || null,
              userFrameId: msg.userFrameId || null,
              userNameColorId: msg.userNameColorId || null,
              userAvatarUrl: msg.userAvatarUrl || null,
              isAdmin: Boolean(msg.isAdmin),
            };
          }
        }

        const fresh = incoming.filter((msg) => {
          if (!msg?.id || seenMessageIdsRef.current.has(msg.id)) return false;
          seenMessageIdsRef.current.add(msg.id);
          return true;
        });

        const newestTs = incoming[incoming.length - 1]?.createdAt;
        if (newestTs) lastMessageAtRef.current = newestTs;

        if (fresh.length > 0) {
          if (initializedMessagesRef.current) {
            pollBurstUntilRef.current = Date.now() + POLL_BURST_WINDOW_MS;
          }
          const matchedTempIds = new Map();
          const danmakuFresh = [];
          for (const msg of fresh) {
            let matchedTempId = null;
            if (currentUserId && msg.userId === currentUserId && pendingOptimisticRef.current.length > 0) {
              const idx = pendingOptimisticRef.current.findIndex((p) => p.content === msg.content);
              if (idx !== -1) {
                matchedTempId = pendingOptimisticRef.current[idx].tempId;
                pendingOptimisticRef.current.splice(idx, 1);
                matchedTempIds.set(matchedTempId, msg);
              }
            }
            if (!matchedTempId) {
              danmakuFresh.push(msg);
            }
          }

          setMessages((prev) => {
            const next = prev.map((m) => (matchedTempIds.has(m.id) ? matchedTempIds.get(m.id) : m));
            const replacedRealIds = new Set(Array.from(matchedTempIds.values()).map((m) => m.id));
            const toAppend = fresh.filter((m) => !replacedRealIds.has(m.id));
            return [...next, ...toAppend].slice(-MAX_CHAT_ITEMS);
          });

          if (initializedMessagesRef.current && danmakuFresh.length > 0) {
            enqueueDanmaku(danmakuFresh);
            if (!chatOpenRef.current) {
              setUnreadCount((prev) => prev + danmakuFresh.length);
            }
          }
        }
      }
      initializedMessagesRef.current = true;
      return true;
    } catch {
      // Transient network hiccup; next poll will back off and recover
      return false;
    } finally {
      clearTimeout(timeoutId);
      cleanupSignal();
    }
  });

  useEffect(() => {
    if (sessionStatus !== 'authenticated' || !roomCode || roomStatus === 'closed') return;

    let cancelled = false;
    let inFlight = false;
    let consecutiveFailures = 0;
    let timerId = null;
    const lifecycleController = new AbortController();

    const clearTimer = () => {
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const scheduleNext = () => {
      if (cancelled || document.hidden) return;
      clearTimer();
      const isBurst = Date.now() < pollBurstUntilRef.current;
      const baseInterval = isBurst
        ? POLL_BURST_INTERVAL_MS
        : (pollIdleRef.current ? POLL_IDLE_INTERVAL_MS : POLL_INTERVAL_MS);
      const delay = consecutiveFailures === 0
        ? baseInterval
        : Math.min(POLL_MAX_BACKOFF_MS, baseInterval * (2 ** consecutiveFailures));
      timerId = setTimeout(() => {
        timerId = null;
        if (cancelled || document.hidden) return;
        void runPoll();
      }, delay);
    };

    const runPoll = async () => {
      if (cancelled || inFlight || document.hidden) return;
      inFlight = true;
      const ok = await pollRoom(lifecycleController.signal);
      inFlight = false;
      if (cancelled) return;
      consecutiveFailures = ok ? 0 : Math.min(consecutiveFailures + 1, 3);
      scheduleNext();
    };

    if (!document.hidden) {
      timerId = setTimeout(() => {
        timerId = null;
        void runPoll();
      }, 0);
    }

    const handleVisibility = () => {
      if (document.hidden) {
        clearTimer();
      } else if (!inFlight) {
        clearTimer();
        void runPoll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      lifecycleController.abort();
      clearTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [sessionStatus, roomCode, roomStatus]);

  const captureHostPlaybackSnapshot = useCallback(() => {
    const video = videoElRef.current;
    const rawTime = video && Number.isFinite(video.currentTime)
      ? video.currentTime
      : Number(roomPlaybackRef.current?.currentTime);
    const time = Number.isFinite(rawTime) && rawTime > 0 ? rawTime : 0;
    const wasPlaying = Boolean(video && !video.paused && !video.ended);
    const snapshot = { time, wasPlaying };
    pendingHostSwitchResumeRef.current = snapshot;
    setHostSwitchResume(snapshot);
    return snapshot;
  }, []);

  const handleHostResumeApplied = useCallback(() => {
    if (pendingHostSwitchResumeRef.current) {
      pendingHostSwitchResumeRef.current = null;
      setHostSwitchResume(null);
    }
  }, []);

  // Host episode & server handlers
  const handleEpisodeChange = useCallback((index, nextEpName, options = {}) => {
    if (!isHost || index === selectedEpisode) return;
    if (!options.isAutoNext) {
      resetAfkActivity();
      dismissAfkPrompt();
    }
    const autoPlayNext = Boolean(options.autoPlay);
    pendingHostSwitchResumeRef.current = null;
    setHostSwitchResume(null);
    setNextCountdownState(null);
    setShouldAutoPlay(autoPlayNext);
    setSelectedEpisode(index);
    setActiveChunk(Math.floor(index / 20));
    scheduleHostPatch({
      episodeSlug: nextEpName || currentEpisodes[index]?.slug || String(index + 1),
      serverName: servers[selectedServer]?.server_name || '',
      currentTime: 0,
      isPlaying: autoPlayNext,
    }, true);
  }, [isHost, selectedEpisode, scheduleHostPatch, currentEpisodes, servers, selectedServer, resetAfkActivity, dismissAfkPrompt]);

  const handleToggleAutoNext = useCallback(() => {
    const next = !autoNext;
    try {
      window.localStorage.setItem(AUTO_NEXT_STORAGE_KEY, next ? '1' : '0');
    } catch {}
    window.dispatchEvent(new Event(AUTO_NEXT_CHANGE_EVENT));
    if (!next) setNextCountdownState(null);
    toast(next ? 'Đã bật tự động chuyển tập cho phòng xem chung' : 'Đã tắt tự động chuyển tập');
  }, [autoNext]);

  const handleAdvanceToNextEpisode = useCallback((isAuto = false) => {
    if (!isHost || !nextEpisode) {
      setNextCountdownState(null);
      return;
    }
    if (isAuto) {
      noteAutoAdvance();
    }
    const nextIndex = selectedEpisode + 1;
    handleEpisodeChange(nextIndex, nextEpisode.name, { autoPlay: true, isAutoNext: Boolean(isAuto) });
  }, [isHost, nextEpisode, selectedEpisode, handleEpisodeChange, noteAutoAdvance]);

  const handleVideoEnded = useCallback(() => {
    if (!isHost || roomStatus !== 'active' || !autoNext || !nextEpisode) return;
    if (checkBeforeAutoNext(formatEpisodeLabel(nextEpisode.name))) {
      setNextCountdownState(null);
      return;
    }
    setNextCountdownState({ key: currentEpKey, seconds: AUTO_NEXT_COUNTDOWN_SECONDS });
  }, [isHost, roomStatus, autoNext, nextEpisode, currentEpKey, checkBeforeAutoNext]);

  const handleStillWatchingContinue = useCallback(() => {
    const mode = confirmStillWatching();
    if (mode === 'episode-end' && isHost && nextEpisode) {
      handleAdvanceToNextEpisode(false);
    } else if (isHost) {
      videoElRef.current?.play?.().catch(() => {});
    }
  }, [confirmStillWatching, isHost, nextEpisode, handleAdvanceToNextEpisode]);

  const handleStillWatchingDismiss = useCallback(() => {
    dismissAfkPrompt();
    if (isHost) {
      videoElRef.current?.pause?.();
    }
  }, [dismissAfkPrompt, isHost]);

  const handleCancelAutoNext = useCallback(() => {
    setNextCountdownState(null);
  }, []);

  useEffect(() => {
    if (nextCountdown === null) return;
    const timer = setTimeout(() => {
      if (nextCountdown <= 1) {
        handleAdvanceToNextEpisode(true);
      } else {
        setNextCountdownState((prev) =>
          prev && prev.key === currentEpKey ? { ...prev, seconds: prev.seconds - 1 } : null
        );
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [nextCountdown, currentEpKey, handleAdvanceToNextEpisode]);

  const handleServerChange = useCallback((index) => {
    if (!isHost || index === selectedServer) return;
    const server = servers[index];
    if (!server?.items.length) return;
    resetAfkActivity();
    dismissAfkPrompt();
    setNextCountdownState(null);
    const match = findEpisodeIndex(server.items, currentEp?.name);
    const episodeIndex = Math.max(0, match);
    let nextTime = 0;
    let nextPlaying = false;
    if (match === -1) {
      pendingHostSwitchResumeRef.current = null;
      setHostSwitchResume(null);
      setShouldAutoPlay(false);
      const missingLabel = currentEp?.name ? formatEpisodeLabel(currentEp.name) : 'tập hiện tại';
      const fallbackLabel = formatEpisodeLabel(server.items[episodeIndex]?.name || '1');
      toast(`${server.server_name || 'Máy chủ mới'} chưa có ${missingLabel}, đã chuyển về ${fallbackLabel}.`);
    } else {
      const snap = captureHostPlaybackSnapshot();
      nextTime = snap.time;
      nextPlaying = snap.wasPlaying;
      setShouldAutoPlay(snap.wasPlaying);
    }
    setSelectedServer(index);
    setSelectedEpisode(episodeIndex);
    setActiveChunk(Math.floor(episodeIndex / 20));
    scheduleHostPatch({
      episodeSlug: server.items[episodeIndex]?.name || '',
      serverName: server.server_name || '',
      currentTime: nextTime,
      isPlaying: nextPlaying,
    }, true);
  }, [isHost, selectedServer, servers, currentEp, scheduleHostPatch, resetAfkActivity, dismissAfkPrompt, captureHostPlaybackSnapshot]);

  // Send chat / danmaku message with Optimistic UI (0ms local display, zero extra API calls)
  const handleSendMessage = useCallback(async (rawContent) => {
    const content = typeof rawContent === 'string' ? rawContent.trim() : '';
    if (!content || isSending || roomStatus !== 'active') return false;
    if (content.length > 200) {
      toast.error('Bình luận tối đa 200 ký tự.');
      return false;
    }

    const danmakuStyle = {
      color: danmakuPrefs.color,
      size: danmakuPrefs.size,
      mode: danmakuPrefs.mode,
    };
    const tempId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const cachedMeta = myChatMetaRef.current;
    const optimisticMsg = {
      id: tempId,
      roomCode,
      userId: currentUserId,
      userName: session?.user?.name || 'Bạn',
      userTitleId: cachedMeta.userTitleId,
      userFrameId: cachedMeta.userFrameId,
      userNameColorId: cachedMeta.userNameColorId,
      userAvatarUrl: cachedMeta.userAvatarUrl,
      isAdmin: cachedMeta.isAdmin || session?.user?.role === 'admin',
      content,
      danmakuStyle,
      createdAt: new Date().toISOString(),
      _optimistic: true,
    };

    pendingOptimisticRef.current.push({ tempId, content });
    setMessages((prev) => [...prev, optimisticMsg].slice(-MAX_CHAT_ITEMS));
    enqueueDanmaku([optimisticMsg]);

    setIsSending(true);
    setSendError('');
    pollBurstUntilRef.current = Date.now() + POLL_BURST_WINDOW_MS;
    try {
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          danmakuStyle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      pendingOptimisticRef.current = pendingOptimisticRef.current.filter((p) => p.tempId !== tempId);

      if (res.status === 404) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setRoomStatus('closed');
        return false;
      }
      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        const msg = data.error || 'Không thể gửi bình luận.';
        setSendError(msg);
        toast.error(msg);
        return false;
      }
      if (data.message) {
        seenMessageIdsRef.current.add(data.message.id);
        lastMessageAtRef.current = data.message.createdAt;
        myChatMetaRef.current = {
          userTitleId: data.message.userTitleId || null,
          userFrameId: data.message.userFrameId || null,
          userNameColorId: data.message.userNameColorId || null,
          userAvatarUrl: data.message.userAvatarUrl || null,
          isAdmin: Boolean(data.message.isAdmin),
        };
        setMessages((prev) => {
          const alreadyHasReal = prev.some((m) => m.id === data.message.id);
          if (alreadyHasReal) {
            return prev.filter((m) => m.id !== tempId);
          }
          const hasTemp = prev.some((m) => m.id === tempId);
          if (hasTemp) {
            return prev.map((m) => (m.id === tempId ? data.message : m));
          }
          return [...prev, data.message].slice(-MAX_CHAT_ITEMS);
        });
      }
      if (Array.isArray(data.newlyUnlocked) && data.newlyUnlocked.length > 0) {
        window.dispatchEvent(new CustomEvent('uyn:achievement-unlocked', { detail: data.newlyUnlocked }));
      }
      setSendError('');
      return true;
    } catch {
      pendingOptimisticRef.current = pendingOptimisticRef.current.filter((p) => p.tempId !== tempId);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      const msg = 'Mất kết nối mạng, chưa gửi được bình luận.';
      setSendError(msg);
      toast.error(msg);
      return false;
    } finally {
      setIsSending(false);
    }
  }, [isSending, roomStatus, roomCode, currentUserId, session?.user?.name, session?.user?.role, enqueueDanmaku, danmakuPrefs]);

  const handleToggleChat = useCallback(() => {
    setChatOpen((prev) => {
      const next = !prev;
      chatOpenRef.current = next;
      if (next) setUnreadCount(0);
      return next;
    });
  }, []);

  // Copy invite link
  const handleCopyInvite = useCallback(async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success('Đã sao chép link mời xem chung!');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Không thể tự động sao chép, vui lòng copy URL trên thanh địa chỉ.');
    }
  }, []);

  // Host closes room (wipes room + all messages immediately)
  const handleCloseRoom = useCallback(async () => {
    if (!isHost || isClosingRoom) return;
    setIsClosingRoom(true);
    try {
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}`, {
        method: 'DELETE',
      });
      if (!res.ok && res.status !== 404) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'Không thể đóng phòng lúc này.');
        return;
      }
      setRoomStatus('closed');
      toast.success('Đã đóng phòng và xóa toàn bộ lịch sử trò chuyện.');
    } catch {
      toast.error('Lỗi kết nối khi đóng phòng.');
    } finally {
      setIsClosingRoom(false);
    }
  }, [isHost, isClosingRoom, roomCode]);

  // Host automatically syncs resolved HLS provider & serverName back to room so Viewers stay in sync
  useEffect(() => {
    if (!isHost || roomStatus !== 'active' || !movie) return;
    const resolvedServerName = servers[selectedServer]?.server_name || '';

    if (hostPendingProviderPatchRef.current?.ready) {
      const pending = hostPendingProviderPatchRef.current;
      hostPendingProviderPatchRef.current = null;
      const resolvedProvider = movie.provider || pending.requestedProvider;
      const resolvedEpisodeSlug = servers[selectedServer]?.items?.[selectedEpisode]?.name || room?.episodeSlug || '';
      syncedHostProviderRef.current = `${roomCode}:${resolvedProvider}:${resolvedServerName}`;
      scheduleHostPatch({
        provider: resolvedProvider,
        serverName: resolvedServerName,
        episodeSlug: resolvedEpisodeSlug,
        currentTime: pending.episodeMissing ? 0 : pending.time,
        isPlaying: pending.episodeMissing ? false : pending.wasPlaying,
      }, true);
      return;
    }

    if (!movieHasM3u8(movie)) return;
    const resolvedProvider = movie.provider;
    if (!['kkphim', 'nguonc'].includes(resolvedProvider)) return;
    if (room?.provider === resolvedProvider && (!resolvedServerName || room?.serverName === resolvedServerName)) return;
    const syncKey = `${roomCode}:${resolvedProvider}:${resolvedServerName}`;
    if (syncedHostProviderRef.current === syncKey) return;
    syncedHostProviderRef.current = syncKey;
    scheduleHostPatch({
      provider: resolvedProvider,
      serverName: resolvedServerName,
    }, true);
  }, [isHost, roomStatus, movie, room?.provider, room?.serverName, room?.episodeSlug, roomCode, servers, selectedServer, selectedEpisode, scheduleHostPatch]);

  const handleProviderChange = useCallback((nextProvider) => {
    if (nextProvider === selectedProvider) return;
    resetAfkActivity();
    dismissAfkPrompt();
    setNextCountdownState(null);
    if (isHostRef.current && ['nguonc', 'kkphim', 'auto'].includes(nextProvider)) {
      const snap = captureHostPlaybackSnapshot();
      setShouldAutoPlay(snap.wasPlaying);
      hostPendingProviderPatchRef.current = {
        requestedProvider: nextProvider,
        time: snap.time,
        wasPlaying: snap.wasPlaying,
        ready: false,
        episodeMissing: false,
      };
    }
    setSelectedProvider(nextProvider);
  }, [selectedProvider, resetAfkActivity, dismissAfkPrompt, captureHostPlaybackSnapshot]);

  const handleQuickSwitchServer = useCallback(() => {
    if (!isHost) return;
    if (servers.length > 1) {
      handleServerChange((selectedServer + 1) % servers.length);
      return;
    }
    const altProvider = movie?.provider === 'kkphim' ? 'nguonc' : 'kkphim';
    handleProviderChange(altProvider);
  }, [isHost, servers.length, selectedServer, handleServerChange, movie?.provider, handleProviderChange]);

  const handleManualViewerSync = useCallback(async ({ unmute = false } = {}) => {
    if (isHostRef.current || isManualSyncing) return;
    setIsManualSyncing(true);
    try {
      const reqStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const afterQuery = lastMessageAtRef.current
        ? `?after=${encodeURIComponent(lastMessageAtRef.current)}`
        : '';
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}${afterQuery}`, {
        cache: 'no-store',
      });
      if (res.status === 404) {
        setRoomStatus('closed');
        return;
      }
      if (!res.ok) {
        toast.error('Không thể đồng bộ lúc này.');
        return;
      }
      const data = await res.json();
      const rttMs = Math.min(3000, Math.max(0, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - reqStart));
      if (data.room?.playback) {
        setRoom(data.room);
        await syncViewerVideo(data.room.playback, data.serverTime, { force: true, unmute, rttMs });
        toast.success(unmute ? 'Đã bật tiếng và đồng bộ với chủ phòng!' : 'Đã đồng bộ đúng giây với chủ phòng!');
      }
    } catch {
      toast.error('Lỗi kết nối khi đồng bộ.');
    } finally {
      setIsManualSyncing(false);
    }
  }, [isManualSyncing, roomCode, syncViewerVideo]);

  const returnWatchUrl = room?.movieSlug
    ? watchHref({ slug: room.movieSlug, episode: epName || room.episodeSlug, provider: room.provider })
    : '/home';

  // 1. Auth loading — polished Watch Party skeleton
  if (sessionStatus === 'loading') {
    return <WatchPartySkeleton />;
  }

  // 2. Unauthenticated visitor
  if (!session) {
    return (
      <div data-glass-lite="" className="w-full min-h-[70dvh] flex items-center justify-center px-4 py-10">
        <div className="cinema-panel w-full max-w-md rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white/10 border border-white/15">
            <Lock className="size-6 text-white" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80">
              Phòng {roomCode}
            </span>
            <h1 className="text-xl font-semibold text-white">
              {initialRoomMeta?.movieName ? `Xem chung: ${initialRoomMeta.movieName}` : 'Tham gia phòng xem chung'}
            </h1>
            <p className="text-sm text-white/65 leading-relaxed">
              {initialRoomMeta?.hostName
                ? `${initialRoomMeta.hostName} đang mời bạn xem phim cùng nhau. Đăng nhập để đồng bộ phát phim và bình luận trôi.`
                : 'Vui lòng đăng nhập tài khoản Uynflix để tham gia phòng xem chung.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <GlassButton asChild size="md" material="tinted" className="w-full sm:w-auto bg-white text-black">
              <Link href={loginHref}>Đăng nhập để vào phòng</Link>
            </GlassButton>
            <GlassButton asChild size="md" material="tinted" className="w-full sm:w-auto bg-white/10 text-white">
              <Link href="/home">Về trang chủ</Link>
            </GlassButton>
          </div>
        </div>
      </div>
    );
  }

  // 3. Room closed or not found
  if (roomStatus === 'closed') {
    return (
      <div data-glass-lite="" className="w-full min-h-[70dvh] flex items-center justify-center px-4 py-10">
        <div className="cinema-panel w-full max-w-md rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white/[0.07] border border-white/12">
            <Power className="size-6 text-white/75" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
              Phòng {roomCode}
            </span>
            <h1 className="text-xl font-semibold text-white">Phòng đã kết thúc</h1>
            <p className="text-sm text-white/65 leading-relaxed">
              Chủ phòng đã đóng phòng xem chung hoặc phòng đã hết thời gian hoạt động. Toàn bộ dữ liệu phòng đã được dọn dẹp.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <GlassButton asChild size="md" material="tinted" className="w-full sm:w-auto bg-white text-black" icon={<ArrowLeft className="size-4" />}>
              <Link href={returnWatchUrl}>
                {room?.movieSlug ? 'Quay lại trang xem phim' : 'Về trang chủ'}
              </Link>
            </GlassButton>
          </div>
        </div>
      </div>
    );
  }

  const genre = movie?.category?.['2']?.list?.[0]?.name || '';
  const country = movie?.category?.['4']?.list?.[0]?.name || '';
  const participants = Array.isArray(room?.participants) ? room.participants : [];
  const viewerCount = Math.max(participants.length, room?.viewerCount || 0);
  const hostIsPlaying = Boolean(room?.playback?.isPlaying);
  const initialResumeSeconds = (() => {
    const base = Math.max(0, Number(initialRoomMeta?.playback?.currentTime) || 0);
    if (!initialRoomMeta?.playback?.isPlaying || !initialRoomMeta?.playback?.updatedAt) return base;
    const updatedMs = new Date(initialRoomMeta.playback.updatedAt).getTime();
    if (!Number.isFinite(updatedMs)) return base;
    const elapsedSec = Math.max(0, (mountTimeMs - updatedMs) / 1000);
    return base + elapsedSec;
  })();

  // On-demand virtual clock calculation for embed host actions (avoids 250ms parent re-renders)
  const getEmbedVirtualTimeSec = () => {
    const base = Number(room?.playback?.currentTime) || 0;
    if (!hostIsPlaying) return Math.max(0, base);
    const estServerNowMs = Date.now() + serverClockOffsetRef.current;
    const embedUpdatedAtMs = room?.playback?.updatedAt ? new Date(room.playback.updatedAt).getTime() : estServerNowMs;
    return Math.max(0, base + Math.max(0, (estServerNowMs - embedUpdatedAtMs) / 1000));
  };

  const handleEmbedCountdownPlay = () => {
    if (!isHost) return;
    sendHostPatch({
      isPlaying: true,
      currentTime: Math.floor(getEmbedVirtualTimeSec()),
      countdownSec: 3.5,
    });
    toast('Đang đếm ngược 3-2-1 cho cả phòng cùng bấm Play!');
  };

  const handleEmbedTogglePause = () => {
    if (!isHost) return;
    sendHostPatch({
      isPlaying: !hostIsPlaying,
      currentTime: Math.floor(getEmbedVirtualTimeSec()),
      countdownSec: 0,
    });
  };

  const handleEmbedNudge = (deltaSec) => {
    if (!isHost) return;
    const nextSec = Math.max(0, Math.floor(getEmbedVirtualTimeSec() + deltaSec));
    sendHostPatch({
      isPlaying: hostIsPlaying,
      currentTime: nextSec,
      countdownSec: 0,
    });
  };

  const handleEmbedSetClock = (event) => {
    event.preventDefault();
    if (!isHost) return;
    const parsed = parseClockTime(embedClockInput);
    if (parsed === null) {
      toast.error('Nhập mốc thời gian dạng MM:SS (VD: 14:30) hoặc HH:MM:SS.');
      return;
    }
    sendHostPatch({
      isPlaying: hostIsPlaying,
      currentTime: parsed,
      countdownSec: 0,
    });
    setEmbedClockInput('');
    toast.success(`Đã cập nhật mốc chung tới ${formatClockTime(parsed)}!`);
  };

  const alternateProvider = movie?.provider === 'kkphim' ? 'nguonc' : 'kkphim';

  const playerOverlay = (
    <>
      <DanmakuOverlay
        items={danmakuItems}
        enabled={danmakuEnabled}
        currentUserId={currentUserId}
        isMobile={isMobile}
        isFullscreen={isFullscreen}
        viewerOpacity={danmakuPrefs.opacity}
        viewerSpeed={danmakuPrefs.speed}
        onComplete={handleDanmakuComplete}
      />

      {/* 3-2-1 Synchronized Play Countdown Overlay for Iframe Embed Mode (never blocks clicking iframe Play) */}
      {playerMode === 'embed' && (
        <EmbedCountdownOverlay
          countdownAt={room?.playback?.countdownAt}
          active={roomStatus === 'active'}
          serverClockOffsetRef={serverClockOffsetRef}
        />
      )}

      {/* Top-right player overlay controls (Fullscreen & Fullscreen Quick Chat) */}
      {playerMode === 'hls' && (
        <div className="absolute right-2.5 top-2.5 z-30 flex items-center gap-2 pointer-events-auto">
          {isFullscreen && (
            <button
              type="button"
              onClick={() => setFsChatOpen((prev) => !prev)}
              aria-label={fsChatOpen ? 'Ẩn thanh bình luận nhanh' : 'Mở thanh bình luận trôi'}
              title={fsChatOpen ? 'Ẩn thanh bình luận' : 'Nhắn bình luận trôi'}
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium backdrop-blur-md transition-colors cursor-pointer ${
                fsChatOpen
                  ? 'border-white/40 bg-white text-black'
                  : 'border-white/20 bg-black/55 text-white/90 hover:bg-black/75'
              }`}
            >
              <MessageSquareText className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Bình luận</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Thoát toàn màn hình Xem chung' : 'Toàn màn hình kèm bình luận trôi'}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình kèm chữ trôi'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/20 bg-black/55 text-white/90 backdrop-blur-md transition-colors hover:bg-black/75 active:scale-95 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      )}

      {/* Floating Fullscreen Danmaku & Reactions Bar */}
      {isFullscreen && fsChatOpen && playerMode === 'hls' && (
        <div className="absolute inset-x-0 bottom-16 z-30 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-white/20 bg-black/75 p-2.5 backdrop-blur-xl shadow-2xl space-y-2">
            <div className="flex items-center justify-between gap-1">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={`fs-${emoji}`}
                  type="button"
                  disabled={isSending}
                  onClick={() => handleSendMessage(emoji)}
                  aria-label={`Thả cảm xúc ${emoji}`}
                  className="flex h-10 sm:h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.08] text-base sm:text-sm hover:bg-white/20 active:scale-90 disabled:opacity-40 cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <QuickDanmakuForm
              onSend={handleSendMessage}
              isSending={isSending}
              sendError={sendError}
              onClearError={handleClearSendError}
              placeholder="Bắn bình luận trôi ngay trong toàn màn hình…"
              ariaLabel="Nhập bình luận toàn màn hình"
              formClassName="flex items-center gap-2"
              inputClassName="min-h-[44px] flex-1 min-w-0 rounded-xl border border-white/20 bg-white/10 px-3.5 text-[16px] sm:text-sm text-white placeholder:text-white/50 focus:border-white/45 focus:outline-none"
              variant="plain"
            />
          </div>
        </div>
      )}

      {isHost && nextCountdown !== null && nextEpisode && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-end justify-end p-3 pb-14 sm:p-5 sm:pb-14 bg-gradient-to-t from-black/75 via-black/20 to-transparent">
          <div
            role="status"
            aria-live="polite"
            className="glass-popover-surface pointer-events-auto w-full max-w-[320px] overflow-hidden rounded-[var(--theme-radius-card)] p-3.5 sm:p-4 text-[var(--theme-text)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)]">
                  Tập tiếp theo sau {nextCountdown}s
                </p>
                <p className="mt-1 truncate text-sm font-bold text-[var(--theme-text)]">
                  {formatEpisodeLabel(nextEpisode.name)} · {movie?.name || room?.movieName || ''}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelAutoNext}
                aria-label="Hủy tự động chuyển tập"
                className="shrink-0 rounded-full p-1 text-[var(--theme-text-muted)] outline-none transition-colors hover:bg-white/10 hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[var(--theme-accent)] transition-all duration-1000 ease-linear"
                style={{ width: `${Math.max(0, Math.min(100, (nextCountdown / AUTO_NEXT_COUNTDOWN_SECONDS) * 100))}%` }}
              />
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAdvanceToNextEpisode(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[var(--theme-radius-control)] bg-[var(--theme-accent)] px-3 py-2 text-xs font-bold text-[var(--theme-on-accent)] outline-none transition-opacity hover:opacity-90 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
              >
                <SkipForward className="size-3.5" />
                <span>Phát ngay</span>
              </button>
              <button
                type="button"
                onClick={handleCancelAutoNext}
                className="inline-flex items-center justify-center rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/10 px-3 py-2 text-xs font-semibold text-[var(--theme-text)] outline-none transition-colors hover:bg-white/20 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {isAfkPromptOpen && (
        <StillWatchingOverlay
          promptState={afkPromptState}
          movieName={movie?.name || room?.movieName || ''}
          onContinue={handleStillWatchingContinue}
          onDismiss={handleStillWatchingDismiss}
        />
      )}

      {!isHost && needsUnmuteSync && playerMode === 'hls' && (
        <div className="absolute inset-x-0 bottom-14 z-30 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto">
            <GlassButton
              size="md"
              material="tinted"
              onClick={() => handleManualViewerSync({ unmute: true })}
              className="min-h-[44px] bg-white/95 text-black shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
              icon={<Volume2 className="size-4" />}
            >
              Bấm để bật tiếng & đồng bộ
            </GlassButton>
          </div>
        </div>
      )}
    </>
  );

  const toggleDanmaku = () => {
    setDanmakuEnabled((prev) => {
      const next = !prev;
      if (!next) setDanmakuItems([]);
      return next;
    });
  };

  return (
    <div
      data-glass-lite=""
      className="w-full min-h-[100dvh] bg-transparent text-[var(--theme-text)] antialiased pb-6"
    >
      {/* WATCH PARTY USER GUIDE DIALOG */}
      <GlassDialog open={guideOpen} onOpenChange={setGuideOpen}>
        <GlassDialogContent className="text-white max-w-lg">
          <GlassDialogTitle className="flex items-center gap-2">
            <HelpCircle className="size-5 text-white/90" aria-hidden="true" />
            <span>Hướng dẫn Xem chung</span>
          </GlassDialogTitle>
          <GlassDialogDescription>
            Mẹo nhỏ giúp cả phòng xem phim đồng bộ mượt mà nhất.
          </GlassDialogDescription>
          <div className="space-y-3 text-xs sm:text-[13px] text-white/80 leading-relaxed pt-1">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-1">
              <p className="font-semibold text-white">1. Mời bạn bè vào phòng</p>
              <p>Bấm nút <strong>Mời bạn</strong> (hoặc bấm vào mã phòng <strong className="font-mono text-white">{roomCode}</strong>) để copy link gửi bạn bè. Bạn bè chỉ cần mở link hoặc nhập mã 6 ký tự tại mục <strong>Xem chung</strong> trên thanh menu.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-1">
              <p className="font-semibold text-white">2. Đồng bộ tiến trình xem (Chế độ HLS)</p>
              <p><strong>Chủ phòng (Host)</strong> là người điều khiển Phát / Tạm dừng / Tua / Đổi tập. Máy người xem sẽ tự động bắt kịp mượt mà. Nếu trình duyệt chặn âm thanh tự phát, hãy bấm nút <strong>Bấm để bật tiếng &amp; đồng bộ</strong> trên màn hình.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-1">
              <p className="font-semibold text-white">3. Khi phim chỉ có nguồn Iframe</p>
              <p>Chủ phòng có thể bấm <strong>Thử nguồn KKPhim/NguonC</strong> để tìm bản HLS, hoặc dùng nút <strong>Cùng bấm Play (3-2-1)</strong> và <strong>Đặt mốc (MM:SS)</strong> ngay dưới video để cả phòng bấm Play khớp cùng một nhịp.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-1">
              <p className="font-semibold text-white">4. Bình luận trôi &amp; Toàn màn hình</p>
              <p>Gõ bình luận hoặc bấm các nút cảm xúc nhanh (❤️ 😂 🔥 😱 👏 😭) để bắn chữ trôi lên màn hình. Khi bật <strong>Toàn màn hình</strong>, bấm nút <strong>Bình luận</strong> ở góc phải trên để nhắn tin mà không cần thoát.</p>
            </div>
          </div>
          <GlassDialogFooter>
            <GlassDialogClose variant="quiet">Đã hiểu</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      {/* HOST CLOSE ROOM CONFIRMATION DIALOG (SHARED BY DESKTOP & MOBILE MENU) */}
      {isHost && (
        <GlassDialog alert open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
          <GlassDialogContent>
            <GlassDialogTitle>Đóng phòng xem chung?</GlassDialogTitle>
            <GlassDialogDescription>
              Phòng {roomCode} và toàn bộ bình luận sẽ bị xóa ngay lập tức. Mọi thành viên trong phòng sẽ thấy thông báo kết thúc.
            </GlassDialogDescription>
            <GlassDialogFooter>
              <GlassDialogClose variant="quiet">Hủy</GlassDialogClose>
              <GlassDialogClose variant="destructive" action={handleCloseRoom}>
                {isClosingRoom ? 'Đang đóng…' : 'Đóng phòng'}
              </GlassDialogClose>
            </GlassDialogFooter>
          </GlassDialogContent>
        </GlassDialog>
      )}

      {/* COMPACT CINEMA TOP BAR (SINGLE UNIFIED ROW ON DESKTOP — MAXIMIZES VIDEO AREA) */}
      <div className="max-w-[1720px] mx-auto pt-1 pb-2.5 md:pb-3">
        <div className="hidden md:flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <GlassButton
              asChild
              size="sm"
              material="tinted"
              aria-label="Quay lại xem thường"
              title="Quay lại xem thường"
              className="min-h-[38px] min-w-[38px] !px-0 justify-center bg-white/10 text-white shrink-0"
              icon={<ArrowLeft className="size-4" />}
            >
              <Link href={returnWatchUrl} />
            </GlassButton>

            <div className="min-w-0 flex items-baseline gap-2">
              <h1 className="truncate text-base lg:text-lg font-semibold text-white">
                {movie?.name || room?.movieName || 'Đang tải phim…'}
              </h1>
              {epName && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55 shrink-0">
                  {formatEpisodeLabel(epName)}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyInvite}
              title="Bấm để sao chép link mời"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 text-[11px] font-semibold font-mono tracking-wider text-white/95 hover:bg-white/12 transition-colors shrink-0 cursor-pointer"
            >
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              {roomCode}
            </button>

            {viewerCount > 0 && (
              <span
                title={participants.map((p) => p.name).join(', ')}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-2.5 text-[11px] font-medium text-white/85 shrink-0"
              >
                <Users className="size-3.5 text-emerald-300" aria-hidden="true" />
                <span className="tabular-nums">{viewerCount} đang xem</span>
              </span>
            )}

            <span className="hidden xl:inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-[11px] text-white/75 shrink-0">
              {isHost ? (
                <>
                  <Crown className="size-3 text-amber-300" aria-hidden="true" />
                  <span>Bạn là Host</span>
                </>
              ) : (
                <>
                  <span
                    className={`size-1.5 rounded-full ${hostIsPlaying ? 'bg-emerald-400' : 'bg-amber-300'}`}
                    aria-hidden="true"
                  />
                  <span>
                    {hostIsPlaying
                      ? syncDriftSec !== null && syncDriftSec <= VIEWER_SYNC_OK_SEC
                        ? `Khớp ${syncDriftSec}s`
                        : syncDriftSec !== null
                          ? `Đang bắt kịp (${syncDriftSec}s)`
                          : `Đang đồng bộ theo ${room?.hostName || 'Host'}`
                      : `${room?.hostName || 'Host'} đang tạm dừng`}
                  </span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isHost && playerMode === 'hls' && (
              <GlassButton
                size="sm"
                material="tinted"
                disabled={isManualSyncing}
                onClick={() => handleManualViewerSync({ unmute: true })}
                className="min-h-[38px] bg-white text-black"
                icon={<RefreshCw className={`size-3.5 ${isManualSyncing ? 'animate-spin' : ''}`} />}
              >
                Đồng bộ
              </GlassButton>
            )}

            <GlassButton
              size="sm"
              material="tinted"
              onClick={handleCopyInvite}
              className="min-h-[38px] bg-white/12 text-white"
              icon={copiedLink ? <Check className="size-3.5 text-emerald-300" /> : <Link2 className="size-3.5" />}
            >
              {copiedLink ? 'Đã copy' : 'Mời bạn'}
            </GlassButton>

            <GlassButton
              size="sm"
              material="tinted"
              onClick={toggleDanmaku}
              className={`min-h-[38px] ${danmakuEnabled ? 'bg-white/15 text-white' : 'bg-white/[0.05] text-white/55'}`}
              icon={danmakuEnabled ? <MessageSquareText className="size-3.5" /> : <MessageSquareOff className="size-3.5" />}
            >
              Chữ trôi
            </GlassButton>

            <GlassButton
              size="sm"
              material="tinted"
              onClick={handleToggleChat}
              className={`min-h-[38px] ${chatOpen ? 'bg-white/15 text-white' : 'bg-white/[0.06] text-white/85'}`}
              icon={<MessagesSquare className="size-3.5" />}
            >
              <span>{chatOpen ? 'Ẩn chat' : 'Chat'}</span>
              {!chatOpen && unreadCount > 0 && (
                <span className="ml-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-black tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </GlassButton>

            <GlassButton
              size="sm"
              material="tinted"
              onClick={() => setGuideOpen(true)}
              aria-label="Hướng dẫn xem chung"
              title="Hướng dẫn xem chung"
              className="min-h-[38px] min-w-[38px] !px-0 justify-center bg-white/[0.06] text-white/80"
              icon={<HelpCircle className="size-4" />}
            />

            {isHost && (
              <GlassButton
                size="sm"
                material="tinted"
                onClick={() => setCloseDialogOpen(true)}
                className="min-h-[38px] bg-red-500/18 text-red-200 border border-red-400/25"
                icon={<Power className="size-3.5" />}
              >
                Đóng phòng
              </GlassButton>
            )}
          </div>
        </div>

        {/* MOBILE COMPACT HEADER ROW (< 768px) */}
        <div className="flex md:hidden items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <h1 className="truncate text-base font-semibold">
              {movie?.name || room?.movieName || 'Đang tải phim…'}
            </h1>
            {epName && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55 shrink-0">
                {formatEpisodeLabel(epName)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {viewerCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2 py-1 text-[11px] font-semibold tabular-nums text-emerald-200">
                <Users className="size-3" aria-hidden="true" />
                {viewerCount}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-[11px] font-semibold font-mono text-white/90">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              {roomCode}
            </span>
          </div>
        </div>
      </div>

      {/* MAIN RESPONSIVE GRID: DESKTOP 2-COL | TABLET LANDSCAPE 2-COL | MOBILE & TABLET PORTRAIT STICKY VIDEO + CHAT */}
      <div className="wp-main-grid w-full max-w-[1720px] mx-auto" data-chat-open={chatOpen ? 'true' : 'false'}>
        {/* LEFT / TOP COLUMN: STICKY VIDEO + MOBILE THUMB BAR + COLLAPSED QUICK DANMAKU + EPISODES */}
        <div className="min-w-0 w-full space-y-3 md:space-y-3.5">
          <div className="wp-player-sticky rounded-xl bg-black shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
            {isLoadingMovie || !movie ? (
              <div className="w-full aspect-video rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center gap-2 text-sm text-white/70">
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                <span>Đang tải nguồn phim cho phòng xem chung…</span>
              </div>
            ) : (
              <WatchPlayer
                movie={movie}
                currentEp={currentEp}
                epName={epName}
                loginHref={loginHref}
                resumeSeconds={isHost && hostSwitchResume ? hostSwitchResume.time : initialResumeSeconds}
                onResumeApplied={isHost ? handleHostResumeApplied : undefined}
                onSwitchServer={isHost ? handleQuickSwitchServer : undefined}
                overlay={playerOverlay}
                frameRef={playerFrameRef}
                onVideoElement={handleVideoElement}
                onPlayStateChange={handlePlayStateChange}
                onEnded={handleVideoEnded}
                autoPlay={isHost && shouldAutoPlay}
                onModeChange={setPlayerMode}
              />
            )}
          </div>

          {/* MOBILE THUMB-FRIENDLY 1-ROW TOOLBAR (< 768px): 44px TOUCH TARGETS + OVERFLOW MENU */}
          <div className="md:hidden flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <GlassButton
                size="md"
                material="tinted"
                onClick={handleCopyInvite}
                className="min-h-[44px] flex-1 justify-center bg-white/12 text-white text-xs"
                icon={copiedLink ? <Check className="size-4 text-emerald-300" /> : <Link2 className="size-4" />}
              >
                {copiedLink ? 'Đã copy' : 'Mời'}
              </GlassButton>

              <GlassButton
                size="md"
                material="tinted"
                onClick={toggleDanmaku}
                className={`min-h-[44px] flex-1 justify-center text-xs ${
                  danmakuEnabled ? 'bg-white/15 text-white' : 'bg-white/[0.05] text-white/60'
                }`}
                icon={danmakuEnabled ? <MessageSquareText className="size-4" /> : <MessageSquareOff className="size-4" />}
              >
                Chữ trôi
              </GlassButton>

              {!isHost && playerMode === 'hls' ? (
                <GlassButton
                  size="md"
                  material="tinted"
                  disabled={isManualSyncing}
                  onClick={() => handleManualViewerSync({ unmute: true })}
                  className="min-h-[44px] flex-1 justify-center bg-white text-black text-xs"
                  icon={<RefreshCw className={`size-4 ${isManualSyncing ? 'animate-spin' : ''}`} />}
                >
                  Đồng bộ
                </GlassButton>
              ) : isHost ? (
                <GlassButton
                  size="md"
                  material="tinted"
                  onClick={() => episodesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="min-h-[44px] flex-1 justify-center bg-white/12 text-white text-xs"
                  icon={<ListVideo className="size-4" />}
                >
                  Đổi tập
                </GlassButton>
              ) : null}
            </div>

            <GlassDropdownMenu tempo="quick">
              <GlassDropdownMenuTrigger
                aria-label="Thêm tùy chọn phòng"
                className="min-h-[44px] min-w-[44px] !px-0 justify-center [--glass-tint:#ffffff] [--glass-cover:0.12] !text-white shrink-0 relative"
              >
                <MoreHorizontal className="size-4" />
                {!chatOpen && unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                )}
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="w-56">
                <GlassDropdownMenuItem onSelect={handleCopyInvite}>
                  <span className="flex items-center justify-between w-full gap-2">
                    <span>Mã phòng</span>
                    <span className="font-mono font-semibold">{roomCode}</span>
                  </span>
                </GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={handleToggleChat}>
                  {chatOpen ? 'Thu gọn khung chat' : `Mở khung chat${unreadCount > 0 ? ` (${unreadCount} mới)` : ''}`}
                </GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => setGuideOpen(true)}>
                  Hướng dẫn xem chung
                </GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => { window.location.href = returnWatchUrl; }}>
                  Chuyển sang xem thường
                </GlassDropdownMenuItem>
                {isHost && (
                  <>
                    <GlassDropdownMenuSeparator />
                    <GlassDropdownMenuItem
                      onSelect={() => setCloseDialogOpen(true)}
                      className="text-red-400"
                    >
                      Đóng phòng xem chung
                    </GlassDropdownMenuItem>
                  </>
                )}
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </div>

          {/* HOST INVITE CALLOUT (AUTO-HIDES AS SOON AS ANOTHER VIEWER JOINS) */}
          {isHost && viewerCount <= 1 && (
            <div className="rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 text-xs text-white/80">
                <Users className="size-4 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>
                  Đang chờ bạn bè vào phòng <strong className="font-mono text-white">{roomCode}</strong> — gửi link để xem đồng bộ cùng nhau!
                </span>
              </div>
              <GlassButton
                size="sm"
                material="tinted"
                onClick={handleCopyInvite}
                className="min-h-[34px] bg-white text-black shrink-0"
                icon={copiedLink ? <Check className="size-3.5 text-emerald-600" /> : <Link2 className="size-3.5" />}
              >
                {copiedLink ? 'Đã copy link' : 'Copy link mời'}
              </GlassButton>
            </div>
          )}

          {/* QUICK DANMAKU BAR — ONLY SHOWN WHEN CHAT PANEL IS COLLAPSED (ELIMINATES DUPLICATE INPUTS) */}
          {!chatOpen && (
            <div className="cinema-panel rounded-2xl p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex items-center gap-1 shrink-0">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={`bar-${emoji}`}
                    type="button"
                    disabled={isSending}
                    onClick={() => handleSendMessage(emoji)}
                    aria-label={`Thả cảm xúc ${emoji}`}
                    className="flex h-11 flex-1 sm:h-9 sm:w-9 sm:flex-none items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-base sm:text-sm hover:bg-white/15 active:scale-90 disabled:opacity-40 cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <QuickDanmakuForm
                onSend={handleSendMessage}
                isSending={isSending}
                sendError={sendError}
                onClearError={handleClearSendError}
                placeholder="Bắn bình luận trôi lên màn hình…"
                ariaLabel="Gửi bình luận trôi nhanh"
                formClassName="flex items-center gap-2 flex-1 min-w-0"
                inputClassName="min-h-[44px] flex-1 min-w-0 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 text-[16px] sm:text-sm text-white placeholder:text-white/40 focus:border-white/35 focus:outline-none transition-colors"
                variant="glass"
              />
            </div>
          )}

          {/* EMBED IFRAME VIRTUAL SYNC BAR (3-2-1 COUNTDOWN + VIRTUAL WATCH CLOCK) */}
          {playerMode === 'embed' && (
            <div className="cinema-panel rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-100 shrink-0">
                    <Timer className="size-3.5" aria-hidden="true" />
                    <span>Chế độ Iframe</span>
                  </span>
                  <div className="flex items-center gap-2 text-xs text-white/90">
                    <span
                      className={`size-2 rounded-full shrink-0 ${hostIsPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-amber-300'}`}
                      aria-hidden="true"
                    />
                    <span className="text-white/70">Mốc phòng:</span>
                    <span className="font-mono text-sm font-bold tabular-nums text-white">
                      <EmbedVirtualClock
                        playback={room?.playback}
                        hostIsPlaying={hostIsPlaying}
                        active={roomStatus === 'active'}
                        serverClockOffsetRef={serverClockOffsetRef}
                      />
                    </span>
                    <span className="text-[11px] text-white/55">
                      ({hostIsPlaying ? 'Đang chạy' : 'Tạm dừng'})
                    </span>
                  </div>
                </div>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => handleProviderChange(alternateProvider)}
                    className="rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11px] font-medium text-white/85 hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                  >
                    Thử nguồn {alternateProvider === 'kkphim' ? 'KKPhim' : 'NguonC'} (tìm HLS)
                  </button>
                )}
              </div>

              {isHost ? (
                <div className="flex flex-wrap items-center gap-2">
                  <GlassButton
                    size="sm"
                    material="tinted"
                    onClick={handleEmbedCountdownPlay}
                    className="min-h-[44px] sm:min-h-[38px] bg-white text-black"
                    icon={<Play className="size-3.5 fill-current" />}
                  >
                    Cùng bấm Play (3-2-1)
                  </GlassButton>

                  <GlassButton
                    size="sm"
                    material="tinted"
                    onClick={handleEmbedTogglePause}
                    className="min-h-[44px] sm:min-h-[38px] bg-white/12 text-white"
                    icon={hostIsPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                  >
                    {hostIsPlaying ? 'Tạm dừng mốc' : 'Chạy tiếp mốc'}
                  </GlassButton>

                  <div className="inline-flex items-center rounded-full border border-white/12 bg-white/[0.05] p-0.5">
                    <button
                      type="button"
                      onClick={() => handleEmbedNudge(-10)}
                      className="min-h-[40px] sm:min-h-0 rounded-full px-3 sm:px-2.5 py-1.5 text-xs sm:text-[11px] font-semibold text-white/85 hover:bg-white/12 cursor-pointer"
                    >
                      -10s
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEmbedNudge(10)}
                      className="min-h-[40px] sm:min-h-0 rounded-full px-3 sm:px-2.5 py-1.5 text-xs sm:text-[11px] font-semibold text-white/85 hover:bg-white/12 cursor-pointer"
                    >
                      +10s
                    </button>
                  </div>

                  <form onSubmit={handleEmbedSetClock} className="flex items-center gap-1.5 ml-auto">
                    <input
                      type="text"
                      value={embedClockInput}
                      onChange={(event) => setEmbedClockInput(event.target.value)}
                      placeholder="VD: 14:30"
                      aria-label="Đặt mốc thời gian phòng"
                      className="min-h-[44px] sm:min-h-0 sm:h-[36px] w-28 sm:w-24 rounded-full border border-white/15 bg-white/[0.06] px-3 text-[16px] sm:text-xs font-mono text-white placeholder:font-sans placeholder:text-white/40 focus:border-white/35 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-0 sm:h-[36px] rounded-full border border-white/18 bg-white/12 px-3.5 sm:px-3 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer shrink-0"
                    >
                      Đặt mốc
                    </button>
                  </form>
                </div>
              ) : (
                <p className="text-xs text-white/75 leading-relaxed">
                  Nguồn phim này dùng <strong>iframe</strong> nên trình duyệt không tự kéo giây được. Hãy kéo thanh video tới mốc <strong className="font-mono text-white"><EmbedVirtualClock playback={room?.playback} hostIsPlaying={hostIsPlaying} active={roomStatus === 'active'} serverClockOffsetRef={serverClockOffsetRef} /></strong> hoặc chờ Chủ phòng bấm <strong>Đếm ngược 3-2-1</strong> để cùng Play nhé!
                </p>
              )}
            </div>
          )}

          {/* MOBILE & TABLET PORTRAIT CHAT SLOT: PLACED RIGHT UNDER PLAYER BEFORE EPISODES/METADATA */}
          {chatOpen && isAsideChatLayout === false && (
            <div className="wp-chat-stacked">
              <WatchPartyChat
                messages={messages}
                participants={participants}
                hostId={room?.hostId}
                currentUserId={currentUserId}
                onSend={handleSendMessage}
                onQuickReaction={handleSendMessage}
                isSending={isSending}
                sendError={sendError}
                onClearError={handleClearSendError}
                onClose={handleToggleChat}
                danmakuPrefs={danmakuPrefs}
                onDanmakuPrefsChange={handleDanmakuPrefsChange}
              />
            </div>
          )}

          {/* HOST EPISODE SELECTOR */}
          {movie && isHost && (
            <div ref={episodesSectionRef} className="watch-episode-controls scroll-mt-24">
              <WatchTabs
                key={movie.slug}
                episodeChunks={episodeChunks}
                activeChunk={activeChunk}
                setActiveChunk={setActiveChunk}
                servers={servers}
                selectedServer={selectedServer}
                handleServerChange={handleServerChange}
                currentEpisodes={currentEpisodes}
                selectedEpisode={selectedEpisode}
                handleEpisodeChange={handleEpisodeChange}
                movie={movie}
                selectedProvider={selectedProvider}
                activeProvider={movie.provider}
                setSelectedProvider={handleProviderChange}
                autoNext={autoNext}
                onToggleAutoNext={handleToggleAutoNext}
                showAutoNext={currentEpisodes.length > 1}
                autoNextHint={
                  playerMode === 'embed'
                    ? 'Tự động chuyển tập chỉ hoạt động khi phát nguồn trực tiếp (HLS)'
                    : 'Tự động chuyển sang tập tiếp theo cho cả phòng khi xem hết tập'
                }
              />
            </div>
          )}

          {movie && (
            <WatchMetadata
              key={`wp-meta-${movie.slug}`}
              movie={movie}
              genre={genre}
              country={country}
            />
          )}
        </div>

        {/* DESKTOP & TABLET LANDSCAPE RIGHT COLUMN: STICKY COLLAPSIBLE LIQUID GLASS CHAT */}
        {chatOpen && isAsideChatLayout === true && (
          <aside className="wp-chat-aside min-w-0 w-full sticky top-[calc(var(--header-clearance)+16px)]">
            <WatchPartyChat
              messages={messages}
              participants={participants}
              hostId={room?.hostId}
              currentUserId={currentUserId}
              onSend={handleSendMessage}
              onQuickReaction={handleSendMessage}
              isSending={isSending}
              sendError={sendError}
              onClearError={handleClearSendError}
              onClose={handleToggleChat}
              danmakuPrefs={danmakuPrefs}
              onDanmakuPrefsChange={handleDanmakuPrefsChange}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
