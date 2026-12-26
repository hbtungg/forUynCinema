'use client';

import { useId } from 'react';

export const CUSTOM_SVG_FRAME_IDS = new Set([
  'frame_silver_moon',
  'frame_neon_cinema',
  'frame_streak_fire',
  'frame_golden_legend',
  'frame_admin_sovereign',
  'frame_noel_wreath',
  'frame_tet_2027',
  'frame_vo_iu_tung',
  'frame_cinema_reel',
  'frame_sakura_katana',
  'frame_cyber_mecha',
  'frame_cursed_domain',
  'frame_oscar_director',
]);

/**
 * Discord-style vector Avatar Frame Overlays.
 * Coordinate system: viewBox="0 0 150 150", container is -inset-[25%] size-[150%].
 * Avatar outer ring sits exactly at cx=75, cy=75, r=50 (padding edge ~r=45).
 */
export default function AvatarFrameOverlay({ frameId, size = 'md' }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const compact = size === 'xs';

  if (!frameId || !CUSTOM_SVG_FRAME_IDS.has(frameId)) return null;

  return (
    <svg
      viewBox="0 0 150 150"
      fill="none"
      aria-hidden="true"
      className={`uyn-frame-svg pointer-events-none absolute -inset-[25%] z-20 size-[150%] overflow-visible select-none`}
    >
      {frameId === 'frame_silver_moon' && <SilverMoonFrame uid={uid} compact={compact} />}
      {frameId === 'frame_neon_cinema' && <NeonCinemaFrame uid={uid} compact={compact} />}
      {frameId === 'frame_streak_fire' && <StreakFireFrame uid={uid} compact={compact} />}
      {frameId === 'frame_golden_legend' && <GoldenLegendFrame uid={uid} compact={compact} />}
      {frameId === 'frame_admin_sovereign' && <AdminSovereignFrame uid={uid} compact={compact} />}
      {frameId === 'frame_noel_wreath' && <NoelWreathFrame uid={uid} compact={compact} />}
      {frameId === 'frame_tet_2027' && <TetBlossomFrame uid={uid} compact={compact} />}
      {frameId === 'frame_vo_iu_tung' && <RoyalRoseQueenFrame uid={uid} compact={compact} />}
      {frameId === 'frame_cinema_reel' && <CinemaReelFrame uid={uid} compact={compact} />}
      {frameId === 'frame_sakura_katana' && <SakuraKatanaFrame uid={uid} compact={compact} />}
      {frameId === 'frame_cyber_mecha' && <CyberMechaFrame uid={uid} compact={compact} />}
      {frameId === 'frame_cursed_domain' && <CursedDomainFrame uid={uid} compact={compact} />}
      {frameId === 'frame_oscar_director' && <OscarDirectorFrame uid={uid} compact={compact} />}
    </svg>
  );
}

/* ========================================================================= */
/* 1. Ánh Trăng Bạc (Rare) — Metallic crescent moon + orbiting starlight     */
/* ========================================================================= */
function SilverMoonFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-s-ring`} x1="15" y1="15" x2="135" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="35%" stopColor="#94a3b8" />
          <stop offset="65%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`${uid}-s-moon`} x1="95" y1="14" x2="130" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>

      {/* Outer orbital silver hairline */}
      <g className="uyn-svg-orbit-slow">
        <circle
          cx="75"
          cy="75"
          r="56"
          stroke={`url(#${uid}-s-ring)`}
          strokeWidth="1.6"
          strokeDasharray="62 18 14 14 88 22"
          strokeLinecap="round"
          opacity="0.82"
        />
        {!compact && (
          <circle cx="22" cy="96" r="2.2" fill="#e0f2fe" />
        )}
      </g>

      {/* Beveled silver main frame rim */}
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-s-ring)`} strokeWidth="3.2" />
      <circle cx="75" cy="75" r="47.2" stroke="#ffffff" strokeWidth="0.9" opacity="0.5" />

      {/* Sculpted Crescent Moon hugging top-right */}
      <g className="uyn-svg-float">
        <path
          d="M117.5 18.5C108.4 17.8 100.3 24.4 99.6 33.5C98.9 42.6 105.6 50.6 114.7 51.3C118.4 51.6 121.9 50.5 124.7 48.5C121.3 48.7 117.7 47.4 114.9 44.8C109.7 39.8 109.5 31.5 114.5 26.2C116.4 24.2 118.8 22.9 121.4 22.4C120.2 20.5 119 19.1 117.5 18.5Z"
          fill={`url(#${uid}-s-moon)`}
          stroke="#ffffff"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>

      {/* 4-point twinkling celestial stars */}
      <path
        className="uyn-svg-twinkle"
        d="M32 24 L34.2 30.2 L40.5 32.5 L34.2 34.8 L32 41 L29.8 34.8 L23.5 32.5 L29.8 30.2 Z"
        fill="#ffffff"
      />
      {!compact && (
        <>
          <path
            className="uyn-svg-twinkle-delay"
            d="M124 96 L125.4 100 L129.4 101.4 L125.4 102.8 L124 106.8 L122.6 102.8 L118.6 101.4 L122.6 100 Z"
            fill="#bae6fd"
          />
          <path
            className="uyn-svg-twinkle"
            d="M42 122 L43 125 L46 126 L43 127 L42 130 L41 127 L38 126 L41 125 Z"
            fill="#f8fafc"
          />
        </>
      )}
    </>
  );
}

/* ========================================================================= */
/* 2. Neon Rạp Đêm (Epic) — Counter-rotating cyberpunk HUD & tech brackets   */
/* ========================================================================= */
function NeonCinemaFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-n-cyber`} x1="15" y1="15" x2="135" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>

      {/* Outer dashed HUD ring rotating clockwise */}
      <g className="uyn-svg-spin-cw">
        <circle
          cx="75"
          cy="75"
          r="58"
          stroke="#22d3ee"
          strokeWidth="2"
          strokeDasharray="24 12 6 12"
          strokeLinecap="round"
          opacity="0.9"
        />
      </g>

      {/* Mid counter-rotating neon segment arcs */}
      <g className="uyn-svg-spin-ccw">
        <circle
          cx="75"
          cy="75"
          r="53.5"
          stroke="#ec4899"
          strokeWidth="2.4"
          strokeDasharray="46 38 18 38"
          strokeLinecap="butt"
          opacity="0.92"
        />
      </g>

      {/* Solid core neon ring */}
      <circle cx="75" cy="75" r="49.5" stroke={`url(#${uid}-n-cyber)`} strokeWidth="2.6" />

      {/* 4 Cyber corner brackets */}
      <g stroke="#22d3ee" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        {/* Top-left */}
        <path d="M24 41 L24 26 L39 26" />
        {/* Bottom-right */}
        <path d="M126 109 L126 124 L111 124" />
      </g>
      <g stroke="#ec4899" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        {/* Top-right */}
        <path d="M111 26 L126 26 L126 41" />
        {/* Bottom-left */}
        <path d="M39 124 L24 124 L24 109" />
      </g>

      {/* Cardinal cinema scanner nodes */}
      {!compact && (
        <g className="uyn-svg-twinkle">
          <circle cx="75" cy="14" r="2.6" fill="#22d3ee" />
          <circle cx="75" cy="136" r="2.6" fill="#ec4899" />
          <circle cx="14" cy="75" r="2.2" fill="#a855f7" />
          <circle cx="136" cy="75" r="2.2" fill="#22d3ee" />
        </g>
      )}
    </>
  );
}

/* ========================================================================= */
/* 3. Lửa Cày Phim (Epic) — Sculpted flickering flame crown & rising embers  */
/* ========================================================================= */
function StreakFireFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-f-main`} x1="75" y1="138" x2="75" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#dc2626" />
          <stop offset="48%" stopColor="#f97316" />
          <stop offset="82%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id={`${uid}-f-inner`} x1="75" y1="130" x2="75" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ea580c" />
          <stop offset="60%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#fef9c3" />
        </linearGradient>
      </defs>

      {/* Molten base rim */}
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-f-main)`} strokeWidth="3.6" />

      {/* Animated flickering flame tongues wrapping the sides & top */}
      <g className="uyn-svg-flame">
        {/* Top blazing crest */}
        <path
          d="M64 25 C64 15 71 9 75 4 C79 10 85 15 86 25 C83 20 79 18 75 18 C71 18 67 20 64 25 Z"
          fill={`url(#${uid}-f-main)`}
        />
        <path
          d="M70 24 C71 18 73.5 14 75 11 C76.5 14 79 18 80 24 Z"
          fill={`url(#${uid}-f-inner)`}
        />

        {/* Left sweeping flame wing */}
        <path
          d="M32 106 C17 94 12 73 19 53 C21 46 25 40 24 33 C30 39 32 47 30 55 C26 68 28 84 37 97 Z"
          fill={`url(#${uid}-f-main)`}
        />
        <path
          d="M27 89 C20 79 20 65 25 53 C26 64 27 75 32 85 Z"
          fill={`url(#${uid}-f-inner)`}
        />

        {/* Right sweeping flame wing */}
        <path
          d="M118 106 C133 94 138 73 131 53 C129 46 125 40 126 33 C120 39 118 47 120 55 C124 68 122 84 113 97 Z"
          fill={`url(#${uid}-f-main)`}
        />
        <path
          d="M123 89 C130 79 130 65 125 53 C124 64 123 75 118 85 Z"
          fill={`url(#${uid}-f-inner)`}
        />

        {/* Lower ember cradle */}
        <path
          d="M44 116 C56 128 94 128 106 116 C95 123 55 123 44 116 Z"
          fill="#ef4444"
          opacity="0.9"
        />
      </g>

      {/* Rising sparks / embers */}
      {!compact && (
        <g className="uyn-svg-ember">
          <circle cx="34" cy="24" r="2.3" fill="#fde047" />
          <circle cx="116" cy="22" r="2.1" fill="#fb923c" />
          <circle cx="52" cy="14" r="1.6" fill="#fef08a" />
          <circle cx="99" cy="15" r="1.8" fill="#fde047" />
        </g>
      )}
    </>
  );
}

/* ========================================================================= */
/* 4. Hoàng Kim Huyền Thoại (Legendary) — Golden laurel wreath + star crest  */
/* ========================================================================= */
function GoldenLegendFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-g-gold`} x1="20" y1="15" x2="130" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="30%" stopColor="#fbbf24" />
          <stop offset="65%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={`${uid}-g-bright`} x1="75" y1="6" x2="75" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Double beveled 24k gold rim */}
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-g-gold)`} strokeWidth="3.6" />
      <circle cx="75" cy="75" r="46.8" stroke="#fef08a" strokeWidth="1" opacity="0.7" />

      {/* Left Golden Laurel Branch */}
      <g fill={`url(#${uid}-g-gold)`} stroke="#78350f" strokeWidth="0.6">
        <path d="M56 126 C32 117 17 97 17 73 C17 55 25 39 39 28" fill="none" stroke={`url(#${uid}-g-gold)`} strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="42" cy="121" rx="7" ry="3.4" transform="rotate(24 42 121)" />
        <ellipse cx="29" cy="110" rx="7.2" ry="3.4" transform="rotate(44 29 110)" />
        <ellipse cx="20" cy="94" rx="7.4" ry="3.4" transform="rotate(68 20 94)" />
        <ellipse cx="17" cy="76" rx="7.4" ry="3.4" transform="rotate(88 17 76)" />
        <ellipse cx="20" cy="58" rx="7.2" ry="3.4" transform="rotate(112 20 58)" />
        <ellipse cx="28" cy="41" rx="6.8" ry="3.2" transform="rotate(132 28 41)" />
        <ellipse cx="39" cy="29" rx="6.2" ry="3" transform="rotate(150 39 29)" />
      </g>

      {/* Right Golden Laurel Branch (mirrored) */}
      <g fill={`url(#${uid}-g-gold)`} stroke="#78350f" strokeWidth="0.6">
        <path d="M94 126 C118 117 133 97 133 73 C133 55 125 39 111 28" fill="none" stroke={`url(#${uid}-g-gold)`} strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="108" cy="121" rx="7" ry="3.4" transform="rotate(-24 108 121)" />
        <ellipse cx="121" cy="110" rx="7.2" ry="3.4" transform="rotate(-44 121 110)" />
        <ellipse cx="130" cy="94" rx="7.4" ry="3.4" transform="rotate(-68 130 94)" />
        <ellipse cx="133" cy="76" rx="7.4" ry="3.4" transform="rotate(-88 133 76)" />
        <ellipse cx="130" cy="58" rx="7.2" ry="3.4" transform="rotate(-112 130 58)" />
        <ellipse cx="122" cy="41" rx="6.8" ry="3.2" transform="rotate(-132 122 41)" />
        <ellipse cx="111" cy="29" rx="6.2" ry="3" transform="rotate(-150 111 29)" />
      </g>

      {/* Top Legendary Diamond Star Crest */}
      <g className="uyn-svg-float">
        <path
          d="M75 7 L79.5 18.5 L91 22 L79.5 25.5 L75 37 L70.5 25.5 L59 22 L70.5 18.5 Z"
          fill={`url(#${uid}-g-bright)`}
          stroke="#b45309"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <circle cx="75" cy="22" r="3" fill="#ffffff" />
      </g>

      {/* Bottom Gold Ribbon Tie */}
      <path
        d="M65 126 L75 121 L85 126 L81 133 L75 128 L69 133 Z"
        fill={`url(#${uid}-g-gold)`}
        stroke="#78350f"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />

      {!compact && (
        <>
          <circle className="uyn-svg-twinkle" cx="52" cy="18" r="2" fill="#fef9c3" />
          <circle className="uyn-svg-twinkle-delay" cx="98" cy="18" r="2" fill="#fef9c3" />
        </>
      )}
    </>
  );
}

/* ========================================================================= */
/* 5. Chí Tôn Admin (Mythic) — Obsidian-Gold-Crimson Sovereign Crest         */
/* ========================================================================= */
function AdminSovereignFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-a-gold`} x1="18" y1="12" x2="132" y2="138" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff7d6" />
          <stop offset="28%" stopColor="#f5c542" />
          <stop offset="62%" stopColor="#b45309" />
          <stop offset="88%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={`${uid}-a-obsidian`} x1="20" y1="15" x2="130" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="50%" stopColor="#09090b" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
        <linearGradient id={`${uid}-a-crimson`} x1="75" y1="8" x2="75" y2="142" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff4d5a" />
          <stop offset="50%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <radialGradient id={`${uid}-a-core`} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor="#ff3b4e" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
      </defs>

      {/* Expanding Sovereign Shockwave Ring (subtle breathing energy pulse) */}
      <circle
        cx="75"
        cy="75"
        r="53"
        stroke="#ef4444"
        strokeWidth="1.4"
        className="uyn-svg-shockwave"
      />

      {/* Outer Forged-Gold Precision Gear/Rune Ring rotating clockwise */}
      <g className="uyn-svg-spin-cw">
        <circle
          cx="75"
          cy="75"
          r="57.5"
          stroke={`url(#${uid}-a-gold)`}
          strokeWidth="1.6"
          strokeDasharray="18 7 3 7"
          strokeLinecap="round"
          opacity="0.88"
        />
        {!compact && (
          <>
            <polygon points="75,13 77.5,18 72.5,18" fill="#fde68a" />
            <polygon points="75,137 77.5,132 72.5,132" fill="#fde68a" />
            <polygon points="13,75 18,72.5 18,77.5" fill="#ef4444" />
            <polygon points="137,75 132,72.5 132,77.5" fill="#ef4444" />
          </>
        )}
      </g>

      {/* Inner Crimson Plasma Energy Arcs rotating counter-clockwise */}
      <g className="uyn-svg-spin-ccw">
        <circle
          cx="75"
          cy="75"
          r="53.5"
          stroke={`url(#${uid}-a-crimson)`}
          strokeWidth="2.2"
          strokeDasharray="34 28 12 28"
          strokeLinecap="round"
          opacity="0.92"
        />
      </g>

      {/* Dual Obsidian + Imperial Gold Beveled Core Rim */}
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-a-obsidian)`} strokeWidth="5.2" />
      <circle cx="75" cy="75" r="51.2" stroke={`url(#${uid}-a-gold)`} strokeWidth="2.2" />
      <circle cx="75" cy="75" r="47.2" stroke="#fde68a" strokeWidth="0.9" opacity="0.55" />

      {/* Left Sculpted Obsidian-Gold Swept Armor Blade */}
      <g className="uyn-svg-blade-left">
        <path
          d="M27 52 C19 63 17 82 25 99 L15 92 C10 78 12 60 20 46 Z"
          fill={`url(#${uid}-a-obsidian)`}
          stroke={`url(#${uid}-a-gold)`}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M20 58 C15 68 15 80 20 90"
          stroke="#ef4444"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>

      {/* Right Sculpted Obsidian-Gold Swept Armor Blade */}
      <g className="uyn-svg-blade-right">
        <path
          d="M123 52 C131 63 133 82 125 99 L135 92 C140 78 138 60 130 46 Z"
          fill={`url(#${uid}-a-obsidian)`}
          stroke={`url(#${uid}-a-gold)`}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M130 58 C135 68 135 80 130 90"
          stroke="#ef4444"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>

      {/* Apex Sovereign Diadem / Sharp Obsidian-Gold Crest at 12 o'clock */}
      <g className="uyn-svg-float">
        {/* Back gold spikes */}
        <path
          d="M55 28 L61 15 L69 22 L75 7 L81 22 L89 15 L95 28 L84 25 L75 29 L66 25 Z"
          fill={`url(#${uid}-a-obsidian)`}
          stroke={`url(#${uid}-a-gold)`}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Inner forged gold filigree */}
        <path
          d="M62 24 L65 18 L71 23 L75 11 L79 23 L85 18 L88 24"
          stroke="#fde68a"
          strokeWidth="1"
          strokeLinejoin="round"
          opacity="0.85"
        />
        {/* Glowing Crimson Core Diamond */}
        <polygon
          points="75,15.5 79.2,21.5 75,27.5 70.8,21.5"
          fill={`url(#${uid}-a-core)`}
          stroke="#fde68a"
          strokeWidth="0.9"
          className="uyn-svg-heart"
        />
      </g>

      {/* Bottom Sovereign Anchor Spearhead at 6 o'clock */}
      <path
        d="M65 123 L75 118 L85 123 L75 135 Z"
        fill={`url(#${uid}-a-obsidian)`}
        stroke={`url(#${uid}-a-gold)`}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon points="75,121.5 78.2,125.5 75,130.5 71.8,125.5" fill="#ef4444" />

      {/* Fast-orbiting gold & crimson energy sparks */}
      {!compact && (
        <g className="uyn-svg-orbit-fast">
          <circle cx="75" cy="14" r="2.2" fill="#fde68a" />
          <circle cx="75" cy="136" r="2" fill="#ef4444" />
        </g>
      )}
    </>
  );
}

/* ========================================================================= */
/* 6. Vòng Nguyệt Quế Noel (Limited) — Pine holly wreath + fairy lights/bow  */
/* ========================================================================= */
function NoelWreathFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-x-pine`} x1="20" y1="20" x2="130" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="50%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
        <linearGradient id={`${uid}-x-bow`} x1="55" y1="8" x2="95" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff4d6d" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>

      {/* Pine wreath base ring */}
      <circle cx="75" cy="75" r="51.5" stroke={`url(#${uid}-x-pine)`} strokeWidth="6.5" />
      <circle
        cx="75"
        cy="75"
        r="52"
        stroke="#4ade80"
        strokeWidth="2.4"
        strokeDasharray="6 8"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Gold tinsel ribbon spiral */}
      <circle
        cx="75"
        cy="75"
        r="50.5"
        stroke="#fde047"
        strokeWidth="1.3"
        strokeDasharray="10 16"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Holly leaf clusters around perimeter */}
      <g fill="#16a34a" stroke="#052e16" strokeWidth="0.7">
        <ellipse cx="26" cy="54" rx="7.5" ry="3.8" transform="rotate(-48 26 54)" />
        <ellipse cx="24" cy="92" rx="7.5" ry="3.8" transform="rotate(42 24 92)" />
        <ellipse cx="124" cy="54" rx="7.5" ry="3.8" transform="rotate(48 124 54)" />
        <ellipse cx="126" cy="92" rx="7.5" ry="3.8" transform="rotate(-42 126 92)" />
        <ellipse cx="52" cy="123" rx="7.2" ry="3.6" transform="rotate(18 52 123)" />
        <ellipse cx="98" cy="123" rx="7.2" ry="3.6" transform="rotate(-18 98 123)" />
      </g>

      {/* Twinkling Christmas baubles / fairy lights */}
      <g className="uyn-svg-twinkle">
        <circle cx="24" cy="75" r="4" fill="#ef4444" stroke="#fecaca" strokeWidth="0.9" />
        <circle cx="126" cy="75" r="4" fill="#fde047" stroke="#ffffff" strokeWidth="0.9" />
        <circle cx="75" cy="126" r="4.2" fill="#ef4444" stroke="#fecaca" strokeWidth="0.9" />
      </g>
      {!compact && (
        <g className="uyn-svg-twinkle-delay">
          <circle cx="38" cy="38" r="3.4" fill="#fde047" stroke="#ffffff" strokeWidth="0.8" />
          <circle cx="112" cy="38" r="3.4" fill="#ef4444" stroke="#fecaca" strokeWidth="0.8" />
          <circle cx="38" cy="112" r="3.4" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.8" />
          <circle cx="112" cy="112" r="3.4" fill="#fde047" stroke="#ffffff" strokeWidth="0.8" />
        </g>
      )}

      {/* Classic Red Velvet Ribbon Bow at top */}
      <g className="uyn-svg-float">
        {/* Left & right bow loops */}
        <path
          d="M75 23 C65 11 50 11 52 22 C54 29 66 28 75 24 Z"
          fill={`url(#${uid}-x-bow)`}
          stroke="#fecaca"
          strokeWidth="0.8"
        />
        <path
          d="M75 23 C85 11 100 11 98 22 C96 29 84 28 75 24 Z"
          fill={`url(#${uid}-x-bow)`}
          stroke="#fecaca"
          strokeWidth="0.8"
        />
        {/* Ribbon tails */}
        <path d="M72 25 L62 37 L69 36 L74 26 Z" fill="#dc2626" />
        <path d="M78 25 L88 37 L81 36 L76 26 Z" fill="#dc2626" />
        {/* Center knot */}
        <circle cx="75" cy="23.5" r="4.2" fill="#ef4444" stroke="#fde047" strokeWidth="1" />
      </g>
    </>
  );
}

/* ========================================================================= */
/* 6b. Hoa Mai Đón Tết 2027 (Limited) — Crimson lacquer + hoa mai + lantern  */
/* ========================================================================= */
function TetBlossomFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-tet-lacquer`} x1="20" y1="20" x2="130" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <linearGradient id={`${uid}-tet-gold`} x1="20" y1="20" x2="130" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Crimson lacquer outer ring with gold filigree */}
      <circle cx="75" cy="75" r="51.5" stroke={`url(#${uid}-tet-lacquer)`} strokeWidth="6" />
      <circle cx="75" cy="75" r="54.2" stroke={`url(#${uid}-tet-gold)`} strokeWidth="1.5" opacity="0.92" />
      <circle
        cx="75"
        cy="75"
        r="49"
        stroke="#fde047"
        strokeWidth="1.2"
        strokeDasharray="8 12"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Left & right golden Hoa Mai 5-petal blossoms */}
      <g transform="translate(26 62)">
        <circle cx="0" cy="-5.2" r="3.6" fill="#fde047" />
        <circle cx="4.9" cy="-1.6" r="3.6" fill="#facc15" />
        <circle cx="3.1" cy="4.2" r="3.6" fill="#fde047" />
        <circle cx="-3.1" cy="4.2" r="3.6" fill="#facc15" />
        <circle cx="-4.9" cy="-1.6" r="3.6" fill="#fde047" />
        <circle cx="0" cy="0" r="2.1" fill="#dc2626" />
      </g>
      <g transform="translate(124 62)">
        <circle cx="0" cy="-5.2" r="3.6" fill="#fde047" />
        <circle cx="4.9" cy="-1.6" r="3.6" fill="#facc15" />
        <circle cx="3.1" cy="4.2" r="3.6" fill="#fde047" />
        <circle cx="-3.1" cy="4.2" r="3.6" fill="#facc15" />
        <circle cx="-4.9" cy="-1.6" r="3.6" fill="#fde047" />
        <circle cx="0" cy="0" r="2.1" fill="#dc2626" />
      </g>

      {/* Lower pink Hoa Đào blossoms */}
      <g transform="translate(38 110) scale(0.86)">
        <circle cx="0" cy="-5" r="3.4" fill="#fda4af" />
        <circle cx="4.8" cy="-1.5" r="3.4" fill="#fb7185" />
        <circle cx="3" cy="4.1" r="3.4" fill="#fda4af" />
        <circle cx="-3" cy="4.1" r="3.4" fill="#fb7185" />
        <circle cx="-4.8" cy="-1.5" r="3.4" fill="#fda4af" />
        <circle cx="0" cy="0" r="1.9" fill="#fde047" />
      </g>
      <g transform="translate(112 110) scale(0.86)">
        <circle cx="0" cy="-5" r="3.4" fill="#fda4af" />
        <circle cx="4.8" cy="-1.5" r="3.4" fill="#fb7185" />
        <circle cx="3" cy="4.1" r="3.4" fill="#fda4af" />
        <circle cx="-3" cy="4.1" r="3.4" fill="#fb7185" />
        <circle cx="-4.8" cy="-1.5" r="3.4" fill="#fda4af" />
        <circle cx="0" cy="0" r="1.9" fill="#fde047" />
      </g>

      {/* Twinkling golden luck sparks */}
      <g className="uyn-svg-twinkle">
        <circle cx="75" cy="126.5" r="3.8" fill="#fde047" stroke="#b91c1c" strokeWidth="1" />
        <circle cx="24" cy="86" r="2.8" fill="#fef08a" />
        <circle cx="126" cy="86" r="2.8" fill="#fef08a" />
      </g>
      {!compact && (
        <g className="uyn-svg-twinkle-delay">
          <circle cx="42" cy="36" r="2.6" fill="#fde047" />
          <circle cx="108" cy="36" r="2.6" fill="#fde047" />
          <circle cx="56" cy="123" r="2.2" fill="#fda4af" />
          <circle cx="94" cy="123" r="2.2" fill="#fda4af" />
        </g>
      )}

      {/* Festive Red & Gold Lantern Crown at top */}
      <g className="uyn-svg-float">
        <line x1="75" y1="10" x2="75" y2="15" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="69.5" y="14.5" width="11" height="2.6" rx="1.2" fill="#facc15" />
        <ellipse cx="75" cy="23.5" rx="9.5" ry="7.2" fill={`url(#${uid}-tet-lacquer)`} stroke="#fde047" strokeWidth="1.2" />
        <path d="M71.5 16.8C69.8 21 69.8 26 71.5 30.2M78.5 16.8C80.2 21 80.2 26 78.5 30.2" stroke="#facc15" strokeWidth="0.9" opacity="0.85" />
        <rect x="70.5" y="29.8" width="9" height="2.3" rx="1" fill="#facc15" />
        <line x1="75" y1="32.2" x2="75" y2="37.5" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </>
  );
}

/* ========================================================================= */
/* 7. Hoàng Hậu Hoa Hồng (Supreme Limited) — Rose-gold tiara + roses + gems  */
/* ========================================================================= */
function RoyalRoseQueenFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-r-gold`} x1="20" y1="10" x2="130" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff1f2" />
          <stop offset="28%" stopColor="#fde047" />
          <stop offset="60%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <linearGradient id={`${uid}-r-crown`} x1="75" y1="4" x2="75" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor="#fef08a" />
          <stop offset="75%" stopColor="#f9a8d4" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
        <radialGradient id={`${uid}-r-rose`} cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="45%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#9f1239" />
        </radialGradient>
      </defs>

      {/* Outer luminous rose-gold filigree ring */}
      <circle
        cx="75"
        cy="75"
        r="55.5"
        stroke={`url(#${uid}-r-gold)`}
        strokeWidth="1.4"
        strokeDasharray="18 10 4 10"
        strokeLinecap="round"
        opacity="0.85"
        className="uyn-svg-orbit-slow"
      />

      {/* Core rose-gold royal rim */}
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-r-gold)`} strokeWidth="3.8" />
      <circle cx="75" cy="75" r="46.8" stroke="#ffffff" strokeWidth="1" opacity="0.7" />

      {/* Curving gold filigree vines cradling the lower-left and lower-right */}
      <path
        d="M23 78 C22 106 42 126 68 128"
        stroke="#fde047"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M127 78 C128 106 108 126 82 128"
        stroke="#fde047"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Sculpted Blooming Roses (left & right lower clusters) */}
      <g>
        {/* Left rose + leaves */}
        <ellipse cx="24" cy="95" rx="6.5" ry="3.2" transform="rotate(-35 24 95)" fill="#34d399" stroke="#065f46" strokeWidth="0.6" />
        <ellipse cx="38" cy="117" rx="6.5" ry="3.2" transform="rotate(28 38 117)" fill="#34d399" stroke="#065f46" strokeWidth="0.6" />
        <circle cx="31" cy="107" r="8.2" fill={`url(#${uid}-r-rose)`} stroke="#fecdd3" strokeWidth="0.9" />
        <path d="M27.5 106.5 C28.5 103 33.5 103 34.5 106.5 C35 109.5 31 111 29 109 C28 107.8 29.8 106 31.5 107" stroke="#fff1f2" strokeWidth="1.1" strokeLinecap="round" />

        {/* Right rose + leaves */}
        <ellipse cx="126" cy="95" rx="6.5" ry="3.2" transform="rotate(35 126 95)" fill="#34d399" stroke="#065f46" strokeWidth="0.6" />
        <ellipse cx="112" cy="117" rx="6.5" ry="3.2" transform="rotate(-28 112 117)" fill="#34d399" stroke="#065f46" strokeWidth="0.6" />
        <circle cx="119" cy="107" r="8.2" fill={`url(#${uid}-r-rose)`} stroke="#fecdd3" strokeWidth="0.9" />
        <path d="M115.5 106.5 C116.5 103 121.5 103 122.5 106.5 C123 109.5 119 111 117 109 C116 107.8 117.8 106 119.5 107" stroke="#fff1f2" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* Exquisite Queen's Tiara at top */}
      <g className="uyn-svg-float">
        <path
          d="M52 27 L56 13 L66 20 L75 6 L84 20 L94 13 L98 27 C86 24 64 24 52 27 Z"
          fill={`url(#${uid}-r-crown)`}
          stroke="#be185d"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Crown pearls */}
        <circle cx="56" cy="12" r="2.2" fill="#fff1f2" stroke="#f472b6" strokeWidth="0.7" />
        <circle cx="75" cy="5.5" r="2.6" fill="#ffffff" stroke="#fde047" strokeWidth="0.8" />
        <circle cx="94" cy="12" r="2.2" fill="#fff1f2" stroke="#f472b6" strokeWidth="0.7" />
        {/* Ruby heart centerpiece */}
        <path
          d="M75 23.2 C75 23.2 70.6 20.4 70.6 18 C70.6 16.6 71.7 15.6 73 15.6 C73.9 15.6 74.6 16.1 75 16.8 C75.4 16.1 76.1 15.6 77 15.6 C78.3 15.6 79.4 16.6 79.4 18 C79.4 20.4 75 23.2 75 23.2 Z"
          fill="#ff2a85"
          stroke="#ffffff"
          strokeWidth="0.6"
        />
      </g>

      {/* Bottom Rose-Crystal Heart Pendant */}
      <g className="uyn-svg-heart">
        <path
          d="M75 133.5 C75 133.5 67.5 128.8 67.5 124.2 C67.5 121.8 69.4 120 71.6 120 C73.1 120 74.3 120.8 75 122 C75.7 120.8 76.9 120 78.4 120 C80.6 120 82.5 121.8 82.5 124.2 C82.5 128.8 75 133.5 75 133.5 Z"
          fill="#ff2a85"
          stroke="#fef08a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>

      {/* Sparkles & floating petals */}
      {!compact && (
        <>
          <path
            className="uyn-svg-twinkle"
            d="M32 34 L33.6 38.4 L38 40 L33.6 41.6 L32 46 L30.4 41.6 L26 40 L30.4 38.4 Z"
            fill="#fef08a"
          />
          <path
            className="uyn-svg-twinkle-delay"
            d="M118 34 L119.6 38.4 L124 40 L119.6 41.6 L118 46 L116.4 41.6 L112 40 L116.4 38.4 Z"
            fill="#fbcfe8"
          />
          <ellipse className="uyn-svg-float" cx="20" cy="64" rx="3.2" ry="1.8" transform="rotate(-25 20 64)" fill="#f472b6" opacity="0.85" />
          <ellipse className="uyn-svg-float" cx="130" cy="64" rx="3.2" ry="1.8" transform="rotate(25 130 64)" fill="#f472b6" opacity="0.85" />
        </>
      )}
    </>
  );
}

/* ========================================================================= */
/* 8. Cuộn Phim Điện Ảnh (Cinema) — Rotating 35mm film strip + clapperboard  */
/* ========================================================================= */
function CinemaReelFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-c-gold`} x1="15" y1="15" x2="135" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={`${uid}-c-film`} x1="20" y1="20" x2="130" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3f3f46" />
          <stop offset="50%" stopColor="#18181b" />
          <stop offset="100%" stopColor="#27272a" />
        </linearGradient>
      </defs>

      {/* Rotating 35mm Perforated Film Strip Ring */}
      <g className="uyn-svg-orbit-slow">
        <circle cx="75" cy="75" r="54" stroke={`url(#${uid}-c-film)`} strokeWidth="7.5" />
        <circle cx="75" cy="75" r="57.8" stroke={`url(#${uid}-c-gold)`} strokeWidth="1.2" />
        <circle cx="75" cy="75" r="50.2" stroke={`url(#${uid}-c-gold)`} strokeWidth="1.4" />
        {/* Film sprocket holes around the strip */}
        <circle
          cx="75"
          cy="75"
          r="54"
          stroke="#fde68a"
          strokeWidth="3.2"
          strokeDasharray="3.8 8.4"
          strokeLinecap="butt"
          opacity="0.88"
        />
      </g>

      {/* Mini Hollywood Clapperboard Emblem at Top-Right */}
      <g className="uyn-svg-float" transform="rotate(14 114 34)">
        <rect x="98" y="24" width="28" height="20" rx="2.5" fill="#18181b" stroke={`url(#${uid}-c-gold)`} strokeWidth="1.4" />
        {/* Striped clapper top bar */}
        <path d="M98 29 H126" stroke="#fde68a" strokeWidth="1.2" />
        <path d="M103 24 L106 29 M111 24 L114 29 M119 24 L122 29" stroke="#fde68a" strokeWidth="2.2" />
        {/* Play triangle inside clapperboard */}
        <polygon points="109,32.5 117,36.5 109,40.5" fill="#f59e0b" />
      </g>

      {/* Twin Golden Spotlight Glints */}
      {!compact && (
        <>
          <path
            className="uyn-svg-twinkle"
            d="M27 32 L28.8 36.8 L33.6 38.6 L28.8 40.4 L27 45.2 L25.2 40.4 L20.4 38.6 L25.2 36.8 Z"
            fill="#fef08a"
          />
          <circle className="uyn-svg-twinkle-delay" cx="30" cy="116" r="2.2" fill="#f59e0b" />
        </>
      )}
    </>
  );
}

/* ========================================================================= */
/* 9. Anh Đào Kiếm Khí (Anime) — Katana energy slash + drifting sakura       */
/* ========================================================================= */
function SakuraKatanaFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-k-slash`} x1="15" y1="20" x2="135" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor="#f9a8d4" />
          <stop offset="70%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#4c0519" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`${uid}-k-blade`} x1="18" y1="120" x2="132" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="50%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
      </defs>

      {/* Sleek obsidian-pink inner rim */}
      <circle cx="75" cy="75" r="50.5" stroke="#1f121b" strokeWidth="4" />
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-k-slash)`} strokeWidth="2.4" />

      {/* Sweeping Katana Ki-Slash Crescent rotating smoothly */}
      <g className="uyn-svg-spin-cw">
        <path
          d="M20 75 A55 55 0 0 1 118 38 A51 51 0 0 0 24 75 Z"
          fill={`url(#${uid}-k-blade)`}
          opacity="0.92"
        />
        <path
          d="M130 75 A55 55 0 0 1 32 112 A51 51 0 0 0 126 75 Z"
          fill={`url(#${uid}-k-slash)`}
          opacity="0.78"
        />
      </g>

      {/* Sculpted 5-petal Sakura Blossom at Bottom-Left */}
      <g className="uyn-svg-float" transform="translate(30, 112)">
        <ellipse cx="0" cy="-7" rx="3.4" ry="5.6" fill="#fbcfe8" stroke="#ec4899" strokeWidth="0.7" />
        <ellipse cx="6.6" cy="-2.2" rx="3.4" ry="5.6" transform="rotate(72 6.6 -2.2)" fill="#f9a8d4" stroke="#ec4899" strokeWidth="0.7" />
        <ellipse cx="4.1" cy="5.7" rx="3.4" ry="5.6" transform="rotate(144 4.1 5.7)" fill="#fbcfe8" stroke="#ec4899" strokeWidth="0.7" />
        <ellipse cx="-4.1" cy="5.7" rx="3.4" ry="5.6" transform="rotate(216 -4.1 5.7)" fill="#f9a8d4" stroke="#ec4899" strokeWidth="0.7" />
        <ellipse cx="-6.6" cy="-2.2" rx="3.4" ry="5.6" transform="rotate(288 -6.6 -2.2)" fill="#fbcfe8" stroke="#ec4899" strokeWidth="0.7" />
        <circle cx="0" cy="0" r="2.6" fill="#f43f5e" />
      </g>

      {/* Drifting Sakura Petals */}
      {!compact && (
        <>
          <g className="uyn-svg-petal">
            <path d="M114 26 C119 23 124 27 121 32 C117 34 112 30 114 26 Z" fill="#fbcfe8" stroke="#f472b6" strokeWidth="0.7" />
            <path d="M126 62 C131 60 134 65 130 69 C126 70 123 65 126 62 Z" fill="#f9a8d4" stroke="#ec4899" strokeWidth="0.6" />
          </g>
          <g className="uyn-svg-petal-delay">
            <path d="M24 44 C29 42 32 47 28 51 C24 52 21 47 24 44 Z" fill="#fbcfe8" stroke="#f472b6" strokeWidth="0.6" />
            <path d="M98 124 C103 122 106 127 102 131 C98 132 95 127 98 124 Z" fill="#f472b6" stroke="#fbcfe8" strokeWidth="0.6" />
          </g>
        </>
      )}
    </>
  );
}

/* ========================================================================= */
/* 10. Giáp Cơ Khí Mecha (Anime Sci-Fi) — Titanium armor + tactical HUD      */
/* ========================================================================= */
function CyberMechaFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-m-steel`} x1="20" y1="15" x2="130" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="50%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`${uid}-m-energy`} x1="15" y1="15" x2="135" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00f5d4" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Outer tactical radar ring rotating clockwise */}
      <g className="uyn-svg-spin-cw">
        <circle
          cx="75"
          cy="75"
          r="58"
          stroke="#00f5d4"
          strokeWidth="1.5"
          strokeDasharray="12 6 2 6 26 8"
          opacity="0.82"
        />
      </g>

      {/* Inner amber warning HUD ring counter-rotating */}
      <g className="uyn-svg-spin-ccw">
        <circle
          cx="75"
          cy="75"
          r="54"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="20 44 10 44"
          opacity="0.9"
        />
      </g>

      {/* Core Gunmetal Mecha Rim */}
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-m-steel)`} strokeWidth="4.6" />
      <circle cx="75" cy="75" r="50.5" stroke={`url(#${uid}-m-energy)`} strokeWidth="1.6" />

      {/* Top & Bottom Titanium Visor Armor Plates */}
      <path
        d="M50 26 L58 18 H92 L100 26 L90 28 H60 Z"
        fill={`url(#${uid}-m-steel)`}
        stroke="#00f5d4"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <rect x="67" y="21" width="16" height="3.2" rx="1.5" fill="#00f5d4" className="uyn-svg-twinkle" />

      <path
        d="M54 124 L61 131 H89 L96 124 L87 122 H63 Z"
        fill={`url(#${uid}-m-steel)`}
        stroke="#f59e0b"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Side Mecha Stabilizer Fins */}
      <g className="uyn-svg-blade-left">
        <polygon points="22,60 11,68 11,82 22,90 25,82 25,68" fill={`url(#${uid}-m-steel)`} stroke="#00f5d4" strokeWidth="1.2" />
        <line x1="16" y1="70" x2="16" y2="80" stroke="#00f5d4" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g className="uyn-svg-blade-right">
        <polygon points="128,60 139,68 139,82 128,90 125,82 125,68" fill={`url(#${uid}-m-steel)`} stroke="#00f5d4" strokeWidth="1.2" />
        <line x1="134" y1="70" x2="134" y2="80" stroke="#00f5d4" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Lock-on corner pips */}
      {!compact && (
        <g stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" className="uyn-svg-twinkle-delay">
          <path d="M27 33 L33 27" />
          <path d="M123 33 L117 27" />
          <path d="M27 117 L33 123" />
          <path d="M123 117 L117 123" />
        </g>
      )}
    </>
  );
}

/* ========================================================================= */
/* 11. Lãnh Địa Chú Thuật (Dark Anime) — Cursed seal + violet lightning      */
/* ========================================================================= */
function CursedDomainFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-d-curse`} x1="15" y1="15" x2="135" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="40%" stopColor="#8b5cf6" />
          <stop offset="75%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id={`${uid}-d-bolt`} x1="75" y1="10" x2="75" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>

      {/* Expanding dark domain pulse */}
      <circle
        cx="75"
        cy="75"
        r="54"
        stroke="#8b5cf6"
        strokeWidth="1.5"
        className="uyn-svg-shockwave"
      />

      {/* Rotating Arcane Domain Seal (hexagram-like geometric ring) */}
      <g className="uyn-svg-orbit-slow" opacity="0.82">
        <polygon
          points="75,15 127,45 127,105 75,135 23,105 23,45"
          stroke={`url(#${uid}-d-curse)`}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="75" cy="75" r="56.5" stroke="#6366f1" strokeWidth="1" strokeDasharray="4 6" />
      </g>

      {/* Counter-rotating cursed flame energy */}
      <g className="uyn-svg-spin-ccw">
        <circle
          cx="75"
          cy="75"
          r="52"
          stroke={`url(#${uid}-d-curse)`}
          strokeWidth="3"
          strokeDasharray="28 16 10 18"
          strokeLinecap="round"
        />
      </g>

      {/* Abyssal obsidian + violet core rim */}
      <circle cx="75" cy="75" r="49.5" stroke="#0f0a1f" strokeWidth="4" />
      <circle cx="75" cy="75" r="49.5" stroke="#a78bfa" strokeWidth="1.6" />

      {/* Jagged Cursed Energy Lightning Arcs */}
      <g stroke={`url(#${uid}-d-bolt)`} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="uyn-svg-crackle">
        <path d="M46 25 L54 16 L60 22 L70 11" />
        <path d="M126 52 L136 60 L129 69 L139 78" />
        <path d="M24 98 L14 90 L21 81 L11 72" />
        <path d="M104 125 L95 134 L88 128 L79 138" />
      </g>

      {/* Floating Cursed Spirit Wisps */}
      {!compact && (
        <g className="uyn-svg-orbit-fast">
          <circle cx="75" cy="14" r="2.5" fill="#e9d5ff" />
          <circle cx="22" cy="105" r="2.2" fill="#8b5cf6" />
          <circle cx="128" cy="105" r="2.2" fill="#6366f1" />
        </g>
      )}
    </>
  );
}

/* ========================================================================= */
/* 12. Đạo Diễn Đại Bậc Thầy (Prestige Cinema) — Art Deco velvet & gold      */
/* ========================================================================= */
function OscarDirectorFrame({ uid, compact }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-o-gold`} x1="15" y1="10" x2="135" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="30%" stopColor="#fcd34d" />
          <stop offset="65%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={`${uid}-o-velvet`} x1="75" y1="15" x2="75" y2="135" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#be123c" />
          <stop offset="50%" stopColor="#881337" />
          <stop offset="100%" stopColor="#4c0519" />
        </linearGradient>
      </defs>

      {/* Rotating Art Deco Sunburst Rays behind rim */}
      <g className="uyn-svg-orbit-slow" opacity="0.82">
        <circle
          cx="75"
          cy="75"
          r="57.5"
          stroke={`url(#${uid}-o-gold)`}
          strokeWidth="3.5"
          strokeDasharray="2.5 9.5"
        />
      </g>

      {/* Velvet Crimson + Champagne Gold Double Rim */}
      <circle cx="75" cy="75" r="51.5" stroke={`url(#${uid}-o-velvet)`} strokeWidth="5.4" />
      <circle cx="75" cy="75" r="53.5" stroke={`url(#${uid}-o-gold)`} strokeWidth="1.5" />
      <circle cx="75" cy="75" r="48.5" stroke={`url(#${uid}-o-gold)`} strokeWidth="1.8" />

      {/* Art Deco Geometric Fan Crest at 12 o'clock */}
      <g className="uyn-svg-float">
        <path
          d="M54 27 L63 14 L75 21 L87 14 L96 27 L84 24 L75 28 L66 24 Z"
          fill={`url(#${uid}-o-velvet)`}
          stroke={`url(#${uid}-o-gold)`}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Golden 5-point Prestige Star */}
        <path
          d="M75 7 L77.4 14 L84.8 14 L78.8 18.2 L81.1 25.2 L75 20.9 L68.9 25.2 L71.2 18.2 L65.2 14 L72.6 14 Z"
          fill={`url(#${uid}-o-gold)`}
          stroke="#78350f"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      </g>

      {/* Art Deco Symmetrical Side Chevrons */}
      <g stroke={`url(#${uid}-o-gold)`} strokeWidth="1.6" fill={`url(#${uid}-o-velvet)`} strokeLinejoin="round">
        <polygon points="21,62 12,75 21,88 26,75" />
        <polygon points="129,62 138,75 129,88 124,75" />
      </g>

      {/* Art Deco Bottom Crest */}
      <polygon
        points="64,124 75,120 86,124 75,134"
        fill={`url(#${uid}-o-gold)`}
        stroke="#78350f"
        strokeWidth="0.9"
      />

      {/* Camera-flash paparazzi glints */}
      {!compact && (
        <>
          <path
            className="uyn-svg-twinkle"
            d="M32 32 L34 37.5 L39.5 39.5 L34 41.5 L32 47 L30 41.5 L24.5 39.5 L30 37.5 Z"
            fill="#fffbeb"
          />
          <path
            className="uyn-svg-twinkle-delay"
            d="M118 106 L119.5 110 L123.5 111.5 L119.5 113 L118 117 L116.5 113 L112.5 111.5 L116.5 110 Z"
            fill="#fcd34d"
          />
        </>
      )}
    </>
  );
}
