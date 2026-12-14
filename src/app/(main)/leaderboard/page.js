'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Crown, Flame, Medal, Sparkles, Trophy, User } from 'lucide-react';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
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

export default function LeaderboardPage() {
  const [period, setPeriod] = useState('week');
  const [metric, setMetric] = useState('watchSeconds');
  const [data, setData] = useState(null);
  const [loadedKey, setLoadedKey] = useState('');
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

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* HEADER */}
      <section className="rounded-2xl cinema-panel p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-bold text-white">
              <Trophy className="size-7 text-amber-300" />
              Bảng Xếp Hạng
            </h1>
            <p className="text-xs sm:text-sm text-white/60">
              Top 1 Tuần sẽ tự động mở khóa danh hiệu độc quyền{' '}
              <TitleBadge titleId="weekly_king" size="xs" />
            </p>
          </div>

          <Link
            href="/account"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors self-start sm:self-auto"
          >
            <User className="size-3.5" />
            Hồ sơ &amp; Danh hiệu của tôi
          </Link>
        </div>

        {/* FILTERS */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex rounded-full bg-white/[0.06] p-1 border border-white/10">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  period === p.id
                    ? 'bg-white text-black shadow'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-full bg-white/[0.06] p-1 border border-white/10">
            {METRICS.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetric(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
        <section className="rounded-2xl border border-amber-300/35 bg-amber-400/[0.07] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 font-mono text-sm font-black text-amber-200">
              {myStanding.hidden ? '—' : myStanding.rank ? `#${myStanding.rank}` : '—'}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white truncate">
                  {myStanding.name} <span className="text-xs font-normal text-amber-200">(Bạn)</span>
                </span>
                {myStanding.equippedTitleId && <TitleBadge titleId={myStanding.equippedTitleId} size="xs" />}
              </div>
              {myStanding.hidden && (
                <p className="text-[11px] text-amber-200/80">Bạn đang bật chế độ ẩn khỏi BXH công khai.</p>
              )}
            </div>
          </div>
          <div className="text-right font-mono text-xs text-white/85">
            {metric === 'xp'
              ? `${myStanding.xp.toLocaleString('vi-VN')} XP • Lv.${myStanding.level}`
              : formatWatchDuration(myStanding.watchSeconds)}
          </div>
        </section>
      )}

      {/* LEADERBOARD BODY */}
      {loading ? (
        <div className="rounded-2xl cinema-panel p-8 text-center text-sm text-white/60">
          Đang tải bảng xếp hạng…
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl cinema-panel p-10 text-center space-y-2">
          <Flame className="size-8 text-amber-300 mx-auto opacity-80" />
          <p className="text-sm font-semibold text-white">Chưa có ai ghi danh trong bảng này!</p>
          <p className="text-xs text-white/55">Hãy xem phim ngay để trở thành người đầu tiên chiếm ngôi Top 1.</p>
        </div>
      ) : (
        <>
          {/* TOP 3 PODIUM */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {top3.map((entry, idx) => {
              const styles = [
                'border-amber-300/60 bg-gradient-to-b from-amber-400/[0.14] to-white/[0.03] shadow-[0_0_24px_rgba(250,204,21,0.12)]',
                'border-slate-300/40 bg-gradient-to-b from-slate-300/[0.10] to-white/[0.02]',
                'border-orange-400/40 bg-gradient-to-b from-orange-500/[0.10] to-white/[0.02]',
              ][idx];
              const medalColor = ['text-amber-300', 'text-slate-200', 'text-orange-300'][idx];
              return (
                <div
                  key={`${entry.rank}-${entry.name}`}
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col items-center text-center gap-2.5 ${styles} ${
                    entry.isMe ? 'ring-2 ring-amber-300/70' : ''
                  }`}
                >
                  <div className={`flex items-center gap-1 text-xs font-black uppercase tracking-widest ${medalColor}`}>
                    {idx === 0 ? <Crown className="size-4" /> : <Medal className="size-4" />}
                    Hạng #{entry.rank}
                  </div>

                  <div className="flex size-14 items-center justify-center rounded-full bg-black/60 border border-white/15 font-mono text-lg font-bold text-white uppercase">
                    {entry.name.charAt(0)}
                  </div>

                  <div className="space-y-1.5 min-w-0 w-full">
                    <p className="text-sm font-bold text-white truncate">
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

                  <div className="mt-auto pt-2 w-full border-t border-white/10 flex items-center justify-between text-xs font-mono">
                    <span className="text-white/55">Lv.{entry.level}</span>
                    <span className="font-bold text-white">
                      {metric === 'xp'
                        ? `${entry.xp.toLocaleString('vi-VN')} XP`
                        : formatWatchDuration(entry.watchSeconds)}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* RANK #4+ LIST */}
          {rest.length > 0 && (
            <section className="rounded-2xl cinema-panel divide-y divide-white/[0.07] overflow-hidden">
              {rest.map((entry) => (
                <div
                  key={`${entry.rank}-${entry.name}`}
                  className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${
                    entry.isMe ? 'bg-amber-400/[0.08]' : 'hover:bg-white/[0.025]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 shrink-0 text-center font-mono text-xs font-bold text-white/50">
                      #{entry.rank}
                    </span>
                    <UserAvatar
                      name={entry.name}
                      frameId={entry.equippedFrameId || null}
                      size="sm"
                      isAdmin={entry.isAdmin}
                    />
                    <div className="min-w-0 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white truncate">
                        {entry.name}
                        {entry.isMe && <span className="ml-1 text-xs text-amber-300">(Bạn)</span>}
                      </span>
                      {entry.equippedTitleId && <TitleBadge titleId={entry.equippedTitleId} size="xs" />}
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-mono text-xs">
                    <p className="font-bold text-white">
                      {metric === 'xp'
                        ? `${entry.xp.toLocaleString('vi-VN')} XP`
                        : formatWatchDuration(entry.watchSeconds)}
                    </p>
                    <p className="text-[10px] text-white/45">Lv.{entry.level}</p>
                  </div>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
