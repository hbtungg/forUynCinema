'use client';

import { useRef, useState } from 'react';
import { Music, Pause, Play, Volume2 } from 'lucide-react';
import { parseMusicSource } from '@/lib/blog';
import { BlogModuleBox } from './BlogShell';

function formatAudioTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function RetroAudioPlayer({ audioUrl, originalUrl }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState(false);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setAudioError(false);
    if (playing) {
      el.pause();
      setPlaying(false);
      return;
    }
    try {
      await el.play();
      setPlaying(true);
    } catch {
      setAudioError(true);
      setPlaying(false);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div className="space-y-2">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setAudioError(true);
          setPlaying(false);
        }}
      />
      <div
        className="flex items-center gap-2 p-2 rounded-[2px]"
        style={{
          backgroundColor: 'var(--blog-page-bg)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--blog-border)',
        }}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Tạm dừng nhạc' : 'Phát nhạc'}
          className="flex size-7 shrink-0 items-center justify-center rounded-[2px] cursor-pointer"
          style={{
            backgroundColor: 'var(--blog-titlebar-bg)',
            color: 'var(--blog-titlebar-text)',
          }}
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div
            className="h-2 w-full overflow-hidden rounded-[1px]"
            style={{
              backgroundColor: 'var(--blog-box-bg)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          >
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${progressPct}%`,
                backgroundColor: 'var(--blog-titlebar-bg)',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono opacity-75">
            <span>{formatAudioTime(currentTime)}</span>
            <span className="inline-flex items-center gap-1">
              <Volume2 className="size-2.5" aria-hidden="true" />
              {duration > 0 ? formatAudioTime(duration) : 'Thủ công'}
            </span>
          </div>
        </div>
      </div>
      {audioError && (
        <p className="text-[11px] opacity-75">
          Không thể phát trực tiếp file này.{' '}
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
            style={{ color: 'var(--blog-link)' }}
          >
            Mở link nhạc
          </a>
        </p>
      )}
    </div>
  );
}

export default function MusicModule({ music }) {
  const source = parseMusicSource(music?.url || '');
  if (!source) return null;

  const displayTitle = music?.title || 'Nhạc nền góc nhỏ';

  return (
    <BlogModuleBox title="Góc Nhạc">
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[12px] font-bold min-w-0">
          <Music className="size-3.5 shrink-0" aria-hidden="true" style={{ color: 'var(--blog-link)' }} />
          <span className="truncate">{displayTitle}</span>
        </div>

        {source.kind === 'audio' && (
          <RetroAudioPlayer
            key={source.audioUrl}
            audioUrl={source.audioUrl}
            originalUrl={source.originalUrl}
          />
        )}

        {source.kind === 'youtube' && (
          <div
            className="overflow-hidden rounded-[2px] aspect-video w-full"
            style={{
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          >
            <iframe
              src={source.embedUrl}
              title={displayTitle}
              className="h-full w-full"
              loading="lazy"
              allow="encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        )}

        {source.kind === 'spotify' && (
          <div
            className="overflow-hidden rounded-[2px] w-full"
            style={{
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          >
            <iframe
              src={source.embedUrl}
              title={displayTitle}
              className="w-full h-[152px]"
              loading="lazy"
              allow="encrypted-media"
            />
          </div>
        )}
      </div>
    </BlogModuleBox>
  );
}
