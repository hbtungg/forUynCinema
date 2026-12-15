'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Crown, Flame, Medal, Sparkles, Trophy, User } from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import UserProfileModal from '@/components/UserProfileModal';
import { ThemeButton as GlassButton, useTheme } from '@/components/theme';
import { formatWatchDuration } from '@/lib/gamification';

const PERIODS = [
  { id: 'week', label: 'Tuần này' },
  { id: 'month', label: 'Tháng này' },
  { id: 'all', label: 'Mọi thời đại' },
];

const METRICS = [
  { id: 'watchSeconds', label: 'Top Cày Phim', icon: Clock },
  { id: 'xp', label: 'Top XP & Level', icon: Sparkles },
];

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
  const [data, setData] = useState(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [profileTarget, setProfileTarget] = useState(null);
  const requestKey = `${period}:${metric}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    document.title = 'Bảng Xếp Hạng - Uynflix';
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

  const entries = data?.entries || [];
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const myStanding = data?.myStanding || null;
  const leaderScore = Math.max(1, getMetricRaw(entries[0], metric));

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
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* HERO HEADER */}
      <section className="relative overflow-hidden rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-7 space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-56 w-80 rounded-full bg-amber-400/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-48 w-72 rounded-full bg-fuchsia-500/10 blur-3xl"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.2)]">
                <Trophy className="size-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Bảng Xếp Hạng
              </h1>
              {noelEventEnabled && (
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                  🎄 Đang x2 XP Noel
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/65 flex flex-wrap items-center gap-1.5">
              <span>Top 1 Tuần tự động mở khóa danh hiệu độc quyền</span>
              <TitleBadge titleId="weekly_king" size="xs" />
            </p>
          </div>

          <GlassButton
            asChild
            size="sm"
            material="tinted"
            className="bg-white/10 text-white self-start sm:self-auto"
            icon={<User className="size-3.5" />}
            iconPosition="start"
          >
            <Link href="/account">Hồ sơ &amp; Khung của tôi</Link>
          </GlassButton>
        </div>

        {/* FILTERS */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex rounded-[var(--theme-radius-control)] bg-white/[0.06] p-1 border border-white/10">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-[var(--theme-radius-control)] px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  period === p.id
                    ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)] shadow'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-[var(--theme-radius-control)] bg-white/[0.06] p-1 border border-white/10">
            {METRICS.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetric(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--theme-radius-control)] px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    metric === m.id
                      ? 'bg-amber-400 text-black shadow'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <Icon className="size-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* MY STANDING BANNER */}
      {myStanding && (
        <section className="rounded-[var(--theme-radius-card)] border border-amber-300/40 bg-gradient-to-r from-amber-400/[0.12] via-amber-400/[0.05] to-transparent px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/35 font-mono text-sm font-black text-amber-200">
              {myStanding.hidden ? '—' : myStanding.rank ? `#${myStanding.rank}` : '—'}
            </span>
            <UserAvatar
              name={myStanding.name}
              avatarUrl={myStanding.avatarUrl || null}
              frameId={myStanding.equippedFrameId || null}
              size="md"
              isAdmin={myStanding.isAdmin}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white truncate">
                  {myStanding.name} <span className="text-xs font-normal text-amber-200">(Bạn)</span>
                </span>
                {myStanding.equippedTitleId && <TitleBadge titleId={myStanding.equippedTitleId} size="xs" />}
              </div>
              {myStanding.hidden ? (
                <p className="text-[11px] text-amber-200/80">Bạn đang bật chế độ ẩn khỏi BXH công khai.</p>
              ) : (
                <p className="text-[11px] text-white/55">
                  Lv.{myStanding.level} • {myStanding.rankName || 'Thành viên'}
                </p>
              )}
            </div>
          </div>
          <div className="text-right font-mono">
            <p className="text-sm font-bold text-amber-200">{formatMetricValue(myStanding, metric)}</p>
            <p className="text-[10px] text-white/50">
              {metric === 'xp'
                ? formatWatchDuration(myStanding.watchSeconds || 0)
                : `${(myStanding.xp || 0).toLocaleString('vi-VN')} XP`}
            </p>
          </div>
        </section>
      )}

      {/* LEADERBOARD BODY */}
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-56 rounded-[var(--theme-radius-card)] cinema-panel animate-pulse" />
            ))}
          </div>
          <div className="h-44 rounded-[var(--theme-radius-card)] cinema-panel animate-pulse" />
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-[var(--theme-radius-card)] cinema-panel p-12 text-center space-y-2.5">
          <Flame className="size-9 text-amber-300 mx-auto opacity-85" />
          <p className="text-base font-bold text-white">Chưa có ai ghi danh trong bảng này!</p>
          <p className="text-xs text-white/55">Hãy xem phim ngay để trở thành người đầu tiên chiếm ngôi Top 1.</p>
        </div>
      ) : (
        <>
          {/* TOP 3 OLYMPIC PODIUM */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:items-end pt-2">
            {podiumOrder.map(({ entry, place }) => {
              const isFirst = place === 1;
              const isSecond = place === 2;
              const cardTheme = isFirst
                ? 'border-amber-300/65 bg-gradient-to-b from-amber-400/[0.18] via-amber-500/[0.06] to-white/[0.02] shadow-[0_0_32px_rgba(250,204,21,0.16)] sm:min-h-[280px]'
                : isSecond
                  ? 'border-slate-300/45 bg-gradient-to-b from-slate-200/[0.12] to-white/[0.02] sm:min-h-[246px]'
                  : 'border-orange-400/45 bg-gradient-to-b from-orange-500/[0.12] to-white/[0.02] sm:min-h-[236px]';
              const medalColor = isFirst ? 'text-amber-300' : isSecond ? 'text-slate-200' : 'text-orange-300';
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
                    <p className={`font-bold text-white truncate ${isFirst ? 'text-base' : 'text-sm'}`}>
                      {entry.name}
                      {entry.isMe && <span className="ml-1 text-[11px] text-amber-300">(Bạn)</span>}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      {entry.equippedTitleId && <TitleBadge titleId={entry.equippedTitleId} size="xs" />}
                      {entry.isWeeklyKing && entry.equippedTitleId !== 'weekly_king' && (
                        <TitleBadge titleId="weekly_king" size="xs" />
                      )}
                    </div>
                  </div>

                  <div className="mt-auto pt-3 w-full border-t border-white/10 flex items-center justify-between text-xs font-mono">
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white/80">
                      Lv.{entry.level}
                    </span>
                    <span className={`font-extrabold ${isFirst ? 'text-amber-300 text-sm' : 'text-white'}`}>
                      {formatMetricValue(entry, metric)}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* RANK #4+ LIST */}
          {rest.length > 0 && (
            <section className="rounded-[var(--theme-radius-card)] cinema-panel divide-y divide-white/[0.07] overflow-hidden">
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
                    className={`flex items-center justify-between gap-3 px-4 py-3.5 text-sm transition-colors cursor-pointer ${
                      entry.isMe ? 'bg-amber-400/[0.09]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-8 shrink-0 text-center font-mono text-xs font-black text-white/55">
                        #{entry.rank}
                      </span>
                      <UserAvatar
                        name={entry.name}
                        avatarUrl={entry.avatarUrl || null}
                        frameId={entry.equippedFrameId || null}
                        size="sm"
                        isAdmin={entry.isAdmin}
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white truncate">
                            {entry.name}
                            {entry.isMe && <span className="ml-1 text-xs text-amber-300">(Bạn)</span>}
                          </span>
                          {entry.equippedTitleId && <TitleBadge titleId={entry.equippedTitleId} size="xs" />}
                        </div>
                        <div className="hidden sm:block h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-400/80 to-pink-400/80"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono text-xs">
                      <p className="font-bold text-white">{formatMetricValue(entry, metric)}</p>
                      <p className="text-[10px] text-white/45">Lv.{entry.level}</p>
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}

      <UserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </div>
  );
}
