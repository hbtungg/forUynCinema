'use client';

/**
 * Shared Blog 360° module panel inheriting Uynflix global theme tokens (data-theme).
 * Matches the left Profile sidebar (.cinema-panel + --theme-*).
 */
export function BlogModuleBox({ title, rightSlot = null, children, className = '', bodyClassName = '' }) {
  return (
    <section
      className={`overflow-hidden rounded-[var(--theme-radius-card)] cinema-panel text-[var(--theme-text)] ${className}`}
    >
      {title && (
        <header className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 text-xs font-bold uppercase tracking-wider text-[var(--theme-text)] bg-[var(--theme-surface-elevated)]/65 border-b border-[var(--theme-border)] select-none">
          <span className="truncate">{title}</span>
          {rightSlot && <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div>}
        </header>
      )}
      <div className={`p-4 sm:p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/**
 * Full-width Blog 360° workspace wrapper inheriting the active Uynflix theme seamlessly.
 */
export default function BlogShell({ children }) {
  return (
    <div className="w-full space-y-4 text-[var(--theme-text)]">
      {children}
    </div>
  );
}
