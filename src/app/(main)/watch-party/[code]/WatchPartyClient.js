'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Crown,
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
  Power,
  RefreshCw,
  Send,
  Users,
  Volume2,
} from 'lucide-react';
import WatchPlayer from '@/components/watch/WatchPlayer';
import WatchTabs from '@/components/watch/WatchTabs';
import WatchMetadata from '@/components/watch/WatchMetadata';
import DanmakuOverlay, {
  DANMAKU_LANE_COUNT,
  DANMAKU_MOBILE_LANE_COUNT,
} from '@/components/watch-party/DanmakuOverlay';
import WatchPartyChat from '@/components/watch-party/WatchPartyChat';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';
import { toast } from '@/components/liquid-glass/glass-toast';
import { getMovieDetail, primeMovieDetailCache } from '@/lib/movies';
import { authHref } from '@/lib/authNavigation';
import { watchHref } from '@/lib/watchNavigation';
import { useMediaQuery } from '@/lib/useMediaQuery';

const POLL_INTERVAL_MS = 2500;
const POLL_MAX_BACKOFF_MS = 10000;
const POLL_TIMEOUT_MS = 5000;
const HOST_HEARTBEAT_MS = 6000;
const HOST_SEEK_DEBOUNCE_MS = 350;
const VIEWER_DRIFT_THRESHOLD_SEC = 2.5;
const MAX_CHAT_ITEMS = 120;
const MAX_ACTIVE_DANMAKU = 36;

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

function resolveEpisodeSelection(mappedServers, targetEpisode, targetServerName) {
  if (!mappedServers.length) return { serverIndex: 0, episodeIndex: 0 };

  const preferredServer = targetServerName
    ? mappedServers.findIndex((s) => s.server_name === targetServerName)
    : -1;

  if (preferredServer !== -1) {
    const epIdx = findEpisodeIndex(mappedServers[preferredServer].items, targetEpisode);
    if (epIdx !== -1 && mappedServers[preferredServer].items[epIdx]?.m3u8) {
      return { serverIndex: preferredServer, episodeIndex: epIdx };
    }
  }

  // Prefer a matching episode that has a direct HLS (m3u8) stream for Watch Party sync
  for (let i = 0; i < mappedServers.length; i += 1) {
    const epIdx = findEpisodeIndex(mappedServers[i].items, targetEpisode);
    if (epIdx !== -1 && mappedServers[i].items[epIdx]?.m3u8) {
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

  const firstHlsServer = mappedServers.findIndex((s) => s.items.some((ep) => Boolean(ep?.m3u8)));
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

export default function WatchPartyClient({ roomCode, initialRoomMeta = null, initialMovieDetail = null }) {
  const { data: session, status: sessionStatus } = useSession();
  const isMobile = useMediaQuery('(max-width: 767px)') === true;

  const [roomStatus, setRoomStatus] = useState(() => (initialRoomMeta ? 'active' : 'closed'));
  const [room, setRoom] = useState(() => (initialRoomMeta ? {
    ...initialRoomMeta,
    isHost: false,
    playback: { isPlaying: false, currentTime: 0, updatedAt: new Date().toISOString() },
  } : null));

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

  const [messages, setMessages] = useState([]);
  const [danmakuItems, setDanmakuItems] = useState([]);
  const [danmakuEnabled, setDanmakuEnabled] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isClosingRoom, setIsClosingRoom] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [playerMode, setPlayerMode] = useState('hls');
  const [needsUnmuteSync, setNeedsUnmuteSync] = useState(false);
  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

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
  const remoteSyncUnlockTimerRef = useRef(null);
  const isHostRef = useRef(false);
  const danmakuEnabledRef = useRef(danmakuEnabled);

  useEffect(() => {
    danmakuEnabledRef.current = danmakuEnabled;
  }, [danmakuEnabled]);

  const currentUserId = session?.user?.id || session?.user?.email || '';
  const isHost = Boolean(room?.isHost);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);
  const currentEpisodes = useMemo(() => servers[selectedServer]?.items || [], [servers, selectedServer]);
  const episodeChunks = useMemo(() => chunkEpisodes(currentEpisodes, 20), [currentEpisodes]);
  const currentEp = useMemo(() => currentEpisodes[selectedEpisode] || null, [currentEpisodes, selectedEpisode]);
  const epName = currentEp?.name || room?.episodeSlug || '';
  const loginHref = useMemo(() => authHref('/login', `/watch-party/${encodeURIComponent(roomCode)}`), [roomCode]);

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
    if (movie && movie.slug === slug && (selectedProvider === 'auto' || selectedProvider === movie.provider)) {
      return;
    }

    let active = true;
    const loadMovie = async () => {
      setIsLoadingMovie(true);
      try {
        // Prefer KKPhim first in Watch Party when auto/nguonc lacks m3u8 so <video> + hls.js can sync.
        const preferred = selectedProvider === 'auto' ? 'kkphim' : selectedProvider;
        let detail = await getMovieDetail(slug, preferred);
        if ((!detail?.movie || !movieHasM3u8(detail.movie)) && selectedProvider === 'auto') {
          const fallback = await getMovieDetail(slug, preferred === 'kkphim' ? 'nguonc' : 'kkphim');
          if (fallback?.movie && (movieHasM3u8(fallback.movie) || !detail?.movie)) {
            detail = fallback;
          }
        }
        if (!active || !detail?.movie) return;
        primeMovieDetailCache(slug, detail);
        const mapped = mapMovieServers(detail.movie);
        const resolved = resolveEpisodeSelection(mapped, room?.episodeSlug || '', room?.serverName || '');
        setMovie(detail.movie);
        setServers(mapped);
        setSelectedServer(resolved.serverIndex);
        setSelectedEpisode(resolved.episodeIndex);
        setActiveChunk(Math.floor(resolved.episodeIndex / 20));
      } catch (err) {
        console.error('[watch-party] Movie load error:', err);
      } finally {
        if (active) setIsLoadingMovie(false);
      }
    };

    loadMovie();
    return () => { active = false; };
  }, [room?.movieSlug, room?.episodeSlug, room?.serverName, selectedProvider, movie]);

  // Apply remote playback state to viewer's <video> element with drift compensation & autoplay fallback
  const syncViewerVideo = useCallback(async (playback, serverTimeIso, options = {}) => {
    if (!playback || isHostRef.current) return;
    const { force = false, unmute = false } = options;

    const serverMs = serverTimeIso ? new Date(serverTimeIso).getTime() : Date.now();
    const updatedMs = playback.updatedAt ? new Date(playback.updatedAt).getTime() : serverMs;
    const elapsedSec = playback.isPlaying ? Math.max(0, (serverMs - updatedMs) / 1000) : 0;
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

    try {
      const drift = Math.abs(video.currentTime - targetTime);
      const shouldSeek = force || (!hasInitialSyncedRef.current && drift > 0.5) || drift > VIEWER_DRIFT_THRESHOLD_SEC;

      if (shouldSeek && Number.isFinite(targetTime) && !video.seeking) {
        const clampedTime = Number.isFinite(video.duration) && video.duration > 1
          ? Math.min(targetTime, Math.max(0, video.duration - 0.5))
          : targetTime;
        video.currentTime = clampedTime;
      }
      hasInitialSyncedRef.current = true;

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
        setNeedsUnmuteSync(false);
      }
    } finally {
      remoteSyncUnlockTimerRef.current = window.setTimeout(() => {
        isApplyingRemoteSyncRef.current = false;
        remoteSyncUnlockTimerRef.current = null;
      }, 250);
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

    el.addEventListener('loadedmetadata', applyLatestRemote);
    videoCleanupRef.current = () => {
      el.removeEventListener('loadedmetadata', applyLatestRemote);
    };

    if (el.readyState >= 1) {
      applyLatestRemote();
    }
  }, [syncViewerVideo]);

  useEffect(() => {
    return () => {
      if (videoCleanupRef.current) videoCleanupRef.current();
      if (remoteSyncUnlockTimerRef.current) clearTimeout(remoteSyncUnlockTimerRef.current);
    };
  }, []);

  const hostPatchInFlightRef = useRef(false);

  // Host PATCH helper (debounced for play/pause/seek, immediate for episode change / heartbeat)
  const sendHostPatch = useCallback(async (payload, { isHeartbeat = false } = {}) => {
    if (!roomCode) return;
    if (isHeartbeat && hostPatchInFlightRef.current) return;
    hostPatchInFlightRef.current = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), POLL_TIMEOUT_MS);
    try {
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (res.status === 404) {
        setRoomStatus('closed');
      }
    } catch {
      // Next heartbeat or action will re-sync
    } finally {
      clearTimeout(timeoutId);
      hostPatchInFlightRef.current = false;
    }
  }, [roomCode]);

  const scheduleHostPatch = useCallback((payload, immediate = false) => {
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
    }, HOST_SEEK_DEBOUNCE_MS);
  }, [sendHostPatch]);

  useEffect(() => {
    return () => {
      if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
    };
  }, []);

  const handlePlayStateChange = useCallback(({ isPlaying, currentTime, reason }) => {
    if (!isHostRef.current || isApplyingRemoteSyncRef.current || roomStatus !== 'active') return;
    const safeTime = Number.isFinite(currentTime) ? currentTime : (videoElRef.current?.currentTime || 0);
    const immediate = reason === 'play' || reason === 'pause';
    scheduleHostPatch({ isPlaying: Boolean(isPlaying), currentTime: safeTime }, immediate);
  }, [roomStatus, scheduleHostPatch]);

  // Host heartbeat every 6s while playing and tab is visible (non-overlapping)
  useEffect(() => {
    if (!isHost || roomStatus !== 'active' || sessionStatus !== 'authenticated') return;

    let cancelled = false;
    let timerId = null;

    const scheduleNext = () => {
      if (cancelled) return;
      timerId = setTimeout(async () => {
        if (cancelled) return;
        if (document.visibilityState === 'visible') {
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
        }
        scheduleNext();
      }, HOST_HEARTBEAT_MS);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [isHost, roomStatus, sessionStatus, sendHostPatch]);

  // Smart Polling (recursive setTimeout with timeout + exponential backoff) for room state + incremental chat/danmaku
  const pollRoom = useEffectEvent(async (signal) => {
    if (!roomCode || sessionStatus !== 'authenticated') return true;
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), POLL_TIMEOUT_MS);
    const combinedSignal = signal
      ? AbortSignal.any([signal, timeoutController.signal])
      : timeoutController.signal;
    try {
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
      if (data.status === 'closed' || !data.room) {
        setRoomStatus('closed');
        return true;
      }

      setRoomStatus('active');
      isHostRef.current = Boolean(data.room.isHost);
      setRoom(data.room);

      // Viewer sync: provider + episode + playback
      if (!data.room.isHost) {
        if (
          data.room.provider &&
          ['nguonc', 'kkphim'].includes(data.room.provider) &&
          data.room.provider !== selectedProvider &&
          movie?.provider !== data.room.provider
        ) {
          setSelectedProvider(data.room.provider);
        }

        let switchedEpisode = false;
        if (data.room.episodeSlug && servers.length > 0) {
          const currentMatchKey = normalizeEpisodeMatchKey(currentEp?.name || currentEp?.slug || '');
          const remoteMatchKey = normalizeEpisodeMatchKey(data.room.episodeSlug);
          if (remoteMatchKey && remoteMatchKey !== currentMatchKey) {
            const resolved = resolveEpisodeSelection(servers, data.room.episodeSlug, data.room.serverName);
            setSelectedServer(resolved.serverIndex);
            setSelectedEpisode(resolved.episodeIndex);
            setActiveChunk(Math.floor(resolved.episodeIndex / 20));
            switchedEpisode = true;
            toast(`Chủ phòng đã chuyển sang tập ${data.room.episodeSlug}`);
          }
        }
        syncViewerVideo(data.room.playback, data.serverTime, { force: switchedEpisode });
      }

      // Messages + Danmaku
      const incoming = Array.isArray(data.messages) ? data.messages : [];
      if (incoming.length > 0) {
        const fresh = incoming.filter((msg) => {
          if (!msg?.id || seenMessageIdsRef.current.has(msg.id)) return false;
          seenMessageIdsRef.current.add(msg.id);
          return true;
        });

        const newestTs = incoming[incoming.length - 1]?.createdAt;
        if (newestTs) lastMessageAtRef.current = newestTs;

        if (fresh.length > 0) {
          setMessages((prev) => [...prev, ...fresh].slice(-MAX_CHAT_ITEMS));
          if (initializedMessagesRef.current) {
            enqueueDanmaku(fresh);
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
    }
  });

  useEffect(() => {
    if (sessionStatus !== 'authenticated' || !roomCode || roomStatus === 'closed') return;

    let cancelled = false;
    let inFlight = false;
    let consecutiveFailures = 0;
    let timerId = null;
    const lifecycleController = new AbortController();

    const scheduleNext = () => {
      if (cancelled) return;
      if (timerId) clearTimeout(timerId);
      const delay = consecutiveFailures === 0
        ? POLL_INTERVAL_MS
        : Math.min(POLL_MAX_BACKOFF_MS, POLL_INTERVAL_MS * (2 ** consecutiveFailures));
      timerId = setTimeout(() => {
        if (cancelled) return;
        if (document.visibilityState === 'visible') {
          void runPoll();
        } else {
          scheduleNext();
        }
      }, delay);
    };

    const runPoll = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      const ok = await pollRoom(lifecycleController.signal);
      inFlight = false;
      if (cancelled) return;
      consecutiveFailures = ok ? 0 : Math.min(consecutiveFailures + 1, 3);
      scheduleNext();
    };

    timerId = setTimeout(() => {
      void runPoll();
    }, 0);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !inFlight) {
        if (timerId) clearTimeout(timerId);
        void runPoll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      lifecycleController.abort();
      if (timerId) clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [sessionStatus, roomCode, roomStatus]);

  // Host episode & server handlers
  const handleEpisodeChange = useCallback((index, nextEpName) => {
    if (!isHost || index === selectedEpisode) return;
    setSelectedEpisode(index);
    setActiveChunk(Math.floor(index / 20));
    scheduleHostPatch({
      episodeSlug: nextEpName || currentEpisodes[index]?.slug || String(index + 1),
      serverName: servers[selectedServer]?.server_name || '',
      currentTime: 0,
      isPlaying: false,
    }, true);
  }, [isHost, selectedEpisode, scheduleHostPatch, currentEpisodes, servers, selectedServer]);

  const handleServerChange = useCallback((index) => {
    if (!isHost || index === selectedServer) return;
    const server = servers[index];
    if (!server?.items.length) return;
    const match = findEpisodeIndex(server.items, currentEp?.name);
    const episodeIndex = Math.max(0, match);
    setSelectedServer(index);
    setSelectedEpisode(episodeIndex);
    setActiveChunk(Math.floor(episodeIndex / 20));
    scheduleHostPatch({
      episodeSlug: server.items[episodeIndex]?.name || '',
      serverName: server.server_name || '',
      currentTime: videoElRef.current?.currentTime || 0,
      isPlaying: Boolean(videoElRef.current && !videoElRef.current.paused),
    }, true);
  }, [isHost, selectedServer, servers, currentEp?.name, scheduleHostPatch]);

  // Send chat / danmaku message
  const handleSendMessage = useCallback(async () => {
    const content = draft.trim();
    if (!content || isSending || roomStatus !== 'active') return;
    if (content.length > 200) {
      toast.error('Bình luận tối đa 200 ký tự.');
      return;
    }

    setIsSending(true);
    setSendError('');
    try {
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 404) {
        setRoomStatus('closed');
        return;
      }
      if (!res.ok) {
        const msg = data.error || 'Không thể gửi bình luận.';
        setSendError(msg);
        toast.error(msg);
        return;
      }
      if (data.message && !seenMessageIdsRef.current.has(data.message.id)) {
        seenMessageIdsRef.current.add(data.message.id);
        lastMessageAtRef.current = data.message.createdAt;
        setMessages((prev) => [...prev, data.message].slice(-MAX_CHAT_ITEMS));
        enqueueDanmaku([data.message]);
      }
      setDraft('');
      setSendError('');
    } catch {
      const msg = 'Mất kết nối mạng, chưa gửi được bình luận.';
      setSendError(msg);
      toast.error(msg);
    } finally {
      setIsSending(false);
    }
  }, [draft, isSending, roomStatus, roomCode, enqueueDanmaku]);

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

  const handleProviderChange = useCallback((nextProvider) => {
    setSelectedProvider(nextProvider);
    if (isHostRef.current && ['nguonc', 'kkphim', 'auto'].includes(nextProvider)) {
      scheduleHostPatch({
        provider: nextProvider,
        currentTime: videoElRef.current?.currentTime || 0,
        isPlaying: Boolean(videoElRef.current && !videoElRef.current.paused),
      }, true);
    }
  }, [scheduleHostPatch]);

  const handleManualViewerSync = useCallback(async ({ unmute = false } = {}) => {
    if (isHostRef.current || isManualSyncing) return;
    setIsManualSyncing(true);
    try {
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
      if (data.room?.playback) {
        setRoom(data.room);
        await syncViewerVideo(data.room.playback, data.serverTime, { force: true, unmute });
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
      <div data-glass-lite="" className="w-full min-h-[70vh] flex items-center justify-center px-4 py-10">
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
      <div data-glass-lite="" className="w-full min-h-[70vh] flex items-center justify-center px-4 py-10">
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

  const playerOverlay = (
    <>
      <DanmakuOverlay
        items={danmakuItems}
        enabled={danmakuEnabled}
        currentUserId={currentUserId}
        isMobile={isMobile}
        onComplete={handleDanmakuComplete}
      />

      {/* Fullscreen Watch Party toggle — keeps Danmaku visible inside fullscreen */}
      {playerMode === 'hls' && (
        <div className="absolute right-2.5 top-2.5 z-30 pointer-events-auto">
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
      className="w-full min-h-[100dvh] bg-transparent text-white font-sans antialiased pb-6"
      style={{ fontFamily: 'var(--font-main)' }}
    >
      {/* HOST CLOSE ROOM CONFIRMATION DIALOG (SHARED BY DESKTOP BUTTON & MOBILE MENU) */}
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

      {/* DESKTOP & TABLET TOP BAR (SINGLE ROW ON DESKTOP, ZERO LAYOUT SHIFT) */}
      <div className="max-w-[1720px] mx-auto pt-1 md:pt-2 pb-3 md:pb-4 space-y-2.5">
        <div className="hidden md:flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <GlassButton
              asChild
              size="md"
              material="tinted"
              className="min-h-[44px] bg-white/10 text-white"
              icon={<ArrowLeft className="size-4" />}
            >
              <Link href={returnWatchUrl}>Xem thường</Link>
            </GlassButton>

            <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 text-xs font-semibold tracking-wider text-white">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              <span className="font-mono">{roomCode}</span>
            </span>

            <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 text-xs font-medium text-white/85 max-w-[200px]">
              {isHost ? (
                <>
                  <Crown className="size-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                  <span className="truncate">Chủ phòng</span>
                </>
              ) : (
                <>
                  <Users className="size-3.5 text-white/70 shrink-0" aria-hidden="true" />
                  <span className="truncate">Host: {room?.hostName || 'Chủ phòng'}</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isHost && playerMode === 'hls' && (
              <GlassButton
                size="md"
                material="tinted"
                disabled={isManualSyncing}
                onClick={() => handleManualViewerSync({ unmute: true })}
                className="min-h-[44px] bg-white text-black"
                icon={<RefreshCw className={`size-4 ${isManualSyncing ? 'animate-spin' : ''}`} />}
              >
                Đồng bộ ngay
              </GlassButton>
            )}

            <GlassButton
              size="md"
              material="tinted"
              onClick={toggleDanmaku}
              className={`min-h-[44px] ${danmakuEnabled ? 'bg-white/15 text-white' : 'bg-white/[0.05] text-white/60'}`}
              icon={danmakuEnabled ? <MessageSquareText className="size-4" /> : <MessageSquareOff className="size-4" />}
            >
              Chữ trôi
            </GlassButton>

            <GlassButton
              size="md"
              material="tinted"
              onClick={handleCopyInvite}
              className="min-h-[44px] bg-white/12 text-white"
              icon={copiedLink ? <Check className="size-4 text-emerald-300" /> : <Link2 className="size-4" />}
            >
              {copiedLink ? 'Đã copy' : 'Copy link'}
            </GlassButton>

            <GlassButton
              size="md"
              material="tinted"
              onClick={() => setChatOpen((prev) => !prev)}
              className={`min-h-[44px] ${chatOpen ? 'bg-white/15 text-white' : 'bg-white/[0.05] text-white/80'}`}
              icon={<MessagesSquare className="size-4" />}
            >
              {chatOpen ? 'Thu gọn chat' : 'Mở chat'}
            </GlassButton>

            {isHost && (
              <GlassButton
                size="md"
                material="tinted"
                onClick={() => setCloseDialogOpen(true)}
                className="min-h-[44px] bg-red-500/20 text-red-200 border border-red-400/30"
                icon={<Power className="size-4" />}
              >
                Đóng phòng
              </GlassButton>
            )}
          </div>
        </div>

        {/* MOVIE TITLE + EPISODE ROW (COMPACT ON MOBILE) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <h1 className="truncate text-base sm:text-lg md:text-2xl font-semibold">
              {movie?.name || room?.movieName || 'Đang tải phim…'}
            </h1>
            {epName && (
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55 shrink-0">
                Tập {epName}
              </span>
            )}
          </div>
          <span className="md:hidden inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-[11px] font-semibold font-mono text-white/90 shrink-0">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
            {roomCode}
          </span>
        </div>
      </div>

      {/* MAIN RESPONSIVE GRID: DESKTOP 2-COL | TABLET LANDSCAPE 2-COL | MOBILE & TABLET PORTRAIT STICKY VIDEO + CHAT */}
      <div className="wp-main-grid w-full max-w-[1720px] mx-auto" data-chat-open={chatOpen ? 'true' : 'false'}>
        {/* LEFT / TOP COLUMN: STICKY VIDEO + MOBILE THUMB BAR + QUICK DANMAKU + EPISODES */}
        <div className="min-w-0 w-full space-y-3.5 md:space-y-4">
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
                resumeSeconds={0}
                overlay={playerOverlay}
                frameRef={playerFrameRef}
                onVideoElement={handleVideoElement}
                onPlayStateChange={handlePlayStateChange}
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
                className="min-h-[44px] min-w-[44px] !px-0 justify-center [--glass-tint:#ffffff] [--glass-cover:0.12] !text-white shrink-0"
              >
                <MoreHorizontal className="size-4" />
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="w-56">
                <GlassDropdownMenuItem onSelect={handleCopyInvite}>
                  <span className="flex items-center justify-between w-full gap-2">
                    <span>Mã phòng</span>
                    <span className="font-mono font-semibold">{roomCode}</span>
                  </span>
                </GlassDropdownMenuItem>
                <GlassDropdownMenuItem onSelect={() => setChatOpen((prev) => !prev)}>
                  {chatOpen ? 'Thu gọn khung chat' : `Mở khung chat (${messages.length})`}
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

          {/* QUICK DANMAKU BAR (SHOWN ON DESKTOP/TABLET, OR ON MOBILE WHEN CHAT IS COLLAPSED) */}
          <div className={`${chatOpen ? 'hidden md:flex' : 'flex'} cinema-panel rounded-2xl p-3 flex-col sm:flex-row items-stretch sm:items-center gap-2.5`}>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2 flex-1 min-w-0"
            >
              <input
                type="text"
                value={draft}
                maxLength={200}
                onChange={(event) => {
                  if (sendError) setSendError('');
                  setDraft(event.target.value);
                }}
                placeholder="Bắn bình luận trôi lên màn hình…"
                aria-label="Gửi bình luận trôi nhanh"
                className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 text-[16px] sm:text-sm text-white placeholder:text-white/40 focus:border-white/35 focus:outline-none transition-colors"
              />
              <GlassButton
                type="submit"
                size="md"
                material="tinted"
                disabled={isSending || draft.trim().length === 0}
                className="min-h-[44px] bg-white text-black shrink-0"
                icon={<Send className="size-4" />}
              >
                Gửi
              </GlassButton>
            </form>
            <div className="text-[11px] text-white/55 px-1 sm:text-right shrink-0">
              {playerMode === 'embed'
                ? 'Nguồn iframe: tự bấm Play để khớp giờ'
                : isHost
                  ? 'Bạn là Chủ phòng — toàn quyền điều khiển'
                  : 'Đang tự động đồng bộ theo Chủ phòng'}
            </div>
          </div>

          {/* EMBED IFRAME NOTICE */}
          {playerMode === 'embed' && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 leading-relaxed">
              <strong>Lưu ý nguồn phát:</strong> Tập phim này hiện chỉ có nguồn nhúng <code>iframe</code> (không có link HLS trực tiếp <code>m3u8</code>). Do chính sách bảo mật cross-origin của trình duyệt, tiến độ Play/Pause/Tua không thể tự đồng bộ trên iframe — hãy thử chuyển sang nguồn <strong>KKPhim</strong> nếu có; khung chat và bình luận trôi vẫn hoạt động bình thường.
            </div>
          )}

          {/* ROLE INDICATOR FOR VIEWER */}
          {movie && !isHost && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-white/75 flex items-center justify-between gap-3">
              <span className="leading-snug">
                Đang đồng bộ theo Chủ phòng <strong className="text-white">{room?.hostName}</strong>. Nếu bị lệch, bấm <strong>Đồng bộ</strong>.
              </span>
              <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/12 border border-emerald-400/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                Live Sync
              </span>
            </div>
          )}

          {/* MOBILE & TABLET PORTRAIT CHAT SLOT: PLACED RIGHT UNDER PLAYER BEFORE EPISODES/METADATA */}
          {chatOpen && (
            <div className="wp-chat-stacked">
              <WatchPartyChat
                messages={messages}
                hostId={room?.hostId}
                currentUserId={currentUserId}
                draft={draft}
                onDraftChange={setDraft}
                onSend={handleSendMessage}
                isSending={isSending}
                sendError={sendError}
                onClearError={() => setSendError('')}
                onClose={() => setChatOpen(false)}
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
        {chatOpen && (
          <aside className="wp-chat-aside min-w-0 w-full sticky top-[calc(var(--header-clearance)+16px)]">
            <WatchPartyChat
              messages={messages}
              hostId={room?.hostId}
              currentUserId={currentUserId}
              draft={draft}
              onDraftChange={setDraft}
              onSend={handleSendMessage}
              isSending={isSending}
              sendError={sendError}
              onClearError={() => setSendError('')}
              onClose={() => setChatOpen(false)}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
