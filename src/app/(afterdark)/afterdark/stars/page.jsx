import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { listPornstars } from '../_lib/eporner';
import { buildVaultUrl } from '../_lib/format';
import VaultHeader from '../_components/VaultHeader';
import VaultErrorState from '../_components/VaultErrorState';

export const metadata = {
  title: 'Diễn viên',
  robots: { index: false, follow: false },
};

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'V';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function VaultStarsPage({ searchParams }) {
  const sp = await searchParams;
  const rawPage = Array.isArray(sp?.page) ? sp.page[0] : sp?.page;
  const parsedPage = Number.parseInt(String(rawPage || '1'), 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  const rawGender = Array.isArray(sp?.gender) ? sp.gender[0] : sp?.gender;
  const gender =
    rawGender === 'female' || rawGender === 'male' ? rawGender : 'all';

  const result = await listPornstars({ page, per_page: 36 });

  const allStars = result.ok ? result.data.pornstars : [];
  const filteredStars =
    gender === 'all'
      ? allStars
      : allStars.filter((s) => s.gender === gender);

  const buildStarsUrl = (nextPage, nextGender = gender) => {
    const qs = new URLSearchParams();
    if (nextGender && nextGender !== 'all') qs.set('gender', nextGender);
    if (nextPage > 1) qs.set('page', String(nextPage));
    const str = qs.toString();
    return str ? `/afterdark/stars?${str}` : '/afterdark/stars';
  };

  return (
    <>
      <VaultHeader activeSection="stars" />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-10 md:pb-20">
        {/* Heading + Quiet Gender Filter */}
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-white sm:text-[34px]">
              Diễn viên nổi bật
            </h1>
            {result.ok && (
              <p className="mt-1 text-[15px] tabular-nums text-white/50">
                {result.data.total_count.toLocaleString('en-US')} diễn viên · Xếp hạng theo độ phổ biến
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-1">
            {[
              { value: 'all', label: 'Tất cả' },
              { value: 'female', label: 'Nữ' },
              { value: 'male', label: 'Nam' },
            ].map((opt) => {
              const active = gender === opt.value;
              return (
                <Link
                  key={opt.value}
                  href={buildStarsUrl(1, opt.value)}
                  className={`inline-flex h-10 items-center rounded-full px-4 text-[14px] transition-colors ${
                    active
                      ? 'vault-pill-active'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {opt.label}
                </Link>
              );
            })}
          </div>
        </div>

        {!result.ok ? (
          <VaultErrorState
            status={result.status}
            title={result.title}
            message={result.message}
            retryAfter={result.retryAfter}
          />
        ) : filteredStars.length === 0 ? (
          <VaultErrorState
            status="empty"
            title="Không có diễn viên ở trang này"
            message="Thử chuyển bộ lọc giới tính hoặc sang trang tiếp theo."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {filteredStars.map((star, idx) => {
                const rank = (result.data.page - 1) * result.data.per_page + idx + 1;
                return (
                  <Link
                    key={star.id}
                    href={buildVaultUrl({ q: star.name, browse: true })}
                    className="vault-surface vault-card-item group flex items-center gap-3.5 rounded-[12px] p-3.5 transition-colors hover:border-white/[0.16] hover:bg-white/[0.05]"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-white/[0.08] bg-white/[0.05] text-[14px] font-semibold tracking-tight text-white/75">
                      {getInitials(star.name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="truncate text-[16px] font-medium tracking-[-0.01em] text-white/92 group-hover:text-white">
                          {star.name}
                        </h2>
                        <span className="shrink-0 font-mono text-[12.5px] tabular-nums text-white/35">
                          #{rank}
                        </span>
                      </div>

                      <p className="mt-1 truncate text-[13.5px] tabular-nums text-white/48">
                        {Number(star.videos || 0).toLocaleString('en-US')} video
                        {Number(star.photos) > 0
                          ? ` · ${Number(star.photos).toLocaleString('en-US')} ảnh`
                          : ''}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Clean Prev / Next Pagination */}
            {result.data.total_pages > 1 && (
              <nav
                aria-label="Phân trang diễn viên"
                className="mt-10 flex items-center justify-center gap-3"
              >
                {result.data.page > 1 ? (
                  <Link
                    href={buildStarsUrl(result.data.page - 1)}
                    className="vault-control inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Trang trước
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.06] px-4 text-[14px] text-white/25">
                    <ChevronLeft className="h-4 w-4" />
                    Trang trước
                  </span>
                )}

                <span className="text-[14px] tabular-nums text-white/50">
                  {result.data.page.toLocaleString('en-US')} /{' '}
                  {result.data.total_pages.toLocaleString('en-US')}
                </span>

                {result.data.page < result.data.total_pages ? (
                  <Link
                    href={buildStarsUrl(result.data.page + 1)}
                    className="vault-control inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium"
                  >
                    Trang sau
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.06] px-4 text-[14px] text-white/25">
                    Trang sau
                    <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </nav>
            )}
          </>
        )}
      </main>
    </>
  );
}
