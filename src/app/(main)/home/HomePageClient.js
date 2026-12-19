'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  Ghost,
  Heart,
  Rocket,
  Shield,
  Sparkles,
  Tv,
} from 'lucide-react';
import MovieSection from '@/components/MovieSection';
import ContinueWatching from '@/components/ContinueWatching';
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
const STORAGE_PREFIX = 'uynflix.home.v3.';
const HERO_SLIDE_COUNT = 5;

const ROW_CONFIGS = {
  latest: ['latest', 'Top 10 mới cập nhật', '/danh-sach?type=phim-moi-cap-nhat', () => getMovies(1), 17],
  series: ['series', 'Phim Bộ mới', '/danh-sach?type=phim-bo', () => getMovieList('phim-bo', 1), 12],
  single: ['single', 'Phim Lẻ tuyển chọn', '/danh-sach?type=phim-le', () => getMovieList('phim-le', 1), 13],
  korea: ['korea', 'Phim Hàn Quốc', '/danh-sach?type=han-quoc', () => getMoviesByCountry('han-quoc', 1), 12],
  anime: ['anime', 'Phim hoạt hình', '/danh-sach?type=hoat-hinh', () => getMoviesByCategory('hoat-hinh', 1), 12],
};

const GENRE_CARDS = [
  { label: 'Hành động', slug: 'hanh-dong', icon: Flame, tone: 'from-orange-500/25 via-red-600/15 to-transparent hover:border-orange-400/40' },
  { label: 'Kinh dị', slug: 'kinh-di', icon: Ghost, tone: 'from-purple-600/25 via-fuchsia-900/15 to-transparent hover:border-purple-400/40' },
  { label: 'Tâm lý', slug: 'tam-ly', icon: Sparkles, tone: 'from-amber-500/22 via-yellow-700/12 to-transparent hover:border-amber-400/40' },
  { label: 'Viễn tưởng', slug: 'vien-tuong', icon: Rocket, tone: 'from-cyan-500/25 via-blue-700/15 to-transparent hover:border-cyan-400/40' },
  { label: 'Hình sự', slug: 'hinh-su', icon: Shield, tone: 'from-slate-400/22 via-zinc-700/15 to-transparent hover:border-slate-300/40' },
  { label: 'Tình cảm', slug: 'tinh-cam', icon: Heart, tone: 'from-rose-500/25 via-pink-700/15 to-transparent hover:border-rose-400/40' },
  { label: 'Hoạt hình', slug: 'hoat-hinh', icon: Tv, tone: 'from-sky-500/25 via-indigo-700/15 to-transparent hover:border-sky-400/40' },
  { label: 'Tài liệu', slug: 'tai-lieu', icon: BookOpen, tone: 'from-emerald-500/22 via-teal-800/15 to-transparent hover:border-emerald-400/40' },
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
  const [featured, setFeatured] = useState(initialLists.latest);
  const [singleList, setSingleList] = useState(initialLists.single);
  const genreRailRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const scrollGenres = (dir) => {
    genreRailRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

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

      <div className="mx-auto mt-5 w-full max-w-[1600px] space-y-6 md:mt-8 md:space-y-10">
        {/* 1. Phim đang xem (16:9 + tiến độ) */}
        <ContinueWatching />

        {/* 2. Nhóm mình vừa xem (16:9 + Avatar thành viên) */}
        <GroupWatchingSection items={initialGroupRecent} />

        {/* 3. Top 10 mới cập nhật (Số thứ tự lớn 1-10 + poster 2:3) */}
        <HomeRow
          config={ROW_CONFIGS.latest}
          initialItems={initialLists.latest}
          excludeKeys={heroKeys}
          maxCount={10}
          variant="ranked"
          onLoad={setFeatured}
        />

        {/* 4. Thẻ thể loại có sắc độ & icon */}
        <section aria-label="Khám phá theo thể loại" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight md:text-2xl">Khám phá theo gu</h2>
            {isMd === true && (
              <div className="hidden md:flex shrink-0">
                <GlassButtonGroup size="sm" material="tinted" className="bg-white/10 text-white" aria-label="Cuộn danh sách thể loại">
                  <GlassButtonGroupItem aria-label="Cuộn trái thể loại" onClick={() => scrollGenres(-1)}>
                    <ChevronLeft />
                  </GlassButtonGroupItem>
                  <GlassButtonGroupItem aria-label="Cuộn phải thể loại" onClick={() => scrollGenres(1)}>
                    <ChevronRight />
                  </GlassButtonGroupItem>
                </GlassButtonGroup>
              </div>
            )}
          </div>
          <nav ref={genreRailRef} aria-label="Thể loại phim" className="film-genre-rail min-w-0 gap-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {GENRE_CARDS.map(({ label, slug, icon: Icon, tone }) => (
              <Link
                key={slug}
                prefetch={false}
                href={'/danh-sach?type=' + slug}
                className={`cinema-panel snap-start group relative inline-flex h-13 md:h-15 min-w-[136px] md:min-w-[162px] shrink-0 items-center gap-2.5 overflow-hidden rounded-[var(--theme-radius-card)] bg-gradient-to-br ${tone} px-3.5 text-sm font-semibold text-white/95 transition-all duration-200 hover:-translate-y-0.5 hover:text-white`}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-[var(--theme-radius-badge)] bg-white/10 text-white/90 transition-transform duration-200 group-hover:scale-110">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="truncate">{label}</span>
              </Link>
            ))}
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
