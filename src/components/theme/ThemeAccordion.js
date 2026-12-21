'use client';

import dynamic from 'next/dynamic';
import { createContext, useContext, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useGlassActive } from './useGlassActive';

const LazyGlassAccordion = dynamic(() => import('@/components/liquid-glass/glass-accordion').then((m) => m.GlassAccordion), { ssr: false });
const LazyGlassAccordionItem = dynamic(() => import('@/components/liquid-glass/glass-accordion').then((m) => m.GlassAccordionItem), { ssr: false });
const LazyGlassAccordionTrigger = dynamic(() => import('@/components/liquid-glass/glass-accordion').then((m) => m.GlassAccordionTrigger), { ssr: false });
const LazyGlassAccordionContent = dynamic(() => import('@/components/liquid-glass/glass-accordion').then((m) => m.GlassAccordionContent), { ssr: false });

const AccordionContext = createContext({
  glassActive: false,
  openValues: [],
  toggle: () => {},
});

const ItemContext = createContext({ value: '', isOpen: false });

export function ThemeAccordion({
  children,
  type = 'single',
  defaultValue,
  value,
  onValueChange,
  collapsible = true,
  className = '',
  ...rest
}) {
  const glassActive = useGlassActive();
  const [internal, setInternal] = useState(() => {
    if (Array.isArray(defaultValue)) return defaultValue;
    return defaultValue ? [defaultValue] : [];
  });

  if (glassActive) {
    return (
      <AccordionContext.Provider value={{ glassActive: true, openValues: [], toggle: () => {} }}>
        <LazyGlassAccordion
          type={type}
          defaultValue={defaultValue}
          value={value}
          onValueChange={onValueChange}
          collapsible={collapsible}
          className={className}
          {...rest}
        >
          {children}
        </LazyGlassAccordion>
      </AccordionContext.Provider>
    );
  }

  const openValues =
    value !== undefined
      ? Array.isArray(value)
        ? value
        : value
          ? [value]
          : []
      : internal;

  const toggle = (itemValue) => {
    const exists = openValues.includes(itemValue);
    let next;
    if (type === 'multiple') {
      next = exists ? openValues.filter((v) => v !== itemValue) : [...openValues, itemValue];
    } else {
      next = exists ? (collapsible ? [] : openValues) : [itemValue];
    }
    if (value === undefined) setInternal(next);
    onValueChange?.(type === 'multiple' ? next : next[0] ?? '');
  };

  return (
    <AccordionContext.Provider value={{ glassActive: false, openValues, toggle }}>
      <div className={`flex flex-col gap-3 ${className}`} {...rest}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

export function ThemeAccordionItem({ value, children, className = '', ...rest }) {
  const { glassActive, openValues } = useContext(AccordionContext);
  if (glassActive) {
    return (
      <LazyGlassAccordionItem value={value} className={className} {...rest}>
        {children}
      </LazyGlassAccordionItem>
    );
  }
  const isOpen = openValues.includes(value);
  return (
    <ItemContext.Provider value={{ value, isOpen }}>
      <div
        data-state={isOpen ? 'open' : 'closed'}
        className={`cinema-panel overflow-hidden rounded-[var(--theme-radius-card)] ${className}`}
        {...rest}
      >
        {children}
      </div>
    </ItemContext.Provider>
  );
}

export function ThemeAccordionTrigger({ children, className = '', ...rest }) {
  const { glassActive, toggle } = useContext(AccordionContext);
  const { value, isOpen } = useContext(ItemContext);
  if (glassActive) {
    return (
      <LazyGlassAccordionTrigger className={className} {...rest}>
        {children}
      </LazyGlassAccordionTrigger>
    );
  }
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => toggle(value)}
      className={`flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-[var(--theme-text)] outline-none transition-colors hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-focus-ring)] ${className}`}
      {...rest}
    >
      <span className="flex items-center gap-3 min-w-0 flex-1">{children}</span>
      <ChevronDown
        className={`size-4 shrink-0 text-[var(--theme-text-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        aria-hidden="true"
      />
    </button>
  );
}

export function ThemeAccordionContent({ children, className = '', ...rest }) {
  const { glassActive } = useContext(AccordionContext);
  const { isOpen } = useContext(ItemContext);
  if (glassActive) {
    return (
      <LazyGlassAccordionContent className={className} {...rest}>
        {children}
      </LazyGlassAccordionContent>
    );
  }
  if (!isOpen) return null;
  return (
    <div className={`border-t border-[var(--theme-border)] px-5 py-4 text-sm leading-relaxed text-[var(--theme-text-muted)] ${className}`} {...rest}>
      {children}
    </div>
  );
}
