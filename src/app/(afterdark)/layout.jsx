import '@/app/globals.css';

export const metadata = {
  title: {
    default: 'AfterDark',
    template: '%s — AfterDark',
  },
  description: 'AfterDark 18+ Cinema.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function VaultLayout({ children }) {
  return (
    <div
      className="vault-root relative isolate min-h-dvh overflow-x-clip bg-[var(--theme-bg,#0e0f13)] text-[var(--theme-text,#ffffff)] antialiased"
      style={{
        fontFamily: 'var(--font-main, -apple-system, BlinkMacSystemFont, sans-serif)',
      }}
    >
      {/* Scoped Mature Apple Liquid Glass tokens (neutral monochrome, zero neon clutter) */}
      <style>{`
        body:has(.vault-root) .uyn-tet-blossom,
        body:has(.vault-root) .uyn-noel-snow {
          display: none !important;
        }
        @keyframes vault-popover-in {
          0% { opacity: 0; transform: translateY(-4px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .vault-popover-anim {
          animation: vault-popover-in 150ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
        }
        /* Floating chrome only: sticky top bar & mobile dock */
        .vault-header-bar {
          background: rgb(14 15 19 / 0.82);
          backdrop-filter: blur(20px) saturate(160%);
          -webkit-backdrop-filter: blur(20px) saturate(160%);
          border-bottom: 1px solid rgb(255 255 255 / 0.08);
          padding-top: env(safe-area-inset-top, 0px);
        }
        /* Floating popovers, search dropdown, filter bottom sheet */
        .vault-glass-popover {
          background: rgb(22 24 30 / 0.94);
          backdrop-filter: blur(24px) saturate(170%);
          -webkit-backdrop-filter: blur(24px) saturate(170%);
          border: 1px solid rgb(255 255 255 / 0.12);
          box-shadow: 0 20px 48px rgb(0 0 0 / 0.52);
        }
        @keyframes vault-sheet-up {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .vault-sheet-anim {
          animation: vault-sheet-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
        }
        /* Reduce tap delay on touch devices */
        .vault-root button,
        .vault-root a {
          touch-action: manipulation;
        }
        /* Quiet neutral interactive controls (no backdrop-filter bloat) */
        .vault-control {
          background: rgb(255 255 255 / 0.06);
          border: 1px solid rgb(255 255 255 / 0.09);
          color: rgb(255 255 255 / 0.85);
          transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, transform 120ms ease;
        }
        .vault-control:active {
          transform: scale(0.98);
          background: rgb(255 255 255 / 0.12);
        }
        /* Crisp monochrome primary CTA / active pill */
        .vault-pill-active {
          background: var(--theme-accent, #ffffff);
          color: var(--theme-on-accent, #0e0f13);
          border: 1px solid transparent;
          font-weight: 600;
          transition: background-color 160ms ease, opacity 160ms ease, transform 120ms ease;
        }
        .vault-pill-active:active {
          transform: scale(0.98);
          opacity: 0.9;
        }
        @media (hover: hover) and (pointer: fine) {
          .vault-control:hover {
            background: rgb(255 255 255 / 0.11);
            border-color: rgb(255 255 255 / 0.16);
            color: #ffffff;
          }
          .vault-pill-active:hover {
            background: var(--theme-accent-hover, #e8e8e8);
          }
        }
        /* Subtle elevated dark surface (zero blur, hairline border) */
        .vault-surface {
          background: var(--theme-surface, #14161b);
          border: 1px solid rgb(255 255 255 / 0.08);
        }
        .vault-below-fold {
          content-visibility: auto;
          contain-intrinsic-size: auto 340px;
        }
        .vault-card-item {
          content-visibility: auto;
          contain-intrinsic-size: auto 220px;
        }
        @media (prefers-reduced-motion: reduce) {
          .vault-popover-anim,
          .vault-sheet-anim {
            animation: none !important;
          }
          .vault-root *,
          .vault-root *::before,
          .vault-root *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
          }
        }
      `}</style>

      <div className="relative z-10 flex min-h-dvh flex-col">
        {children}
      </div>
    </div>
  );
}
