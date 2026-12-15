'use client';

import { Suspense, useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search } from 'lucide-react';
import {
  ThemeButton as GlassButton,
  ThemeTabs as GlassTabs,
  ThemeInput as GlassInput,
} from '@/components/theme';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import { combineAbortSignals } from '@/lib/abortSignal';
import { LIMITED_FRAME_LIST, LIMITED_TITLE_LIST } from '@/lib/gamification';

function AdminUsersContent() {
  const searchParams = useSearchParams();
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [onlineCount, setOnlineCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [filter, setFilter] = useState('all'); // all | online
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedUserHistoryState, setSelectedUserHistoryState] = useState({ email: null, items: [], loading: false });

  const [showAddForm, setShowAddForm] = useState(() => searchParams.get('add') === 'true');
  const [newUserData, setNewUserData] = useState({ name: '', email: '', password: '' });

  // Pagination states
  const [page, setPage] = useState(1);
  const itemsPerPage = 8;

  // Search inside selected user's watch history
  const [userHistorySearch, setUserHistorySearch] = useState('');
  const [grantMessage, setGrantMessage] = useState('');
  const [autoEquipLimited, setAutoEquipLimited] = useState(true);
  const [grantingTitleId, setGrantingTitleId] = useState(null);
  const [grantingFrameId, setGrantingFrameId] = useState(null);
  const [titleFeedback, setTitleFeedback] = useState(null);

  const handleToggleLimitedFrame = async (frameId, hasFrame) => {
    if (!selectedUser || grantingFrameId) return;
    setGrantingFrameId(frameId);
    setTitleFeedback(null);
    try {
      const action = hasFrame ? 'revoke' : 'grant';
      const res = await fetch('/api/admin/users/frames', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          frameId,
          action,
          autoEquip: autoEquipLimited,
          message: grantMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Không thể cập nhật khung avatar');
      }

      const patchUser = (u) =>
        u.id === selectedUser.id
          ? {
              ...u,
              grantedFrameIds: data.grantedFrameIds,
              equippedFrameId: data.equippedFrameId,
            }
          : u;

      setUsers((prev) => prev.map(patchUser));
      setSelectedUser((prev) => (prev ? patchUser(prev) : prev));
      if (action === 'grant') setGrantMessage('');
      setTitleFeedback({
        type: 'success',
        message:
          action === 'grant'
            ? 'Đã trao Khung Avatar Limited & gửi thông báo tới thành viên!'
            : 'Đã thu hồi Khung Avatar Limited.',
      });
    } catch (error) {
      setTitleFeedback({
        type: 'error',
        message: error?.message || 'Lỗi khi cập nhật khung avatar.',
      });
    } finally {
      setGrantingFrameId(null);
    }
  };

  const handleToggleLimitedTitle = async (titleId, hasTitle) => {
    if (!selectedUser || grantingTitleId) return;
    setGrantingTitleId(titleId);
    setTitleFeedback(null);
    try {
      const action = hasTitle ? 'revoke' : 'grant';
      const res = await fetch('/api/admin/users/titles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          titleId,
          action,
          autoEquip: autoEquipLimited,
          message: grantMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Không thể cập nhật danh hiệu');
      }

      const patchUser = (u) =>
        u.id === selectedUser.id
          ? {
              ...u,
              grantedTitleIds: data.grantedTitleIds,
              equippedTitleId: data.equippedTitleId,
            }
          : u;

      setUsers((prev) => prev.map(patchUser));
      setSelectedUser((prev) => (prev ? patchUser(prev) : prev));
      if (action === 'grant') setGrantMessage('');
      setTitleFeedback({
        type: 'success',
        message:
          action === 'grant'
            ? 'Đã trao danh hiệu Limited & gửi thông báo tới thành viên!'
            : 'Đã thu hồi danh hiệu Limited.',
      });
    } catch (error) {
      setTitleFeedback({
        type: 'error',
        message: error?.message || 'Lỗi khi cập nhật danh hiệu.',
      });
    } finally {
      setGrantingTitleId(null);
    }
  };

  useEffect(() => {
    document.title = "Quản lý thành viên - Uynflix";
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ── LUỒNG TẢI DỮ LIỆU THÀNH VIÊN PHÂN TRANG SERVER ──
  const fetchUsers = useCallback(async ({ showSpinner = false, signal } = {}) => {
    if (showSpinner) setLoading(true);
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => timeoutController.abort(), 8000);
    const { signal: combinedSignal, cleanup: cleanupSignal } = combineAbortSignals(
      signal,
      timeoutController.signal
    );
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(itemsPerPage),
        filter,
      });
      if (debouncedSearch) params.set('search', debouncedSearch);

      const res = await fetch(`/api/admin/users?${params.toString()}`, { signal: combinedSignal });
      if (res.ok) {
        const data = await res.json();
        const nextUsers = Array.isArray(data.users) ? data.users : [];
        setUsers(nextUsers);
        setTotalUsers(data.totalUsers ?? nextUsers.length);
        setOnlineCount(data.onlineCount ?? 0);
        setTotalPages(Math.max(1, data.totalPages || 1));

        setSelectedUser((prev) => {
          if (!prev) return null;
          return nextUsers.find((u) => u.id === prev.id) || prev;
        });
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.error("Lỗi khi tải danh sách user từ hệ thống:", error);
      }
    } finally {
      clearTimeout(timeoutId);
      cleanupSignal();
      setLoading(false);
    }
  }, [page, filter, debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    let timerId = null;
    let isInitial = true;
    const lifecycleController = new AbortController();

    const loop = async () => {
      if (cancelled) return;
      if (isInitial || document.visibilityState === 'visible') {
        const showSpinner = isInitial;
        isInitial = false;
        await fetchUsers({ showSpinner, signal: lifecycleController.signal });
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
  }, [fetchUsers]);

  // Tải lịch sử xem chỉ cho user đang được chọn
  const selectedEmail = selectedUser?.email || null;
  useEffect(() => {
    if (!selectedEmail) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      setSelectedUserHistoryState({ email: selectedEmail, items: [], loading: true });
      fetch(`/api/admin/history?userEmail=${encodeURIComponent(selectedEmail)}&limit=50`)
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
          if (!cancelled) {
            setSelectedUserHistoryState({
              email: selectedEmail,
              items: result?.success && Array.isArray(result.data) ? result.data : [],
              loading: false,
            });
          }
        })
        .catch((error) => {
          console.error("Lỗi khi tải lịch sử của thành viên:", error);
          if (!cancelled) {
            setSelectedUserHistoryState({ email: selectedEmail, items: [], loading: false });
          }
        });
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedEmail]);

  const loadingHistory = Boolean(selectedEmail && selectedUserHistoryState.email === selectedEmail && selectedUserHistoryState.loading);
  const selectedUserHistoryRaw = useMemo(
    () => (selectedEmail && selectedUserHistoryState.email === selectedEmail ? selectedUserHistoryState.items : []),
    [selectedEmail, selectedUserHistoryState]
  );

  // Hàm tính khoảng thời gian tương đối đồng bộ chuẩn chỉ từ history
  const getRelativeTime = (dateString) => {
    if (!dateString) return 'Vừa xong';
    const now = new Date().getTime();
    const past = new Date(dateString).getTime();
    const diff = Math.max(0, Math.floor((now - past) / 1000));

    if (diff < 60) return `${diff}s trước`;
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    return `${Math.floor(diff / 86400)} ngày trước`;
  };

  // Lọc tìm kiếm cục bộ trong lịch sử của user đang chọn
  const selectedUserHistory = useMemo(() => {
    if (!userHistorySearch.trim()) return selectedUserHistoryRaw;
    const keyword = userHistorySearch.toLowerCase();
    return selectedUserHistoryRaw.filter(h =>
      h.movie?.name?.toLowerCase().includes(keyword)
    );
  }, [selectedUserHistoryRaw, userHistorySearch]);

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!newUserData.name || !newUserData.email || !newUserData.password) return;

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserData),
      });

      if (res.ok) {
        setNewUserData({ name: '', email: '', password: '' });
        setShowAddForm(false);
        fetchUsers();
      } else {
        const errData = await res.json();
        alert(errData.error || "Không thể thêm người dùng");
      }
    } catch (error) {
      console.error("Lỗi khi thêm người dùng:", error);
    }
  };

  // Toggle user role dynamically
  const handleToggleRole = async (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    if (!confirm(`Anh muốn thay đổi vai trò của ${user.name} thành ${newRole.toUpperCase()}?`)) return;

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id, role: newRole }),
      });

      if (res.ok) {
        fetchUsers();
      } else {
        const errData = await res.json();
        alert(errData.error || "Cập nhật thất bại");
      }
    } catch (error) {
      console.error("Lỗi khi cập nhật vai trò:", error);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm(`Anh có chắc muốn xóa tài khoản này khỏi rạp không? Người này sẽ không thể đăng nhập nữa.`)) return;

    try {
      const res = await fetch(`/api/admin/users?id=${userId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        if (selectedUser?.id === userId) setSelectedUser(null);
        fetchUsers();
      } else {
        const errData = await res.json().catch(() => null);
        alert(errData?.error || "Không thể xóa tài khoản");
      }
    } catch (error) {
      console.error("Lỗi khi xóa người dùng:", error);
    }
  };

  const paginatedUsers = users;

  return (
    <div className="space-y-6 font-sans text-zinc-200 select-none pb-12 lg:pb-0">
      
      {/* HEADER */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.04] pb-5">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-6 bg-neutral-700  rounded-full" />
          <div>
            <h1 className="text-xl font-semibold text-white uppercase tracking-wider">Hệ thống thành viên</h1>
            <p className="text-[10px] text-zinc-500 mt-0.5 tracking-[0.1em] uppercase font-semibold">Giám sát tiến trình xem phim, trạng thái luồng trực tuyến và tài khoản rạp.</p>
          </div>
        </div>
        <GlassButton
          size="md"
          material="tinted"
          className="bg-white text-black"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? 'Hủy bỏ' : '+ Thêm tài khoản'}
        </GlassButton>
      </header>

      {/* FORM THÊM TÀI KHOẢN MỚI */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAddUser} className="bg-white/[0.02] border border-white/[0.05] p-5 rounded-xl max-w-2xl flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 space-y-1.5 w-full">
                <label className="text-[9px] font-semibold text-zinc-500 uppercase tracking-widest ml-1">Tên thành viên</label>
                <GlassInput
                  size="md"
                  type="text"
                  required
                  placeholder="Nhập tên..."
                  clearLabel="Xóa tên"
                  value={newUserData.name}
                  onValueChange={(val) => setNewUserData({ ...newUserData, name: val })}
                  className="w-full"
                />
              </div>
              <div className="flex-1 space-y-1.5 w-full">
                <label className="text-[9px] font-semibold text-zinc-500 uppercase tracking-widest ml-1">Email đăng nhập</label>
                <GlassInput
                  size="md"
                  type="email"
                  required
                  placeholder="xxx@gmail.com"
                  clearLabel="Xóa email"
                  value={newUserData.email}
                  onValueChange={(val) => setNewUserData({ ...newUserData, email: val })}
                  className="w-full"
                />
              </div>
              <div className="flex-1 space-y-1.5 w-full">
                <label className="text-[9px] font-semibold text-zinc-500 uppercase tracking-widest ml-1">Mật khẩu tạm</label>
                <GlassInput
                  size="md"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Tối thiểu 6 ký tự"
                  clearable={false}
                  value={newUserData.password}
                  onValueChange={(val) => setNewUserData({ ...newUserData, password: val })}
                  className="w-full"
                />
              </div>
              <GlassButton type="submit" size="md" material="tinted" className="bg-white text-black w-full sm:w-auto flex-shrink-0">
                Xác nhận
              </GlassButton>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* THANH CÔNG CỤ TÌM KIẾM & BỘ LỌC */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="w-full sm:max-w-xs">
          <GlassInput
            size="md"
            type="search"
            aria-label="Tìm kiếm tài khoản"
            placeholder="Tìm kiếm tài khoản..."
            value={searchQuery}
            onValueChange={(val) => {
              setSearchQuery(val);
              setPage(1);
            }}
            clearLabel="Xóa"
            start={<Search className="size-4 opacity-70" />}
            className="w-full"
          />
        </div>
        <GlassTabs
          aria-label="Lọc trạng thái thành viên"
          size="md"
          value={filter}
          onValueChange={(val) => {
            setFilter(val);
            setPage(1);
          }}
          options={[
            { value: 'all', label: `Tất cả (${totalUsers})` },
            { value: 'online', label: `Đang Online (${onlineCount})` },
          ]}
        />
      </div>

      {/* BỐ CỤC HAI PHÂN KHU */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* KHỐI BÊN TRÁI: DANH SÁCH BẢNG THÀNH VIÊN */}
        <div className="lg:col-span-2 space-y-4">
          <div className="overflow-x-auto no-scrollbar rounded-2xl cinema-panel">
            <table className="w-full min-w-[550px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.04] text-zinc-500 text-[9px] font-semibold uppercase tracking-[0.15em] bg-white/[0.005]">
                  <th className="py-4 px-5">Thành viên</th>
                  <th className="py-4 px-5">Vai trò</th>
                  <th className="py-4 px-5">Trạng thái luồng</th>
                  <th className="py-4 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-5"><div className="h-4 bg-zinc-800 rounded w-24" /></td>
                      <td className="py-4 px-5"><div className="h-4 bg-zinc-800 rounded w-12" /></td>
                      <td className="py-4 px-5"><div className="h-4 bg-zinc-800 rounded w-36" /></td>
                      <td className="py-4 px-5 text-right"><div className="h-4 bg-zinc-800 rounded w-16 ml-auto" /></td>
                    </tr>
                  ))
                ) : paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-16 text-center text-zinc-500 text-xs font-semibold">
                      Chưa tìm thấy thành viên phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((user) => {
                    const isSelected = selectedUser?.id === user.id;
                    return (
                      <tr 
                        key={user.id}
                        onClick={() => setSelectedUser(user)}
                        className={`group hover:bg-neutral-700/5 transition-all duration-300 cursor-pointer ${
                          isSelected ? 'bg-white/[0.02]' : ''
                        }`}
                      >
                        {/* CỘT TÊN THÀNH VIÊN */}
                        <td className="py-4 px-5 flex items-center gap-3 min-w-0">
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-xs flex-shrink-0 transition-colors ${
                            user.isOnline 
                              ? 'border-green-500/30 bg-green-950/20 text-green-400' 
                              : 'border-white/[0.05] bg-zinc-900 text-zinc-400 group-hover:bg-neutral-700/10 group-hover:text-neutral-300'
                          }`}>
                            {user.name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-zinc-100 font-bold text-[13px] tracking-tight truncate">{user.name}</span>
                              {user.isOnline && (
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 " />
                              )}
                            </div>
                            <span className="text-zinc-600 text-[11px] truncate select-text mt-0.5">{user.email}</span>
                          </div>
                        </td>

                        {/* CỘT VAI TRÒ */}
                        <td className="py-4 px-5" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleToggleRole(user)}
                            className={`px-2 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider border transition-all ${
                              user.role === 'admin'
                                ? 'bg-neutral-700/10 border-neutral-600/20 text-neutral-300'
                                : 'bg-white/[0.02] border-white/[0.05] text-zinc-400 hover:text-white hover:border-white/[0.1]'
                            }`}
                          >
                            {user.role === 'admin' ? 'Admin' : 'Thành viên'}
                          </button>
                        </td>

                        {/* CỘT TRẠNG THÁI HOẠT ĐỘNG */}
                        <td className="py-4 px-5">
                          {user.isOnline ? (
                            <div className="flex items-center gap-1.5 text-green-400 text-[11px] font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                              <span>Đang hoạt động</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-zinc-600 italic text-[11px] tracking-wide">
                              <span className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
                              <span>{user.lastSeenAt ? `Hoạt động ${getRelativeTime(user.lastSeenAt)}` : 'Ngoại tuyến'}</span>
                            </div>
                          )}
                        </td>

                        {/* CỘT THAO TÁC XÓA RẠP */}
                        <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            disabled={user.role === 'admin'}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-widest transition-all border
                              ${user.role === 'admin' 
                                ? 'border-transparent text-zinc-800 cursor-not-allowed' 
                                : 'border-transparent text-zinc-500 hover:text-neutral-300 hover:bg-neutral-700/5 hover:border-neutral-600/10'
                              }
                            `}
                          >
                            Xóa rạp
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PHÂN TRANG */}
          <div className="flex items-center justify-between border-t border-zinc-900/60 pt-4">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className={`px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider rounded-lg border transition-all ${
                page === 1
                  ? 'border-transparent text-zinc-800 cursor-not-allowed'
                  : 'bg-white/[0.01] border-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Trang trước
            </button>
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">
              Trang {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className={`px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider rounded-lg border transition-all ${
                page === totalPages
                  ? 'border-transparent text-zinc-800 cursor-not-allowed'
                  : 'bg-white/[0.01] border-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Trang sau
            </button>
          </div>
        </div>

        {/* KHỐI BÊN PHẢI: BẢNG GIÁM SÁT CHI TIẾT TỪNG THÀNH VIÊN */}
        <div className="bg-[#0c0c0f] border border-white/[0.04] rounded-2xl p-5 shadow-2xl space-y-5 min-h-[350px]">
          {selectedUser ? (
            <div className="space-y-5 animate-fade-in">
              <div className="border-b border-white/[0.04] pb-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                    selectedUser.isOnline 
                      ? 'border-green-500/30 bg-green-950/20 text-green-400' 
                      : 'border-white/[0.05] bg-zinc-900 text-zinc-400'
                  }`}>
                    {selectedUser.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h3 className="text-xs font-semibold text-white tracking-wide uppercase truncate">{selectedUser.name}</h3>
                    <p className="text-[11px] text-zinc-500 select-text truncate mt-0.5">{selectedUser.email}</p>
                  </div>
                </div>
                {selectedUser.isOnline && (
                  <span className="text-[8px] font-semibold uppercase tracking-wider bg-green-500/10 border border-green-500/20 text-green-400 px-1.5 py-0.5 rounded flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    LIVE
                  </span>
                )}
              </div>

              {/* Trạng thái hoạt động */}
              <div className="space-y-2">
                <h4 className="text-[9px] font-semibold text-zinc-600 uppercase tracking-widest pl-0.5">Trạng thái kết nối</h4>
                <p className="text-[11px] text-zinc-400 pl-0.5">
                  {selectedUser.isOnline
                    ? 'Đang trực tuyến trên hệ thống.'
                    : selectedUser.lastSeenAt
                      ? `Lần hoạt động gần nhất: ${getRelativeTime(selectedUser.lastSeenAt)}`
                      : 'Chưa ghi nhận hoạt động.'}
                </p>
              </div>

              {/* Trao / Thu hồi Danh hiệu Limited (ẩn với user thường) */}
              <div className="space-y-2.5 border-t border-white/[0.04] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[9px] font-semibold text-pink-300 uppercase tracking-widest pl-0.5">
                    👑 Danh hiệu Limited (Chỉ Admin thấy)
                  </h4>
                  <label className="inline-flex items-center gap-1.5 text-[10px] text-zinc-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoEquipLimited}
                      onChange={(e) => setAutoEquipLimited(e.target.checked)}
                      className="rounded border-white/20"
                    />
                    <span>Tự đeo ngay</span>
                  </label>
                </div>

                <input
                  type="text"
                  placeholder="Lời nhắn tặng kèm (tùy chọn, sẽ hiện trong thông báo của user)..."
                  value={grantMessage}
                  onChange={(e) => setGrantMessage(e.target.value)}
                  maxLength={240}
                  className="w-full bg-black/40 border border-white/[0.06] rounded-lg px-3 py-1.5 text-[11px] text-white focus:outline-none focus:border-pink-400/40 placeholder:text-zinc-600 select-text"
                />

                <div className="space-y-2">
                  {LIMITED_TITLE_LIST.map((title) => {
                    const hasTitle = Array.isArray(selectedUser.grantedTitleIds) && selectedUser.grantedTitleIds.includes(title.id);
                    const busy = grantingTitleId === title.id;
                    return (
                      <div
                        key={title.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <TitleBadge titleId={title.id} size="xs" />
                          <p className="text-[10px] text-zinc-500 truncate max-w-[220px]">
                            {title.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleLimitedTitle(title.id, hasTitle)}
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-all disabled:opacity-50 ${
                            hasTitle
                              ? 'bg-rose-500/15 border border-rose-400/35 text-rose-300 hover:bg-rose-500/25'
                              : 'bg-pink-500/20 border border-pink-400/40 text-pink-100 hover:bg-pink-500/30'
                          }`}
                        >
                          {busy ? 'Đang xử lý...' : hasTitle ? 'Thu hồi' : 'Trao & Thông báo'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 space-y-2 border-t border-white/[0.04]">
                  <p className="text-[9px] font-semibold text-cyan-300 uppercase tracking-widest pl-0.5">
                    🖼️ Khung Avatar Limited (Chỉ Admin thấy)
                  </p>
                  {LIMITED_FRAME_LIST.map((frame) => {
                    const hasFrame = Array.isArray(selectedUser.grantedFrameIds) && selectedUser.grantedFrameIds.includes(frame.id);
                    const busy = grantingFrameId === frame.id;
                    return (
                      <div
                        key={frame.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar name={selectedUser.name || 'U'} frameId={frame.id} size="sm" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white truncate">{frame.label}</p>
                            <p className="text-[10px] text-zinc-500 truncate max-w-[180px]">{frame.description}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleLimitedFrame(frame.id, hasFrame)}
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-all disabled:opacity-50 ${
                            hasFrame
                              ? 'bg-rose-500/15 border border-rose-400/35 text-rose-300 hover:bg-rose-500/25'
                              : 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-100 hover:bg-cyan-500/30'
                          }`}
                        >
                          {busy ? 'Đang xử lý...' : hasFrame ? 'Thu hồi' : 'Trao & Thông báo'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {titleFeedback && (
                  <p
                    className={`text-[10px] font-medium ${
                      titleFeedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {titleFeedback.message}
                  </p>
                )}
              </div>

              {/* Lịch sử xem gần đây kết nối từ API history */}
              <div className="space-y-3 pt-1">
                <div className="flex justify-between items-center">
                  <h4 className="text-[9px] font-semibold text-zinc-600 uppercase tracking-widest pl-0.5">Nhật ký chiếu rạp</h4>
                  <span className="text-[9px] font-bold text-zinc-500 font-mono">({selectedUserHistory.length} mục)</span>
                </div>

                {/* Ô tìm kiếm trong lịch sử người dùng */}
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Tìm trong lịch sử của người này..."
                    value={userHistorySearch}
                    onChange={(e) => setUserHistorySearch(e.target.value)}
                    className="w-full bg-black/40 border border-white/[0.04] rounded-lg px-3 py-1.5 pl-8 text-[10px] text-white focus:outline-none focus:border-white/[0.1] placeholder:text-zinc-700 select-text tracking-wide"
                  />
                  <span className="absolute left-2.5 top-2.5 text-[9px] opacity-30">🔍</span>
                  {userHistorySearch && (
                    <button onClick={() => setUserHistorySearch('')} className="absolute right-2 top-2 text-[9px] text-zinc-500 hover:text-white">✕</button>
                  )}
                </div>

                {loadingHistory ? (
                  <p className="text-[11px] text-zinc-500 italic pl-0.5">Đang tải lịch sử xem…</p>
                ) : selectedUserHistory && selectedUserHistory.length > 0 ? (
                  <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
                    {selectedUserHistory.map((hist, i) => {
                      const epLabel = hist.movie?.episode === 'Full' ? 'FULL' : `Tập ${hist.movie?.episode || '??'}`;
                      return (
                        <div key={i} className="flex justify-between items-start gap-4 text-[11px] p-2.5 rounded-lg bg-white/[0.005] border border-white/[0.02] hover:bg-white/[0.01] hover:border-white/[0.04] transition-all">
                          <div className="flex flex-col min-w-0 gap-0.5">
                            <span className="text-zinc-300 font-bold tracking-tight truncate">{hist.movie?.name || 'N/A'}</span>
                            <span className="text-neutral-300/80 text-[9px] font-semibold uppercase tracking-wider">{epLabel}</span>
                          </div>
                          <span className="text-zinc-600 text-[10px] font-medium whitespace-nowrap flex-shrink-0 mt-0.5">
                            {getRelativeTime(hist.updatedAt)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-700 italic pl-0.5">Chưa có dữ liệu lịch sử chiếu.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-20 space-y-3 opacity-30">
              <span className="text-xl">👁️</span>
              <div className="space-y-1">
                <p className="text-[9px] font-semibold text-zinc-500 uppercase tracking-widest">Giám sát thành viên</p>
                <p className="text-[11px] text-zinc-600 max-w-[190px] font-medium leading-normal">Bấm chọn một tài khoản bất kỳ bên bảng để xem chi tiết luồng hoạt động.</p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-zinc-500">Đang tải danh sách thành viên…</div>}>
      <AdminUsersContent />
    </Suspense>
  );
}
