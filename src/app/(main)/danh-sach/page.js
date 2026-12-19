import { Suspense } from 'react';
import DanhSachClient from './DanhSachClient';

export const metadata = {
  title: 'Danh mục phim',
  description: 'Khám phá phim mới cập nhật, phim lẻ, phim bộ, hoạt hình và phim theo thể loại, quốc gia trên Uynflix.',
};

function DanhSachSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải danh mục phim"
      className="mx-auto w-full max-w-[1600px] flex flex-col items-center bg-transparent text-[#ffffff]"
    >
      <div className="w-full flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b border-white/5 pb-8">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-surface-container animate-pulse" />
            <div className="h-7 w-56 rounded bg-surface-container animate-pulse" />
          </div>
          <div className="h-11 w-40 rounded-xl bg-surface-container animate-pulse" />
        </div>
        <div className="h-10 w-full sm:w-56 rounded-xl bg-surface-container animate-pulse" />
      </div>

      <div className="mb-5 h-[70px] w-full rounded-xl border border-white/10 bg-surface-container/40 animate-pulse" />

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 w-full">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} aria-hidden="true" className="animate-pulse">
            <div className="aspect-[2/3] rounded-xl bg-surface-container" />
            <div className="mt-2 h-10 w-4/5 rounded bg-surface-container" />
            <div className="mt-1 h-4 w-1/2 rounded bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DanhSachPage() {
  return (
    <Suspense fallback={<DanhSachSkeleton />}>
      <DanhSachClient />
    </Suspense>
  );
}
