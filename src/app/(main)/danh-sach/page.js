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
      className="w-full flex flex-col items-center bg-transparent text-[#ffffff]"
    >
      <div className="w-full pb-5 mb-6 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-48 rounded bg-surface-container animate-pulse" />
            <div className="h-4 w-72 max-w-[70vw] rounded bg-surface-container animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2">
            <div className="h-10 sm:w-40 rounded-full bg-surface-container animate-pulse" />
            <div className="h-10 sm:w-36 rounded-full bg-surface-container animate-pulse" />
          </div>
        </div>
      </div>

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
