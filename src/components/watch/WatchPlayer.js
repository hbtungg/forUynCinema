'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { LoaderCircle, Lock } from 'lucide-react';
import DirectStreamPlayer from './DirectStreamPlayer';
import { ThemeButton as GlassButton } from '@/components/theme';

const frame = 'watch-frame relative w-full overflow-hidden rounded-xl border border-border-subtle bg-black';

export function sanitizeEmbedUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch {
    return '';
  }
}

function Playback({
  stream,
  embed,
  title,
  onProgress,
  onEnded,
  autoPlay = false,
  resumeSeconds,
  onResumeApplied,
  onSwitchServer,
  isSwitchingSource = false,
  overlay,
  onVideoElement,
  onPlayStateChange,
  onModeChange,
  frameRef,
}) {
  const [mode, setMode] = useState(stream ? 'hls' : 'embed');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('loading');
  const source = mode === 'hls' ? stream : embed;

  useEffect(() => {
    onModeChange?.(mode);
  }, [mode, onModeChange]);

  const fail = useCallback(() => {
    if (mode === 'hls' && embed) {
      setMode('embed');
      setState('loading');
    } else {
      setState('error');
    }
  }, [mode, embed]);

  const handleReady = useCallback(() => setState('ready'), []);
  const handleBuffering = useCallback(() => setState('buffering'), []);

  useEffect(() => {
    if (!source || (state !== 'loading' && state !== 'buffering')) return;
    const timeoutMs = state === 'buffering' ? 28000 : 20000;
    const timeout = setTimeout(() => {
      if (mode === 'hls' && embed) {
        setMode('embed');
        setState('loading');
      } else {
        setState('error');
      }
    }, timeoutMs);
    return () => clearTimeout(timeout);
  }, [source, state, mode, embed, attempt]);

  function restart(nextMode) {
    setMode(nextMode);
    setState('loading');
    setAttempt(value => value + 1);
  }

  if (!source) {
    return <div className={frame + ' grid place-items-center text-sm text-on-surface-variant'} role="status">Không có nguồn phim.</div>;
  }

  return (
    <div ref={frameRef} className={frame}>
      {state === 'error' ? (
        <div className="absolute inset-0 grid place-content-center gap-2 p-2 text-center">
          <p role="alert" className="text-sm">Không thể phát phim từ nguồn này.</p>
          <p className="text-xs text-on-surface-variant">Kiểm tra kết nối hoặc chọn máy chủ khác trong Tập phim.</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <GlassButton size="md" material="tinted" className="bg-white text-black" onClick={() => restart(stream ? 'hls' : 'embed')}>
              Thử lại
            </GlassButton>
            {typeof onSwitchServer === 'function' && (
              <GlassButton size="md" material="clear" onClick={onSwitchServer}>
                Đổi máy chủ khác
              </GlassButton>
            )}
          </div>
        </div>
      ) : mode === 'hls' ? (
        <DirectStreamPlayer key={attempt} url={source} title={title} resumeSeconds={resumeSeconds} onResumeApplied={onResumeApplied} onProgress={onProgress}
          onEnded={onEnded} autoPlay={autoPlay}
          onReady={handleReady} onBuffering={handleBuffering} onError={fail}
          onVideoElement={onVideoElement} onPlayStateChange={onPlayStateChange} />
      ) : (
        <iframe
          key={attempt}
          src={source}
          title={title}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          referrerPolicy="origin"
          onLoad={handleReady}
          onError={fail}
        />
      )}

      {overlay}

      {(isSwitchingSource || state === 'loading' || state === 'buffering') && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status">
          <span className="inline-flex items-center gap-2 rounded-full bg-black/85 px-4 py-2 text-xs">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            {isSwitchingSource ? 'Đang chuyển nguồn phim…' : state === 'loading' ? 'Đang tải video…' : 'Đang đệm video…'}
          </span>
        </div>
      )}
      {mode === 'embed' && stream && state !== 'error' && (
        <GlassButton size="sm" material="clear" onClick={() => restart('hls')} className="absolute right-2 top-2 min-h-11 sm:min-h-8">
          Thử nguồn HLS
        </GlassButton>
      )}
    </div>
  );
}

function WatchPlayer({
  movie,
  currentEp,
  epName,
  loginHref,
  onProgress,
  onEnded,
  autoPlay = false,
  resumeSeconds,
  onResumeApplied,
  onSwitchServer,
  isSwitchingSource = false,
  overlay,
  onVideoElement,
  onPlayStateChange,
  onModeChange,
  frameRef,
}) {
  const { data: session, status } = useSession();
  const stream = currentEp?.m3u8 || currentEp?.link_m3u8 || '';
  const embedUrl = sanitizeEmbedUrl(currentEp?.embed);
  const startSec = Number.isFinite(resumeSeconds) && resumeSeconds > 0 ? Math.floor(resumeSeconds) : 0;
  const embed = embedUrl
    ? `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}t=${startSec}&autoplay=${autoPlay ? 1 : 0}`
    : '';
  const title = [movie.name, epName].filter(Boolean).join(' · ');

  useEffect(() => { document.title = title + ' - Uynflix'; }, [title]);

  if (status === 'loading') {
    return <div className={frame + ' grid place-items-center text-sm'} role="status">Đang kiểm tra quyền xem…</div>;
  }
  if (!session) {
    return (
      <div className={frame + ' grid place-content-center justify-items-center gap-2 p-3 text-center'}>
        <Lock size={20} aria-hidden="true" />
        <p className="text-sm text-on-surface-variant">Đăng nhập để xem phim.</p>
        <GlassButton asChild size="md" material="tinted" className="bg-white text-black">
          <Link href={loginHref}>Đăng nhập</Link>
        </GlassButton>
      </div>
    );
  }

  return <Playback key={JSON.stringify([stream, embedUrl])} stream={stream} embed={embed} title={title}
    onProgress={onProgress} onEnded={onEnded} autoPlay={autoPlay} resumeSeconds={resumeSeconds}
    onResumeApplied={onResumeApplied} onSwitchServer={onSwitchServer} isSwitchingSource={isSwitchingSource}
    overlay={overlay} onVideoElement={onVideoElement} onPlayStateChange={onPlayStateChange}
    onModeChange={onModeChange} frameRef={frameRef} />;
}

export default memo(WatchPlayer);
