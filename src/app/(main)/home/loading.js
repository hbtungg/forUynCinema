export default function HomeLoading() {
  return (
    <div aria-busy="true" aria-label="Đang tải trang chủ">
      {/* Hero skeleton */}
      <div className="cinema-hero animate-pulse bg-surface-container" aria-hidden="true" />

      <div className="mx-auto mt-5 w-full max-w-[1600px] space-y-5 md:mt-8 md:space-y-8">
        {/* ContinueWatching skeleton */}
        <section className="space-y-3" aria-hidden="true">
          <div className="h-6 w-40 animate-pulse rounded bg-surface-container md:h-7 md:w-48" />
          <div className="flex gap-3 overflow-hidden px-1.5 pb-4 pt-1 md:gap-5">
            {Array.from({ length: 4 }, (_, idx) => (
              <div
                key={idx}
                className="w-[min(72vw,240px)] flex-shrink-0 animate-pulse md:w-[300px]"
              >
                <div className="aspect-video rounded-[var(--theme-radius-card)] bg-surface-container" />
              </div>
            ))}
          </div>
        </section>

        {/* Genre rail skeleton */}
        <div className="flex gap-2 overflow-hidden py-2" aria-hidden="true">
          {Array.from({ length: 8 }, (_, idx) => (
            <div
              key={idx}
              className="h-11 w-24 shrink-0 animate-pulse rounded-[var(--theme-radius-control)] bg-surface-container md:h-10"
            />
          ))}
        </div>

        {/* Movie rail skeletons */}
        {Array.from({ length: 2 }, (_, rowIdx) => (
          <section key={rowIdx} className="min-w-0 space-y-2" aria-hidden="true">
            <div className="flex items-center justify-between gap-3">
              <div className="h-6 w-44 animate-pulse rounded bg-surface-container md:h-7 md:w-52" />
              <div className="h-5 w-20 animate-pulse rounded bg-surface-container" />
            </div>
            <ul className="film-rail">
              {Array.from({ length: 6 }, (_, cardIdx) => (
                <li key={cardIdx} className="animate-pulse">
                  <div className="aspect-[2/3] rounded-[var(--theme-radius-poster)] bg-surface-container" />
                  <div className="mt-2 h-10 w-4/5 rounded bg-surface-container" />
                  <div className="mt-1 h-4 w-1/2 rounded bg-surface-container" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
