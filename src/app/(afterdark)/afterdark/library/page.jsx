'use client';

import { useState, useSyncExternalStore, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Bookmark, Clock, Trash2, X } from 'lucide-react';
import VaultHeader from '../_components/VaultHeader';
import VaultVideoCard from '../_components/VaultVideoCard';
import {
  EMPTY_STORAGE_LIST,
  clearBookmarks,
  clearHistory,
  getBookmarks,
  getHistory,
  removeHistoryItem,
  subscribeVaultStorage,
  toggleBookmark,
} from '../_lib/storage';

const subscribeBookmarks = (cb) => subscribeVaultStorage(cb, 'bookmarks');
const subscribeHistory = (cb) => subscribeVaultStorage(cb, 'history');

function LibraryContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams?.get('tab') === 'history' ? 'history' : 'bookmarks';

  const [tab, setTab] = useState(initialTab);
  const bookmarks = useSyncExternalStore(
    subscribeBookmarks,
    getBookmarks,
    () => EMPTY_STORAGE_LIST
  );
  const history = useSyncExternalStore(
    subscribeHistory,
    getHistory,
    () => EMPTY_STORAGE_LIST
  );

  const activeItems = tab === 'bookmarks' ? bookmarks : history;

  const handleClearAll = () => {
    if (tab === 'bookmarks') {
      clearBookmarks();
    } else {
      clearHistory();
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-10 md:pb-20">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-white sm:text-[34px]">
            Thư viện cá nhân
          </h1>
          <p className="mt-1 text-[15px] text-white/50">
            Lưu cục bộ trên trình duyệt · Không đồng bộ máy chủ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setTab('bookmarks')}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] tabular-nums transition-colors ${
                tab === 'bookmarks'
                  ? 'vault-pill-active'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              Đã lưu ({bookmarks.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] tabular-nums transition-colors ${
                tab === 'history'
                  ? 'vault-pill-active'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Clock className="h-4 w-4" />
              Lịch sử ({history.length})
            </button>
          </div>

          {activeItems.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="vault-control inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] hover:text-red-300"
            >
              <Trash2 className="h-4 w-4" />
              Xóa tất cả
            </button>
          )}
        </div>
      </div>

      {activeItems.length === 0 ? (
        <div className="vault-surface mx-auto my-14 flex max-w-md flex-col items-center rounded-[16px] px-6 py-12 text-center">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04]">
            {tab === 'bookmarks' ? (
              <Bookmark className="h-5 w-5 text-white/60" />
            ) : (
              <Clock className="h-5 w-5 text-white/60" />
            )}
          </div>
          <h2 className="text-[18px] font-semibold text-white">
            {tab === 'bookmarks'
              ? 'Chưa có video nào được lưu'
              : 'Lịch sử xem đang trống'}
          </h2>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-white/50">
            {tab === 'bookmarks'
              ? 'Bấm nút "Lưu lại" ở trang chủ hoặc trang xem để giữ video tại đây.'
              : 'Các video bạn mở xem sẽ tự động hiển thị tại đây để xem lại nhanh.'}
          </p>
          <Link
            href="/afterdark"
            className="vault-pill-active mt-5 inline-flex h-11 items-center rounded-full px-6 text-[14.5px]"
          >
            Khám phá ngay
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-3 gap-y-5 min-[380px]:grid-cols-2 sm:gap-x-4 sm:gap-y-7 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {activeItems.map((video) => (
            <div key={video.id} className="relative">
              <VaultVideoCard video={video} />
              <button
                type="button"
                onClick={() =>
                  tab === 'bookmarks'
                    ? toggleBookmark(video)
                    : removeHistoryItem(video.id)
                }
                aria-label="Xóa khỏi danh sách"
                title="Xóa khỏi danh sách"
                className="absolute right-1.5 top-1.5 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/75 text-white/85 transition-colors hover:bg-red-500/85 hover:text-white active:scale-95"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default function VaultLibraryPage() {
  return (
    <>
      <VaultHeader activeSection="library" />
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <LibraryContent />
      </Suspense>
    </>
  );
}
