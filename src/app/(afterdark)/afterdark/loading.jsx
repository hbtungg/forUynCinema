export default function VaultLoading() {
  return (
    <div className="w-full flex-1">
      {/* Sticky Top Bar Placeholder */}
      <div className="vault-header-bar sticky top-0 z-40 w-full">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="h-5 w-28 animate-pulse rounded bg-white/[0.08]" />
          <div className="h-9 w-48 animate-pulse rounded-full bg-white/[0.07] sm:w-64" />
        </div>
      </div>

      {/* Editorial Hero Skeleton */}
      <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-4 lg:col-span-6 xl:col-span-7">
            <div className="h-4 w-32 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-10 w-11/12 animate-pulse rounded bg-white/[0.08]" />
            <div className="h-4 w-48 animate-pulse rounded bg-white/[0.06]" />
            <div className="flex gap-3 pt-2">
              <div className="h-11 w-32 animate-pulse rounded-full bg-white/[0.09]" />
              <div className="h-11 w-28 animate-pulse rounded-full bg-white/[0.06]" />
            </div>
          </div>
          <div className="lg:col-span-6 xl:col-span-5">
            <div className="aspect-video w-full animate-pulse rounded-[12px] bg-white/[0.06]" />
          </div>
        </div>
      </div>

      {/* Grid Skeleton */}
      <div className="mx-auto w-full max-w-[1600px] px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2.5">
              <div className="aspect-video w-full animate-pulse rounded-[10px] bg-white/[0.06]" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-white/[0.07]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
