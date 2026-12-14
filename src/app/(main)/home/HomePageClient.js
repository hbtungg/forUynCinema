'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieSection from '@/components/MovieSection';
import ContinueWatching from '@/components/ContinueWatching';
import HeroSlider from '@/components/HeroSlider';
import { getMovies, getMoviesByCountry, getMoviesByCategory } from '@/lib/movies';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  ThemeButtonGroup as GlassButtonGroup,
  ThemeButtonGroupItem as GlassButtonGroupItem,
} from '@/components/theme';

const IOSInstallPrompt = dynamic(() => import('@/components/IOSInstallPrompt'), {
  ssr: false,
});

const TTL = 5 * 60 * 1000;
const lists = [
  ['latest', 'Phim mới cập nhật', '/danh-sach?type=phim-moi-cap-nhat', () => getMovies(1)],
  ['korea', 'Phim Hàn Quốc', '/danh-sach?type=han-quoc', () => getMoviesByCountry('han-quoc', 1)],
  ['anime', 'Phim hoạt hình', '/danh-sach?type=hoat-hinh', () => getMoviesByCategory('hoat-hinh', 1)],
];

const genres = [
  ['Hành động', 'hanh-dong'], ['Kinh dị', 'kinh-di'], ['Tâm lý', 'tam-ly'],
  ['Viễn tưởng', 'vien-tuong'], ['Hình sự', 'hinh-su'], ['Tình cảm', 'tinh-cam'],
  ['Hoạt hình', 'hoat-hinh'], ['Tài liệu', 'tai-lieu'],
];

const pending = new Map();

function loadList(key, fetchList) {
  const storageKey = 'uynflix.home.v2.' + key;
  try {
    const cached = JSON.parse(sessionStorage.getItem(storageKey));
    if (cached && Date.now() - cached.time < TTL) return Promise.resolve(cached.items);
  } catch {}

  if (!pending.has(key)) {
    const request = fetchList().then(result => {
      if (!result || result.source === 'empty') throw new Error('Không tải được danh sách phim');
      const items = result.items.slice(0, 12);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ time: Date.now(), items }));
      } catch {}
      return items;
    }).finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return pending.get(key);
}

function HomeRow({ config, initialItems, onLoad }) {
  const [key, title, href, fetchList] = config;
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState(initialItems);

  useEffect(() => {
    if (attempt === 0 && initialItems?.length) {
      try {
        sessionStorage.setItem('uynflix.home.v2.' + key, JSON.stringify({ time: Date.now(), items: initialItems }));
      } catch {}
      return;
    }
    let active = true;
    const apply = result => {
      if (!active) return;
      setItems(result);
      onLoad?.(result);
    };
    loadList(key, fetchList).then(apply, () => apply(null));
    return () => { active = false; };
  }, [key, fetchList, attempt, initialItems, onLoad]);

  return (
    <MovieSection title={title} movies={items} viewAllLink={href} onRetry={() => {
      setItems(undefined);
      onLoad?.(undefined);
      setAttempt(value => value + 1);
    }} />
  );
}

export default function HomePageClient({ initialLists = {} }) {
  const [featured, setFeatured] = useState(initialLists.latest);
  const genreRailRef = useRef(null);
  const isMd = useMediaQuery('(min-width: 768px)');
  const scrollGenres = (dir) => {
    genreRailRef.current?.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <>
      <h1 className="sr-only">Khám phá phim trên Uynflix</h1>
      {featured?.length ? <HeroSlider movies={featured} /> : featured === undefined && (
        <div className="cinema-hero animate-pulse bg-surface-container" aria-hidden="true" />
      )}

      <div className="mx-auto mt-5 w-full max-w-[1600px] space-y-5 md:mt-8 md:space-y-8">
        <div className="flex items-center gap-2">
        <nav ref={genreRailRef} aria-label="Thể loại phim" className="film-genre-rail min-w-0 flex-1 gap-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {genres.map(([label, slug]) => (
            <Link
              key={slug}
              prefetch={false}
              href={'/danh-sach?type=' + slug}
              className="cinema-panel snap-start inline-flex min-h-11 md:min-h-0 md:h-10 shrink-0 items-center justify-center rounded-full px-4 text-sm font-medium text-white/90 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>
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

      <ContinueWatching />
      {lists.map(config => (
        <HomeRow
          key={config[0]}
          config={config}
          initialItems={initialLists[config[0]]}
          onLoad={config[0] === 'latest' ? setFeatured : undefined}
        />
      ))}
      <IOSInstallPrompt />
      </div>
    </>
  );
}
