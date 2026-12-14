'use client';

import dynamic from 'next/dynamic';
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/react/toolbar';
import { createContext, useContext } from 'react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassButtonGroup = dynamic(
  () => import('@/components/liquid-glass/glass-button-group').then((m) => m.GlassButtonGroup),
  { ssr: false }
);
const LazyGlassButtonGroupItem = dynamic(
  () => import('@/components/liquid-glass/glass-button-group').then((m) => m.GlassButtonGroupItem),
  { ssr: false }
);
const LazyGlassButtonGroupSeparator = dynamic(
  () => import('@/components/liquid-glass/glass-button-group').then((m) => m.GlassButtonGroupSeparator),
  { ssr: false }
);
const LazyGlassButtonGroupText = dynamic(
  () => import('@/components/liquid-glass/glass-button-group').then((m) => m.GlassButtonGroupText),
  { ssr: false }
);

const GroupModeContext = createContext({ glassActive: false, size: 'md' });

const ITEM_SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5 [&_svg]:size-3.5',
  md: 'h-10 px-4 text-sm gap-2 [&_svg]:size-4',
  lg: 'h-12 px-5 text-[15px] gap-2 [&_svg]:size-[18px]',
};

export function ThemeButtonGroup({
  children,
  orientation = 'horizontal',
  size = 'md',
  material = 'tinted',
  tint,
  disabled,
  loop,
  tempo,
  className = '',
  ...rest
}) {
  const glassActive = useGlassActive();
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <GroupModeContext.Provider value={{ glassActive: true, size }}>
        <LazyGlassButtonGroup
          orientation={orientation}
          size={size}
          material={material}
          tint={tint}
          disabled={disabled}
          loop={loop}
          tempo={tempo}
          className={className}
          {...rest}
        >
          {children}
        </LazyGlassButtonGroup>
      </GroupModeContext.Provider>
    );
  }

  const groupStyle =
    theme === 'netflix'
      ? 'bg-[#222222]/95 border border-white/12 text-white'
      : theme === 'retro-80s'
        ? 'bg-[#130926] border-[1.5px] border-[#00f0ff]/55 text-[#f7f2ff]'
        : theme === 'wap-9x'
          ? 'wap-blue-btn bg-[linear-gradient(180deg,#5e9ff9_0%,#2a6ad4_52%,#1b50ab_100%)] border border-[#8cbdff] !text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]'
          : 'bg-white/10 border border-white/15 text-white backdrop-blur-md';

  return (
    <GroupModeContext.Provider value={{ glassActive: false, size }}>
      <Toolbar
        orientation={orientation}
        disabled={disabled}
        loop={loop}
        className={`inline-flex ${orientation === 'vertical' ? 'flex-col' : 'items-center'} overflow-hidden rounded-[var(--theme-radius-control)] ${groupStyle} ${className}`}
        {...rest}
      >
        {children}
      </Toolbar>
    </GroupModeContext.Provider>
  );
}

export function ThemeButtonGroupItem({ children, reveal, className = '', ...rest }) {
  const { glassActive, size } = useContext(GroupModeContext);
  if (glassActive) {
    return (
      <LazyGlassButtonGroupItem reveal={reveal} className={className} {...rest}>
        {children}
      </LazyGlassButtonGroupItem>
    );
  }

  return (
    <ToolbarButton
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center font-semibold whitespace-nowrap transition-colors hover:bg-white/12 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-focus-ring)] [&_svg]:shrink-0 ${ITEM_SIZES[size] || ITEM_SIZES.md} ${className}`}
      {...rest}
    >
      {children}
    </ToolbarButton>
  );
}

export function ThemeButtonGroupSeparator({ className = '', ...rest }) {
  const { glassActive } = useContext(GroupModeContext);
  if (glassActive) return <LazyGlassButtonGroupSeparator className={className} {...rest} />;
  return <ToolbarSeparator className={`h-5 w-px bg-white/15 ${className}`} {...rest} />;
}

export function ThemeButtonGroupText({ children, className = '', ...rest }) {
  const { glassActive, size } = useContext(GroupModeContext);
  if (glassActive) {
    return (
      <LazyGlassButtonGroupText className={className} {...rest}>
        {children}
      </LazyGlassButtonGroupText>
    );
  }
  return (
    <span className={`inline-flex items-center font-medium text-zinc-300 ${ITEM_SIZES[size] || ITEM_SIZES.md} ${className}`} {...rest}>
      {children}
    </span>
  );
}
