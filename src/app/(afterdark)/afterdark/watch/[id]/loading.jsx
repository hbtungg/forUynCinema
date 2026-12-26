export default function VaultWatchLoading() {
  return (
    <div className="w-full flex-1">
      {/* Sticky Top Bar Placeholder */}
      <div className="vault-header-bar sticky top-0 z-40 w-full">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="h-5 w-28 animate-pulse rounded bg-white/[0.08]" />
          <div className="h-9 w-48 animate-pulse rounded-full bg-white/[0.07] sm:w-64" />
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-10">
        <div className="mb-4 h-5 w-20 animate-pulse rounded bg-white/[0.06]" />

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
          <div className="xl:col-span-8 2xl:col-span-9">
            <div className="aspect-video w-full animate-pulse rounded-[12px] bg-white/[0.06]" />

            <div className="mt-5 space-y-3">
              <div className="h-7 w-3/4 animate-pulse rounded bg-white/[0.08]" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.05]" />
            </div>
          </div>

          <aside className="border-t border-white/[0.08] pt-6 xl:col-span-4 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0 2xl:col-span-3">
            <div className="mb-3 h-4 w-20 animate-pulse rounded bg-white/[0.08]" />
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="aspect-video w-36 shrink-0 animate-pulse rounded-[8px] bg-white/[0.06]" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3.5 w-full animate-pulse rounded bg-white/[0.07]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
