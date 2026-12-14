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

function getThemeButtonStyle(theme, material) {
  if (theme === 'netflix') {
    return material === 'tinted'
      ? 'border border-white/15 bg-white/10 text-white hover:bg-white/20'
      : 'border border-white/15 bg-[#222222]/95 text-white hover:bg-[#303030]';
  }
  if (theme === 'retro-80s') {
    return material === 'tinted'
      ? 'border-[1.5px] border-[#00f0ff]/60 bg-[#1c1036] text-[#f7f2ff] hover:border-[#ff2a85] hover:shadow-[0_0_12px_rgba(255,42,133,0.35)]'
      : 'border-[1.5px] border-[#00f0ff]/60 bg-[#130926] text-[#f7f2ff] hover:border-[#ff2a85] hover:shadow-[0_0_12px_rgba(255,42,133,0.35)]';
  }
  if (theme === 'wap-9x') {
    return 'wap-blue-btn border border-[#8cbdff] bg-[linear-gradient(180deg,#5e9ff9_0%,#2a6ad4_52%,#1b50ab_100%)] !text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-110';
  }
  // liquid-glass mobile / SSR lightweight fallback
  return material === 'tinted'
    ? 'border border-white/12'
    : 'border border-white/15 bg-white/10 text-white backdrop-blur-md hover:bg-white/16';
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
  className = '',
  type = 'button',
  ...rest
}) {
  const glassActive = useGlassActive();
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
  const base = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none transition-[background-color,border-color,transform,box-shadow] duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${SIZES[size] || SIZES.md} ${getThemeButtonStyle(theme, material)}`;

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
