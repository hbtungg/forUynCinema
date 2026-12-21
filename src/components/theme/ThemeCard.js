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
    return 'bg-[var(--theme-surface)] border border-[var(--theme-border)] text-[var(--theme-text)] shadow-[var(--theme-panel-shadow)]';
  }
  // liquid-glass mobile / SSR lightweight fallback — unified dark frosted glass for both clear & tinted
  return material === 'tinted'
    ? 'cinema-panel text-[var(--theme-text)]'
    : 'mobile-liquid-glass text-[var(--theme-text)]';
}

export function ThemeCard({
  children,
  material = 'clear',
  tint,
  blur,
  live,
  optics,
  webgl = false,
  className = '',
  ...rest
}) {
  const glassActive = useGlassActive() && webgl;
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
