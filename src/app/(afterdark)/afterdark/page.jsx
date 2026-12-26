import { Suspense } from 'react';
import Link from 'next/link';
import {
  searchVideos,
  listCategories,
  listPornstars,
} from './_lib/eporner';
import { parseVaultSearchParams, buildVaultUrl } from './_lib/format';
import VaultHeader from './_components/VaultHeader';
import VaultHero from './_components/VaultHero';
import VaultTopicGrid from './_components/VaultTopicGrid';
import VaultRail from './_components/VaultRail';
import VaultRecentRail from './_components/VaultRecentRail';
import VaultSpotlight from './_components/VaultSpotlight';
import VaultStarsRail from './_components/VaultStarsRail';
import VaultFilterBar from './_components/VaultFilterBar';
import VaultVideoCard from './_components/VaultVideoCard';
import VaultPagination from './_components/VaultPagination';
import VaultErrorState from './_components/VaultErrorState';

export const metadata = {
  title: 'AfterDark',
  robots: { index: false, follow: false },
};

function TopicGridSkeleton() {
  return (
    <section aria-hidden="true" className="vault-below-fold mb-11">
      <div className="mb-4 h-6 w-40 animate-pulse rounded bg-white/[0.07]" />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-[52px] animate-pulse rounded-[10px] bg-white/[0.05]"
          />
        ))}
      </div>
    </section>
  );
}

function RailSkeleton({ count = 4 }) {
  return (
    <section aria-hidden="true" className="vault-below-fold mb-11">
      <div className="mb-4 flex items-center justify-between">
        <div className="h-6 w-44 animate-pulse rounded bg-white/[0.07]" />
        <div className="h-6 w-20 animate-pulse rounded bg-white/[0.05]" />
      </div>
      <div className="flex gap-4 overflow-hidden pb-2">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="w-[72vw] shrink-0 sm:w-[276px] lg:w-[296px]"
          >
            <div className="aspect-video w-full animate-pulse rounded-[10px] bg-white/[0.06]" />
            <div className="mt-2.5 h-4 w-5/6 animate-pulse rounded bg-white/[0.07]" />
            <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
    </section>
  );
}

function StarsRailSkeleton() {
  return (
    <section aria-hidden="true" className="vault-below-fold mb-11">
      <div className="mb-4 flex items-center justify-between">
        <div className="h-6 w-40 animate-pulse rounded bg-white/[0.07]" />
        <div className="h-6 w-20 animate-pulse rounded bg-white/[0.05]" />
      </div>
      <div className="flex gap-3.5 overflow-hidden pb-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="w-[176px] shrink-0 sm:w-[196px]"
          >
            <div className="aspect-[4/3] w-full animate-pulse rounded-[10px] bg-white/[0.06]" />
            <div className="mt-2.5 h-4 w-2/3 animate-pulse rounded bg-white/[0.07]" />
            <div className="mt-1 h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
    </section>
  );
}

async function TopicGridSection() {
  const categoriesRes = await listCategories();
  const categories = categoriesRes.ok ? categoriesRes.data.categories : [];
  return <VaultTopicGrid categories={categories} />;
}

async function MidRailsSection({ ratedPromise }) {
  const [recentHdRes, vietnamRes, recommendedRes, latestRes, ratedRes] =
    await Promise.all([
      searchVideos({
        query: 'all',
        order: 'latest',
        lq: 0,
        per_page: 12,
        thumbsize: 'medium',
      }),
      searchVideos({
        query: 'vietnam',
        order: 'most-popular',
        per_page: 12,
        thumbsize: 'medium',
      }),
      searchVideos({
        query: 'all',
        order: 'top-rated',
        lq: 0,
        min_duration: 600,
        per_page: 12,
        thumbsize: 'medium',
      }),
      searchVideos({
        query: 'all',
        order: 'latest',
        per_page: 12,
        thumbsize: 'medium',
      }),
      ratedPromise,
    ]);

  const recentHdVideos = recentHdRes.ok ? recentHdRes.data.videos : [];
  const vietnamVideos = vietnamRes.ok ? vietnamRes.data.videos : [];
  const recommendedVideos = recommendedRes.ok ? recommendedRes.data.videos : [];
  const latestVideos = latestRes.ok ? latestRes.data.videos : [];
  const ratedVideos = ratedRes.ok ? ratedRes.data.videos : [];
  const midSpotlightVideo = ratedVideos[0] || recommendedVideos[0] || null;

  return (
    <>
      {/* 5. Recent HD Videos (lq=0) */}
      <VaultRail
        title="Recent HD Videos"
        subtitle="Video chất lượng cao mới nhất (loại bỏ chất lượng thấp)"
        moreHref={buildVaultUrl({
          order: 'latest',
          lq: '0',
          browse: true,
        })}
        videos={recentHdVideos}
      />

      {/* 6. Nổi bật Việt Nam */}
      <VaultRail
        title="Nổi bật Việt Nam"
        subtitle="Video chủ đề Việt Nam được xem nhiều nhất"
        moreHref={buildVaultUrl({
          q: 'vietnam',
          order: 'most-popular',
          browse: true,
        })}
        videos={vietnamVideos}
      />

      {/* 7. Mid-Page Editorial Cinema Spotlight */}
      {midSpotlightVideo && (
        <VaultSpotlight
          video={midSpotlightVideo}
          eyebrow="Đề cử điểm cao nhất"
        />
      )}

      {/* 8. Đề xuất cho bạn (HD, >10 phút, top-rated) */}
      <VaultRail
        title="Đề xuất cho bạn"
        subtitle="Chọn lọc video HD thời lượng dài, đánh giá cao"
        moreHref={buildVaultUrl({
          order: 'top-rated',
          lq: '0',
          dur: 'medium',
          browse: true,
        })}
        videos={recommendedVideos}
      />

      {/* 9. Latest Uploads */}
      <VaultRail
        title="Mới cập nhật"
        subtitle="Nội dung mới nhất vừa lên sóng"
        moreHref={buildVaultUrl({ order: 'latest', browse: true })}
        videos={latestVideos}
      />
    </>
  );
}

async function StarsRailSection() {
  const starsRes = await listPornstars({ page: 1, per_page: 12 });
  const rawStars = starsRes.ok ? starsRes.data.pornstars.slice(0, 10) : [];
  if (rawStars.length === 0) return null;

  // Fetch 1 cached representative thumbnail per top performer inside isolated Suspense
  const starThumbs = await Promise.all(
    rawStars.map((star) =>
      searchVideos({
        query: star.name,
        per_page: 1,
        order: 'most-popular',
        thumbsize: 'medium',
      })
    )
  );

  const stars = rawStars.map((star, idx) => ({
    ...star,
    thumbSrc: starThumbs[idx]?.ok
      ? starThumbs[idx].data.videos[0]?.default_thumb?.src || null
      : null,
  }));

  return <VaultStarsRail stars={stars} />;
}

async function BottomRailsSection({ ratedPromise }) {
  const [monthlyRes, ratedRes, popularRes] = await Promise.all([
    searchVideos({
      query: 'all',
      order: 'top-monthly',
      per_page: 12,
      thumbsize: 'medium',
    }),
    ratedPromise,
    searchVideos({
      query: 'all',
      order: 'most-popular',
      per_page: 12,
      thumbsize: 'medium',
    }),
  ]);

  const monthlyVideos = monthlyRes.ok ? monthlyRes.data.videos : [];
  const ratedVideos = ratedRes.ok ? ratedRes.data.videos : [];
  const popularVideos = popularRes.ok ? popularRes.data.videos : [];

  return (
    <>
      {/* 11. Hot This Month */}
      <VaultRail
        title="Bùng nổ trong tháng"
        subtitle="Lượt xem dẫn đầu 30 ngày qua"
        moreHref={buildVaultUrl({ order: 'top-monthly', browse: true })}
        videos={monthlyVideos}
      />

      {/* 12. Top Rated */}
      <VaultRail
        title="Đánh giá cao nhất"
        subtitle="Được cộng đồng bình chọn cao nhất"
        moreHref={buildVaultUrl({ order: 'top-rated', browse: true })}
        videos={ratedVideos}
      />

      {/* 13. All-Time Most Popular */}
      <VaultRail
        title="Phổ biến mọi thời đại"
        subtitle="Những video có lượng xem kỷ lục"
        moreHref={buildVaultUrl({
          order: 'most-popular',
          browse: true,
        })}
        videos={popularVideos}
      />
    </>
  );
}

export default async function VaultHomePage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const { isBrowseMode, filters, apiParams } =
    parseVaultSearchParams(resolvedSearchParams);

  // ── MODE 1: FLAGSHIP HOME DISCOVERY (Tiered Suspense Streaming) ──
  if (!isBrowseMode) {
    // Tier 1: Only await Hero + Top 10 Weekly (1 API call) for minimal TTFB
    const weeklyRes = await searchVideos({
      query: 'all',
      order: 'top-weekly',
      per_page: 15,
      thumbsize: 'big',
    });

    if (!weeklyRes.ok) {
      return (
        <>
          <VaultHeader activeSection="home" />
          <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-28 pt-10 sm:px-6 lg:px-10">
            <VaultErrorState
              status={weeklyRes.status}
              title={weeklyRes.title}
              message={weeklyRes.message}
              retryAfter={weeklyRes.retryAfter}
            />
          </main>
        </>
      );
    }

    const weeklyVideos = weeklyRes.data.videos;
    const heroVideos = weeklyVideos.slice(0, 5);
    const top10Videos = weeklyVideos.slice(0, 10);

    // Shared un-awaited promise for Spotlight (big thumb) & Top Rated rail (zero duplicate fetch)
    const ratedPromise = searchVideos({
      query: 'all',
      order: 'top-rated',
      per_page: 12,
      thumbsize: 'big',
    });

    return (
      <>
        <VaultHeader activeSection="home" />

        <main className="w-full flex-1 pb-28 md:pb-16">
          {/* 1. Full-Bleed Edge-to-Edge Cinema Hero Carousel (Immediate) */}
          {heroVideos.length > 0 && <VaultHero videos={heroVideos} />}

          {/* Main Content Rails */}
          <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-6 lg:px-10">
            {/* 2. Glossy Bento Topic Cards (Streamed, 1h cache) */}
            <Suspense fallback={<TopicGridSkeleton />}>
              <TopicGridSection />
            </Suspense>

            {/* 3. Client-only Watch History Rail */}
            <VaultRecentRail />

            {/* 4. Top 10 Weekly Ranked Rail (Reuses Tier 1 data, 0 extra requests) */}
            <VaultRail
              title="Top 10 Thịnh hành tuần"
              subtitle="Được xem nhiều nhất 7 ngày qua"
              moreHref={buildVaultUrl({ order: 'top-weekly', browse: true })}
              videos={top10Videos}
              ranked
            />

            {/* 5–9. Mid-fold Rails + Editorial Spotlight (Streamed) */}
            <Suspense
              fallback={
                <>
                  <RailSkeleton />
                  <RailSkeleton />
                </>
              }
            >
              <MidRailsSection ratedPromise={ratedPromise} />
            </Suspense>

            {/* 10. Top Performers Spotlight Rail (Isolated 2-wave Suspense) */}
            <Suspense fallback={<StarsRailSkeleton />}>
              <StarsRailSection />
            </Suspense>

            {/* 11–13. Bottom Rails (Streamed) */}
            <Suspense fallback={<RailSkeleton />}>
              <BottomRailsSection ratedPromise={ratedPromise} />
            </Suspense>

            {/* Minimal Isolated Vault Footer */}
            <footer className="mt-14 border-t border-white/[0.08] pt-7 text-[14px] text-white/45">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <span className="font-semibold tracking-[-0.01em] text-white/80">
                    AfterDark
                  </span>
                  <span className="rounded border border-white/12 px-1.5 py-0.5 text-[11px] leading-none text-white/50">
                    18+
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Eporner API v2.1</span>
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <Link
                    href="/afterdark?browse=1"
                    className="transition-colors hover:text-white"
                  >
                    Duyệt tất cả
                  </Link>
                  <Link
                    href="/afterdark/stars"
                    className="transition-colors hover:text-white"
                  >
                    Diễn viên
                  </Link>
                  <Link
                    href="/afterdark/library"
                    className="transition-colors hover:text-white"
                  >
                    Thư viện
                  </Link>
                </div>
              </div>
            </footer>
          </div>
        </main>
      </>
    );
  }

  // ── MODE 2: BROWSE / SEARCH / FILTER GRID ──
  const [searchResult, categoriesResult] = await Promise.all([
    searchVideos(apiParams),
    listCategories(),
  ]);

  const categories = categoriesResult.ok
    ? categoriesResult.data.categories
    : [];

  const activeCategory = filters.cat
    ? categories.find((c) => c.slug === filters.cat)
    : null;

  return (
    <>
      <VaultHeader
        key={filters.q}
        initialQuery={filters.q}
        currentFilters={{ ...filters, browse: true }}
        activeSection="browse"
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-10 md:pb-20">
        <section className="mb-7 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-white sm:text-[34px]">
                {filters.q
                  ? `Kết quả cho “${filters.q}”`
                  : activeCategory
                    ? activeCategory.name
                    : 'Duyệt tất cả'}
              </h1>
              {searchResult.ok && (
                <p className="mt-1 text-[15px] tabular-nums text-white/50">
                  {searchResult.data.total_count.toLocaleString('en-US')} video
                  {searchResult.data.total_pages > 1
                    ? ` · Trang ${searchResult.data.page.toLocaleString('en-US')} / ${searchResult.data.total_pages.toLocaleString('en-US')}`
                    : ''}
                </p>
              )}
            </div>
          </div>

          <VaultFilterBar
            filters={{ ...filters, browse: true }}
            categories={categories}
          />
        </section>

        {!searchResult.ok ? (
          <VaultErrorState
            status={searchResult.status}
            title={searchResult.title}
            message={searchResult.message}
            retryAfter={searchResult.retryAfter}
          />
        ) : searchResult.data.videos.length === 0 ? (
          <VaultErrorState status="empty" showBackToVault />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-x-3 gap-y-5 min-[380px]:grid-cols-2 sm:gap-x-4 sm:gap-y-7 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {searchResult.data.videos.map((video) => (
                <VaultVideoCard key={video.id} video={video} />
              ))}
            </div>

            <VaultPagination
              page={searchResult.data.page}
              totalPages={searchResult.data.total_pages}
              filters={{ ...filters, browse: true }}
            />
          </>
        )}
      </main>
    </>
  );
}
