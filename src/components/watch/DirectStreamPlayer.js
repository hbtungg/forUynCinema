'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

export default function DirectStreamPlayer({
  url,
  title,
  onReady,
  onError,
  onProgress,
  onBuffering,
  onEnded,
  autoPlay = false,
  resumeSeconds = 0,
  onResumeApplied,
  onVideoElement,
  onPlayStateChange,
}) {
  const videoRef = useRef(null);
  const resumed = useRef(false);
  const autoPlayAttemptedRef = useRef(false);
  const userSeekedRef = useRef(false);
  const applyingResumeSeekRef = useRef(false);
  const initialStartRef = useRef(Number.isFinite(resumeSeconds) && resumeSeconds > 0 ? resumeSeconds : -1);
  const reportError = useEffectEvent(onError);
  const reportVideoElement = useEffectEvent((el) => onVideoElement?.(el));

  function tryAutoPlay(video) {
    if (!autoPlay || !video || autoPlayAttemptedRef.current || !video.paused) return;
    autoPlayAttemptedRef.current = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }

  useEffect(() => {
    reportVideoElement(videoRef.current);
    return () => reportVideoElement(null);
  }, []);

  function resume(video) {
    if (!video || resumed.current || !Number.isFinite(resumeSeconds) || resumeSeconds <= 0 || video.readyState < 1) return;
    resumed.current = true;
    const withinGraceWindow = !userSeekedRef.current && (video.currentTime < 2 || (resumeSeconds > 15 && video.currentTime < 8));
    if (withinGraceWindow && Number.isFinite(video.duration) && resumeSeconds < video.duration - 10) {
      applyingResumeSeekRef.current = true;
      video.currentTime = resumeSeconds;
    }
    onResumeApplied?.();
  }

  const applyResume = useEffectEvent(() => resume(videoRef.current));
  useEffect(() => { applyResume(); }, [resumeSeconds]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let hls;
    let cancelled = false;
    let usingNativeHls = false;
    let networkRetries = 0;
    let mediaRetries = 0;

    async function attach() {
      try {
        if (new URL(url).protocol !== 'https:') throw new Error('Invalid video URL');
        const { default: Hls } = await import('hls.js');
        if (cancelled) return;

        if (Hls.isSupported()) {
          hls = new Hls({
            maxBufferLength: 30,
            backBufferLength: 60,
            startPosition: initialStartRef.current,
          });
          hls.on(Hls.Events.MEDIA_ATTACHED, () => {
            if (!cancelled) hls.loadSource(url);
          });
          hls.on(Hls.Events.ERROR, (_, data) => {
            if (cancelled || !data?.fatal) return;
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRetries < 2) {
              networkRetries += 1;
              console.warn('[DirectStreamPlayer] Retrying HLS network error:', data.details);
              hls.startLoad();
              return;
            }
            if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < 2) {
              mediaRetries += 1;
              console.warn('[DirectStreamPlayer] Recovering HLS media error:', data.details);
              hls.recoverMediaError();
              return;
            }
            console.warn('[DirectStreamPlayer] Fatal HLS error, falling back:', data.type, data.details, data.response?.code);
            reportError();
          });
          hls.attachMedia(video);
          return;
        }

        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          usingNativeHls = true;
          video.src = url;
          return;
        }

        throw new Error('HLS unavailable');
      } catch (err) {
        console.warn('[DirectStreamPlayer] HLS init failed:', err);
        if (!cancelled) reportError();
      }
    }

    const handleNativeError = () => {
      if (!cancelled && usingNativeHls) {
        console.warn('[DirectStreamPlayer] Native HLS playback error');
        reportError();
      }
    };
    video.addEventListener('error', handleNativeError);

    attach();
    return () => {
      cancelled = true;
      video.removeEventListener('error', handleNativeError);
      hls?.destroy();
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [url]);

  return (
    <video ref={videoRef} aria-label={title} className="bg-black" controls playsInline autoPlay={autoPlay} preload="metadata"
      onLoadedMetadata={event => { resume(event.currentTarget); onReady(); tryAutoPlay(event.currentTarget); }}
      onPlay={event => {
        onPlayStateChange?.({ isPlaying: true, currentTime: event.currentTarget.currentTime, reason: 'play' });
      }}
      onPlaying={onReady}
      onCanPlay={event => { onReady(); tryAutoPlay(event.currentTarget); }}
      onPause={event => {
        onReady();
        onPlayStateChange?.({ isPlaying: false, currentTime: event.currentTarget.currentTime, reason: 'pause' });
      }}
      onEnded={() => onEnded?.()}
      onSeeked={event => {
        if (applyingResumeSeekRef.current) {
          applyingResumeSeekRef.current = false;
        } else {
          userSeekedRef.current = true;
        }
        onPlayStateChange?.({ isPlaying: !event.currentTarget.paused, currentTime: event.currentTarget.currentTime, reason: 'seek' });
      }}
      onWaiting={event => { if (!event.currentTarget.paused) onBuffering(); }}
      onTimeUpdate={event => onProgress?.({
        positionSeconds: event.currentTarget.currentTime,
        durationSeconds: event.currentTarget.duration,
        isPaused: event.currentTarget.paused,
      })} />
  );
}
