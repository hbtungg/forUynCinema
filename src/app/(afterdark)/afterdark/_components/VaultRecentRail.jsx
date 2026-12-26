'use client';

import { useSyncExternalStore } from 'react';
import VaultRail from './VaultRail';
import {
  EMPTY_STORAGE_LIST,
  getHistory,
  subscribeVaultStorage,
} from '../_lib/storage';

const subscribeHistory = (cb) => subscribeVaultStorage(cb, 'history');

export default function VaultRecentRail() {
  const history = useSyncExternalStore(
    subscribeHistory,
    getHistory,
    () => EMPTY_STORAGE_LIST
  );

  if (history.length === 0) return null;

  return (
    <VaultRail
      title="Đã xem gần đây"
      subtitle="Lưu cục bộ trên trình duyệt của bạn"
      moreHref="/afterdark/library?tab=history"
      videos={history.slice(0, 12)}
    />
  );
}
