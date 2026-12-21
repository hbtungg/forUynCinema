'use client';

import dynamic from 'next/dynamic';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@ui-sdk/react/alert-dialog';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/react/dialog';
import { Children, createContext, useContext } from 'react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';
import { ThemeButton } from './ThemeButton';

export { createAlertDialogController, createConfirm } from '@ui-sdk/react/alert-dialog';
export { createDialogController } from '@ui-sdk/react/dialog';

const LazyGlassDialog = dynamic(() => import('@/components/liquid-glass/glass-dialog').then((m) => m.GlassDialog), { ssr: false });
const LazyGlassDialogTrigger = dynamic(() => import('@/components/liquid-glass/glass-dialog').then((m) => m.GlassDialogTrigger), { ssr: false });
const LazyGlassDialogContent = dynamic(() => import('@/components/liquid-glass/glass-dialog').then((m) => m.GlassDialogContent), { ssr: false });
const LazyGlassDialogTitle = dynamic(() => import('@/components/liquid-glass/glass-dialog').then((m) => m.GlassDialogTitle), { ssr: false });
const LazyGlassDialogDescription = dynamic(() => import('@/components/liquid-glass/glass-dialog').then((m) => m.GlassDialogDescription), { ssr: false });
const LazyGlassDialogFooter = dynamic(() => import('@/components/liquid-glass/glass-dialog').then((m) => m.GlassDialogFooter), { ssr: false });
const LazyGlassDialogClose = dynamic(() => import('@/components/liquid-glass/glass-dialog').then((m) => m.GlassDialogClose), { ssr: false });

const DialogModeContext = createContext({ glassActive: false, alert: false });

export function ThemeDialog({ alert = false, webgl = true, children, ...props }) {
  const glassActive = useGlassActive() && webgl;
  if (glassActive) {
    return (
      <DialogModeContext.Provider value={{ glassActive: true, alert }}>
        <LazyGlassDialog alert={alert} {...props}>
          {children}
        </LazyGlassDialog>
      </DialogModeContext.Provider>
    );
  }
  const Root = alert ? AlertDialog : Dialog;
  return (
    <DialogModeContext.Provider value={{ glassActive: false, alert }}>
      <Root {...props}>{children}</Root>
    </DialogModeContext.Provider>
  );
}

export function ThemeDialogTrigger({
  children,
  asChild = false,
  size = 'md',
  material = 'clear',
  icon,
  iconPosition = 'start',
  tint,
  pull = true,
  className = '',
  ...rest
}) {
  const { glassActive, alert } = useContext(DialogModeContext);
  if (glassActive) {
    return (
      <LazyGlassDialogTrigger
        asChild={asChild}
        size={size}
        material={material}
        icon={icon}
        iconPosition={iconPosition}
        tint={tint}
        pull={pull}
        className={className}
        {...rest}
      >
        {children}
      </LazyGlassDialogTrigger>
    );
  }
  const Trigger = alert ? AlertDialogTrigger : DialogTrigger;
  if (asChild) {
    return <Trigger render={Children.only(children)} {...rest} />;
  }
  return (
    <Trigger
      render={
        <ThemeButton
          size={size}
          material={material}
          icon={icon}
          iconPosition={iconPosition}
          tint={tint}
          className={className}
        >
          {children}
        </ThemeButton>
      }
      {...rest}
    />
  );
}

export function ThemeDialogContent({ children, className = '', dim = 0.65, tint, blur, optics, ...rest }) {
  const { glassActive, alert } = useContext(DialogModeContext);
  const { theme } = useTheme();
  if (glassActive) {
    return (
      <LazyGlassDialogContent className={className} dim={dim} tint={tint} blur={blur} optics={optics} {...rest}>
        {children}
      </LazyGlassDialogContent>
    );
  }
  const Backdrop = alert ? AlertDialogBackdrop : DialogBackdrop;
  const Content = alert ? AlertDialogContent : DialogContent;
  const panelStyle = theme === 'netflix' ? 'cinema-panel' : 'glass-popover-surface';
  return (
    <>
      <Backdrop
        className="glass-backdrop-motion fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px]"
        style={{ backgroundColor: `rgba(0, 0, 0, ${dim})` }}
      />
      <Content
        className={`glass-dialog-motion ${panelStyle} fixed left-1/2 top-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--theme-radius-dialog)] p-6 text-[var(--theme-text)] outline-none ${className}`}
        {...rest}
      >
        {children}
      </Content>
    </>
  );
}

export function ThemeDialogTitle({ children, className = '', ...rest }) {
  const { glassActive, alert } = useContext(DialogModeContext);
  if (glassActive) return <LazyGlassDialogTitle className={className} {...rest}>{children}</LazyGlassDialogTitle>;
  const Title = alert ? AlertDialogTitle : DialogTitle;
  return <Title className={`text-lg font-semibold text-[var(--theme-text)] ${className}`} {...rest}>{children}</Title>;
}

export function ThemeDialogDescription({ children, className = '', ...rest }) {
  const { glassActive, alert } = useContext(DialogModeContext);
  if (glassActive) return <LazyGlassDialogDescription className={className} {...rest}>{children}</LazyGlassDialogDescription>;
  const Desc = alert ? AlertDialogDescription : DialogDescription;
  return <Desc className={`mt-2 text-sm text-[var(--theme-text-muted)] ${className}`} {...rest}>{children}</Desc>;
}

export function ThemeDialogFooter({ children, className = '', ...rest }) {
  const { glassActive } = useContext(DialogModeContext);
  if (glassActive) return <LazyGlassDialogFooter className={className} {...rest}>{children}</LazyGlassDialogFooter>;
  return <div className={`mt-5 flex flex-wrap items-center justify-end gap-2 ${className}`} {...rest}>{children}</div>;
}

export function ThemeDialogClose({ variant = 'quiet', children, className = '', ...rest }) {
  const { glassActive, alert } = useContext(DialogModeContext);
  const { theme } = useTheme();
  if (glassActive) {
    return (
      <LazyGlassDialogClose variant={variant} className={className} {...rest}>
        {children}
      </LazyGlassDialogClose>
    );
  }
  const Close = alert ? AlertDialogClose : DialogClose;
  const styles =
    variant === 'destructive'
      ? 'bg-rose-600 text-white hover:bg-rose-500'
      : theme === 'netflix'
        ? variant === 'solid'
          ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)] hover:bg-[var(--theme-accent-hover)]'
          : 'bg-white/10 text-white hover:bg-white/18'
        : 'glass-btn-surface glass-btn-force-dark text-white';

  return (
    <Close
      className={`inline-flex h-10 cursor-pointer items-center justify-center rounded-[var(--theme-radius-control)] px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
      {...rest}
    >
      {children}
    </Close>
  );
}
