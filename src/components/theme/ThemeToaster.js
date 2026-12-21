'use client';

import dynamic from 'next/dynamic';
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from '@ui-sdk/react/toast';
import { X } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassToaster = dynamic(
  () => import('@/components/liquid-glass/glass-toast').then((m) => m.GlassToaster),
  { ssr: false }
);

export function ThemeToaster({
  side = 'bottom',
  align = 'end',
  offset = 16,
  labels,
  className = '',
  ...rest
}) {
  const glassActive = useGlassActive();
  const { theme } = useTheme();

  if (glassActive) {
    return (
      <LazyGlassToaster
        side={side}
        align={align}
        offset={offset}
        labels={labels}
        className={className}
        {...rest}
      />
    );
  }

  const toastSurface = theme === 'netflix' ? 'cinema-panel' : 'glass-popover-surface';

  return (
    <ToastRegion
      side={side}
      align={align}
      className={`fixed right-4 bottom-4 z-[80] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 outline-none ${className}`}
      {...rest}
    >
      {(toastData) => (
        <Toast
          key={toastData.id}
          toast={toastData}
          className={`${toastSurface} flex items-start gap-3 rounded-[var(--theme-radius-popover)] px-4 py-3 text-sm text-[var(--theme-text)]`}
        >
          <div className="min-w-0 flex-1">
            {toastData.title && (
              <ToastTitle className="font-semibold text-[var(--theme-text)]">
                {toastData.title}
              </ToastTitle>
            )}
            {toastData.description && (
              <ToastDescription className="mt-0.5 text-xs text-[var(--theme-text-muted)]">
                {toastData.description}
              </ToastDescription>
            )}
            {toastData.action && (
              <ToastAction className="mt-2 inline-flex h-7 items-center rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] px-2.5 text-xs font-semibold text-[var(--theme-on-accent)]">
                {toastData.action.label}
              </ToastAction>
            )}
          </div>
          <ToastClose
            aria-label="Đóng thông báo"
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[var(--theme-text-muted)] outline-none hover:bg-white/10 hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)]"
          >
            <X className="size-3.5" aria-hidden="true" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}

export default ThemeToaster;
