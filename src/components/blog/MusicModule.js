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
      <div className="flex items-center gap-2.5 p-2.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-container)] border border-[var(--theme-border)]">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Tạm dừng nhạc' : 'Phát nhạc'}
          className="flex size-8 shrink-0 items-center justify-center rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] cursor-pointer transition hover:opacity-90"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--theme-progress-track)]">
            <div
              className="h-full transition-all duration-150 bg-[var(--theme-progress-fill)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--theme-text-muted)]">
            <span>{formatAudioTime(currentTime)}</span>
            <span className="inline-flex items-center gap-1">
              <Volume2 className="size-2.5" aria-hidden="true" />
              {duration > 0 ? formatAudioTime(duration) : 'Thủ công'}
            </span>
          </div>
        </div>
      </div>
      {audioError && (
        <p className="text-[11px] text-[var(--theme-text-muted)]">
          Không thể phát trực tiếp file này.{' '}
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-[var(--theme-accent)]"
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
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--theme-text)] min-w-0">
          <Music className="size-3.5 shrink-0 text-[var(--theme-accent)]" aria-hidden="true" />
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
          <div className="overflow-hidden rounded-[var(--theme-radius-btn)] border border-[var(--theme-border)] aspect-video w-full">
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
          <div className="overflow-hidden rounded-[var(--theme-radius-btn)] border border-[var(--theme-border)] w-full">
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
