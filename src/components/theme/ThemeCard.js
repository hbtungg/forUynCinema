'use client';

import dynamic from 'next/dynamic';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassCard = dynamic(
  () => import('@/components/liquid-glass/glass-card').then((m) => m.GlassCard),
  { ssr: false }
);

function getThemeCardStyle(theme, material) {
  if (theme === 'netflix') {
    return 'bg-[#181818] border border-white/10 text-white shadow-[0_14px_36px_rgba(0,0,0,0.65)]';
  }
  if (theme === 'retro-80s') {
    return 'bg-[#130926] border-[1.5px] border-[#00f0ff]/45 text-[#f7f2ff] shadow-[4px_4px_0_rgba(0,240,255,0.22)]';
  }
  if (theme === 'wap-9x') {
    return 'bg-[#f6faff] border border-[#6b9ce8] text-[#0f2447] shadow-[0_3px_14px_rgba(6,26,68,0.25)]';
  }
  // liquid-glass mobile / SSR lightweight fallback
  return material === 'tinted'
    ? 'border border-white/12 text-white'
    : 'mobile-liquid-glass text-white';
}

export function ThemeCard({
  children,
  material = 'clear',
  tint,
  blur,
  live,
  optics,
  className = '',
  ...rest
}) {
  const glassActive = useGlassActive();
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <LazyGlassCard
        material={material}
        tint={tint}
        blur={blur}
        live={live}
        optics={optics}
        className={className}
        {...rest}
      >
        {children}
      </LazyGlassCard>
    );
  }

  const hasRounded = /(^|\s)!?rounded-/.test(className);
  const corners = hasRounded ? '' : 'rounded-[var(--theme-radius-card)]';

  return (
    <div className={`relative ${corners} ${getThemeCardStyle(theme, material)} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export default ThemeCard;
