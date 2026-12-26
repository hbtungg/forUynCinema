'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { DEFAULT_THEME, THEME_LIST } from '@/lib/theme';
import { useTheme } from '@/components/theme/ThemeProvider';
import { combineAbortSignals } from '@/lib/abortSignal';
import { formatEpisodeLabel } from '@/lib/formatEpisode';

export default function AdminDashboard() {
  const { setDefaultTheme, setNoelEventEnabled, setTetEventEnabled } = useTheme();
  const [users, setUsers] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [totalViews, setTotalViews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [siteTheme, setSiteTheme] = useState(DEFAULT_THEME);
  const [noelEnabled, setNoelEnabled] = useState(true);
  const [tetEnabled, setTetEnabled] = useState(false);
  const [siteThemeMeta, setSiteThemeMeta] = useState({ updatedAt: null, updatedBy: null });
  const [savingTheme, setSavingTheme] = useState(false);
  const [themeFeedback, setThemeFeedback] = useState(null);
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [clearAllOld, setClearAllOld] = useState(true);
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [broadcastFeedback, setBroadcastFeedback] = useState(null);
  const [notifStats, setNotifStats] = useState({ totalCount: 0, broadcastCount: 0, latestBroadcast: null });

  const fetchDashboardData = useCallback(async (signal, { includeSettings = false } = {}) => {
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), 8000);
    const { signal: combinedSignal, cleanup: cleanupSignal } = combineAbortSignals(
      signal,
      timeoutController.signal
    );
    try {
      const [usersRes, historyRes, settingsRes, notifRes] = await Promise.all([
        fetch('/api/admin/users', { signal: combinedSignal }),
        fetch('/api/admin/history?limit=100', { signal: combinedSignal }),
        includeSettings
          ? fetch('/api/admin/settings', { signal: combinedSignal, cache: 'no-store' })
          : Promise.resolve(null),
        includeSettings
          ? fetch('/api/admin/notifications', { signal: combinedSignal, cache: 'no-store' })
          : Promise.resolve(null),
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(Array.isArray(usersData) ? usersData : []);
      }

      if (historyRes.ok) {
        const historyData = await historyRes.json();
        if (historyData.success) {
          setHistoryList(Array.isArray(historyData.data) ? historyData.data : []);
          setTotalViews(typeof historyData.total === 'number' ? historyData.total : (historyData.data?.length || 0));
        }
      }

      if (settingsRes?.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData?.success && settingsData?.data) {
          if (settingsData.data.defaultTheme) {
            setSiteTheme(settingsData.data.defaultTheme);
          }
          if (typeof settingsData.data.noelEventEnabled === 'boolean') {
            setNoelEnabled(settingsData.data.noelEventEnabled);
          }
          if (typeof settingsData.data.tetEventEnabled === 'boolean') {
            setTetEnabled(settingsData.data.tetEventEnabled);
          }
          setSiteThemeMeta({
            updatedAt: settingsData.data.updatedAt || null,
            updatedBy: settingsData.data.updatedBy || null,
          });
        }
      }

      if (notifRes?.ok) {
        const notifData = await notifRes.json();
        if (notifData?.success && notifData?.data) {
          setNotifStats(notifData.data);
        }
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.error("Lỗi khi tải dữ liệu tổng quan:", error);
      }
    } finally {
      clearTimeout(timeoutId);
      cleanupSignal();
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timerId = null;
    const lifecycleController = new AbortController();

    let isInitial = true;
    const loop = async () => {
      if (cancelled) return;
      if (isInitial || document.visibilityState === 'visible') {
        const includeSettings = isInitial;
        isInitial = false;
        await fetchDashboardData(lifecycleController.signal, { includeSettings });
      }
      if (!cancelled) {
        timerId = setTimeout(loop, 60000);
      }
    };

    timerId = setTimeout(loop, 0);
    return () => {
      cancelled = true;
      lifecycleController.abort();
      if (timerId) clearTimeout(timerId);
    };
  }, [fetchDashboardData]);

  const handleSelectDefaultTheme = async (nextTheme) => {
    if (savingTheme || nextTheme === siteTheme) return;
    setSavingTheme(true);
    setThemeFeedback(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultTheme: nextTheme }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.error || 'Không thể lưu giao diện mặc định');
      }
      setSiteTheme(payload.data.defaultTheme);
      setSiteThemeMeta({
        updatedAt: payload.data.updatedAt || null,
        updatedBy: payload.data.updatedBy || null,
      });
      setDefaultTheme(payload.data.defaultTheme);
      setThemeFeedback({ type: 'success', message: 'Đã lưu giao diện mặc định cho toàn hệ thống.' });
    } catch (error) {
      setThemeFeedback({
        type: 'error',
        message: error?.message || 'Lỗi khi lưu cấu hình giao diện.',
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const handleToggleNoelEvent = async () => {
    if (savingTheme) return;
    const nextEnabled = !noelEnabled;
    setSavingTheme(true);
    setThemeFeedback(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ noelEventEnabled: nextEnabled }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.error || 'Không thể cập nhật sự kiện Noel');
      }
      setNoelEnabled(Boolean(payload.data.noelEventEnabled));
      setNoelEventEnabled(Boolean(payload.data.noelEventEnabled));
      setSiteThemeMeta({
        updatedAt: payload.data.updatedAt || null,
        updatedBy: payload.data.updatedBy || null,
      });
      setThemeFeedback({
        type: 'success',
        message: nextEnabled
          ? '🎄 Đã bật Sự kiện Giáng Sinh (Tuyết rơi, x2 XP, Hộp quà & Cảm xúc Noel)!'
          : 'Đã tạm tắt Sự kiện Giáng Sinh.',
      });
    } catch (error) {
      setThemeFeedback({
        type: 'error',
        message: error?.message || 'Lỗi khi cập nhật sự kiện Noel.',
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const handleToggleTetEvent = async () => {
    if (savingTheme) return;
    const nextEnabled = !tetEnabled;
    setSavingTheme(true);
    setThemeFeedback(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tetEventEnabled: nextEnabled }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.error || 'Không thể cập nhật sự kiện Tết 2027');
      }
      setTetEnabled(Boolean(payload.data.tetEventEnabled));
      setTetEventEnabled(Boolean(payload.data.tetEventEnabled));
      setSiteThemeMeta({
        updatedAt: payload.data.updatedAt || null,
        updatedBy: payload.data.updatedBy || null,
      });
      setThemeFeedback({
        type: 'success',
        message: nextEnabled
          ? '🏮 Đã bật Sự kiện Tết Đinh Mùi 2027 (Hoa mai/đào rơi, x2 XP, Bao Lì Xì & Cảm xúc Tết)!'
          : 'Đã tạm tắt Sự kiện Tết 2027.',
      });
    } catch (error) {
      setThemeFeedback({
        type: 'error',
        message: error?.message || 'Lỗi khi cập nhật sự kiện Tết 2027.',
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    const trimmed = broadcastMessage.trim();
    if (!trimmed || sendingBroadcast) return;
    setSendingBroadcast(true);
    setBroadcastFeedback(null);
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          clearScope: clearAllOld ? 'all' : 'broadcast',
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.error || 'Không thể gửi thông báo.');
      }
      const { sentCount, deletedCount, message: sentText, createdAt } = payload.data;
      setBroadcastMessage('');
      setNotifStats({
        totalCount: clearAllOld ? sentCount : Math.max(sentCount, (notifStats.totalCount - deletedCount) + sentCount),
        broadcastCount: sentCount,
        latestBroadcast: { message: sentText, createdAt, grantedBy: 'Admin' },
      });
      setBroadcastFeedback({
        type: 'success',
        message: `Đã xóa ${deletedCount} thông báo cũ trên DB và gửi thông báo mới tới ${sentCount} thành viên.`,
      });
    } catch (error) {
      setBroadcastFeedback({
        type: 'error',
        message: error?.message || 'Lỗi khi gửi thông báo toàn hệ thống.',
      });
    } finally {
      setSendingBroadcast(false);
    }
  };

  // Tính toán các chỉ số quan trọng
  const totalUsers = users.length;
  const onlineUsers = users.filter(u => u.isOnline).length;

  // Thống kê phim được xem nhiều nhất (Top 5)
  const topMovies = useMemo(() => {
    const counts = {};
    historyList.forEach(item => {
      const title = item.movie?.name;
      if (title) {
        counts[title] = (counts[title] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [historyList]);

  // Danh sách dòng hoạt động xem phim mới nhất (Mới nhất lên đầu)
  const recentActivities = useMemo(() => {
    return historyList.slice(0, 6);
  }, [historyList]);

  // Hàm tính mốc thời gian tương đối
  const getRelativeTime = (dateString) => {
    if (!dateString) return 'Vừa xong';
    const now = new Date().getTime();
    const past = new Date(dateString).getTime();
    const diff = Math.max(0, Math.floor((now - past) / 1000));

    if (diff < 60) return `${diff}s trước`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h trước`;
    return `${Math.floor(diff / 86400)} ngày trước`;
  };

  return (
    <div className="w-full space-y-8 pb-12 lg:pb-0 text-[var(--theme-text)]">
      
      {/* HEADER TỔNG QUAN */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--theme-border)] pb-5 animate-in fade-in duration-300">
        <div className="flex items-center gap-4">
          <div className="section-heading-accent w-1.5 h-6 rounded-full" />
          <div>
            <h1 className="text-xl font-semibold uppercase tracking-wider text-[var(--theme-text)]">
              Bảng điều khiển hệ thống
            </h1>
            <p className="text-[var(--theme-text-muted)] text-[11px] font-semibold uppercase tracking-[0.2em] mt-0.5">
              UynCinema Administration Center
            </p>
          </div>
        </div>
        <button 
          type="button"
          onClick={() => { setLoading(true); fetchDashboardData(); }}
          className="glass-btn-surface flex cursor-pointer items-center gap-2 px-3.5 py-2 rounded-[var(--theme-radius-control)] text-[11px] font-semibold uppercase tracking-wider border border-[var(--theme-border)] text-[var(--theme-text)] outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] transition-all duration-200"
        >
          🔄 Làm mới dữ liệu
        </button>
      </div>

      {loading && historyList.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="cinema-panel h-28 rounded-[var(--theme-radius-card)] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* STATS TIỆN ÍCH */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in duration-300">
            {[
              { label: 'Thành viên rạp', value: totalUsers, icon: '👥', color: 'text-[var(--theme-text)]', bg: 'bg-white/10' },
              { label: 'Đang hoạt động', value: onlineUsers, icon: '🟢', color: 'text-emerald-400', bg: 'bg-emerald-500/15', sub: 'Cập nhật mỗi 15 giây' },
              { label: 'Tổng lượt chiếu', value: totalViews, icon: '🎬', color: 'text-[var(--theme-text)]', bg: 'bg-white/10' },
              { label: 'Trạng thái DB', value: 'ONLINE', icon: '⚡', color: 'text-[var(--theme-text)]', bg: 'bg-white/10', sub: 'ForUynDB kết nối ổn định' },
            ].map((stat, i) => (
              <div
                key={i}
                className="cinema-panel rounded-[var(--theme-radius-card)] p-4 sm:p-5 relative overflow-hidden group transition-colors duration-200"
              >
                <div className="flex justify-between items-start">
                  <p className="text-[var(--theme-text-muted)] text-[10px] uppercase tracking-[0.16em] font-semibold">{stat.label}</p>
                  <span className={`text-base p-1.5 rounded-lg ${stat.bg} ${stat.color}`}>{stat.icon}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold mt-2 text-[var(--theme-text)] tracking-tight">{stat.value}</h2>
                {stat.sub ? (
                  <p className="text-[var(--theme-text-muted)] text-[11px] font-medium mt-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    {stat.sub}
                  </p>
                ) : (
                  <p className="text-[var(--theme-text-muted)] text-[10px] font-semibold mt-1.5 uppercase tracking-wide">Hệ thống an toàn</p>
                )}
              </div>
            ))}
          </div>

          {/* CẤU HÌNH GIAO DIỆN MẶC ĐỊNH TOÀN HỆ THỐNG */}
          <div className="cinema-panel rounded-[var(--theme-radius-card)] p-5 space-y-4 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--theme-border)]">
              <div>
                <h3 className="text-xs font-semibold text-[var(--theme-text)] uppercase tracking-wider flex items-center gap-2">
                  🎨 Giao diện mặc định (Default Theme)
                </h3>
                <p className="text-[11px] text-[var(--theme-text-muted)] mt-0.5">
                  Áp dụng cho khách mới và người dùng chưa tự chọn giao diện riêng (có cache &amp; revalidate).
                </p>
              </div>
              {siteThemeMeta.updatedAt && (
                <span className="text-[11px] font-mono text-[var(--theme-text-muted)]">
                  Cập nhật {getRelativeTime(siteThemeMeta.updatedAt)}
                  {siteThemeMeta.updatedBy ? ` · ${siteThemeMeta.updatedBy}` : ''}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {THEME_LIST.map((item) => {
                const active = siteTheme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={savingTheme}
                    onClick={() => handleSelectDefaultTheme(item.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-white/35 bg-white/[0.07] text-white'
                        : 'border-white/[0.05] bg-[#09090b]/70 text-zinc-300 hover:border-white/[0.14] hover:bg-white/[0.03]'
                    } disabled:opacity-60`}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: item.preview.bg,
                        borderColor: item.preview.border,
                      }}
                    >
                      <span
                        className="size-3 rounded-full"
                        style={{ backgroundColor: item.preview.accent }}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{item.label}</span>
                        {active && (
                          <span className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                            Đang chọn
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-[10px] leading-relaxed text-zinc-400">
                        {item.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#09090b]/80 p-3.5">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-white flex items-center gap-2">
                  🎄 Sự kiện Giáng Sinh (Noel Event)
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                      noelEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {noelEnabled ? 'Đang bật' : 'Đang tắt'}
                  </span>
                </p>
                <p className="text-[10px] text-zinc-400">
                  Bật tuyết rơi toàn rạp, x2 XP xem phim, Hộp Quà Noel mỗi ngày (+danh hiệu Thiên Thần Giáng Sinh) và cảm xúc Noel trong Watch Party.
                </p>
              </div>
              <button
                type="button"
                disabled={savingTheme}
                onClick={handleToggleNoelEvent}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-[11px] font-semibold transition-all disabled:opacity-60 ${
                  noelEnabled
                    ? 'bg-rose-500/20 border border-rose-400/40 text-rose-200 hover:bg-rose-500/30'
                    : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
                }`}
              >
                {noelEnabled ? 'Tắt sự kiện Noel' : '🎄 Bật sự kiện Noel'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-400/15 bg-[#09090b]/80 p-3.5">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-white flex items-center gap-2">
                  🏮 Sự kiện Tết Đinh Mùi 2027 (Tết Event)
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                      tetEnabled
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {tetEnabled ? 'Đang bật' : 'Đang tắt'}
                  </span>
                </p>
                <p className="text-[10px] text-zinc-400">
                  Bật hoa mai/hoa đào rơi toàn rạp, x2 XP xem phim, Bao Lì Xì Tết mỗi ngày (+danh hiệu Khai Xuân Đinh Mùi 2027 & khung Hoa Mai) và cảm xúc Tết trong Watch Party.
                </p>
              </div>
              <button
                type="button"
                disabled={savingTheme}
                onClick={handleToggleTetEvent}
                className={`shrink-0 rounded-lg px-3.5 py-2 text-[11px] font-semibold transition-all disabled:opacity-60 ${
                  tetEnabled
                    ? 'bg-rose-500/20 border border-rose-400/40 text-rose-200 hover:bg-rose-500/30'
                    : 'bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                }`}
              >
                {tetEnabled ? 'Tắt sự kiện Tết 2027' : '🧧 Bật sự kiện Tết 2027'}
              </button>
            </div>

            {themeFeedback && (
              <p
                className={`text-[11px] font-medium ${
                  themeFeedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {themeFeedback.message}
              </p>
            )}
          </div>

          {/* GỬI THÔNG BÁO TOÀN HỆ THỐNG (BROADCAST) */}
          <div className="rounded-2xl border border-white/[0.04] bg-[#0c0c0e]/50 p-5 space-y-4 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.04]">
              <div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                  📢 Gửi thông báo đến mọi người
                </h3>
                <p className="text-[10px] text-zinc-500 mt-0.5">
                  Soạn tin nhắn gửi tới toàn bộ thành viên và tự động dọn sạch thông báo cũ trên DB.
                </p>
              </div>
              <span className="text-[10px] font-mono text-zinc-500">
                Đang lưu trên DB: <strong className="text-zinc-300">{notifStats.totalCount}</strong> thông báo
              </span>
            </div>

            {notifStats.latestBroadcast?.message && (
              <div className="rounded-xl border border-white/[0.06] bg-[#09090b]/80 px-3.5 py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-500 mb-1">
                  <span className="uppercase tracking-wider font-semibold text-zinc-400">Thông báo gần nhất</span>
                  {notifStats.latestBroadcast.createdAt && (
                    <span className="font-mono">{getRelativeTime(notifStats.latestBroadcast.createdAt)}</span>
                  )}
                </div>
                <p className="text-zinc-200 leading-relaxed whitespace-pre-line">{notifStats.latestBroadcast.message}</p>
              </div>
            )}

            <form onSubmit={handleSendBroadcast} className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="admin-broadcast-msg" className="text-[11px] font-medium text-zinc-300">
                    Nội dung thông báo
                  </label>
                  <span className={`text-[10px] font-mono ${broadcastMessage.length > 380 ? 'text-amber-400' : 'text-zinc-500'}`}>
                    {broadcastMessage.length}/400
                  </span>
                </div>
                <textarea
                  id="admin-broadcast-msg"
                  rows={3}
                  maxLength={400}
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Nhập tin nhắn gửi đến tất cả thành viên (VD: Đã cập nhật loạt phim mới cuối tuần, chúc mọi người xem phim vui vẻ!)…"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#09090b]/90 px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-white/25 focus:outline-none resize-y"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={clearAllOld}
                    onChange={(e) => setClearAllOld(e.target.checked)}
                    className="size-3.5 rounded accent-white cursor-pointer"
                  />
                  <span>Tự động xóa toàn bộ thông báo cũ trên DB trước khi gửi</span>
                </label>

                <button
                  type="submit"
                  disabled={sendingBroadcast || !broadcastMessage.trim()}
                  className="shrink-0 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-all hover:bg-white/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  {sendingBroadcast ? 'Đang gửi…' : `Gửi tới ${totalUsers} thành viên`}
                </button>
              </div>
            </form>

            {broadcastFeedback && (
              <p
                className={`text-[11px] font-medium ${
                  broadcastFeedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {broadcastFeedback.message}
              </p>
            )}
          </div>

          {/* MAIN CONTENT GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* THÀNH VIÊN ĐANG ONLINE & CHIẾU PHIM */}
            <div className="cinema-panel lg:col-span-2 rounded-[var(--theme-radius-card)] p-5 space-y-4 animate-in fade-in duration-300">
              <div className="flex justify-between items-center pb-3 border-b border-[var(--theme-border)]">
                <div>
                  <h3 className="text-xs font-semibold text-[var(--theme-text)] uppercase tracking-wider flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Đang xem trực tuyến ({onlineUsers})
                  </h3>
                  <p className="text-[11px] text-[var(--theme-text-muted)] mt-0.5">Những người đang túc trực tại rạp chiếu phim.</p>
                </div>
                <Link href="/admin/users" className="text-[11px] font-semibold uppercase text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] transition-colors">
                  Quản lý →
                </Link>
              </div>

              {users.filter(u => u.isOnline).length === 0 ? (
                <div className="py-16 text-center border border-dashed border-[var(--theme-border)] rounded-[var(--theme-radius-btn)] flex flex-col items-center justify-center">
                  <span className="text-2xl mb-2">😴</span>
                  <p className="text-xs font-bold text-[var(--theme-text-muted)] uppercase tracking-widest">Không có ai online</p>
                  <p className="text-[11px] text-[var(--theme-text-muted)]/80 mt-1">Mọi người hiện tại đều đã rời rạp.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {users.filter(u => u.isOnline).map((user) => (
                    <div 
                      key={user.id}
                      className="p-3.5 rounded-[var(--theme-radius-btn)] border border-[var(--theme-border)] bg-white/[0.04] flex flex-col justify-between hover:border-[var(--theme-border-strong)] transition-colors duration-200 relative group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-white/10 border border-[var(--theme-border)] flex items-center justify-center text-xs font-semibold text-[var(--theme-text)]">
                          {user.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-[var(--theme-text)] truncate">{user.name}</p>
                          <p className="text-[11px] text-[var(--theme-text-muted)] truncate">{user.email}</p>
                        </div>
                      </div>

                      <div className="mt-3 bg-white/[0.04] border border-[var(--theme-border)] rounded-lg p-2 text-center">
                        <p className="text-[10px] font-bold text-[var(--theme-text-muted)] uppercase tracking-wider">
                          Hoạt động {getRelativeTime(user.lastSeenAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PHÍM TẮT NHANH & TOP MOVIES */}
            <div className="space-y-6">
              
              {/* PHÍM TẮT TÁC VỤ */}
              <div className="cinema-panel rounded-[var(--theme-radius-card)] p-5 space-y-4 animate-in fade-in duration-300">
                <h3 className="text-xs font-semibold text-[var(--theme-text)] uppercase tracking-wider pb-3 border-b border-[var(--theme-border)]">
                  Tác vụ nhanh
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/admin/users?add=true" className="p-3 bg-white/[0.04] hover:bg-white/10 border border-[var(--theme-border)] rounded-[var(--theme-radius-btn)] flex flex-col items-center justify-center text-center transition-all group active:scale-95">
                    <span className="text-lg mb-1 group-hover:scale-110 transition-transform">➕</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)] group-hover:text-[var(--theme-text)]">Thêm TV</span>
                  </Link>
                  <Link href="/admin/history" className="p-3 bg-white/[0.04] hover:bg-white/10 border border-[var(--theme-border)] rounded-[var(--theme-radius-btn)] flex flex-col items-center justify-center text-center transition-all group active:scale-95">
                    <span className="text-lg mb-1 group-hover:scale-110 transition-transform">👁️</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)] group-hover:text-[var(--theme-text)]">Giám sát</span>
                  </Link>
                  <Link href="/admin/users" className="p-3 bg-white/[0.04] hover:bg-white/10 border border-[var(--theme-border)] rounded-[var(--theme-radius-btn)] flex flex-col items-center justify-center text-center transition-all group active:scale-95">
                    <span className="text-lg mb-1 group-hover:scale-110 transition-transform">👥</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)] group-hover:text-[var(--theme-text)]">Thành viên</span>
                  </Link>
                  <Link href="/home" className="p-3 bg-white/[0.08] hover:bg-white/14 border border-[var(--theme-border-strong)] rounded-[var(--theme-radius-btn)] flex flex-col items-center justify-center text-center transition-all group active:scale-95">
                    <span className="text-lg mb-1 group-hover:scale-110 transition-transform">🚪</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text)]">Vào Rạp</span>
                  </Link>
                </div>
              </div>

              {/* TOP PHIM ĐƯỢC XEM NHIỀU */}
              <div className="cinema-panel rounded-[var(--theme-radius-card)] p-5 space-y-4 animate-in fade-in duration-300">
                <div className="flex justify-between items-center pb-3 border-b border-[var(--theme-border)]">
                  <h3 className="text-xs font-semibold text-[var(--theme-text)] uppercase tracking-wider flex items-center gap-2">
                    🏆 Phim thịnh hành
                  </h3>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[var(--theme-radius-badge)] bg-white/10 text-[var(--theme-text-muted)]">LOGS</span>
                </div>

                {topMovies.length === 0 ? (
                  <p className="text-xs text-[var(--theme-text-muted)] italic text-center py-6">Chưa ghi nhận thống kê lượt xem.</p>
                ) : (
                  <div className="space-y-2.5">
                    {topMovies.map((mv, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2 rounded-[var(--theme-radius-btn)] bg-white/[0.04] border border-[var(--theme-border)] hover:bg-white/[0.07] transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-semibold ${
                            idx < 3 ? 'bg-white/15 text-[var(--theme-text)]' : 'bg-white/[0.06] text-[var(--theme-text-muted)]'
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="text-[var(--theme-text)] font-semibold text-xs truncate tracking-tight">{mv.name}</span>
                        </div>
                        <span className="text-[var(--theme-text-muted)] text-[11px] font-semibold whitespace-nowrap bg-white/[0.06] px-2 py-0.5 rounded-md border border-[var(--theme-border)]">
                          {mv.count} lượt
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* DÒNG HOẠT ĐỘNG RECENT LOGS */}
          <div className="cinema-panel rounded-[var(--theme-radius-card)] p-5 space-y-4 animate-in fade-in duration-300">
            <div className="flex justify-between items-center pb-3 border-b border-[var(--theme-border)]">
              <div>
                <h3 className="text-xs font-semibold text-[var(--theme-text)] uppercase tracking-wider flex items-center gap-2">
                  🔔 Hoạt động chiếu phim gần đây
                </h3>
                <p className="text-[11px] text-[var(--theme-text-muted)] mt-0.5">Thời gian thực các tác phẩm được các thành viên khởi chạy.</p>
              </div>
              <Link href="/admin/history" className="text-[11px] font-semibold uppercase text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] transition-colors">
                Xem tất cả →
              </Link>
            </div>

            {recentActivities.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-xs font-bold text-[var(--theme-text-muted)] uppercase tracking-widest">Không có hoạt động nào</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentActivities.map((act, idx) => (
                  <div key={idx} className="p-3.5 rounded-[var(--theme-radius-btn)] border border-[var(--theme-border)] bg-white/[0.04] flex items-start gap-3 hover:border-[var(--theme-border-strong)] transition-colors">
                    <span className="text-lg mt-0.5">👁️</span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex justify-between items-start gap-2">
                        <p className="text-xs font-bold text-[var(--theme-text)] truncate lowercase font-mono">{act.userEmail || 'Khách vãng lai'}</p>
                        <span className="text-[10px] text-[var(--theme-text-muted)] font-semibold whitespace-nowrap bg-white/[0.06] px-1.5 py-0.5 rounded border border-[var(--theme-border)]">
                          {getRelativeTime(act.updatedAt)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[var(--theme-text)]/90 tracking-tight truncate">{act.movie?.name}</p>
                      <div className="flex justify-between items-center text-[11px] text-[var(--theme-text-muted)]">
                        <span>Phòng chiếu số {idx + 1}</span>
                        <span className="uppercase text-[10px] font-semibold tracking-wider bg-white/[0.06] px-1.5 py-0.5 rounded border border-[var(--theme-border)] text-[var(--theme-text)]/85">
                          {formatEpisodeLabel(act.movie?.episode)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
