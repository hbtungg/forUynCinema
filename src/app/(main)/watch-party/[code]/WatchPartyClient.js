'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Crown,
  Link2,
  Loader2,
  Lock,
  MessageSquareOff,
  MessageSquareText,
  MessagesSquare,
  Play,
  Power,
  Send,
  Users,
} from 'lucide-react';
import WatchPlayer from '@/components/watch/WatchPlayer';
import WatchTabs from '@/components/watch/WatchTabs';
import WatchMetadata from '@/components/watch/WatchMetadata';
import DanmakuOverlay, { DANMAKU_LANE_COUNT } from '@/components/watch-party/DanmakuOverlay';
import WatchPartyChat from '@/components/watch-party/WatchPartyChat';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from '@/components/liquid-glass/glass-dialog';
import { toast } from '@/components/liquid-glass/glass-toast';
import { getMovieDetail, primeMovieDetailCache } from '@/lib/movies';
import { authHref } from '@/lib/authNavigation';
import { watchHref } from '@/lib/watchNavigation';

const POLL_INTERVAL_MS = 2500;
const HOST_HEARTBEAT_MS = 6000;
const HOST_PATCH_DEBOUNCE_MS = 400;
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

function resolveEpisodeSelection(mappedServers, targetEpisode, targetServerName) {
  if (!mappedServers.length) return { serverIndex: 0, episodeIndex: 0 };

  const preferredServer = targetServerName
    ? mappedServers.findIndex((s) => s.server_name === targetServerName)
    : -1;

  if (preferredServer !== -1) {
    const epIdx = findEpisodeIndex(mappedServers[preferredServer].items, targetEpisode);
    if (epIdx !== -1) return { serverIndex: preferredServer, episodeIndex: epIdx };
  }

  for (let i = 0; i < mappedServers.length; i += 1) {
    const epIdx = findEpisodeIndex(mappedServers[i].items, targetEpisode);
    if (epIdx !== -1) return { serverIndex: i, episodeIndex: epIdx };
  }

  return { serverIndex: preferredServer !== -1 ? preferredServer : 0, episodeIndex: 0 };
}

export default function WatchPartyClient({ roomCode, initialRoomMeta = null, initialMovieDetail = null }) {
  const { data: session, status: sessionStatus } = useSession();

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
  const [copiedLink, setCopiedLink] = useState(false);
  const [isClosingRoom, setIsClosingRoom] = useState(false);
  const [playerMode, setPlayerMode] = useState('hls');
  const [needsSyncTap, setNeedsSyncTap] = useState(false);

  const videoElRef = useRef(null);
  const seenMessageIdsRef = useRef(new Set());
  const lastMessageAtRef = useRef(null);
  const initializedMessagesRef = useRef(false);
  const laneFreeAtRef = useRef(Array.from({ length: DANMAKU_LANE_COUNT }, () => 0));
  const patchTimerRef = useRef(null);
  const pendingPatchRef = useRef(null);
  const latestRemotePlaybackRef = useRef(null);
  const isApplyingRemoteSyncRef = useRef(false);
  const danmakuEnabledRef = useRef(danmakuEnabled);

  useEffect(() => {
    danmakuEnabledRef.current = danmakuEnabled;
  }, [danmakuEnabled]);

  const currentUserId = session?.user?.id || session?.user?.email || '';
  const isHost = Boolean(room?.isHost);
  const currentEpisodes = useMemo(() => servers[selectedServer]?.items || [], [servers, selectedServer]);
  const episodeChunks = useMemo(() => chunkEpisodes(currentEpisodes, 20), [currentEpisodes]);
  const currentEp = useMemo(() => currentEpisodes[selectedEpisode] || null, [currentEpisodes, selectedEpisode]);
  const epName = currentEp?.name || room?.episodeSlug || '';
  const loginHref = useMemo(() => authHref('/login', `/watch-party/${encodeURIComponent(roomCode)}`), [roomCode]);

  const enqueueDanmaku = useCallback((incomingMessages) => {
    if (!danmakuEnabledRef.current || !incomingMessages.length) return;
    const now = Date.now();
    const additions = incomingMessages.map((msg) => {
      const lanes = laneFreeAtRef.current;
      let chosenLane = 0;
      let earliestTime = Infinity;
      for (let i = 0; i < lanes.length; i += 1) {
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
      const durationSec = Math.max(7.5, Math.min(12, 8.2 + msg.content.length * 0.035));
      lanes[chosenLane] = now + Math.max(2200, Math.min(4800, 1800 + msg.content.length * 38));

      return {
        ...msg,
        lane: chosenLane,
        durationSec: Number(durationSec.toFixed(2)),
        renderKey: `${msg.id}-${now}-${Math.random().toString(36).slice(2, 7)}`,
      };
    });

    setDanmakuItems((prev) => [...prev, ...additions].slice(-MAX_ACTIVE_DANMAKU));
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
        const providerParam = selectedProvider === 'auto' ? null : selectedProvider;
        const detail = await getMovieDetail(slug, providerParam);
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

  // Apply remote playback state to viewer's <video> element
  const syncViewerVideo = useCallback((playback, serverTimeIso) => {
    if (!playback) return;
    const serverMs = serverTimeIso ? new Date(serverTimeIso).getTime() : Date.now();
    const updatedMs = playback.updatedAt ? new Date(playback.updatedAt).getTime() : serverMs;
    const elapsedSec = playback.isPlaying ? Math.max(0, (serverMs - updatedMs) / 1000) : 0;
    const targetTime = Math.max(0, (Number(playback.currentTime) || 0) + elapsedSec);

    latestRemotePlaybackRef.current = {
      isPlaying: Boolean(playback.isPlaying),
      targetTime,
      syncedAt: Date.now(),
    };

    const video = videoElRef.current;
    if (!video || video.readyState < 1) return;

    isApplyingRemoteSyncRef.current = true;
    try {
      const drift = Math.abs(video.currentTime - targetTime);
      if (drift > VIEWER_DRIFT_THRESHOLD_SEC && Number.isFinite(targetTime)) {
        const clampedTime = Number.isFinite(video.duration) && video.duration > 1
          ? Math.min(targetTime, Math.max(0, video.duration - 0.5))
          : targetTime;
        video.currentTime = clampedTime;
      }

      if (playback.isPlaying && video.paused) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise
            .then(() => setNeedsSyncTap(false))
            .catch(() => setNeedsSyncTap(true));
        }
      } else if (!playback.isPlaying && !video.paused) {
        video.pause();
        setNeedsSyncTap(false);
      }
    } finally {
      window.setTimeout(() => {
        isApplyingRemoteSyncRef.current = false;
      }, 150);
    }
  }, []);

  const handleVideoElement = useCallback((el) => {
    videoElRef.current = el;
    if (el && !isHost && latestRemotePlaybackRef.current) {
      const { isPlaying, targetTime, syncedAt } = latestRemotePlaybackRef.current;
      const extraElapsed = isPlaying ? Math.max(0, (Date.now() - syncedAt) / 1000) : 0;
      const applyOnceReady = () => {
        syncViewerVideo(
          { isPlaying, currentTime: targetTime + extraElapsed, updatedAt: new Date().toISOString() },
          new Date().toISOString()
        );
      };
      if (el.readyState >= 1) {
        applyOnceReady();
      } else {
        el.addEventListener('loadedmetadata', applyOnceReady, { once: true });
      }
    }
  }, [isHost, syncViewerVideo]);

  // Host PATCH helper (debounced for play/pause/seek, immediate for episode change / heartbeat)
  const sendHostPatch = useCallback(async (payload) => {
    if (!roomCode) return;
    try {
      const res = await fetch(`/api/watch-party/${encodeURIComponent(roomCode)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 404) {
        setRoomStatus('closed');
      }
    } catch {
      // Next heartbeat or action will re-sync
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
    }, HOST_PATCH_DEBOUNCE_MS);
  }, [sendHostPatch]);

  useEffect(() => {
    return () => {
      if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
    };
  }, []);

  const handlePlayStateChange = useCallback(({ isPlaying, currentTime }) => {
    if (!isHost || isApplyingRemoteSyncRef.current || roomStatus !== 'active') return;
    scheduleHostPatch({ isPlaying, currentTime });
  }, [isHost, roomStatus, scheduleHostPatch]);

  // Host heartbeat every 6s while playing and tab is visible
  useEffect(() => {
    if (!isHost || roomStatus !== 'active' || sessionStatus !== 'authenticated') return;

    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const video = videoElRef.current;
      if (!video || video.paused || !Number.isFinite(video.currentTime)) return;
      sendHostPatch({
        isPlaying: true,
        currentTime: video.currentTime,
      });
    }, HOST_HEARTBEAT_MS);

    return () => clearInterval(timer);
  }, [isHost, roomStatus, sessionStatus, sendHostPatch]);

  // Smart Polling (every 2.5s when tab is visible) for room state + incremental chat/danmaku
  const pollRoom = useEffectEvent(async () => {
    if (!roomCode || sessionStatus !== 'authenticated') return;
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
      if (!res.ok) return;

      const data = await res.json();
      if (data.status === 'closed' || !data.room) {
        setRoomStatus('closed');
        return;
      }

      setRoomStatus('active');
      setRoom(data.room);

      // Viewer sync: episode + playback
      if (!data.room.isHost) {
        if (data.room.episodeSlug && servers.length > 0) {
          const currentMatchKey = normalizeEpisodeMatchKey(currentEp?.name || currentEp?.slug || '');
          const remoteMatchKey = normalizeEpisodeMatchKey(data.room.episodeSlug);
          if (remoteMatchKey && remoteMatchKey !== currentMatchKey) {
            const resolved = resolveEpisodeSelection(servers, data.room.episodeSlug, data.room.serverName);
            setSelectedServer(resolved.serverIndex);
            setSelectedEpisode(resolved.episodeIndex);
            setActiveChunk(Math.floor(resolved.episodeIndex / 20));
            toast(`Chủ phòng đã chuyển sang tập ${data.room.episodeSlug}`);
          }
        }
        syncViewerVideo(data.room.playback, data.serverTime);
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
    } catch {
      // Transient network hiccup; next poll will recover
    }
  });

  useEffect(() => {
    if (sessionStatus !== 'authenticated' || !roomCode || roomStatus === 'closed') return;

    const initialTimer = setTimeout(() => {
      pollRoom();
    }, 0);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pollRoom();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pollRoom();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalId);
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
        toast.error(data.error || 'Không thể gửi bình luận.');
        return;
      }
      if (data.message && !seenMessageIdsRef.current.has(data.message.id)) {
        seenMessageIdsRef.current.add(data.message.id);
        lastMessageAtRef.current = data.message.createdAt;
        setMessages((prev) => [...prev, data.message].slice(-MAX_CHAT_ITEMS));
        enqueueDanmaku([data.message]);
      }
      setDraft('');
    } catch {
      toast.error('Lỗi kết nối, chưa gửi được bình luận.');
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

  const handleManualViewerSync = useCallback(() => {
    const video = videoElRef.current;
    if (!video || !latestRemotePlaybackRef.current) return;
    const { targetTime, syncedAt, isPlaying } = latestRemotePlaybackRef.current;
    const extra = isPlaying ? Math.max(0, (Date.now() - syncedAt) / 1000) : 0;
    video.currentTime = targetTime + extra;
    video.play().then(() => setNeedsSyncTap(false)).catch(() => {});
  }, []);

  const returnWatchUrl = room?.movieSlug
    ? watchHref({ slug: room.movieSlug, episode: epName || room.episodeSlug, provider: room.provider })
    : '/home';

  // 1. Auth loading
  if (sessionStatus === 'loading') {
    return (
      <div className="w-full min-h-[65vh] flex flex-col items-center justify-center gap-3 text-white/80">
        <Loader2 className="size-6 animate-spin" aria-hidden="true" />
        <p className="text-sm">Đang kết nối phòng xem chung…</p>
      </div>
    );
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
        onComplete={handleDanmakuComplete}
      />
      {!isHost && needsSyncTap && (
        <div className="absolute inset-x-0 bottom-14 z-30 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto">
            <GlassButton
              size="md"
              material="tinted"
              onClick={handleManualViewerSync}
              className="bg-white text-black shadow-lg"
              icon={<Play className="size-4 fill-current" />}
            >
              Nhấn để đồng bộ phát cùng chủ phòng
            </GlassButton>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div
      data-glass-lite=""
      className="w-full min-h-screen bg-transparent text-white font-sans antialiased pb-6"
      style={{ fontFamily: 'var(--font-main)' }}
    >
      {/* HEADER BAR: ROOM INFO + LIQUID GLASS CONTROLS */}
      <div className="max-w-[1720px] mx-auto pt-2 pb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <GlassButton
              asChild
              size="sm"
              material="tinted"
              className="bg-white/10 text-white"
              icon={<ArrowLeft className="size-4" />}
            >
              <Link href={returnWatchUrl}>Xem thường</Link>
            </GlassButton>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-semibold tracking-wider text-white">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              <span>PHÒNG {roomCode}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white/80">
              {isHost ? (
                <>
                  <Crown className="size-3.5 text-amber-300" aria-hidden="true" />
                  <span>Bạn là Chủ phòng</span>
                </>
              ) : (
                <>
                  <Users className="size-3.5 text-white/70" aria-hidden="true" />
                  <span>Host: {room?.hostName || 'Chủ phòng'}</span>
                </>
              )}
            </span>
          </div>

          {/* TOOLBAR BUTTONS */}
          <div className="flex flex-wrap items-center gap-2">
            <GlassButton
              size="sm"
              material="tinted"
              onClick={() => {
                setDanmakuEnabled((prev) => {
                  const next = !prev;
                  if (!next) setDanmakuItems([]);
                  return next;
                });
              }}
              className={danmakuEnabled ? 'bg-white/15 text-white' : 'bg-white/[0.05] text-white/60'}
              icon={danmakuEnabled ? <MessageSquareText className="size-4" /> : <MessageSquareOff className="size-4" />}
            >
              {danmakuEnabled ? 'Chữ trôi: Bật' : 'Chữ trôi: Tắt'}
            </GlassButton>

            <GlassButton
              size="sm"
              material="tinted"
              onClick={() => setChatOpen((prev) => !prev)}
              className={chatOpen ? 'bg-white/15 text-white' : 'bg-white/[0.05] text-white/75'}
              icon={<MessagesSquare className="size-4" />}
            >
              {chatOpen ? 'Ẩn chat' : `Mở chat (${messages.length})`}
            </GlassButton>

            <GlassButton
              size="sm"
              material="tinted"
              onClick={handleCopyInvite}
              className="bg-white/12 text-white"
              icon={copiedLink ? <Check className="size-4 text-emerald-300" /> : <Link2 className="size-4" />}
            >
              {copiedLink ? 'Đã copy' : 'Copy link mời'}
            </GlassButton>

            {isHost && (
              <GlassDialog alert>
                <GlassDialogTrigger
                  size="sm"
                  material="tinted"
                  className="bg-red-500/20 text-red-200 border border-red-400/30"
                  icon={<Power className="size-4" />}
                >
                  Đóng phòng
                </GlassDialogTrigger>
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
          </div>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="break-words text-xl font-semibold md:text-2xl">
            {movie?.name || room?.movieName || 'Đang tải phim…'}
          </h1>
          {epName && (
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
              Tập {epName}
            </span>
          )}
        </div>
      </div>

      {/* MAIN GRID: PLAYER + COLLAPSIBLE CHAT */}
      <div
        className={`w-full max-w-[1720px] mx-auto grid grid-cols-1 gap-5 items-start ${
          chatOpen ? 'lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_360px]' : ''
        }`}
      >
        {/* LEFT COLUMN: PLAYER + QUICK DANMAKU INPUT + HOST EPISODES */}
        <div className="min-w-0 w-full space-y-4">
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
              onVideoElement={handleVideoElement}
              onPlayStateChange={handlePlayStateChange}
              onModeChange={setPlayerMode}
            />
          )}

          {/* QUICK DANMAKU BAR (ALWAYS ACCESSIBLE EVEN WHEN CHAT PANEL IS HIDDEN) */}
          <div className="cinema-panel rounded-2xl p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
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
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Bắn bình luận trôi lên màn hình…"
                aria-label="Gửi bình luận trôi nhanh"
                className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 text-[16px] sm:text-sm text-white placeholder:text-white/40 focus:border-white/35 focus:outline-none transition-colors"
              />
              <GlassButton
                type="submit"
                size="md"
                material="tinted"
                disabled={isSending || draft.trim().length === 0}
                className="bg-white text-black shrink-0"
                icon={<Send className="size-4" />}
              >
                Gửi
              </GlassButton>
            </form>
            <div className="text-[11px] text-white/55 px-1 sm:text-right shrink-0">
              {playerMode === 'embed'
                ? 'Nguồn nhúng: tự bấm Play để đồng bộ'
                : isHost
                  ? 'Bạn đang điều khiển phát phim'
                  : 'Tự đồng bộ theo Chủ phòng'}
            </div>
          </div>

          {/* HOST EPISODE SELECTOR / VIEWER STATUS */}
          {movie && isHost && (
            <div className="watch-episode-controls">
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
                setSelectedProvider={setSelectedProvider}
              />
            </div>
          )}

          {movie && !isHost && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-white/70 flex items-center justify-between gap-3">
              <span>Chủ phòng ({room?.hostName}) đang điều khiển phát, tạm dừng, tua và chuyển tập cho cả phòng.</span>
              <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/85">
                Đang đồng bộ
              </span>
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

        {/* RIGHT COLUMN: COLLAPSIBLE LIQUID GLASS CHAT */}
        {chatOpen && (
          <aside className="min-w-0 w-full lg:sticky lg:top-[calc(var(--header-clearance)+16px)]">
            <WatchPartyChat
              messages={messages}
              hostId={room?.hostId}
              currentUserId={currentUserId}
              draft={draft}
              onDraftChange={setDraft}
              onSend={handleSendMessage}
              isSending={isSending}
              onClose={() => setChatOpen(false)}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
