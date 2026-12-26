'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Clock,
  Film,
  RefreshCw,
  ServerCrash,
  ArrowLeft,
} from 'lucide-react';

export default function VaultErrorState({
  status = 'error',
  title,
  message,
  retryAfter = null,
  showBackToVault = false,
}) {
  const router = useRouter();

  const isUnavailable = status === 'unavailable';
  const isTimeout = status === 'timeout';
  const isNotFound = status === 'not_found';
  const isEmpty = status === 'empty';

  let Icon = AlertTriangle;
  let defaultTitle = 'Đã xảy ra lỗi';
  let defaultMessage = 'Không thể tải dữ liệu lúc này. Vui lòng thử lại.';

  if (isUnavailable) {
    Icon = ServerCrash;
    defaultTitle = 'Eporner tạm thời quá tải (HTTP 503)';
    defaultMessage =
      'Máy chủ nguồn đang bận và chưa thể trả lời yêu cầu. Đây không phải lỗi không có video.';
  } else if (isTimeout) {
    Icon = Clock;
    defaultTitle = 'Hết thời gian phản hồi';
    defaultMessage = 'Yêu cầu tới Eporner API vượt quá thời gian chờ cho phép.';
  } else if (isNotFound) {
    Icon = Film;
    defaultTitle = 'Video không tồn tại';
    defaultMessage = 'Video này đã bị gỡ, không thể phát hoặc mã video không đúng.';
  } else if (isEmpty) {
    Icon = Film;
    defaultTitle = 'Không tìm thấy video phù hợp';
    defaultMessage = 'Thử đổi từ khóa tìm kiếm hoặc nới lỏng bộ lọc hiện tại.';
  }

  return (
    <div className="vault-surface mx-auto my-12 flex max-w-md flex-col items-center rounded-[16px] px-6 py-10 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04]">
        <Icon className="h-5 w-5 text-white/70" />
      </div>

      <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-white">
        {title || defaultTitle}
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-white/55">
        {message || defaultMessage}
      </p>

      {isUnavailable && retryAfter && (
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1 text-[13px] tabular-nums text-white/75">
          <Clock className="h-3.5 w-3.5" />
          Gợi ý thử lại sau {retryAfter} giây (Retry-After)
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {!isNotFound && !isEmpty && (
          <button
            type="button"
            onClick={() => router.refresh()}
            className="vault-pill-active inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-5 text-[14.5px]"
          >
            <RefreshCw className="h-4 w-4" />
            Thử lại
          </button>
        )}

        {(showBackToVault || isNotFound || isEmpty) && (
          <Link
            href="/afterdark"
            className="vault-control inline-flex h-10 items-center gap-2 rounded-full px-5 text-[14.5px] font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            Về trang chủ
          </Link>
        )}
      </div>
    </div>
  );
}
