import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { getMovieList } from '@/lib/movies';
import { countryLabels } from '@/lib/countryLabels';
import DanhSachClient from './DanhSachClient';

const CATEGORY_LABELS = {
  'phim-moi-cap-nhat': 'Mới cập nhật',
  'phim-le': 'Phim Lẻ',
  'phim-bo': 'Phim Bộ',
  'han-quoc': 'Phim Hàn Quốc',
  'trung-quoc': 'Phim Trung Quốc',
  'hanh-dong': 'Hành động',
  'kinh-di': 'Kinh dị',
  'tam-ly': 'Tâm lý',
  'vien-tuong': 'Viễn tưởng',
  'hinh-su': 'Hình sự',
  'tinh-cam': 'Tình cảm',
  'hoat-hinh': 'Hoạt hình',
  'tai-lieu': 'Tài liệu',
};

export async function generateMetadata({ searchParams }) {
  const sParams = await searchParams;
  const type = sParams?.type || 'phim-moi-cap-nhat';
  const label = CATEGORY_LABELS[type] || (countryLabels[type] ? `Phim ${countryLabels[type]}` : 'Danh mục');
  return {
    title: label,
  };
}

export default async function DanhSachPage({ searchParams }) {
  const sParams = await searchParams;
  const currentCategory = sParams?.type || 'phim-moi-cap-nhat';
  const parsedPage = Number(sParams?.page);
  const currentPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let initialData = null;
  try {
    const result = await getMovieList(currentCategory, currentPage);
    if (result && result.source !== 'empty' && result.items?.length) {
      initialData = result;
    }
  } catch {
    initialData = null;
  }

  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 border-2 border-[#e8e8e8]/20 border-t-[#e8e8e8] rounded-full animate-spin text-[#e8e8e8]" />
          <span className="text-[9px] uppercase tracking-widest text-[#808080] font-bold">
            Khởi tạo môi trường danh mục...
          </span>
        </div>
      }
    >
      <DanhSachClient
        initialCategory={currentCategory}
        initialPage={currentPage}
        initialData={initialData}
      />
    </Suspense>
  );
}
