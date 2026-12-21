'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Clock,
  Crown,
  Film,
  Flame,
  Hourglass,
  Medal,
  Search,
  Sparkles,
  TrendingUp,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import UserDisplayName from '@/components/UserDisplayName';
import UserProfileModal from '@/components/UserProfileModal';
import { ThemeButton as GlassButton, useTheme } from '@/components/theme';
import { computeRankUpHint, formatWatchDuration } from '@/lib/gamification';

const PERIODS = [
  { id: 'week', label: 'Tuần này' },
  { id: 'month', label: 'Tháng này' },
  { id: 'all', label: 'Mọi thời đại' },
];
const VALID_PERIODS = new Set(PERIODS.map((p) => p.id));

const METRICS = [
  { id: 'watchSeconds', label: 'Top Cày Phim', icon: Clock },
  { id: 'xp', label: 'Top XP & Level', icon: Sparkles },
];
const VALID_METRICS = new Set(METRICS.map((m) => m.id));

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

export default function LeaderboardPage() {
  const { noelEventEnabled } = useTheme();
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
  const filteredEntries = useMemo(() => {
    if (!normalizedQuery) return [];
    return entries.filter((item) => normalizeSearchText(item.name).includes(normalizedQuery));
  }, [entries, normalizedQuery]);

  // Arrange Olympic podium order on desktop: #2 (left), #1 (center elevated), #3 (right)
  const podiumOrder =
    top3.length === 3
      ? [
          { entry: top3[1], place: 2 },
          { entry: top3[0], place: 1 },
          { entry: top3[2], place: 3 },
        ]
      : top3.map((entry, idx) => ({ entry, place: idx + 1 }));

  return (
    <div className="mx-auto w-full max-w-[1600px] py-2 md:py-4 pb-12 space-y-6">
      {/* HERO HEADER + FILTERS */}
      <section className="relative rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        >
          <div className="absolute -top-24 right-0 h-56 w-80 rounded-full bg-amber-400/12 blur-3xl" />
          <div className="absolute -bottom-24 left-0 h-48 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
        </div>

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-400 dark:text-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.2)]">
                <Trophy className="size-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--theme-text)]">
                Bảng Xếp Hạng
              </h1>
              {noelEventEnabled && (
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500 dark:text-emerald-300">
                  🎄 Đang x2 XP Noel
                </span>
              )}
              {countdownLabel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                  <Hourglass className="size-3 shrink-0" aria-hidden="true" />
                  {countdownLabel}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] flex flex-wrap items-center gap-1.5">
              <span>Top 1 Cày Phim hoặc Top 1 XP Tuần tự động mở khóa danh hiệu độc quyền</span>
              <TitleBadge titleId="weekly_king" size="xs" showTooltip />
            </p>
          </div>

          {/* FILTERS */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-[var(--theme-radius-control)] bg-[var(--theme-surface-elevated)]/65 p-1 border border-[var(--theme-border)]">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePeriodChange(p.id)}
                  className={`rounded-[var(--theme-radius-control)] px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
                    period === p.id
                      ? 'bg-[var(--theme-surface-hover)] text-[var(--theme-text)] border-[var(--theme-border-strong)] shadow-sm'
                      : 'border-transparent text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface-hover)]/50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-[var(--theme-radius-control)] bg-[var(--theme-surface-elevated)]/65 p-1 border border-[var(--theme-border)]">
              {METRICS.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleMetricChange(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-[var(--theme-radius-control)] px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
                      metric === m.id
                        ? 'bg-amber-400 text-black border-amber-300/60 shadow-[0_0_16px_rgba(250,204,21,0.24)]'
                        : 'border-transparent text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface-hover)]/50'
                    }`}
                  >
                    <Icon className="size-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* COMMUNITY PULSE + SEARCH BAR */}
      {!loading && entries.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-3 items-center">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[var(--theme-border)] cinema-panel px-3.5 py-2.5 flex items-center gap-2.5 min-w-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/12 text-cyan-500 dark:text-cyan-300">
                <Users className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)] truncate">
                  Ghi danh
                </p>
                <p className="font-mono text-sm font-extrabold text-[var(--theme-text)] tabular-nums truncate">
                  {communityStats.membersCount} người
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--theme-border)] cinema-panel px-3.5 py-2.5 flex items-center gap-2.5 min-w-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-500 dark:text-amber-300">
                <Clock className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)] truncate">
                  Tổng giờ cả rạp
                </p>
                <p className="font-mono text-sm font-extrabold text-[var(--theme-text)] tabular-nums truncate">
                  {formatWatchDuration(communityStats.totalWatchSeconds)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--theme-border)] cinema-panel px-3.5 py-2.5 flex items-center gap-2.5 min-w-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fuchsia-500/12 text-fuchsia-500 dark:text-fuchsia-300">
                <Film className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)] truncate">
                  Hoàn thành
                </p>
                <p className="font-mono text-sm font-extrabold text-[var(--theme-text)] tabular-nums truncate">
                  {communityStats.totalCompleted.toLocaleString('vi-VN')} {period === 'all' ? 'phim' : 'tập'}
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--theme-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm thành viên trên bảng…"
              aria-label="Tìm thành viên trên bảng xếp hạng"
              className="h-11 w-full rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/65 pl-9 pr-9 text-xs text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)] transition-[border-color,box-shadow] focus:border-[var(--theme-focus-ring)] focus:ring-2 focus:ring-[var(--theme-focus-ring)]/40 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex size-6 items-center justify-center rounded-full text-[var(--theme-text-muted)] outline-none hover:bg-[var(--theme-surface-hover)] hover:text-[var(--theme-text)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* MAIN 2-COLUMN BALANCED GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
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
              <div className="h-52 rounded-[var(--theme-radius-card)] cinema-panel animate-pulse" />
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-[var(--theme-radius-card)] cinema-panel p-12 text-center space-y-2.5">
              <Flame className="size-9 text-amber-400 mx-auto opacity-85" />
              <p className="text-base font-bold text-[var(--theme-text)]">Chưa có ai ghi danh trong bảng này!</p>
              <p className="text-xs text-[var(--theme-text-muted)]">
                Hãy xem phim ngay để trở thành người đầu tiên chiếm ngôi Top 1.
              </p>
            </div>
          ) : normalizedQuery ? (
            <section className="rounded-[var(--theme-radius-card)] cinema-panel">
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/35 rounded-t-[calc(var(--theme-radius-card)-1px)]">
                <span className="text-xs font-semibold text-[var(--theme-text)]">
                  Kết quả tìm kiếm cho “{searchQuery.trim()}” ({filteredEntries.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] underline underline-offset-4 cursor-pointer"
                >
                  Xem lại toàn bộ
                </button>
              </div>
              {filteredEntries.length === 0 ? (
                <div className="p-10 text-center text-xs text-[var(--theme-text-muted)]">
                  Không tìm thấy thành viên nào khớp với “{searchQuery.trim()}” trong bảng này.
                </div>
              ) : (
                <div className="divide-y divide-[var(--theme-border)]/70">
                  {filteredEntries.map((entry) => {
                    const pct = Math.max(6, Math.min(100, Math.round((getMetricRaw(entry, metric) / leaderScore) * 100)));
                    return (
                      <div
                        key={`search-${entry.rank}-${entry.name}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => setProfileTarget({ name: entry.name })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setProfileTarget({ name: entry.name });
                          }
                        }}
                        className={`flex items-center justify-between sm:grid sm:grid-cols-[44px_minmax(0,1fr)_84px_136px] gap-3 px-4 py-3.5 text-sm transition-colors cursor-pointer last:rounded-b-[calc(var(--theme-radius-card)-1px)] ${
                          entry.isMe ? 'bg-amber-400/[0.09]' : 'hover:bg-[var(--theme-surface-elevated)]/45'
                        }`}
                      >
                        <span className="w-8 sm:w-auto shrink-0 text-center font-mono text-xs font-black text-amber-500 dark:text-amber-300">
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
                              <span className="inline-flex items-center gap-1 font-semibold text-[var(--theme-text)] min-w-0 max-w-full">
                                <UserDisplayName
                                  name={entry.name}
                                  colorId={entry.equippedNameColorId || null}
                                  className="truncate"
                                />
                                {entry.isMe && <span className="shrink-0 text-xs text-amber-500 dark:text-amber-300">(Bạn)</span>}
                              </span>
                              {entry.equippedTitleId && (
                                <TitleBadge titleId={entry.equippedTitleId} size="xs" showTooltip />
                              )}
                            </div>
                            <div className="hidden sm:block h-1.5 w-full max-w-[480px] overflow-hidden rounded-full bg-[var(--theme-progress-track)]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-amber-400/85 to-pink-400/85"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="hidden sm:flex justify-center">
                          <span className="rounded bg-[var(--theme-surface-elevated)]/80 border border-[var(--theme-border)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--theme-text-muted)]">
                            Lv.{entry.level}
                          </span>
                        </div>
                        <div className="shrink-0 text-right font-mono">
                          <p className="text-xs sm:text-sm font-bold text-[var(--theme-text)] tabular-nums">
                            {formatMetricValue(entry, metric)}
                          </p>
                          <p className="sm:hidden text-[10px] text-[var(--theme-text-muted)]">Lv.{entry.level}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* TOP 3 OLYMPIC PODIUM */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:items-end">
                {podiumOrder.map(({ entry, place }) => {
                  const isFirst = place === 1;
                  const isSecond = place === 2;
                  const cardTheme = isFirst
                    ? 'border-amber-300/65 bg-gradient-to-b from-amber-400/[0.18] via-amber-500/[0.06] to-transparent shadow-[0_0_32px_rgba(250,204,21,0.16)] sm:min-h-[268px]'
                    : isSecond
                      ? 'border-slate-300/45 bg-gradient-to-b from-slate-200/[0.12] to-transparent sm:min-h-[240px]'
                      : 'border-orange-400/45 bg-gradient-to-b from-orange-500/[0.12] to-transparent sm:min-h-[232px]';
                  const medalColor = isFirst
                    ? 'text-amber-400 dark:text-amber-300'
                    : isSecond
                      ? 'text-slate-300 dark:text-slate-200'
                      : 'text-orange-400 dark:text-orange-300';
                  const medalBg = isFirst
                    ? 'bg-amber-400/20 border-amber-300/45'
                    : isSecond
                      ? 'bg-slate-300/15 border-slate-300/35'
                      : 'bg-orange-400/15 border-orange-400/35';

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
                      className={`relative rounded-[var(--theme-radius-card)] border p-5 flex flex-col items-center text-center gap-3 transition-transform duration-200 hover:-translate-y-1 cursor-pointer ${cardTheme} ${
                        entry.isMe ? 'ring-2 ring-amber-300/75' : ''
                      } ${isFirst ? 'order-first sm:order-none' : ''}`}
                    >
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-black uppercase tracking-widest ${medalColor} ${medalBg}`}
                      >
                        {isFirst ? <Crown className="size-3.5" /> : <Medal className="size-3.5" />}
                        Top #{entry.rank}
                      </div>

                      <div className="pt-1">
                        <UserAvatar
                          name={entry.name}
                          avatarUrl={entry.avatarUrl || null}
                          frameId={entry.equippedFrameId || null}
                          size={isFirst ? 'xl' : 'lg'}
                          isAdmin={entry.isAdmin}
                        />
                      </div>

                      <div className="space-y-1.5 min-w-0 w-full">
                        <p className={`flex items-center justify-center gap-1 font-bold text-[var(--theme-text)] min-w-0 ${isFirst ? 'text-base' : 'text-sm'}`}>
                          <UserDisplayName
                            name={entry.name}
                            colorId={entry.equippedNameColorId || null}
                            className="truncate"
                          />
                          {entry.isMe && <span className="shrink-0 text-[11px] text-amber-400 dark:text-amber-300">(Bạn)</span>}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {entry.equippedTitleId && (
                            <TitleBadge titleId={entry.equippedTitleId} size="xs" showTooltip />
                          )}
                          {entry.isWeeklyKing && entry.equippedTitleId !== 'weekly_king' && (
                            <TitleBadge titleId="weekly_king" size="xs" showTooltip />
                          )}
                        </div>
                      </div>

                      {/* PRIMARY METRIC FOCAL BLOCK */}
                      <div className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-container)]/70 px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)]">
                          {metric === 'xp' ? 'Điểm XP' : 'Thời lượng xem'}
                        </p>
                        <p
                          className={`mt-0.5 font-mono font-black tracking-tight tabular-nums ${
                            isFirst
                              ? 'text-xl sm:text-2xl text-amber-500 dark:text-amber-300'
                              : isSecond
                                ? 'text-lg sm:text-xl text-[var(--theme-text)]'
                                : 'text-base sm:text-lg text-[var(--theme-text)]'
                          }`}
                        >
                          {formatMetricValue(entry, metric)}
                        </p>
                      </div>

                      <div className="mt-auto pt-2.5 w-full border-t border-[var(--theme-border)] flex items-center justify-between text-xs font-mono">
                        <span className="rounded bg-[var(--theme-surface-elevated)] px-2 py-0.5 text-[11px] font-bold text-[var(--theme-text-muted)]">
                          Lv.{entry.level}
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--theme-text-muted)] tabular-nums">
                          {metric === 'xp'
                            ? formatWatchDuration(entry.watchSeconds || 0)
                            : `${(entry.xp || 0).toLocaleString('vi-VN')} XP`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </section>

              {/* RANK #4+ LIST */}
              {rest.length > 0 && (
                <section className="rounded-[var(--theme-radius-card)] cinema-panel">
                  <div className="hidden sm:grid sm:grid-cols-[44px_minmax(0,1fr)_84px_136px] items-center gap-3 px-4 py-2.5 rounded-t-[calc(var(--theme-radius-card)-1px)] border-b border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/35 text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)]">
                    <span className="text-center">Hạng</span>
                    <span>Thành viên</span>
                    <span className="text-center">Cấp độ</span>
                    <span className="text-right">{metric === 'xp' ? 'Kinh nghiệm' : 'Thời lượng xem'}</span>
                  </div>
                  <div className="divide-y divide-[var(--theme-border)]/70">
                    {rest.map((entry) => {
                      const pct = Math.max(6, Math.min(100, Math.round((getMetricRaw(entry, metric) / leaderScore) * 100)));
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
                          className={`flex items-center justify-between sm:grid sm:grid-cols-[44px_minmax(0,1fr)_84px_136px] gap-3 px-4 py-3.5 text-sm transition-colors cursor-pointer last:rounded-b-[calc(var(--theme-radius-card)-1px)] ${
                            entry.isMe ? 'bg-amber-400/[0.09]' : 'hover:bg-[var(--theme-surface-elevated)]/45'
                          }`}
                        >
                          <span className="w-8 sm:w-auto shrink-0 text-center font-mono text-xs font-black text-[var(--theme-text-muted)]">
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
                                <span className="inline-flex items-center gap-1 font-semibold text-[var(--theme-text)] min-w-0 max-w-full">
                                  <UserDisplayName
                                    name={entry.name}
                                    colorId={entry.equippedNameColorId || null}
                                    className="truncate"
                                  />
                                  {entry.isMe && <span className="shrink-0 text-xs text-amber-400 dark:text-amber-300">(Bạn)</span>}
                                </span>
                                {entry.equippedTitleId && (
                                  <TitleBadge titleId={entry.equippedTitleId} size="xs" showTooltip />
                                )}
                                {entry.isWeeklyKing && entry.equippedTitleId !== 'weekly_king' && (
                                  <TitleBadge titleId="weekly_king" size="xs" showTooltip />
                                )}
                              </div>
                              <div className="hidden sm:block h-1.5 w-full max-w-[480px] overflow-hidden rounded-full bg-[var(--theme-progress-track)]">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-amber-400/85 to-pink-400/85"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="hidden sm:flex justify-center">
                            <span className="rounded bg-[var(--theme-surface-elevated)]/80 border border-[var(--theme-border)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--theme-text-muted)]">
                              Lv.{entry.level}
                            </span>
                          </div>

                          <div className="shrink-0 text-right font-mono">
                            <p className="text-xs sm:text-sm font-bold text-[var(--theme-text)] tabular-nums">
                              {formatMetricValue(entry, metric)}
                            </p>
                            <p className="sm:hidden text-[10px] text-[var(--theme-text-muted)]">Lv.{entry.level}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* RIGHT STICKY SIDEBAR: MY STANDING + REWARD RULES */}
        <aside className="xl:sticky xl:top-[calc(var(--header-clearance)+20px)] space-y-5">
          {/* MY STANDING CARD */}
          {myStanding ? (
            <section className="rounded-[var(--theme-radius-card)] border border-amber-300/40 bg-gradient-to-b from-amber-400/[0.12] via-amber-400/[0.04] to-transparent cinema-panel p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400 dark:text-amber-300">
                  Thứ hạng của bạn
                </h2>
                <span className="rounded-lg bg-amber-400/20 border border-amber-300/35 px-2.5 py-0.5 font-mono text-xs font-black text-amber-300">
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
                  <p className="text-sm font-bold text-[var(--theme-text)] min-w-0">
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
                    {myStanding.isWeeklyKing && myStanding.equippedTitleId !== 'weekly_king' && (
                      <TitleBadge titleId="weekly_king" size="xs" showTooltip />
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--theme-text-muted)]">
                    Lv.{myStanding.level} • {myStanding.rankName || 'Thành viên'}
                  </p>
                </div>
              </div>

              {myStanding.hidden && (
                <p className="rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-200/90">
                  Bạn đang bật chế độ ẩn khỏi BXH công khai trong phần Cài đặt tài khoản.
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/55 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)]">
                    {metric === 'xp' ? 'Điểm XP' : 'Thời lượng'}
                  </p>
                  <p className="mt-1 font-mono text-sm font-extrabold text-amber-400 dark:text-amber-200">
                    {formatMetricValue(myStanding, metric)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/55 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)]">
                    {metric === 'xp' ? 'Thời lượng' : 'Điểm XP'}
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-[var(--theme-text)]">
                    {metric === 'xp'
                      ? formatWatchDuration(myStanding.watchSeconds || 0)
                      : `${(myStanding.xp || 0).toLocaleString('vi-VN')} XP`}
                  </p>
                </div>
              </div>

              {rankUpHint && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                    rankUpHint.isLeader
                      ? 'border-amber-300/35 bg-amber-400/10 text-amber-200 font-semibold'
                      : 'border-[var(--theme-border)] bg-[var(--theme-surface-elevated)]/45 text-[var(--theme-text-muted)]'
                  }`}
                >
                  {rankUpHint.isLeader ? (
                    <Crown className="size-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                  ) : (
                    <TrendingUp className="size-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                  )}
                  <span className="leading-snug">{rankUpHint.text}</span>
                </div>
              )}

              <GlassButton
                asChild
                size="sm"
                material="tinted"
                className="w-full justify-center bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)]"
                icon={<User className="size-3.5" />}
                iconPosition="start"
              >
                <Link href="/account?tab=cosmetics">Hồ sơ &amp; Khung của tôi</Link>
              </GlassButton>
            </section>
          ) : (
            <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 space-y-3.5">
              <h2 className="text-sm font-bold text-[var(--theme-text)]">Ghi danh Bảng Xếp Hạng</h2>
              <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                Đăng nhập để lưu tiến độ cày phim, tích lũy XP và cạnh tranh danh hiệu độc quyền hàng tuần.
              </p>
              <GlassButton
                asChild
                size="sm"
                material="tinted"
                className="w-full justify-center bg-[var(--theme-accent)] text-[var(--theme-on-accent)]"
                icon={<User className="size-3.5" />}
                iconPosition="start"
              >
                <Link href="/account?tab=cosmetics">Hồ sơ &amp; Khung của tôi</Link>
              </GlassButton>
            </section>
          )}

          {/* REWARDS & RULES CARD */}
          <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 space-y-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--theme-text)]">
              <Crown className="size-4 text-amber-400" aria-hidden="true" />
              Phần thưởng &amp; Thể lệ
            </h2>
            <ul className="space-y-2.5 text-xs text-[var(--theme-text-muted)] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>
                  Top 1 Cày Phim hoặc Top 1 XP mỗi tuần tự động nhận danh hiệu độc quyền{' '}
                  <span className="inline-flex align-middle">
                    <TitleBadge titleId="weekly_king" size="xs" showTooltip />
                  </span>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-cyan-400" />
                <span>Thời lượng xem và XP được cộng tự động khi bạn xem phim và hoàn thành tập mới.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-fuchsia-400" />
                <span>Bấm vào bất kỳ thành viên nào trên bảng để xem nhanh hồ sơ, khung và thành tựu của họ.</span>
              </li>
            </ul>
            {noelEventEnabled && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[11px] font-medium text-emerald-300">
                🎄 Sự kiện Noel đang diễn ra: Tất cả XP nhận được khi xem phim đều được nhân đôi!
              </div>
            )}
          </section>
        </aside>
      </div>

      <UserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </div>
  );
}
