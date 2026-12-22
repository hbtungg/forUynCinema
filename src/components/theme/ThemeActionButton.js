'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useGlassActive } from './useGlassActive';

const LazyGlassActionButton = dynamic(
  () => import('@/components/liquid-glass/glass-action-button').then((m) => m.GlassActionButton),
  { ssr: false }
);

export function ThemeActionButton({
  children,
  onAction,
  pendingLabel = 'Đang xử lý...',
  successLabel = 'Hoàn tất',
  errorLabel,
  resetAfter = 1800,
  resetKey,
  onActionError,
  sweep,
  material,
  className = '',
  disabled = false,
  ...rest
}) {
  const glassActive = useGlassActive();
  const { theme } = useTheme();
  const [state, setState] = useState('idle');
  const timerRef = useRef(null);

  useEffect(() => {
    setState('idle');
  }, [resetKey]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (glassActive) {
    return (
      <LazyGlassActionButton
        onAction={onAction}
        pendingLabel={pendingLabel}
        successLabel={successLabel}
        errorLabel={errorLabel}
        resetAfter={resetAfter}
        resetKey={resetKey}
        onActionError={onActionError}
        sweep={sweep}
        material={material}
        className={className}
        disabled={disabled}
        {...rest}
      >
        {children}
      </LazyGlassActionButton>
    );
  }

  const handleClick = async () => {
    if (disabled || state === 'pending') return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setState('pending');
    try {
      await onAction?.();
      setState('success');
      if (sweep?.change) {
        await sweep.change();
      }
      if (typeof resetAfter === 'number' && resetAfter > 0) {
        timerRef.current = setTimeout(() => setState('idle'), resetAfter);
      }
    } catch (err) {
      setState('error');
      onActionError?.(err);
    }
  };

  const label =
    state === 'pending'
      ? pendingLabel
      : state === 'success'
        ? successLabel
        : state === 'error' && errorLabel
          ? errorLabel
          : children;

  const actionStyle =
    theme === 'netflix'
      ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)] hover:bg-[var(--theme-accent-hover)] active:scale-[0.98]'
      : 'glass-btn-surface glass-btn-force-dark text-white';

  return (
    <button
      type="button"
      disabled={disabled || state === 'pending'}
      onClick={handleClick}
      className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[var(--theme-radius-control)] px-5 text-sm font-semibold outline-none transition-[transform,background-color,border-color,box-shadow,color] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${actionStyle} ${className}`}
      {...rest}
    >
      <span>{label}</span>
      {state === 'pending' ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : state === 'success' ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <ArrowRight className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}

export default ThemeActionButton;
