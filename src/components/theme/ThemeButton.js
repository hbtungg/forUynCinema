'use client';

import dynamic from 'next/dynamic';
import { Button } from '@ui-sdk/react/button';
import { Children, cloneElement } from 'react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassButton = dynamic(
  () => import('@/components/liquid-glass/glass-button').then((m) => m.GlassButton),
  { ssr: false }
);

const SIZES = {
  sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5',
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
  lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]',
  xl: 'h-16 gap-2.5 px-8 text-lg [&_svg]:size-5',
};

const SEMANTIC_COLOR_BG_RE = /\b!?bg-(?:red|rose|emerald|green|blue|amber|yellow|purple|indigo|cyan|pink|orange|teal|sky|violet|fuchsia)-/;

function getThemeButtonStyle(theme, material, ownClassName = '') {
  if (theme === 'netflix') {
    return material === 'tinted'
      ? 'border border-[var(--theme-border)] bg-[var(--theme-surface-hover)] text-[var(--theme-text)] hover:bg-white/20 active:scale-[0.97]'
      : 'border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] hover:bg-[#303030] active:scale-[0.97]';
  }
  // liquid-glass: keep semantic colored buttons tinted, unify all neutral/white/accent CSS glass buttons to dark frosted glass
  if (material === 'tinted' && SEMANTIC_COLOR_BG_RE.test(ownClassName)) {
    return 'border border-[var(--theme-border)] shadow-[inset_0_1px_0_rgb(255_255_255/0.24),0_4px_14px_rgb(0_0_0/0.22)] active:scale-[0.97]';
  }
  return 'glass-btn-surface glass-btn-force-dark text-white';
}

export function ThemeButton({
  children,
  material = 'clear',
  size = 'md',
  icon,
  iconPosition = 'end',
  tint,
  pull = true,
  asChild = false,
  tempo,
  webgl = false,
  className = '',
  type = 'button',
  ...rest
}) {
  const glassActive = useGlassActive() && webgl;
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <LazyGlassButton
        material={material}
        size={size}
        icon={icon}
        iconPosition={iconPosition}
        tint={tint}
        pull={pull}
        asChild={asChild}
        tempo={tempo}
        className={className}
        type={type}
        {...rest}
      >
        {children}
      </LazyGlassButton>
    );
  }

  const own = asChild
    ? `${Children.only(children)?.props?.className ?? ''} ${className}`
    : className;
  const hasRounded = /(^|\s)!?rounded-/.test(own);
  const corners = hasRounded ? '' : 'rounded-[var(--theme-radius-control)]';
  const base = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none transition-[background-color,border-color,transform,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${SIZES[size] || SIZES.md} ${getThemeButtonStyle(theme, material, own)}`;

  const inner = (label) => (
    <>
      {icon && iconPosition === 'start' && icon}
      {label}
      {icon && iconPosition === 'end' && icon}
    </>
  );

  if (asChild) {
    const child = Children.only(children);
    return cloneElement(
      child,
      {
        ...rest,
        className: `${base} ${child.props.className ?? ''} ${className}`,
      },
      inner(child.props.children)
    );
  }

  return (
    <Button type={type} className={`${base} ${className}`} {...rest}>
      {inner(children)}
    </Button>
  );
}

export default ThemeButton;
