'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieSection from '@/components/MovieSection';
import ContinueWatching from '@/components/ContinueWatching';
import IOSInstallPrompt from '@/components/IOSInstallPrompt';
import { getMovies, getMoviesByCountry, getMoviesByCategory } from '@/lib/clientMovies';

const HeroSlider = dynamic(() => import('@/components/HeroSlider'), {
  loading: () => <div className="cinema-hero animate-pulse bg-surface-container" aria-hidden="true" />,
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

function HomeRow({ config, onLoad }) {
  const [key, title, href, fetchList] = config;
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState(undefined);

  useEffect(() => {
    let active = true;
    const apply = result => {
      if (!active) return;
      setItems(result);
      onLoad?.(result);
    };
    loadList(key, fetchList).then(apply, () => apply(null));
    return () => { active = false; };
  }, [key, fetchList, attempt, onLoad]);

  return (
    <MovieSection title={title} movies={items} viewAllLink={href} onRetry={() => {
      setItems(undefined);
      onLoad?.(undefined);
      setAttempt(value => value + 1);
    }} />
  );
}

export default function HomePageClient() {
  const [featured, setFeatured] = useState(undefined);
  const genreRailRef = useRef(null);
  const scrollGenres = (dir) => {
    genreRailRef.current?.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 md:space-y-8">
      <h1 className="sr-only">Khám phá phim trên Uynflix</h1>
      {featured?.length ? <HeroSlider movies={featured} /> : featured === undefined && (
        <div className="cinema-hero animate-pulse bg-surface-container" aria-hidden="true" />
      )}

      <div className="flex items-center gap-2">
        <nav ref={genreRailRef} aria-label="Thể loại phim" className="film-genre-rail min-w-0 flex-1 gap-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {genres.map(([label, slug]) => (
            <Link
              key={slug}
              prefetch={false}
              href={'/danh-sach?type=' + slug}
              className="cinema-panel inline-flex h-10 shrink-0 items-center justify-center rounded-full px-4 text-sm font-medium text-white/90 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden md:flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label="Cuộn trái thể loại"
            onClick={() => scrollGenres(-1)}
            className="cinema-panel grid size-10 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Cuộn phải thể loại"
            onClick={() => scrollGenres(1)}
            className="cinema-panel grid size-10 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <ContinueWatching />
      {lists.map(config => (
        <HomeRow key={config[0]} config={config} onLoad={config[0] === 'latest' ? setFeatured : undefined} />
      ))}
      <IOSInstallPrompt />
    </div>
  );
}
