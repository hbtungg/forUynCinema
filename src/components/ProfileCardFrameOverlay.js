'use client';

/**
 * Sculpted SVG decorative frame overlay for Profile Cards
 * (Account sidebar, Cosmetics preview/swatches, Leaderboard UserProfileModal).
 * Anchors 4 corner ornaments + top/bottom crests independently so it adapts
 * cleanly to any card aspect ratio without distorting strokes.
 */

function CyberCorner({ className }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M4 34V12L12 4H34" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="square" />
      <path d="M9 26V14L14 9H26" stroke="#e879f9" strokeWidth="1.4" strokeOpacity="0.9" />
      <rect x="2.5" y="2.5" width="5" height="5" fill="#22d3ee" />
      <circle cx="34" cy="4" r="2.2" fill="#e879f9" />
      <circle cx="4" cy="34" r="2.2" fill="#22d3ee" />
    </svg>
  );
}

function SakuraCorner({ className, mirror = false }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 42C5 22 14 8 42 5"
        stroke="#f472b6"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <path
        d="M10 34C11 20 18 12 34 10"
        stroke="#fbcfe8"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      {/* 5-petal Sakura blossom */}
      <g transform="translate(15 15)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-6.5"
            rx="3.4"
            ry="5.5"
            fill={deg % 144 === 0 ? '#fbcfe8' : '#f9a8d4'}
            stroke="#f43f5e"
            strokeWidth="0.6"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="2.6" fill="#fde047" />
      </g>
      {!mirror && (
        <ellipse
          cx="34"
          cy="14"
          rx="2.6"
          ry="4.4"
          fill="#fbcfe8"
          transform="rotate(32 34 14)"
          className="uyn-svg-petal"
        />
      )}
    </svg>
  );
}

function SunsetDecoCorner({ className }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M4 36V4H36" stroke="#fbbf24" strokeWidth="2.4" />
      <path d="M9 28V9H28" stroke="#fb7185" strokeWidth="1.4" />
      <path d="M14 20V14H20" stroke="#fde68a" strokeWidth="1.2" />
      <rect x="2" y="2" width="5.5" height="5.5" transform="rotate(45 4.75 4.75)" fill="#fbbf24" />
      <circle cx="36" cy="4" r="2" fill="#fb7185" />
      <circle cx="4" cy="36" r="2" fill="#fb7185" />
    </svg>
  );
}

function AuroraCrystalCorner({ className }) {
  return (
    <svg viewBox="0 0 52 52" fill="none" className={className} aria-hidden="true">
      <path d="M5 38V14L14 5H38" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M11 28V16L16 11H28" stroke="#22d3ee" strokeWidth="1.2" strokeOpacity="0.8" />
      {/* Faceted emerald crystal */}
      <polygon points="12,4 18,12 12,20 6,12" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.2" />
      <polygon points="12,6 15,12 12,18 9,12" fill="#6ee7b7" fillOpacity="0.6" />
      <circle cx="34" cy="6" r="1.8" fill="#6ee7b7" className="uyn-svg-twinkle" />
    </svg>
  );
}

function EmberFlameCorner({ className }) {
  return (
    <svg viewBox="0 0 54 54" fill="none" className={className} aria-hidden="true">
      <path d="M4 38L4 12L12 4L38 4" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M9 28L9 14L14 9L28 9" stroke="#fde047" strokeWidth="1.3" strokeOpacity="0.85" />
      {/* Stylized corner flame */}
      <path
        d="M12 22C7 17 8 10 14 5C14 9 16 11 19 10C17 15 16 19 12 22Z"
        fill="#ef4444"
        stroke="#fde047"
        strokeWidth="1"
        className="uyn-svg-flame"
      />
      <circle cx="28" cy="14" r="1.7" fill="#fde047" className="uyn-svg-ember" />
      <circle cx="15" cy="29" r="1.4" fill="#fb923c" className="uyn-svg-ember" />
    </svg>
  );
}

function CosmicGoldCorner({ className }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <path d="M5 40C5 18 18 5 40 5" stroke="#facc15" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M10 30C11 18 18 11 30 10" stroke="#c084fc" strokeWidth="1.3" strokeOpacity="0.85" />
      {/* 4-point celestial star */}
      <path
        d="M14 5L16.2 11.8L23 14L16.2 16.2L14 23L11.8 16.2L5 14L11.8 11.8Z"
        fill="#fef08a"
        stroke="#f59e0b"
        strokeWidth="0.8"
        className="uyn-svg-twinkle"
      />
      <circle cx="34" cy="11" r="1.8" fill="#fef08a" className="uyn-svg-twinkle-delay" />
      <circle cx="11" cy="34" r="1.5" fill="#e9d5ff" className="uyn-svg-twinkle" />
    </svg>
  );
}

function SovereignImperialCorner({ className }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <path d="M4 42V10L10 4H42" stroke="#fbbf24" strokeWidth="2.6" />
      <path d="M9 32V14L14 9H32" stroke="#fef3c7" strokeWidth="1.3" strokeOpacity="0.9" />
      {/* Obsidian-gold diamond spear tip */}
      <polygon points="10,2 18,10 10,18 2,10" fill="#18181b" stroke="#fbbf24" strokeWidth="1.8" />
      <polygon points="10,6 14,10 10,14 6,10" fill="#fde68a" />
      <path d="M24 4L28 8L32 4" stroke="#fbbf24" strokeWidth="1.4" />
      <path d="M4 24L8 28L4 32" stroke="#fbbf24" strokeWidth="1.4" />
    </svg>
  );
}

function TopCrest({ cardThemeId }) {
  if (cardThemeId === 'card_cyber_neon') {
    return (
      <svg viewBox="0 0 120 20" fill="none" className="h-4 w-28 drop-shadow-[0_0_8px_rgba(34,211,238,0.85)]" aria-hidden="true">
        <path d="M6 10H36L44 4H76L84 10H114" stroke="#22d3ee" strokeWidth="2" />
        <rect x="52" y="6" width="16" height="6" rx="2" fill="#e879f9" />
        <circle cx="44" cy="4" r="2" fill="#22d3ee" />
        <circle cx="76" cy="4" r="2" fill="#22d3ee" />
      </svg>
    );
  }
  if (cardThemeId === 'card_sakura_mist') {
    return (
      <svg viewBox="0 0 110 24" fill="none" className="h-5 w-24 drop-shadow-[0_0_8px_rgba(244,114,182,0.8)]" aria-hidden="true">
        <path d="M10 14C28 14 38 6 55 6C72 6 82 14 100 14" stroke="#fbcfe8" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="55" cy="11" r="4" fill="#f472b6" stroke="#fff1f2" strokeWidth="1.2" />
        <circle cx="43" cy="11" r="2.2" fill="#fbcfe8" />
        <circle cx="67" cy="11" r="2.2" fill="#fbcfe8" />
      </svg>
    );
  }
  if (cardThemeId === 'card_sunset_cinema') {
    return (
      <svg viewBox="0 0 120 22" fill="none" className="h-4 w-28 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" aria-hidden="true">
        <path d="M12 12H42L50 5H70L78 12H108" stroke="#fbbf24" strokeWidth="2" />
        <polygon points="60,2 66,10 60,18 54,10" fill="#fb7185" stroke="#fde68a" strokeWidth="1.2" />
      </svg>
    );
  }
  if (cardThemeId === 'card_emerald_aurora') {
    return (
      <svg viewBox="0 0 120 24" fill="none" className="h-5 w-28 drop-shadow-[0_0_10px_rgba(52,211,153,0.85)]" aria-hidden="true">
        <path d="M14 13C34 13 42 7 60 7C78 7 86 13 106 13" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
        <polygon points="60,2 68,11 60,20 52,11" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.4" />
      </svg>
    );
  }
  if (cardThemeId === 'card_crimson_ember') {
    return (
      <svg viewBox="0 0 120 26" fill="none" className="h-5 w-28 drop-shadow-[0_0_10px_rgba(249,115,22,0.9)]" aria-hidden="true">
        <path d="M14 15L44 15L52 9L60 2L68 9L76 15L106 15" stroke="#f97316" strokeWidth="2" strokeLinejoin="round" />
        <path d="M60 4C64 9 65 14 60 19C55 14 56 9 60 4Z" fill="#fde047" className="uyn-svg-flame" />
      </svg>
    );
  }
  if (cardThemeId === 'card_cosmic_gold') {
    return (
      <svg viewBox="0 0 128 28" fill="none" className="h-6 w-32 drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]" aria-hidden="true">
        <path d="M12 15C34 15 44 8 64 8C84 8 94 15 116 15" stroke="#facc15" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M64 2L66.8 10.2L75 13L66.8 15.8L64 24L61.2 15.8L53 13L61.2 10.2Z"
          fill="#fef08a"
          stroke="#f59e0b"
          strokeWidth="1"
          className="uyn-svg-twinkle"
        />
        <circle cx="40" cy="12" r="2" fill="#e9d5ff" />
        <circle cx="88" cy="12" r="2" fill="#e9d5ff" />
      </svg>
    );
  }
  if (cardThemeId === 'card_admin_sovereign') {
    return (
      <svg viewBox="0 0 140 30" fill="none" className="h-6 w-36 drop-shadow-[0_0_14px_rgba(251,191,36,0.95)]" aria-hidden="true">
        <path d="M8 17H42L50 11H90L98 17H132" stroke="#fbbf24" strokeWidth="2" />
        {/* Sculpted Imperial Crown */}
        <path
          d="M54 19L51 8L61 13L70 4L79 13L89 8L86 19Z"
          fill="#fbbf24"
          stroke="#fef3c7"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="54" y="19" width="32" height="3.5" rx="1" fill="#18181b" stroke="#fbbf24" strokeWidth="1.2" />
        <circle cx="70" cy="13" r="2" fill="#18181b" />
      </svg>
    );
  }
  return null;
}

export default function ProfileCardFrameOverlay({ cardThemeId, compact = false }) {
  if (!cardThemeId || cardThemeId === 'card_midnight') return null;

  const cornerSize = compact ? 'size-6' : 'size-11 sm:size-12';
  const offset = compact ? '-inset-[1px]' : '-inset-[3px]';

  const renderCorner = (posClass, mirror = false) => {
    const cls = `absolute ${cornerSize} ${posClass}`;
    switch (cardThemeId) {
      case 'card_cyber_neon':
        return <CyberCorner className={cls} />;
      case 'card_sakura_mist':
        return <SakuraCorner className={cls} mirror={mirror} />;
      case 'card_sunset_cinema':
        return <SunsetDecoCorner className={cls} />;
      case 'card_emerald_aurora':
        return <AuroraCrystalCorner className={cls} />;
      case 'card_crimson_ember':
        return <EmberFlameCorner className={cls} />;
      case 'card_cosmic_gold':
        return <CosmicGoldCorner className={cls} />;
      case 'card_admin_sovereign':
        return <SovereignImperialCorner className={cls} />;
      default:
        return null;
    }
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${offset} z-30 select-none`}
    >
      {/* 4 Sculpted Corners */}
      {renderCorner('top-0 left-0', false)}
      {renderCorner('top-0 right-0 -scale-x-100', true)}
      {renderCorner('bottom-0 left-0 -scale-y-100', true)}
      {renderCorner('bottom-0 right-0 -scale-x-100 -scale-y-100', false)}

      {/* Top Center Ornate Crest */}
      {!compact && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
          <TopCrest cardThemeId={cardThemeId} />
        </div>
      )}
    </div>
  );
}
