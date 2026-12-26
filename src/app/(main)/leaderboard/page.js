'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Clock,
  Hourglass,
  Search,
  Sparkles,
  TrendingUp,
  User,
} from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import UserDisplayName from '@/components/UserDisplayName';
import UserProfileModal from '@/components/UserProfileModal';
import { ThemeButton, ThemeInput, ThemeTabs, useTheme } from '@/components/theme';
import { computeRankUpHint, formatWatchDuration, getLeaderboardTitleId } from '@/lib/gamification';

const PERIODS = [
  { value: 'week', label: 'Tuần này' },
  { value: 'month', label: 'Tháng này' },
  { value: 'all', label: 'Mọi thời đại' },
];
const VALID_PERIODS = new Set(PERIODS.map((p) => p.value));

const METRICS = [
  { value: 'watchSeconds', label: 'Top Thời lượng xem', icon: <Clock className="size-3.5" aria-hidden="true" /> },
  { value: 'xp', label: 'Top Level & XP', icon: <Sparkles className="size-3.5" aria-hidden="true" /> },
];
const VALID_METRICS = new Set(METRICS.map((m) => m.value));

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

let cachedMinuteNow = 0;
function subscribeMinuteClock(callback) {
  if (typeof window === 'undefined') return () => {};
  cachedMinuteNow = Math.floor(Date.now() / 60000) * 60000;
  const id = window.setInterval(() => {
    cachedMinuteNow = Math.floor(Date.now() / 60000) * 60000;
    callback();
  }, 60000);
  return () => window.clearInterval(id);
}
function getMinuteClockSnapshot() {
  if (!cachedMinuteNow) cachedMinuteNow = Math.floor(Date.now() / 60000) * 60000;
  return cachedMinuteNow;
}

function readFiltersFromUrl() {
  if (typeof window === 'undefined') return { period: 'week', metric: 'watchSeconds' };
  const params = new URLSearchParams(window.location.search);
  const p = params.get('period');
  const m = params.get('metric');
  return {
    period: p && VALID_PERIODS.has(p) ? p : 'week',
    metric: m && VALID_METRICS.has(m) ? m : 'watchSeconds',
  };
}

function normalizeSearchText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getSeasonCountdownLabel(period, nowMs) {
  if (period === 'all' || !nowMs) return '';
  const vnNow = new Date(nowMs + VN_OFFSET_MS);
  const year = vnNow.getUTCFullYear();
  const month = vnNow.getUTCMonth();
  const date = vnNow.getUTCDate();

  let targetVnMs;
  if (period === 'week') {
    const dayOfWeek = vnNow.getUTCDay(); // 0=Sun..6=Sat
    const daysUntilNextMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    targetVnMs = Date.UTC(year, month, date + daysUntilNextMonday, 0, 0, 0);
  } else {
    targetVnMs = Date.UTC(year, month + 1, 1, 0, 0, 0);
  }

  const diffMs = Math.max(0, targetVnMs - vnNow.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  const suffix = period === 'week' ? 'chốt Top Tuần' : 'chốt Top Tháng';

  if (days > 0) return `Còn ${days} ngày ${hours}g ${suffix}`;
  if (hours > 0) return `Còn ${hours}g ${mins}p ${suffix}`;
  return `Còn ${Math.max(1, mins)} phút ${suffix}`;
}

function formatMetricValue(entry, metric) {
  if (!entry) return '0';
  return metric === 'xp'
    ? `${(entry.xp || 0).toLocaleString('vi-VN')} XP`
    : formatWatchDuration(entry.watchSeconds || 0);
}

function getMetricRaw(entry, metric) {
  if (!entry) return 0;
  return metric === 'xp' ? entry.xp || 0 : entry.watchSeconds || 0;
}

const PODIUM_META = {
  1: {
    label: 'Hạng 1',
    accentVar: 'var(--medal-gold)',
    borderVar: 'var(--medal-gold-border)',
    elevation: 'sm:min-h-[264px]',
  },
  2: {
    label: 'Hạng 2',
    accentVar: 'var(--medal-silver)',
    borderVar: 'var(--medal-silver-border)',
    elevation: 'sm:min-h-[242px]',
  },
  3: {
    label: 'Hạng 3',
    accentVar: 'var(--medal-bronze)',
    borderVar: 'var(--medal-bronze-border)',
    elevation: 'sm:min-h-[234px]',
  },
};

export default function LeaderboardPage() {
  const { noelEventEnabled, tetEventEnabled } = useTheme();
  const [period, setPeriod] = useState('week');
  const [metric, setMetric] = useState('watchSeconds');
  const [searchQuery, setSearchQuery] = useState('');
  const nowMs = useSyncExternalStore(subscribeMinuteClock, getMinuteClockSnapshot, () => 0);
  const [data, setData] = useState(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [profileTarget, setProfileTarget] = useState(null);
  const requestKey = `${period}:${metric}`;
  const loading = loadedKey !== requestKey;

  const updateUrlFilters = useCallback((nextPeriod, nextMetric) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (nextPeriod === 'week') url.searchParams.delete('period');
    else url.searchParams.set('period', nextPeriod);
    if (nextMetric === 'watchSeconds') url.searchParams.delete('metric');
    else url.searchParams.set('metric', nextMetric);
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const handlePeriodChange = useCallback(
    (nextPeriod) => {
      if (!VALID_PERIODS.has(nextPeriod)) return;
      setPeriod(nextPeriod);
      updateUrlFilters(nextPeriod, metric);
    },
    [metric, updateUrlFilters]
  );

  const handleMetricChange = useCallback(
    (nextMetric) => {
      if (!VALID_METRICS.has(nextMetric)) return;
      setMetric(nextMetric);
      updateUrlFilters(period, nextMetric);
    },
    [period, updateUrlFilters]
  );

  useEffect(() => {
    document.title = 'Bảng Xếp Hạng - Uynflix';
    const syncFromUrl = () => {
      const next = readFiltersFromUrl();
      setPeriod(next.period);
      setMetric(next.metric);
    };
    const rafId = window.requestAnimationFrame(syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/leaderboard?period=${period}&metric=${metric}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .catch((err) => console.error('Leaderboard fetch error:', err))
      .finally(() => {
        if (active) setLoadedKey(`${period}:${metric}`);
      });
    return () => {
      active = false;
    };
  }, [period, metric]);

  const entries = useMemo(() => data?.entries || [], [data]);
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const myStanding = data?.myStanding || null;
  const leaderScore = Math.max(1, getMetricRaw(entries[0], metric));
  const rankUpHint = computeRankUpHint({ myStanding, entries, metric });
  const countdownLabel = getSeasonCountdownLabel(period, nowMs);

  const communityStats = useMemo(() => {
    let totalWatchSeconds = 0;
    let totalCompleted = 0;
    for (const item of entries) {
      totalWatchSeconds += Number(item.watchSeconds) || 0;
      totalCompleted += Number(item.completedCount) || 0;
    }
    return {
      membersCount: entries.length,
      totalWatchSeconds,
      totalCompleted,
    };
  }, [entries]);

  const normalizedQuery = normalizeSearchText(searchQuery);
  const activeBoardTitleId = getLeaderboardTitleId(period, metric);
  const periodPhrase = period === 'week' ? 'tuần này' : period === 'month' ? 'tháng này' : 'mọi thời đại';
  const metricPhrase = metric === 'xp' ? 'XP & Level' : 'Thời lượng xem';
  const filteredEntries = useMemo(() => {
    if (!normalizedQuery) return [];
    return entries.filter((item) => normalizeSearchText(item.name).includes(normalizedQuery));
  }, [entries, normalizedQuery]);

  // Desktop podium order: #2 (left), #1 (center), #3 (right)
  const podiumOrder =
    top3.length === 3
      ? [
          { entry: top3[1], place: 2 },
          { entry: top3[0], place: 1 },
          { entry: top3[2], place: 3 },
        ]
      : top3.map((entry, idx) => ({ entry, place: idx + 1 }));

  const renderRankingRow = (entry, keyPrefix = '') => {
    const pct = Math.max(4, Math.min(100, Math.round((getMetricRaw(entry, metric) / leaderScore) * 100)));
    return (
      <div
        key={`${keyPrefix}${entry.rank}-${entry.name}`}
        role="button"
        tabIndex={0}
        onClick={() => setProfileTarget({ name: entry.name })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setProfileTarget({ name: entry.name });
          }
        }}
        className={`flex items-center justify-between sm:grid sm:grid-cols-[52px_minmax(0,1fr)_88px_144px] gap-3 px-4 sm:px-5 py-3.5 text-sm transition-colors cursor-pointer outline-none focus-visible:bg-white/[0.08] last:rounded-b-[calc(var(--theme-radius-card)-1px)] ${
          entry.isMe ? 'leaderboard-row-me' : 'hover:bg-white/[0.035]'
        }`}
      >
        <span className="w-9 sm:w-auto shrink-0 text-center text-xs font-semibold text-[var(--theme-text-muted)] tabular-nums">
          #{entry.rank}
        </span>

        <div className="flex items-center gap-3 min-w-0 flex-1">
          <UserAvatar
            name={entry.name}
            avatarUrl={entry.avatarUrl || null}
            frameId={entry.equippedFrameId || null}
            size="sm"
            isAdmin={entry.isAdmin}
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--theme-text)] min-w-0 max-w-full">
                <UserDisplayName
                  name={entry.name}
                  colorId={entry.equippedNameColorId || null}
                  className="truncate"
                />
                {entry.isMe && (
                  <span className="shrink-0 rounded-full border border-[var(--theme-border-strong)] bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-[var(--theme-text)]">
                    Bạn
                  </span>
                )}
              </span>
              {entry.equippedTitleId && (
                <TitleBadge titleId={entry.equippedTitleId} size="xs" showTooltip />
              )}
              {entry.activeBoardTitleId && entry.equippedTitleId !== entry.activeBoardTitleId && (
                <TitleBadge titleId={entry.activeBoardTitleId} size="xs" showTooltip />
              )}
            </div>
            <div className="hidden sm:block h-1 w-full max-w-[420px] overflow-hidden rounded-full bg-[var(--theme-progress-track)]/45">
              <div
                className="h-full rounded-full bg-[var(--theme-progress-fill)]/75 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="hidden sm:flex justify-center">
          <span className="text-xs font-medium text-[var(--theme-text-muted)] tabular-nums">
            Lv.{entry.level}
          </span>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-xs sm:text-sm font-semibold text-[var(--theme-text)] tabular-nums">
            {formatMetricValue(entry, metric)}
          </p>
          <p className="sm:hidden text-[11px] text-[var(--theme-text-muted)] tabular-nums">
            Lv.{entry.level}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full py-2 md:py-4 pb-12 space-y-6">
      {/* HEADER & SEGMENTED CONTROLS */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--theme-text)]">
                Bảng Xếp Hạng
              </h1>
              {countdownLabel && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-border)] bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-[var(--theme-text-muted)] tabular-nums">
                  <Hourglass className="size-3 shrink-0 opacity-75" aria-hidden="true" />
                  {countdownLabel}
                </span>
              )}
              {noelEventEnabled && (
                <span className="inline-flex items-center rounded-full border border-[var(--theme-border-strong)] bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-[var(--theme-text)]">
                  Sự kiện Noel · x2 XP
                </span>
              )}
              {tetEventEnabled && (
                <span className="inline-flex items-center rounded-full border border-amber-400/35 bg-red-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-200">
                  🏮 Sự kiện Tết 2027 · x2 XP
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] flex flex-wrap items-center gap-1.5">
              <span>Top 1 {metricPhrase} {periodPhrase} tự động mở khóa danh hiệu</span>
              <TitleBadge titleId={activeBoardTitleId} size="xs" showTooltip />
            </p>
          </div>

          {/* METRIC & PERIOD SEGMENTED CONTROLS */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:overflow-visible">
              <ThemeTabs
                aria-label="Chọn tiêu chí xếp hạng"
                options={METRICS}
                value={metric}
                onValueChange={handleMetricChange}
                size="sm"
              />
            </div>
            <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:overflow-visible">
              <ThemeTabs
                aria-label="Chọn khoảng thời gian"
                options={PERIODS}
                value={period}
                onValueChange={handlePeriodChange}
                size="sm"
              />
            </div>
          </div>
        </div>

        {/* UNIFIED COMMUNITY STATS STRIP + SEARCH */}
        {!loading && entries.length > 0 && (
          <div className="pt-4 border-t border-[var(--theme-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="grid grid-cols-3 divide-x divide-[var(--theme-border)] flex-1 max-w-xl">
              <div className="pr-3 sm:pr-5 min-w-0">
                <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">
                  Ghi danh
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-semibold text-[var(--theme-text)] tabular-nums truncate">
                  {communityStats.membersCount.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="px-3 sm:px-5 min-w-0">
                <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">
                  Tổng giờ xem
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-semibold text-[var(--theme-text)] tabular-nums truncate">
                  {formatWatchDuration(communityStats.totalWatchSeconds)}
                </p>
              </div>
              <div className="pl-3 sm:pl-5 min-w-0">
                <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">
                  Hoàn thành
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-semibold text-[var(--theme-text)] tabular-nums truncate">
                  {communityStats.totalCompleted.toLocaleString('vi-VN')} {period === 'all' ? 'phim' : 'tập'}
                </p>
              </div>
            </div>

            <div className="w-full lg:w-[290px] shrink-0">
              <ThemeInput
                size="md"
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder="Tìm thành viên trên bảng…"
                aria-label="Tìm thành viên trên bảng xếp hạng"
                start={<Search className="size-4" aria-hidden="true" />}
              />
            </div>
          </div>
        )}
      </section>

      {/* MAIN 2-COLUMN BALANCED GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        {/* LEFT COLUMN: PODIUM + RANKING LIST */}
        <div className="min-w-0 space-y-6">
          {loading ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:items-end">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`${i === 1 ? 'h-64' : 'h-56'} rounded-[var(--theme-radius-card)] cinema-panel animate-pulse`}
                  />
                ))}
              </div>
              <div className="h-56 rounded-[var(--theme-radius-card)] cinema-panel animate-pulse" />
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-[var(--theme-radius-card)] cinema-panel p-12 text-center space-y-2">
              <p className="text-base font-semibold text-[var(--theme-text)]">
                Chưa có thành viên nào ghi danh trong bảng này
              </p>
              <p className="text-xs text-[var(--theme-text-muted)]">
                Bắt đầu xem phim để trở thành người đầu tiên xuất hiện trên bảng xếp hạng.
              </p>
            </div>
          ) : normalizedQuery ? (
            <section className="rounded-[var(--theme-radius-card)] cinema-panel overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-[var(--theme-border)]">
                <span className="text-xs font-medium text-[var(--theme-text)] tabular-nums">
                  Kết quả cho &ldquo;{searchQuery.trim()}&rdquo; ({filteredEntries.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] underline underline-offset-4 cursor-pointer"
                >
                  Xem toàn bộ
                </button>
              </div>
              {filteredEntries.length === 0 ? (
                <div className="p-10 text-center text-xs text-[var(--theme-text-muted)]">
                  Không tìm thấy thành viên nào khớp với &ldquo;{searchQuery.trim()}&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-[var(--theme-border)]">
                  {filteredEntries.map((entry) => renderRankingRow(entry, 'search-'))}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* TOP 1-2-3 EDITORIAL PODIUM */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:items-end">
                {podiumOrder.map(({ entry, place }) => {
                  const isFirst = place === 1;
                  const meta = PODIUM_META[place] || PODIUM_META[3];

                  return (
                    <div
                      key={`${entry.rank}-${entry.name}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => setProfileTarget({ name: entry.name })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setProfileTarget({ name: entry.name });
                        }
                      }}
                      style={{ borderColor: meta.borderVar }}
                      className={`relative rounded-[var(--theme-radius-card)] cinema-panel border p-5 flex flex-col items-center text-center gap-3.5 transition-colors duration-200 hover:bg-white/[0.04] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${meta.elevation} ${
                        isFirst ? 'order-first sm:order-none' : ''
                      }`}
                    >
                      {/* Top hairline metallic accent */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-80"
                        style={{
                          background: `linear-gradient(90deg, transparent, ${meta.accentVar}, transparent)`,
                        }}
                      />

                      <div className="flex items-center justify-between w-full text-xs">
                        <span
                          className="font-semibold tabular-nums"
                          style={{ color: meta.accentVar }}
                        >
                          #{entry.rank}
                        </span>
                        <span className="text-[11px] font-medium text-[var(--theme-text-muted)] tabular-nums">
                          Lv.{entry.level}
                        </span>
                      </div>

                      <div
                        className="rounded-full p-[2px]"
                        style={{
                          boxShadow: `0 0 0 1px ${meta.borderVar}`,
                        }}
                      >
                        <UserAvatar
                          name={entry.name}
                          avatarUrl={entry.avatarUrl || null}
                          frameId={entry.equippedFrameId || null}
                          size={isFirst ? 'xl' : 'lg'}
                          isAdmin={entry.isAdmin}
                        />
                      </div>

                      <div className="space-y-1 min-w-0 w-full">
                        <p className={`flex items-center justify-center gap-1.5 font-semibold text-[var(--theme-text)] min-w-0 ${isFirst ? 'text-base' : 'text-sm'}`}>
                          <UserDisplayName
                            name={entry.name}
                            colorId={entry.equippedNameColorId || null}
                            className="truncate"
                          />
                          {entry.isMe && (
                            <span className="shrink-0 rounded-full border border-[var(--theme-border-strong)] bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[var(--theme-text)]">
                              Bạn
                            </span>
                          )}
                        </p>
                        {(entry.equippedTitleId || (entry.activeBoardTitleId && entry.equippedTitleId !== entry.activeBoardTitleId)) && (
                          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                            {entry.equippedTitleId && (
                              <TitleBadge titleId={entry.equippedTitleId} size="xs" showTooltip />
                            )}
                            {entry.activeBoardTitleId && entry.equippedTitleId !== entry.activeBoardTitleId && (
                              <TitleBadge titleId={entry.activeBoardTitleId} size="xs" showTooltip />
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-auto pt-3 w-full border-t border-[var(--theme-border)] space-y-0.5">
                        <p
                          className={`font-semibold tracking-tight tabular-nums ${
                            isFirst ? 'text-xl sm:text-2xl' : 'text-lg'
                          }`}
                          style={isFirst ? { color: meta.accentVar } : undefined}
                        >
                          {formatMetricValue(entry, metric)}
                        </p>
                        <p className="text-[11px] text-[var(--theme-text-muted)] tabular-nums">
                          {metric === 'xp'
                            ? formatWatchDuration(entry.watchSeconds || 0)
                            : `${(entry.xp || 0).toLocaleString('vi-VN')} XP`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </section>

              {/* RANK #4+ FLAT HAIRLINE TABLE */}
              {rest.length > 0 && (
                <section className="rounded-[var(--theme-radius-card)] cinema-panel overflow-hidden">
                  <div className="hidden sm:grid sm:grid-cols-[52px_minmax(0,1fr)_88px_144px] items-center gap-3 px-4 sm:px-5 py-2.5 border-b border-[var(--theme-border)] text-xs font-medium text-[var(--theme-text-muted)]">
                    <span className="text-center">Hạng</span>
                    <span>Thành viên</span>
                    <span className="text-center">Cấp độ</span>
                    <span className="text-right">{metric === 'xp' ? 'Kinh nghiệm' : 'Thời lượng xem'}</span>
                  </div>
                  <div className="divide-y divide-[var(--theme-border)]">
                    {rest.map((entry) => renderRankingRow(entry))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* RIGHT STICKY SIDEBAR: MY STANDING + RULES */}
        <aside className="xl:sticky xl:top-[calc(var(--header-clearance)+20px)] space-y-5">
          {myStanding ? (
            <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--theme-text)]">
                  Thứ hạng của bạn
                </h2>
                <span className="rounded-full border border-[var(--theme-border-strong)] bg-white/[0.06] px-2.5 py-0.5 text-xs font-semibold text-[var(--theme-text)] tabular-nums">
                  {myStanding.hidden ? 'Đang ẩn' : myStanding.rank ? `#${myStanding.rank}` : 'Chưa xếp hạng'}
                </span>
              </div>

              <div className="flex items-center gap-3.5 min-w-0">
                <UserAvatar
                  name={myStanding.name}
                  avatarUrl={myStanding.avatarUrl || null}
                  frameId={myStanding.equippedFrameId || null}
                  size="lg"
                  isAdmin={myStanding.isAdmin}
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-[var(--theme-text)] min-w-0">
                    <UserDisplayName
                      name={myStanding.name}
                      colorId={myStanding.equippedNameColorId || null}
                      className="truncate"
                    />
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {myStanding.equippedTitleId && (
                      <TitleBadge titleId={myStanding.equippedTitleId} size="xs" showTooltip />
                    )}
                    {myStanding.activeBoardTitleId && myStanding.equippedTitleId !== myStanding.activeBoardTitleId && (
                      <TitleBadge titleId={myStanding.activeBoardTitleId} size="xs" showTooltip />
                    )}
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                    Lv.{myStanding.level} · {myStanding.rankName || 'Thành viên'}
                  </p>
                </div>
              </div>

              {myStanding.hidden && (
                <p className="rounded-xl border border-[var(--theme-border)] bg-white/[0.03] px-3 py-2 text-xs text-[var(--theme-text-muted)]">
                  Bạn đang bật chế độ ẩn khỏi BXH công khai trong Cài đặt tài khoản.
                </p>
              )}

              <div className="grid grid-cols-2 divide-x divide-[var(--theme-border)] border-y border-[var(--theme-border)] py-3">
                <div className="pr-3">
                  <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">
                    {metric === 'xp' ? 'Điểm XP' : 'Thời lượng'}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--theme-text)] tabular-nums">
                    {formatMetricValue(myStanding, metric)}
                  </p>
                </div>
                <div className="pl-3">
                  <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">
                    {metric === 'xp' ? 'Thời lượng' : 'Điểm XP'}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--theme-text)] tabular-nums">
                    {metric === 'xp'
                      ? formatWatchDuration(myStanding.watchSeconds || 0)
                      : `${(myStanding.xp || 0).toLocaleString('vi-VN')} XP`}
                  </p>
                </div>
              </div>

              {rankUpHint && (
                <div className="flex items-start gap-2 text-xs text-[var(--theme-text-muted)]">
                  <TrendingUp className="size-3.5 mt-0.5 shrink-0 opacity-75" aria-hidden="true" />
                  <span className="leading-snug tabular-nums">{rankUpHint.text}</span>
                </div>
              )}

              <ThemeButton
                asChild
                size="sm"
                material="clear"
                className="w-full justify-center"
                icon={<User className="size-3.5" />}
                iconPosition="start"
              >
                <Link href="/account?tab=cosmetics">Hồ sơ &amp; Trang bị</Link>
              </ThemeButton>
            </section>
          ) : (
            <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 space-y-3.5">
              <h2 className="text-sm font-semibold text-[var(--theme-text)]">Ghi danh Bảng Xếp Hạng</h2>
              <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                Đăng nhập để lưu tiến độ xem phim, tích lũy XP và cạnh tranh danh hiệu hàng tuần.
              </p>
              <ThemeButton
                asChild
                size="sm"
                material="tinted"
                className="w-full justify-center bg-[var(--theme-accent)] text-[var(--theme-on-accent)]"
                icon={<User className="size-3.5" />}
                iconPosition="start"
              >
                <Link href="/account?tab=cosmetics">Đăng nhập để tham gia</Link>
              </ThemeButton>
            </section>
          )}

          {/* REWARDS & RULES CARD */}
          <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--theme-text)]">
                Danh hiệu Bảng Xếp Hạng
              </h2>
              <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                Giữ vị trí Top 1 ở từng bảng để tự động mở khóa danh hiệu độc quyền tương ứng.
              </p>
            </div>

            <div className="divide-y divide-[var(--theme-border)] border-y border-[var(--theme-border)] text-xs">
              <div className="py-2.5 space-y-1.5">
                <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">Tuần này</p>
                <div className="flex flex-wrap gap-1.5">
                  <TitleBadge titleId="weekly_king" size="xs" showTooltip />
                  <TitleBadge titleId="weekly_xp_king" size="xs" showTooltip />
                </div>
              </div>
              <div className="py-2.5 space-y-1.5">
                <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">Tháng này</p>
                <div className="flex flex-wrap gap-1.5">
                  <TitleBadge titleId="monthly_watch_king" size="xs" showTooltip />
                  <TitleBadge titleId="monthly_xp_king" size="xs" showTooltip />
                </div>
              </div>
              <div className="py-2.5 space-y-1.5">
                <p className="text-[11px] font-medium text-[var(--theme-text-muted)]">Mọi thời đại</p>
                <div className="flex flex-wrap gap-1.5">
                  <TitleBadge titleId="alltime_watch_king" size="xs" showTooltip />
                  <TitleBadge titleId="alltime_xp_king" size="xs" showTooltip />
                </div>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-[var(--theme-text-muted)] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--theme-text-muted)]/60" />
                <span>Thời lượng xem và XP được cập nhật tự động khi bạn xem phim và hoàn thành tập mới.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--theme-text-muted)]/60" />
                <span>Chọn bất kỳ thành viên nào trên bảng để xem nhanh hồ sơ và thành tựu của họ.</span>
              </li>
            </ul>
            {(noelEventEnabled || tetEventEnabled) && (
              <div className="pt-2.5 border-t border-[var(--theme-border)] text-xs text-[var(--theme-text)]/85">
                {tetEventEnabled && noelEventEnabled
                  ? 'Sự kiện Giáng Sinh & Tết 2027 đang diễn ra: toàn bộ XP nhận được khi xem phim đều được nhân đôi.'
                  : tetEventEnabled
                    ? 'Sự kiện Tết Đinh Mùi 2027 đang diễn ra: toàn bộ XP nhận được khi xem phim đều được nhân đôi.'
                    : 'Sự kiện Noel đang diễn ra: toàn bộ XP nhận được khi xem phim đều được nhân đôi.'}
              </div>
            )}
          </section>
        </aside>
      </div>

      <UserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </div>
  );
}
