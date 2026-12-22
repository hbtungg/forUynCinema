"use client";

import { useState, useEffect, useRef, useCallback, useMemo, useEffectEvent, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { getMovieDetail, getRelatedMovies, primeMovieDetailCache } from "@/lib/movies";
import WatchPlayer from "@/components/watch/WatchPlayer";
import { StillWatchingOverlay, useStillWatchingGuard } from "@/components/watch/StillWatchingGuard";
import WatchMetadata from "@/components/watch/WatchMetadata";
import WatchTabs from "@/components/watch/WatchTabs";
import { authHref } from "@/lib/authNavigation";
import { watchHref } from "@/lib/watchNavigation";
import { formatEpisodeLabel } from "@/lib/formatEpisode";
import { useMediaQuery } from "@/lib/useMediaQuery";
import WatchRightEpList from "@/components/watch/WatchRightEpList";
import { Loader2, ArrowLeft, Users, SkipForward, X, HelpCircle, Share2 } from "lucide-react";
import {
  ThemeActionButton as GlassActionButton,
  ThemeButton as GlassButton,
  ThemeDialog as GlassDialog,
  ThemeDialogClose as GlassDialogClose,
  ThemeDialogContent as GlassDialogContent,
  ThemeDialogDescription as GlassDialogDescription,
  ThemeDialogFooter as GlassDialogFooter,
  ThemeDialogTitle as GlassDialogTitle,
  ThemeDialogTrigger as GlassDialogTrigger,
  toast,
} from "@/components/theme";

const RelatedMovies = dynamic(() => import("@/components/RelatedMovies"), {
  ssr: false,
  loading: () => (
    <div className="space-y-3 px-1.5 py-1" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 w-full h-14 bg-zinc-900/30 rounded-xl animate-pulse border border-white/5" />
      ))}
    </div>
  ),
});
const MovieCommunity = dynamic(() => import("@/components/MovieCommunity"), { ssr: false });

const AUTO_NEXT_STORAGE_KEY = "uynflix:autoNextEpisode";
const AUTO_NEXT_CHANGE_EVENT = "uyn:auto-next-change";
const AUTO_NEXT_COUNTDOWN_SECONDS = 5;

function subscribeAutoNext(callback) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event) => {
    if (!event.key || event.key === AUTO_NEXT_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(AUTO_NEXT_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(AUTO_NEXT_CHANGE_EVENT, callback);
  };
}

function getAutoNextSnapshot() {
  try {
    const saved = window.localStorage.getItem(AUTO_NEXT_STORAGE_KEY);
    return saved !== "0" && saved !== "false";
  } catch {
    return true;
  }
}

function getAutoNextServerSnapshot() {
  return true;
}

function chunkEpisodes(eps, size = 20) {
  const out = [];
  for (let i = 0; i < eps.length; i += size) out.push(eps.slice(i, i + size));
  return out;
}

function normalizeEpisodeMatchKey(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^(tap|ep)\s*/i, "")
    .replace(/[^a-z0-9]+/g, "")
    .replace(/^0+(\d)/, "$1")
    .trim();
}

function findEpisodeIndex(items = [], target = "") {
  const targetKey = normalizeEpisodeMatchKey(target);
  if (!targetKey) return -1;

  return items.findIndex((item) => {
    const candidateKeys = [item?.name, item?.title, item?.slug, item?.episode]
      .filter(Boolean)
      .map(normalizeEpisodeMatchKey);

    return candidateKeys.includes(targetKey);
  });
}

// 🚀 SỬA CHÍ MẠNG: Skeleton trong suốt đón Shader, gọt bỏ Header/Sidebar thừa
function WatchSkeleton() {
  return (
    <div className="w-full min-h-dvh bg-transparent text-[#ffffff] py-6 font-sans">
      <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_340px] gap-6">
        <div className="space-y-4">
          <div className="w-full aspect-video bg-white/[0.04] border border-white/5 rounded-2xl animate-pulse" />
          <div className="space-y-3">
            <div className="h-7 w-2/3 bg-white/[0.04] border border-white/5 rounded-lg animate-pulse" />
            <div className="h-4 w-1/3 bg-white/[0.04] border border-white/5 rounded-lg animate-pulse" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-12 bg-white/[0.04] border border-white/5 rounded-xl animate-pulse" />
          <div className="h-64 bg-white/[0.04] border border-white/5 rounded-2xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function mapMovieServers(rawMovie) {
  const rawEps = rawMovie?.episodes || [];
  return rawEps.map(srv => ({
    server_name: srv.server_name || "Thuyết Minh",
    items: srv.server_data || srv.items || [],
  }));
}

export default function WatchClient({ slug, initialDetail = null }) {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();

  const epFromUrl = searchParams.get("ep");
  const [selectedProvider, setSelectedProvider] = useState(() => {
    const provider = searchParams.get('provider');
    return ['nguonc', 'kkphim'].includes(provider) ? provider : 'auto';
  });

  const canUseInitial = Boolean(
    initialDetail?.movie &&
    (selectedProvider === 'auto' || selectedProvider === initialDetail.movie.provider)
  );

  const [movie, setMovie] = useState(() => (canUseInitial ? initialDetail.movie : null));
  const [servers, setServers] = useState(() => (canUseInitial ? mapMovieServers(initialDetail.movie) : []));
  const [isFetching, setIsFetching] = useState(() => !canUseInitial);
  const [isSwitchingProvider, setIsSwitchingProvider] = useState(false);
  const [relatedMovies, setRelatedMovies] = useState(null);
  const isLg = useMediaQuery("(min-width: 1024px)");

  const [selectedServer, setSelectedServer] = useState(0);
  const [selectedEpisode, setSelectedEpisode] = useState(0);
  const [activeChunk, setActiveChunk] = useState(0);

  const playerRef = useRef(null);
  const videoElRef = useRef(null);
  const historyTimerRef = useRef(null);
  const playbackRef = useRef({});
  const lastProgressPosRef = useRef(null);
  const lastProgressWallMsRef = useRef(null);
  const watchedAccumulatorRef = useRef(0);
  const lastSavedSignatureRef = useRef("");
  const loadedSlugRef = useRef(canUseInitial ? slug : null);
  const relatedLoadedSlugRef = useRef(null);
  const pendingSwitchResumeRef = useRef(null);
  const [switchResume, setSwitchResume] = useState(null);
  const [resumeHistory, setResumeHistory] = useState(null);
  const accountEmail = session?.user?.email;
  const [retry, setRetry] = useState(0);
  const [isCreatingParty, setIsCreatingParty] = useState(false);
  const autoNext = useSyncExternalStore(subscribeAutoNext, getAutoNextSnapshot, getAutoNextServerSnapshot);
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false);
  const [nextCountdownState, setNextCountdownState] = useState(null);
  const [playerMode, setPlayerMode] = useState("hls");

  const handleVideoElement = useCallback((el) => {
    videoElRef.current = el;
  }, []);

  const pauseVideoForAfk = useCallback(() => {
    videoElRef.current?.pause?.();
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
    enabled: true,
    onPausePlayback: pauseVideoForAfk,
  });

  const handleProgress = useCallback((progress) => {
    const pos = Number(progress?.positionSeconds);
    const nowMs = Date.now();
    if (Number.isFinite(pos) && pos >= 0) {
      const prev = lastProgressPosRef.current;
      const prevWallMs = lastProgressWallMsRef.current;
      if (!progress?.isPaused && prev !== null && prevWallMs !== null) {
        const diff = pos - prev;
        const wallElapsedSec = Math.max(0, (nowMs - prevWallMs) / 1000);
        if (diff > 0 && diff <= 6 && wallElapsedSec > 0 && !shouldPauseAccrual()) {
          // Bound accumulated watch time to wall-clock elapsed time (prevents +5s scrub / 2x-16x speed inflation)
          const credited = Math.min(diff, wallElapsedSec * 1.15);
          watchedAccumulatorRef.current += credited;
          recordActivePlayback(credited);
        }
      }
      lastProgressPosRef.current = pos;
      lastProgressWallMsRef.current = nowMs;
    }
    playbackRef.current = {
      positionSeconds: progress?.positionSeconds,
      durationSeconds: progress?.durationSeconds,
    };
  }, [shouldPauseAccrual, recordActivePlayback]);

  const currentEpisodes = useMemo(() => servers[selectedServer]?.items || [], [servers, selectedServer]);
  const episodeChunks = useMemo(() => chunkEpisodes(currentEpisodes, 20), [currentEpisodes]);
  const currentEp = useMemo(() => currentEpisodes[selectedEpisode] || null, [currentEpisodes, selectedEpisode]);
  const nextEpisode = useMemo(() => currentEpisodes[selectedEpisode + 1] || null, [currentEpisodes, selectedEpisode]);
  const currentEpKey = `${slug}|${selectedServer}|${selectedEpisode}`;
  const nextCountdown =
    autoNext && nextEpisode && nextCountdownState?.key === currentEpKey
      ? nextCountdownState.seconds
      : null;

  const hasMovie = Boolean(movie);
  const movieCanonicalKey = movie?.canonicalKey || "";

  useEffect(() => {
    if (!accountEmail || !slug || !hasMovie) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ slug });
    if (movieCanonicalKey) params.set("canonicalKey", movieCanonicalKey);
    fetch(`/api/history?${params.toString()}`, { signal: controller.signal })
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (controller.signal.aborted) return;
        const items = data?.movie ? [data.movie] : Array.isArray(data) ? data : data?.movies || [];
        setResumeHistory({ email: accountEmail, items });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [accountEmail, slug, hasMovie, movieCanonicalKey]);

  useEffect(() => {
    if (!movie?.name) return;
    const rawEp = String(currentEp?.name || '').trim();
    const isGenericSingle = currentEpisodes.length <= 1 && (!rawEp || /^(full|hd|vietsub|thuyết minh|thuyet minh)$/i.test(rawEp));
    if (rawEp && !isGenericSingle) {
      const epLabel = formatEpisodeLabel(rawEp);
      document.title = `${epLabel} · ${movie.name} - Uynflix`;
    } else {
      document.title = `Xem phim ${movie.name} - Uynflix`;
    }
  }, [movie?.name, currentEp?.name, currentEpisodes.length]);

  useEffect(() => {
    playbackRef.current = {};
    lastProgressPosRef.current = null;
    lastProgressWallMsRef.current = null;
  }, [currentEp?.name, currentEp?.m3u8, currentEp?.embed]);

  const getPreviousSelection = useEffectEvent(() => ({
    previousServerIndex: selectedServer,
    previousEpisodeIndex: selectedEpisode,
    previousEpisodeName: currentEp?.name || epFromUrl || "",
    previousMovieName: movie?.name || "",
    previousMovieOriginName: movie?.origin_name || movie?.original_name || "",
    previousProvider: movie?.provider || "auto",
    requestedEpisode: epFromUrl || currentEp?.name,
    requestedServer: Number(searchParams.get("server") ?? -1),
    requestedServerName: searchParams.get("serverName"),
    requestedProvider: searchParams.get("provider"),
    currentInitialDetail: initialDetail,
  }));

  useEffect(() => {
    if (!slug) return;
    let active = true;

    async function fetchAll() {
      const {
        previousServerIndex,
        previousEpisodeIndex,
        previousEpisodeName,
        previousMovieName,
        previousMovieOriginName,
        previousProvider,
        requestedEpisode,
        requestedServer,
        requestedServerName,
        requestedProvider,
        currentInitialDetail,
      } = getPreviousSelection();

      const isProviderSwitchInPlace = Boolean(loadedSlugRef.current === slug);
      const isExplicitProviderSwitch = Boolean(
        isProviderSwitchInPlace && (selectedProvider === "nguonc" || selectedProvider === "kkphim")
      );
      const useInitialNow = Boolean(
        retry === 0 &&
        currentInitialDetail?.movie &&
        (selectedProvider === "auto" || selectedProvider === currentInitialDetail.movie.provider)
      );

      if (!useInitialNow) {
        if (isProviderSwitchInPlace) {
          setIsSwitchingProvider(true);
        } else {
          setIsFetching(true);
          setMovie(null);
          setServers([]);
          setSelectedServer(0);
          setSelectedEpisode(0);
          setActiveChunk(0);
          setRelatedMovies(null);
        }
      }
      try {
        const resDetail = useInitialNow
          ? currentInitialDetail
          : await getMovieDetail(
              slug,
              selectedProvider === "auto" ? null : selectedProvider,
              isExplicitProviderSwitch
                ? {
                    strictProvider: true,
                    titleHints: [previousMovieName, previousMovieOriginName].filter(Boolean),
                  }
                : undefined
            );
        if (!active) return;

        if (resDetail?.movie && (!isExplicitProviderSwitch || resDetail.movie.provider === selectedProvider)) {
          loadedSlugRef.current = slug;
          primeMovieDetailCache(slug, resDetail);
          setMovie(resDetail.movie);

          const mappedServers = mapMovieServers(resDetail.movie);
          setServers(mappedServers);

          if (relatedLoadedSlugRef.current !== slug) {
            relatedLoadedSlugRef.current = slug;
            const categorySlug = resDetail.movie.category?.["2"]?.list?.[0]?.slug || resDetail.movie.category?.["3"]?.list?.[0]?.slug || "hanh-dong";
            getRelatedMovies(categorySlug, 6)
              .then(items => { if (active) setRelatedMovies(items || []); })
              .catch(() => { if (active) setRelatedMovies([]); });
          }

          let nextServerIndex = 0;
          let nextEpisodeIndex = 0;

          if (requestedEpisode) {
            const sameProvider = (!requestedProvider || requestedProvider === resDetail.movie.provider)
              && (selectedProvider === "auto" || selectedProvider === resDetail.movie.provider);
            const preferredServer = sameProvider
              ? requestedServerName
                ? mappedServers.findIndex(server => server.server_name === requestedServerName)
                : requestedServer
              : -1;
            let matchedEpisode = findEpisodeIndex(mappedServers[preferredServer]?.items, requestedEpisode);
            let matchedServer = matchedEpisode === -1 ? -1 : preferredServer;

            for (let i = 0; matchedServer === -1 && i < mappedServers.length; i += 1) {
              const items = mappedServers[i]?.items || [];
              const episodeIndex = findEpisodeIndex(items, requestedEpisode);
              if (episodeIndex !== -1) {
                matchedServer = i;
                matchedEpisode = episodeIndex;
                break;
              }
            }

            if (matchedServer !== -1 && matchedEpisode !== -1) {
              nextServerIndex = matchedServer;
              nextEpisodeIndex = matchedEpisode;
              setSelectedServer(matchedServer);
              setSelectedEpisode(matchedEpisode);
              setActiveChunk(Math.floor(matchedEpisode / 20));
            } else {
              const fallbackServerIndex = Math.max(0, Math.min(sameProvider ? previousServerIndex : 0, mappedServers.length - 1));
              const fallbackItems = mappedServers[fallbackServerIndex]?.items || [];
              const fallbackByName = findEpisodeIndex(fallbackItems, previousEpisodeName);
              const fallbackByIndex = sameProvider && fallbackItems[previousEpisodeIndex] ? previousEpisodeIndex : 0;
              const finalFallbackIndex = fallbackByName !== -1 ? fallbackByName : fallbackByIndex;

              if (fallbackItems[finalFallbackIndex]) {
                nextServerIndex = fallbackServerIndex;
                nextEpisodeIndex = finalFallbackIndex;
                setSelectedServer(fallbackServerIndex);
                setSelectedEpisode(finalFallbackIndex);
                setActiveChunk(Math.floor(finalFallbackIndex / 20));
              }

              if (isProviderSwitchInPlace && fallbackByName === -1) {
                pendingSwitchResumeRef.current = null;
                setSwitchResume(null);
                const missingLabel = formatEpisodeLabel(requestedEpisode);
                const fallbackLabel = formatEpisodeLabel(fallbackItems[finalFallbackIndex]?.name || "1");
                toast(`Nguồn mới chưa có ${missingLabel}, đã chuyển về ${fallbackLabel}.`);
              }
            }
          }

          if (isProviderSwitchInPlace && !useInitialNow) {
            const resolvedServer = mappedServers[nextServerIndex];
            const resolvedEp = resolvedServer?.items?.[nextEpisodeIndex];
            const nextHref = watchHref({
              slug,
              episode: resolvedEp?.name,
              provider: resDetail.movie.provider,
              serverIndex: nextServerIndex,
              serverName: resolvedServer?.server_name,
            });
            const currentUrl =
              typeof window !== "undefined"
                ? `${window.location.pathname}${window.location.search}`
                : "";
            if (nextHref !== currentUrl) {
              router.replace(nextHref, { scroll: false });
            }
          }
        } else if (isProviderSwitchInPlace) {
          pendingSwitchResumeRef.current = null;
          setSwitchResume(null);
          const targetLabel = selectedProvider === "nguonc" ? "Nguồn C" : selectedProvider === "kkphim" ? "KKPhim" : "nguồn đã chọn";
          if (previousProvider && previousProvider !== selectedProvider) {
            setSelectedProvider(previousProvider);
          }
          toast.error(`${targetLabel} hiện chưa có phim này hoặc đang bận, vẫn giữ nguồn hiện tại.`);
        }
      } catch (err) {
        console.error("WatchClient fetch error:", err);
        if (active && isProviderSwitchInPlace) {
          pendingSwitchResumeRef.current = null;
          setSwitchResume(null);
          if (previousProvider && previousProvider !== selectedProvider) {
            setSelectedProvider(previousProvider);
          }
          toast.error("Lỗi kết nối khi đổi nguồn phim.");
        }
      } finally {
        if (active) {
          setIsFetching(false);
          setIsSwitchingProvider(false);
        }
      }
    }

    fetchAll();
    return () => { active = false; };
  }, [slug, selectedProvider, retry, router]);

  const historyContextRef = useRef({ movie, servers, selectedServer, selectedEpisode, currentEp });
  useEffect(() => {
    historyContextRef.current = { movie, servers, selectedServer, selectedEpisode, currentEp };
  }, [movie, servers, selectedServer, selectedEpisode, currentEp]);

  useEffect(() => {
    if (!hasMovie || !slug) return;
    lastSavedSignatureRef.current = "";

    let saveInFlight = false;
    const persistProgress = (useKeepalive = false, { isPageUnload = false } = {}) => {
      if (!useKeepalive && saveInFlight) return;
      const {
        movie: ctxMovie,
        servers: ctxServers,
        selectedServer: ctxServer,
        selectedEpisode: ctxEpIndex,
        currentEp: ctxEp,
      } = historyContextRef.current;
      if (!ctxMovie || !ctxEp) return;
      const serverName = ctxServers[ctxServer]?.server_name;
      const epNameValue = ctxEp.name || "1";

      const pos = Number.isFinite(playbackRef.current?.positionSeconds)
        ? Math.floor(playbackRef.current.positionSeconds)
        : -1;
      const signature = `${slug}|${epNameValue}|${ctxServer}|${pos}`;
      if (signature === lastSavedSignatureRef.current) return;
      const prevSignature = lastSavedSignatureRef.current;
      if (useKeepalive) {
        lastSavedSignatureRef.current = signature;
      }

      const item = {
        slug,
        provider: ctxMovie.provider || "nguonc",
        providerSlug: ctxMovie.providerSlug || slug,
        canonicalKey: ctxMovie.canonicalKey || `${ctxMovie.origin_name || ctxMovie.name || slug}-${ctxMovie.year || ""}`,
        name: ctxMovie.name,
        origin_name: ctxMovie.origin_name || ctxMovie.original_name || "",
        year: ctxMovie.year || "",
        thumb_url: ctxMovie.thumb_url || ctxMovie.poster_url,
        poster_url: ctxMovie.poster_url || ctxMovie.thumb_url,
        time: new Date().toLocaleDateString("vi-VN"),
        episode: epNameValue,
        episodeIndex: ctxEpIndex,
        serverIndex: ctxServer,
        serverName,
        ...playbackRef.current,
      };
      const deltaSeconds = Math.floor(watchedAccumulatorRef.current);
      if (deltaSeconds > 0) {
        watchedAccumulatorRef.current = Math.max(0, watchedAccumulatorRef.current - deltaSeconds);
      }

      if (accountEmail) {
        saveInFlight = true;
        const controller = useKeepalive ? null : new AbortController();
        const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
        fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movie: item, watchedDeltaSeconds: deltaSeconds }),
          keepalive: useKeepalive,
          ...(controller ? { signal: controller.signal } : {}),
        })
          .then(async (res) => {
            if (res.ok) {
              lastSavedSignatureRef.current = signature;
              window.dispatchEvent(new Event("historyUpdated"));
              if (!useKeepalive) {
                try {
                  const payload = await res.json();
                  const unlocked = payload?.gamification?.newlyUnlocked;
                  if (Array.isArray(unlocked) && unlocked.length > 0) {
                    window.dispatchEvent(new CustomEvent("uyn:achievement-unlocked", { detail: unlocked }));
                  }
                } catch {}
              }
            } else if (!isPageUnload) {
              lastSavedSignatureRef.current = prevSignature;
              if (deltaSeconds > 0) watchedAccumulatorRef.current += deltaSeconds;
            }
          })
          .catch(() => {
            if (!isPageUnload) {
              lastSavedSignatureRef.current = prevSignature;
              if (deltaSeconds > 0) watchedAccumulatorRef.current += deltaSeconds;
            }
          })
          .finally(() => {
            if (timeoutId) clearTimeout(timeoutId);
            saveInFlight = false;
          });
      }
    };

    const flushIfProgressed = (isPageUnload = false) => {
      const hasPosition = Number.isFinite(playbackRef.current?.positionSeconds) && playbackRef.current.positionSeconds > 0;
      if (hasPosition || lastSavedSignatureRef.current !== "") {
        persistProgress(true, { isPageUnload });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushIfProgressed(false);
    };

    const handlePageHide = () => {
      flushIfProgressed(true);
    };

    clearInterval(historyTimerRef.current);
    historyTimerRef.current = setInterval(() => {
      if (document.visibilityState === "visible") persistProgress(false, { isPageUnload: false });
    }, 180000);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      clearInterval(historyTimerRef.current);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      flushIfProgressed(false);
    };
  }, [hasMovie, slug, selectedEpisode, accountEmail]);

  const capturePlaybackSnapshot = useCallback(() => {
    const video = videoElRef.current;
    const rawTime = video && Number.isFinite(video.currentTime)
      ? video.currentTime
      : Number(playbackRef.current?.positionSeconds);
    const time = Number.isFinite(rawTime) && rawTime > 0 ? rawTime : 0;
    const wasPlaying = Boolean(video && !video.paused && !video.ended);
    const snapshot = { time, wasPlaying };
    pendingSwitchResumeRef.current = snapshot;
    setSwitchResume(snapshot);
    return snapshot;
  }, []);

  const handleResumeApplied = useCallback(() => {
    if (pendingSwitchResumeRef.current) {
      pendingSwitchResumeRef.current = null;
      setSwitchResume(null);
    }
  }, []);

  const handleEpisodeChange = useCallback((index, epName, options = {}) => {
    if (index === selectedEpisode) return;
    if (!options.isAutoNext) {
      resetAfkActivity();
      dismissAfkPrompt();
    }
    pendingSwitchResumeRef.current = null;
    setSwitchResume(null);
    setNextCountdownState(null);
    setShouldAutoPlay(Boolean(options.autoPlay));
    setSelectedEpisode(index);
    setActiveChunk(Math.floor(index / 20));
    router.replace(watchHref({ slug, episode: epName, provider: movie?.provider, serverIndex: selectedServer,
      serverName: servers[selectedServer]?.server_name }), { scroll: false });
    if (options.scroll !== false) {
      playerRef.current?.scrollIntoView({ block: "start" });
    }
  }, [selectedEpisode, router, slug, movie?.provider, selectedServer, servers, resetAfkActivity, dismissAfkPrompt]);

  const handleToggleAutoNext = useCallback(() => {
    const next = !autoNext;
    try {
      window.localStorage.setItem(AUTO_NEXT_STORAGE_KEY, next ? "1" : "0");
    } catch {}
    window.dispatchEvent(new Event(AUTO_NEXT_CHANGE_EVENT));
    if (!next) setNextCountdownState(null);
    toast(next ? "Đã bật tự động chuyển tập" : "Đã tắt tự động chuyển tập");
  }, [autoNext]);

  const handleAdvanceToNextEpisode = useCallback((isAuto = false) => {
    if (!nextEpisode) {
      setNextCountdownState(null);
      return;
    }
    if (isAuto) {
      noteAutoAdvance();
    }
    const nextIndex = selectedEpisode + 1;
    handleEpisodeChange(nextIndex, nextEpisode.name, { autoPlay: true, scroll: false, isAutoNext: Boolean(isAuto) });
  }, [nextEpisode, selectedEpisode, handleEpisodeChange, noteAutoAdvance]);

  const handleVideoEnded = useCallback(() => {
    if (!autoNext || !nextEpisode) return;
    if (checkBeforeAutoNext(formatEpisodeLabel(nextEpisode.name))) {
      setNextCountdownState(null);
      return;
    }
    setNextCountdownState({ key: currentEpKey, seconds: AUTO_NEXT_COUNTDOWN_SECONDS });
  }, [autoNext, nextEpisode, currentEpKey, checkBeforeAutoNext]);

  const handleStillWatchingContinue = useCallback(() => {
    const mode = confirmStillWatching();
    if (mode === "episode-end" && nextEpisode) {
      handleAdvanceToNextEpisode(false);
    } else {
      videoElRef.current?.play?.().catch(() => {});
    }
  }, [confirmStillWatching, nextEpisode, handleAdvanceToNextEpisode]);

  const handleStillWatchingDismiss = useCallback(() => {
    dismissAfkPrompt();
    videoElRef.current?.pause?.();
  }, [dismissAfkPrompt]);

  const handlePlayStateChange = useCallback((state) => {
    if (state?.reason === "play" || state?.reason === "seek") {
      setNextCountdownState(null);
    }
  }, []);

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
    if (index === selectedServer) return;
    const server = servers[index];
    if (!server?.items.length) return;
    resetAfkActivity();
    dismissAfkPrompt();
    setNextCountdownState(null);
    const match = findEpisodeIndex(server.items, currentEp?.name);
    const episodeIndex = Math.max(0, match);
    if (match === -1) {
      pendingSwitchResumeRef.current = null;
      setSwitchResume(null);
      setShouldAutoPlay(false);
      const missingLabel = currentEp?.name ? formatEpisodeLabel(currentEp.name) : "tập hiện tại";
      const fallbackLabel = formatEpisodeLabel(server.items[episodeIndex]?.name || "1");
      toast(`${server.server_name || "Máy chủ mới"} chưa có ${missingLabel}, đã chuyển về ${fallbackLabel}.`);
    } else {
      const snap = capturePlaybackSnapshot();
      setShouldAutoPlay(snap.wasPlaying);
    }
    setSelectedServer(index);
    setSelectedEpisode(episodeIndex);
    setActiveChunk(Math.floor(episodeIndex / 20));
    router.replace(watchHref({ slug, episode: server.items[episodeIndex].name, provider: movie?.provider,
      serverIndex: index, serverName: server.server_name }), { scroll: false });
  }, [selectedServer, servers, currentEp, movie?.provider, router, slug, resetAfkActivity, dismissAfkPrompt, capturePlaybackSnapshot]);

  const handleProviderChange = useCallback((nextProvider) => {
    if (nextProvider === selectedProvider) return;
    resetAfkActivity();
    dismissAfkPrompt();
    setNextCountdownState(null);
    const snap = capturePlaybackSnapshot();
    setShouldAutoPlay(snap.wasPlaying);
    setSelectedProvider(nextProvider);
  }, [selectedProvider, resetAfkActivity, dismissAfkPrompt, capturePlaybackSnapshot]);

  const handleQuickSwitchServer = useCallback(() => {
    if (servers.length > 1) {
      handleServerChange((selectedServer + 1) % servers.length);
      return;
    }
    const altProvider = movie?.provider === "kkphim" ? "nguonc" : "kkphim";
    handleProviderChange(altProvider);
  }, [servers.length, selectedServer, handleServerChange, movie?.provider, handleProviderChange]);

  const epName = currentEp?.name;
  const currentServerName = servers[selectedServer]?.server_name;
  const movieProvider = movie?.provider;
  const loginHref = useMemo(
    () => authHref("/login", watchHref({
      slug,
      episode: epName,
      provider: movieProvider,
      serverIndex: selectedServer,
      serverName: currentServerName,
    })),
    [slug, epName, movieProvider, selectedServer, currentServerName]
  );

  const [partyDialogOpen, setPartyDialogOpen] = useState(false);
  const createdPartyPathRef = useRef("");

  const handleCreateWatchParty = useCallback(async () => {
    if (!session) {
      setPartyDialogOpen(false);
      toast("Vui lòng đăng nhập để tạo phòng xem chung.");
      router.push(loginHref);
      throw new Error("Unauthenticated");
    }
    if (!movie || isCreatingParty) {
      throw new Error("Busy");
    }

    setIsCreatingParty(true);
    try {
      const currentHasM3u8 = Boolean(currentEp?.m3u8 || currentEp?.link_m3u8);
      const res = await fetch("/api/watch-party", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieSlug: slug,
          movieName: movie.name || slug,
          episodeSlug: currentEp?.name || currentEp?.slug || "1",
          provider: currentHasM3u8 ? (movie.provider || selectedProvider) : "auto",
          serverName: currentHasM3u8 ? (currentServerName || "") : "",
          currentTime: Number(playbackRef.current?.positionSeconds) || 0,
          isPlaying: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.roomCode) {
        toast.error(data.error || "Không thể tạo phòng xem chung.");
        throw new Error(data.error || "Create party failed");
      }
      if (Array.isArray(data.newlyUnlocked) && data.newlyUnlocked.length > 0) {
        window.dispatchEvent(new CustomEvent("uyn:achievement-unlocked", { detail: data.newlyUnlocked }));
      }
      const invitePath = data.invitePath || `/watch-party/${data.roomCode}`;
      createdPartyPathRef.current = invitePath;
      let copied = false;
      try {
        if (typeof window !== "undefined" && navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(`${window.location.origin}${invitePath}`);
          copied = true;
        }
      } catch {
        copied = false;
      }
      toast.success(copied ? `Đã tạo phòng ${data.roomCode} & copy link mời!` : `Đã tạo phòng ${data.roomCode}!`);
    } catch (err) {
      if (err?.message !== "Unauthenticated" && err?.message !== "Busy" && err?.message !== "Create party failed") {
        toast.error("Lỗi kết nối, không thể tạo phòng xem chung.");
      }
      throw err;
    } finally {
      setIsCreatingParty(false);
    }
  }, [session, router, loginHref, movie, isCreatingParty, slug, currentEp, selectedProvider, currentServerName]);

  if (isFetching) return <WatchSkeleton />;

  if (!movie) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-4 text-white">
        <p className="text-sm font-bold text-[#e8e8e8]">Không thể tải thông tin bộ phim.</p>
        <GlassButton size="md" material="tinted" className="bg-white text-black" onClick={() => setRetry(value => value + 1)}>
          Thử lại
        </GlassButton>
      </div>
    );
  }

  const genre = movie.category?.["2"]?.list?.[0]?.name || "";
  const country = movie.category?.["4"]?.list?.[0]?.name || "";
  const targetEpMatchKey = normalizeEpisodeMatchKey(epName);
  const historyResumeSeconds = resumeHistory && resumeHistory.email === accountEmail
    ? Number(
        resumeHistory.items.find(
          item =>
            ((movie.canonicalKey && item.canonicalKey === movie.canonicalKey) || item.slug === slug) &&
            (item.episode === epName ||
              (targetEpMatchKey && normalizeEpisodeMatchKey(item.episode) === targetEpMatchKey))
        )?.positionSeconds
      ) || 0
    : 0;
  const resumeSeconds = switchResume && switchResume.time > 0
    ? switchResume.time
    : historyResumeSeconds;

  const nextEpisodeLabel = nextEpisode ? formatEpisodeLabel(nextEpisode.name) : "";
  const autoNextOverlay = nextCountdown !== null && nextEpisode ? (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-end p-3 sm:p-5 bg-gradient-to-t from-black/75 via-black/20 to-transparent">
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
              {nextEpisodeLabel} · {movie.name}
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
  ) : null;

  const stillWatchingOverlay = isAfkPromptOpen ? (
    <StillWatchingOverlay
      promptState={afkPromptState}
      movieName={movie.name}
      onContinue={handleStillWatchingContinue}
      onDismiss={handleStillWatchingDismiss}
    />
  ) : null;

  const handleShareClick = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Đã sao chép liên kết phim!");
    } catch {
      toast.error("Không thể tự động sao chép liên kết.");
    }
  };

  const watchActions = (
    <>
      <GlassDialog open={partyDialogOpen} onOpenChange={setPartyDialogOpen}>
        <GlassDialogTrigger asChild>
          <GlassButton
            size="sm"
            material="clear"
            icon={<Users strokeWidth={1.75} />}
            iconPosition="start"
          >
            Xem chung
          </GlassButton>
        </GlassDialogTrigger>
        <GlassDialogContent>
          <GlassDialogTitle>Mở phòng Xem chung?</GlassDialogTitle>
          <GlassDialogDescription>
            Tạo phòng xem đồng bộ cho “{movie.name}”{epName ? ` (${formatEpisodeLabel(epName)})` : ""} tại đúng mốc thời gian bạn đang xem và tự động copy link mời gửi bạn bè.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose disabled={isCreatingParty}>Hủy</GlassDialogClose>
            <GlassActionButton
              size="lg"
              material="tinted"
              disabled={isCreatingParty}
              pendingLabel="Đang tạo phòng"
              successLabel="Đã tạo phòng"
              errorLabel="Thử tạo lại"
              resetAfter={0}
              onAction={handleCreateWatchParty}
              sweep={{
                change: () => {
                  setPartyDialogOpen(false);
                  if (createdPartyPathRef.current) {
                    router.push(createdPartyPathRef.current);
                  }
                },
              }}
              className="bg-white text-black"
            >
              Tạo phòng
            </GlassActionButton>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassActionButton
        size="sm"
        material="clear"
        pendingLabel="Đang chép"
        successLabel="Đã chép"
        resetAfter={2200}
        onAction={handleShareClick}
      >
        <span className="inline-flex items-center gap-1.5">
          <Share2 className="size-3.5" aria-hidden="true" />
          Chia sẻ
        </span>
      </GlassActionButton>
    </>
  );

  return (
    /* 🚀 ĐÃ CẢI TẠO LUỒNG PHẲNG LỲ: Xóa sạch h-screen bọc ngoài, trong suốt hoàn toàn, items-start */
    <div data-glass-lite="" className="w-full min-h-dvh bg-transparent text-[var(--theme-text)] antialiased pb-8 md:pb-12">

      {/* THANH TIÊU ĐỀ GỌN GÀNG TRÊN ĐỈNH (KHÔNG TRÙNG CỤM NÚT HEADER BÊN PHẢI) */}
      <div className="w-full pt-2 pb-4 flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
        <GlassButton asChild size="sm" material="clear" icon={<ArrowLeft className="size-4" />} iconPosition="start">
          <Link href={`/movie/${encodeURIComponent(slug)}`}>Chi tiết</Link>
        </GlassButton>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <h1 className="break-words text-lg sm:text-xl md:text-2xl font-extrabold tracking-[-0.015em] text-white/95 leading-tight">
            {movie.name}
          </h1>
          {epName && (
            <span className="inline-flex items-center rounded-md bg-white/[0.08] border border-white/12 px-2.5 py-1 text-xs leading-none font-semibold text-white/85">
              {formatEpisodeLabel(epName)}
            </span>
          )}
        </div>
      </div>

      {/* KHUNG KHỐI CHÍNH TĂNG ĐỘ RỘNG CHUẨN ĐIỆN ẢNH (2 CỘT TỪ TABLET NGANG 1024px) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">

        {/* KHỐI TRÁI: PLAYER CHÍNH VÀ METADATA TẬP PHIM */}
        <div className="min-w-0 w-full space-y-5">
          <div ref={playerRef}>
            <WatchPlayer
              movie={movie}
              currentEp={currentEp}
              epName={epName}
              loginHref={loginHref}
              onProgress={handleProgress}
              onEnded={handleVideoEnded}
              autoPlay={shouldAutoPlay}
              onVideoElement={handleVideoElement}
              onPlayStateChange={handlePlayStateChange}
              onModeChange={setPlayerMode}
              overlay={stillWatchingOverlay || autoNextOverlay}
              resumeSeconds={resumeSeconds}
              onResumeApplied={handleResumeApplied}
              onSwitchServer={handleQuickSwitchServer}
              isSwitchingSource={isSwitchingProvider}
            />
          </div>
          <div className="watch-episode-controls">
            <WatchTabs
              key={slug}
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
                playerMode === "embed"
                  ? "Tự động chuyển tập chỉ hoạt động khi phát nguồn trực tiếp (HLS)"
                  : "Tự động chuyển sang tập tiếp theo khi xem hết tập"
              }
              actions={watchActions}
            />
          </div>
          <WatchMetadata
            key={`meta-${slug}`}
            movie={movie}
            genre={genre}
            country={country}
          />
          <details className="detail-glass-panel scroll-mt-20 rounded-[var(--theme-radius-card)] px-4 py-3 text-sm group">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-white/85 hover:text-white transition-colors">
              <HelpCircle className="size-4 text-[var(--theme-text-muted)] shrink-0" aria-hidden="true" />
              <span>Trợ giúp phát phim</span>
            </summary>
            <p className="mt-2.5 pl-6 text-xs sm:text-sm leading-relaxed text-[var(--theme-text-muted)]">
              Nếu video tải chậm hoặc bị lỗi, bạn có thể đổi giữa nguồn <strong>KKPhim</strong> / <strong>Nguồn C</strong> hoặc chọn máy chủ khác ở thanh điều khiển ngay dưới khung phát.
            </p>
          </details>

          {movie?.slug && <MovieCommunity key={movie.slug} movieSlug={movie.slug} />}
        </div>

        {/* KHỐI PHẢI: ASIDE PANEL KÍNH ĐEN TRUNG TÍNH (THẲNG ĐỈNH PLAYER & STICKY TRÊN PC/TABLET NGANG) */}
        <aside className="watch-episode-controls w-full space-y-5 min-w-0 detail-glass-panel p-4 rounded-[var(--theme-radius-card)] lg:sticky lg:top-[calc(var(--header-clearance)+16px)]">
          <div className="hidden lg:block">
            {isLg === true && (
              <WatchRightEpList
                currentEpisodes={currentEpisodes}
                episodeChunks={episodeChunks}
                activeChunk={activeChunk}
                setActiveChunk={setActiveChunk}
                selectedEpisode={selectedEpisode}
                handleEpisodeChange={handleEpisodeChange}
              />
            )}
          </div>

          {/* KHAY ĐỀ XUẤT LIÊN QUAN */}
          <div className="lg:border-t lg:border-white/[0.08] lg:pt-4">
            <div className="flex items-center gap-2 mb-3 px-0.5">
              <span aria-hidden="true" className="section-heading-accent h-4 w-[3px] shrink-0 rounded-full" />
              <h2 className="text-sm font-bold tracking-tight text-white/95">
                Có thể bạn thích
              </h2>
            </div>
            {relatedMovies?.length ? (
              <RelatedMovies key={`sb-${slug}`} initialMovies={relatedMovies} currentId={slug} isSidebarMode={true} />
            ) : relatedMovies === null ? (
              <div className="flex items-center justify-center py-8 gap-2 text-white/55 text-xs font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tải đề xuất…</span>
              </div>
            ) : <p className="text-sm text-white/55">Chưa có đề xuất.</p>}
          </div>
        </aside>

      </div>
    </div>
  );
}
