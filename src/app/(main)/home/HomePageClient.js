'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Ghost,
  Globe,
  Heart,
  Mic,
  Plus,
  Rocket,
} from 'lucide-react';
import MovieSection from '@/components/MovieSection';
import SectionHeader from '@/components/SectionHeader';
import GroupWatchingSection from '@/components/GroupWatchingSection';
import HomeSpotlight from '@/components/HomeSpotlight';
import HeroSlider from '@/components/HeroSlider';
import { getMovies, getMovieList, getMoviesByCountry, getMoviesByCategory } from '@/lib/movies';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeButtonGroup as GlassButtonGroup,
  ThemeButtonGroupItem as GlassButtonGroupItem,
} from '@/components/theme';

const IOSInstallPrompt = dynamic(() => import('@/components/IOSInstallPrompt'), {
  ssr: false,
});

const TTL = 5 * 60 * 1000;
const STORAGE_PREFIX = 'uynflix.home.v6.';
const HERO_SLIDE_COUNT = 6;

async function fetchTrendingMoviesClient() {
  const res = await fetch('/api/trending?limit=10');
  if (!res.ok) return { items: [], source: 'empty' };
  const data = await res.json();
  if (!Array.isArray(data?.items) || data.items.length === 0) {
    return { items: [], source: 'empty' };
  }
  return data;
}

async function fetchTrendingSeriesClient() {
  const res = await fetch('/api/trending?type=series&limit=12');
  if (!res.ok) return { items: [], source: 'empty' };
  const data = await res.json();
  if (!Array.isArray(data?.items) || data.items.length === 0) {
    return { items: [], source: 'empty' };
  }
  return data;
}

const ROW_CONFIGS = {
  trending: ['trending', 'Top 10 Đang thịnh hành', '/danh-sach?type=dang-thinh-hanh', fetchTrendingMoviesClient, 10],
  series: ['series', 'Phim bộ đang thịnh hành', '/danh-sach?type=phim-bo-thinh-hanh', fetchTrendingSeriesClient, 12],
  single: ['single', 'Phim lẻ tuyển chọn', '/danh-sach?type=phim-le', () => getMovieList('phim-le', 1), 13],
  korea: ['korea', 'Phim Hàn Quốc', '/danh-sach?type=han-quoc', () => getMoviesByCountry('han-quoc', 1), 12],
  anime: ['anime', 'Phim hoạt hình', '/danh-sach?type=hoat-hinh', () => getMoviesByCategory('hoat-hinh', 1), 12],
};

const TOPIC_CARDS = [
  { label: 'Hành động', href: '/danh-sach?type=hanh-dong', icon: Flame },
  { label: 'Kinh dị', href: '/danh-sach?type=kinh-di', icon: Ghost },
  { label: 'Tình cảm', href: '/danh-sach?type=tinh-cam', icon: Heart },
  { label: 'Viễn tưởng', href: '/danh-sach?type=vien-tuong', icon: Rocket },
  { label: 'Thuyết minh', href: '/danh-sach?type=phim-thuyet-minh', icon: Mic },
  { label: 'Âu Mỹ', href: '/danh-sach?type=au-my', icon: Globe },
];

const pending = new Map();

function loadList(key, fetchList, limit = 12) {
  const storageKey = STORAGE_PREFIX + key;
  try {
    const cached = JSON.parse(sessionStorage.getItem(storageKey));
    if (cached && Date.now() - cached.time < TTL) return Promise.resolve(cached.items);
  } catch {}

  if (!pending.has(key)) {
    const request = fetchList().then(result => {
      if (!result || result.source === 'empty') throw new Error('Không tải được danh sách phim');
      const items = result.items.slice(0, limit);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ time: Date.now(), items }));
      } catch {}
      return items;
    }).finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return pending.get(key);
}

function dedupeItems(items, excludeKeys, maxCount = 12) {
  if (!Array.isArray(items) || !excludeKeys || excludeKeys.size === 0) {
    return Array.isArray(items) ? items.slice(0, maxCount) : items;
  }
  const fresh = items.filter(movie => !excludeKeys.has(movie.canonicalKey || movie.slug));
  if (fresh.length >= Math.min(6, maxCount)) return fresh.slice(0, maxCount);
  const duplicates = items.filter(movie => excludeKeys.has(movie.canonicalKey || movie.slug));
  return [...fresh, ...duplicates].slice(0, maxCount);
}

function HomeRow({ config, initialItems, excludeKeys, maxCount = 12, variant = 'poster', onLoad }) {
  const [key, title, href, fetchList, limit] = config;
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState(initialItems);

  useEffect(() => {
    if (attempt === 0 && initialItems?.length) {
      try {
        sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify({ time: Date.now(), items: initialItems }));
      } catch {}
      return;
    }
    let active = true;
    const apply = result => {
      if (!active) return;
      setItems(result);
      onLoad?.(result);
    };
    loadList(key, fetchList, limit).then(apply, () => apply(null));
    return () => { active = false; };
  }, [key, fetchList, limit, attempt, initialItems, onLoad]);

  const displayItems = excludeKeys ? dedupeItems(items, excludeKeys, maxCount) : (Array.isArray(items) ? items.slice(0, maxCount) : items);

  return (
    <MovieSection
      title={title}
      movies={displayItems}
      viewAllLink={href}
      variant={variant}
      onRetry={() => {
        setItems(undefined);
        onLoad?.(undefined);
        setAttempt(value => value + 1);
      }}
    />
  );
}

export default function HomePageClient({ initialLists = {}, initialGroupRecent = [] }) {
  const [featured, setFeatured] = useState(
    initialLists.trending?.length ? initialLists.trending : initialLists.latest
  );
  const [singleList, setSingleList] = useState(initialLists.single);
  const genreRailRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const scrollGenres = (dir) => {
    genreRailRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  useEffect(() => {
    if (featured?.length) return;
    let active = true;
    loadList('trending', fetchTrendingMoviesClient, 10)
      .catch(() => loadList('latest', () => getMovies(1), 12))
      .then(
        (items) => { if (active) setFeatured(items); },
        () => { if (active) setFeatured(null); }
      );
    return () => { active = false; };
  }, [featured]);

  const heroKeys = useMemo(
    () => new Set((featured || []).slice(0, HERO_SLIDE_COUNT).map(movie => movie.canonicalKey || movie.slug)),
    [featured]
  );

  // Pick a strong mid-page Spotlight film from Phim Lẻ (not duplicating Hero slides)
  const spotlightMovie = useMemo(() => {
    const candidates = (singleList || []).filter(m => !heroKeys.has(m.canonicalKey || m.slug));
    return candidates[0] || initialLists.korea?.[0] || null;
  }, [singleList, heroKeys, initialLists.korea]);

  const singleExcludeKeys = useMemo(() => {
    const set = new Set();
    if (spotlightMovie) set.add(spotlightMovie.canonicalKey || spotlightMovie.slug);
    return set;
  }, [spotlightMovie]);

  return (
    <>
      <h1 className="sr-only">Khám phá phim trên Uynflix</h1>
      {featured?.length ? <HeroSlider movies={featured} /> : featured === undefined && (
        <div className="cinema-hero animate-pulse bg-surface-container" aria-hidden="true" />
      )}

      <div className="mt-3 w-full space-y-6 md:mt-5 md:space-y-10">
        {/* 1. Nhóm mình vừa xem (16:9 + Avatar thành viên) */}
        <GroupWatchingSection items={initialGroupRecent} />

        {/* 3. Top 10 Đang thịnh hành (TMDB Trending toàn cầu map sang kho phim phát được) */}
        <HomeRow
          config={ROW_CONFIGS.trending}
          initialItems={initialLists.trending}
          maxCount={10}
          variant="ranked"
        />

        {/* 4. Khám phá theo gu — 6 chủ đề tuyển chọn + 1 thẻ Xem thêm (chuẩn 2 theme, không gradient sặc sỡ) */}
        <section aria-label="Khám phá theo gu" className="home-section-cv space-y-2.5">
          <SectionHeader
            title="Khám phá theo gu"
            href="/danh-sach"
            hrefLabel="Tất cả chủ đề"
            controls={
              isMd === true ? (
                <div className="hidden md:flex xl:hidden shrink-0">
                  <GlassButtonGroup size="sm" material="tinted" className="text-white" aria-label="Cuộn danh sách chủ đề">
                    <GlassButtonGroupItem aria-label="Cuộn trái chủ đề" onClick={() => scrollGenres(-1)}>
                      <ChevronLeft />
                    </GlassButtonGroupItem>
                    <GlassButtonGroupItem aria-label="Cuộn phải chủ đề" onClick={() => scrollGenres(1)}>
                      <ChevronRight />
                    </GlassButtonGroupItem>
                  </GlassButtonGroup>
                </div>
              ) : null
            }
          />
          <nav
            ref={genreRailRef}
            aria-label="Chủ đề phim"
            className="film-genre-rail min-w-0 gap-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:grid xl:grid-cols-7 xl:overflow-visible xl:px-0"
          >
            {TOPIC_CARDS.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                prefetch={false}
                href={href}
                className="topic-card snap-start group relative flex min-h-[100px] md:min-h-[110px] min-w-[164px] shrink-0 flex-col justify-between overflow-hidden rounded-[var(--theme-radius-card)] p-4 transition-[transform,background-color,box-shadow,border-color] duration-200 hover:-translate-y-0.5 xl:min-w-0"
              >
                <span className="grid size-8 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-white/80 transition-colors duration-200 group-hover:border-white/20 group-hover:text-white">
                  <Icon strokeWidth={1.75} className="size-[17px]" aria-hidden="true" />
                </span>
                <div className="mt-4 space-y-0.5">
                  <p className="truncate text-[15px] font-bold tracking-[-0.01em] text-white/95 transition-colors group-hover:text-white">
                    {label}
                  </p>
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-white/50 transition-colors group-hover:text-white/85">
                    <span>Xem chủ đề</span>
                    <ChevronRight
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </Link>
            ))}

            <Link
              prefetch={false}
              href="/danh-sach"
              className="topic-card-more snap-start group relative flex min-h-[100px] md:min-h-[110px] min-w-[152px] shrink-0 flex-col justify-between overflow-hidden rounded-[var(--theme-radius-card)] p-4 transition-[transform,background-color,box-shadow,border-color] duration-200 hover:-translate-y-0.5 xl:min-w-0"
            >
              <span className="grid size-8 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-white/75 transition-[transform,color] duration-200 group-hover:scale-105 group-hover:text-white">
                <Plus strokeWidth={1.75} className="size-[17px]" aria-hidden="true" />
              </span>
              <div className="mt-4 space-y-0.5">
                <p className="truncate text-[15px] font-bold tracking-[-0.01em] text-white/90 transition-colors group-hover:text-white">
                  + Chủ đề
                </p>
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-white/50 transition-colors group-hover:text-white/85">
                  <span>Xem thêm</span>
                  <ChevronRight
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </span>
              </div>
            </Link>
          </nav>
        </section>

        {/* 5. Phim Bộ mới (Poster 2:3 chuẩn) */}
        <HomeRow
          config={ROW_CONFIGS.series}
          initialItems={initialLists.series}
          variant="poster"
        />

        {/* 6. Banner Spotlight đề cử giữa trang */}
        <HomeSpotlight movie={spotlightMovie} eyebrow="Phim lẻ đề cử" />

        {/* 7. Phim Lẻ tuyển chọn (Thẻ ngang 16:9 điện ảnh) */}
        <HomeRow
          config={ROW_CONFIGS.single}
          initialItems={initialLists.single}
          excludeKeys={singleExcludeKeys}
          variant="landscape"
          onLoad={setSingleList}
        />

        {/* 8. Phim Hàn Quốc (Poster 2:3 chuẩn) */}
        <HomeRow
          config={ROW_CONFIGS.korea}
          initialItems={initialLists.korea}
          variant="poster"
        />

        {/* 9. Phim hoạt hình (Thẻ ngang 16:9 sắc nét) */}
        <HomeRow
          config={ROW_CONFIGS.anime}
          initialItems={initialLists.anime}
          variant="landscape"
        />

        <IOSInstallPrompt />
      </div>
    </>
  );
}
