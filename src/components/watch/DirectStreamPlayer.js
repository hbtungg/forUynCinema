'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

export default function DirectStreamPlayer({
  url,
  title,
  onReady,
  onError,
  onProgress,
  onBuffering,
  resumeSeconds = 0,
  onVideoElement,
  onPlayStateChange,
}) {
  const videoRef = useRef(null);
  const resumed = useRef(false);
  const initialStartRef = useRef(Number.isFinite(resumeSeconds) && resumeSeconds > 0 ? resumeSeconds : -1);
  const reportError = useEffectEvent(onError);
  const reportVideoElement = useEffectEvent((el) => onVideoElement?.(el));

  useEffect(() => {
    reportVideoElement(videoRef.current);
    return () => reportVideoElement(null);
  }, []);

  function resume(video) {
    if (resumed.current || !Number.isFinite(resumeSeconds) || resumeSeconds <= 0 || video.readyState < 1) return;
    resumed.current = true;
    if (video.currentTime < 2 && resumeSeconds < video.duration - 10) video.currentTime = resumeSeconds;
  }

  const applyResume = useEffectEvent(() => resume(videoRef.current));
  useEffect(() => { applyResume(); }, [resumeSeconds]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let hls;
    let cancelled = false;

    async function attach() {
      try {
        if (new URL(url).protocol !== 'https:') throw new Error('Invalid video URL');
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = url;
          return;
        }
        const { default: Hls } = await import('hls.js');
        if (cancelled) return;
        if (!Hls.isSupported()) throw new Error('HLS unavailable');
        hls = new Hls({
          maxBufferLength: 30,
          backBufferLength: 60,
          startPosition: initialStartRef.current,
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (!cancelled && data.fatal) reportError();
        });
        hls.loadSource(url);
        hls.attachMedia(video);
      } catch {
        if (!cancelled) reportError();
      }
    }

    attach();
    return () => {
      cancelled = true;
      hls?.destroy();
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [url]);

  return (
    <video ref={videoRef} aria-label={title} className="bg-black" controls playsInline preload="metadata"
      onLoadedMetadata={event => { resume(event.currentTarget); onReady(); }}
      onPlay={event => {
        onPlayStateChange?.({ isPlaying: true, currentTime: event.currentTarget.currentTime, reason: 'play' });
      }}
      onPlaying={onReady}
      onCanPlay={onReady}
      onPause={event => {
        onReady();
        onPlayStateChange?.({ isPlaying: false, currentTime: event.currentTarget.currentTime, reason: 'pause' });
      }}
      onSeeked={event => {
        onPlayStateChange?.({ isPlaying: !event.currentTarget.paused, currentTime: event.currentTarget.currentTime, reason: 'seek' });
      }}
      onWaiting={event => { if (!event.currentTarget.paused) onBuffering(); }}
      onError={onError}
      onTimeUpdate={event => onProgress?.({
        positionSeconds: event.currentTarget.currentTime,
        durationSeconds: event.currentTarget.duration,
      })} />
  );
}
