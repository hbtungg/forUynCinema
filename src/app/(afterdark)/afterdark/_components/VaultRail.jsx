import { useId } from 'react';
import VaultVideoCard from './VaultVideoCard';
import VaultRailScroller from './VaultRailScroller';

function GlassRankNumeral({ rank }) {
  const uid = useId().replace(/:/g, '');
  const isDouble = rank >= 10;
  const fillId = `v-rank-fill-${uid}`;

  return (
    <svg
      aria-hidden="true"
      viewBox={isDouble ? '0 0 170 130' : '0 0 105 130'}
      className={`pointer-events-none select-none absolute -left-1.5 bottom-10 z-0 h-[96px] w-auto overflow-visible ${
        isDouble ? 'max-w-[50%]' : 'max-w-[38%]'
      }`}
    >
      <defs>
        <linearGradient id={fillId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.03" />
        </linearGradient>
      </defs>
      <text
        x={isDouble ? '82' : '50'}
        y="116"
        textAnchor="middle"
        fontSize={isDouble ? '118' : '128'}
        fontWeight="800"
        letterSpacing={isDouble ? '-10' : '0'}
        fill={`url(#${fillId})`}
        stroke="rgba(255,255,255,0.24)"
        strokeWidth="1.5"
      >
        {rank}
      </text>
    </svg>
  );
}

export default function VaultRail({
  title,
  subtitle = '',
  moreHref = '',
  videos = [],
  ranked = false,
}) {
  if (!videos || videos.length === 0) return null;

  return (
    <VaultRailScroller title={title} subtitle={subtitle} moreHref={moreHref}>
      {videos.map((video, idx) => (
        <div
          key={video.id}
          className={`relative shrink-0 snap-start ${
            ranked
              ? 'w-[76vw] pl-10 sm:w-[300px] sm:pl-11 lg:w-[320px]'
              : 'w-[72vw] sm:w-[276px] lg:w-[296px]'
          }`}
        >
          {ranked && <GlassRankNumeral rank={idx + 1} />}
          <div className="relative z-10">
            <VaultVideoCard video={video} />
          </div>
        </div>
      ))}
    </VaultRailScroller>
  );
}
