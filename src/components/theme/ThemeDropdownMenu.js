'use client';

import dynamic from 'next/dynamic';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@ui-sdk/react/menu';
import { Children, createContext, useContext } from 'react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassDropdownMenu = dynamic(
  () => import('@/components/liquid-glass/glass-dropdown-menu').then((m) => m.GlassDropdownMenu),
  { ssr: false }
);
const LazyGlassDropdownMenuTrigger = dynamic(
  () => import('@/components/liquid-glass/glass-dropdown-menu').then((m) => m.GlassDropdownMenuTrigger),
  { ssr: false }
);
const LazyGlassDropdownMenuContent = dynamic(
  () => import('@/components/liquid-glass/glass-dropdown-menu').then((m) => m.GlassDropdownMenuContent),
  { ssr: false }
);
const LazyGlassDropdownMenuItem = dynamic(
  () => import('@/components/liquid-glass/glass-dropdown-menu').then((m) => m.GlassDropdownMenuItem),
  { ssr: false }
);
const LazyGlassDropdownMenuSeparator = dynamic(
  () => import('@/components/liquid-glass/glass-dropdown-menu').then((m) => m.GlassDropdownMenuSeparator),
  { ssr: false }
);

const MenuModeContext = createContext(false);

export function ThemeDropdownMenu({ children, over, from, tempo, webgl = true, ...options }) {
  const glassActive = useGlassActive() && webgl;
  if (glassActive) {
    return (
      <MenuModeContext.Provider value={true}>
        <LazyGlassDropdownMenu over={over} from={from} tempo={tempo} {...options}>
          {children}
        </LazyGlassDropdownMenu>
      </MenuModeContext.Provider>
    );
  }
  return (
    <MenuModeContext.Provider value={false}>
      <Menu {...options}>{children}</Menu>
    </MenuModeContext.Provider>
  );
}

export function ThemeDropdownMenuTrigger({ children, asChild = false, className = '', ...rest }) {
  const glassActive = useContext(MenuModeContext);
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <LazyGlassDropdownMenuTrigger asChild={asChild} className={className} {...rest}>
        {children}
      </LazyGlassDropdownMenuTrigger>
    );
  }
  if (asChild) {
    return <MenuTrigger render={Children.only(children)} {...rest} />;
  }

  const triggerStyle =
    theme === 'netflix'
      ? 'border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] hover:bg-[#303030] active:scale-[0.97]'
      : 'glass-btn-surface text-white';

  return (
    <MenuTrigger
      className={`inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[var(--theme-radius-control)] px-5 text-sm font-semibold whitespace-nowrap outline-none select-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 ${triggerStyle} ${className}`}
      {...rest}
    >
      {children}
    </MenuTrigger>
  );
}

export function ThemeDropdownMenuContent({ children, className = '', ...rest }) {
  const glassActive = useContext(MenuModeContext);
  const { theme } = useTheme();
  if (glassActive) {
    return (
      <LazyGlassDropdownMenuContent className={className} {...rest}>
        {children}
      </LazyGlassDropdownMenuContent>
    );
  }
  const panelStyle = theme === 'netflix' ? 'cinema-panel' : 'glass-popover-surface';
  return (
    <MenuContent
      sideOffset={10}
      data-glass-tone={theme === 'netflix' ? undefined : 'dark'}
      className={`group/glass glass-menu-motion ${panelStyle} z-50 rounded-[var(--theme-radius-popover)] p-1.5 text-sm text-[var(--theme-text)] outline-none ${className}`}
      {...rest}
    >
      {children}
    </MenuContent>
  );
}

export function ThemeDropdownMenuItem({ children, destructive = false, className = '', ...rest }) {
  const glassActive = useContext(MenuModeContext);
  if (glassActive) {
    return (
      <LazyGlassDropdownMenuItem destructive={destructive} className={className} {...rest}>
        {children}
      </LazyGlassDropdownMenuItem>
    );
  }
  return (
    <MenuItem
      className={`flex h-9 cursor-pointer items-center gap-2 rounded-[var(--theme-radius-btn)] px-3 text-sm font-medium outline-none select-none transition-colors data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 data-[highlighted]:bg-white/10 ${
        destructive ? 'text-rose-400 data-[highlighted]:bg-rose-500/15' : 'text-[var(--theme-text)]'
      } ${className}`}
      {...rest}
    >
      {children}
    </MenuItem>
  );
}

export function ThemeDropdownMenuSeparator({ className = '', ...rest }) {
  const glassActive = useContext(MenuModeContext);
  if (glassActive) {
    return <LazyGlassDropdownMenuSeparator className={className} {...rest} />;
  }
  return <MenuSeparator className={`my-1 h-px bg-[var(--theme-border)] ${className}`} {...rest} />;
}
