'use client';

import { useState, useSyncExternalStore } from 'react';
import { CalendarDays, Check, Eye, EyeOff, KeyRound, Loader2, Palette, RotateCcw, Shield, User } from 'lucide-react';
import { ThemeButton, ThemeInput, toast, useTheme } from '@/components/theme';

const AUTO_NEXT_STORAGE_KEY = 'uynflix:autoNextEpisode';
const AUTO_NEXT_CHANGE_EVENT = 'uyn:auto-next-change';

function subscribeAutoNext(callback) {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event) => {
    if (!event.key || event.key === AUTO_NEXT_STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(AUTO_NEXT_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(AUTO_NEXT_CHANGE_EVENT, callback);
  };
}

function getAutoNextSnapshot() {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(AUTO_NEXT_STORAGE_KEY);
    return saved === null ? true : saved !== '0';
  } catch {
    return true;
  }
}

function formatJoinDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN');
}

export default function AccountSettingsTab({
  initialName = '',
  email = '',
  createdAt = null,
  hideFromLeaderboard = false,
  savingPrivacy = false,
  onTogglePrivacy,
  onNameUpdated,
}) {
  const { theme, defaultTheme, isCustomTheme, themes, setTheme, resetTheme } = useTheme();
  const autoNext = useSyncExternalStore(subscribeAutoNext, getAutoNextSnapshot, () => true);

  const handleToggleAutoNext = () => {
    const next = !autoNext;
    try {
      window.localStorage.setItem(AUTO_NEXT_STORAGE_KEY, next ? '1' : '0');
    } catch {}
    window.dispatchEvent(new Event(AUTO_NEXT_CHANGE_EVENT));
    toast(next ? 'Đã bật tự động chuyển tập tiếp theo' : 'Đã tắt tự động chuyển tập tiếp theo');
  };

  // Display name state (null draft falls back to latest initialName without effect sync)
  const [draftName, setDraftName] = useState(null);
  const [savingName, setSavingName] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const displayName = draftName ?? initialName;
  const trimmedName = displayName.trim().replace(/\s+/g, ' ');
  const nameChanged = trimmedName !== (initialName || '').trim();

  const handleSaveName = async (event) => {
    event.preventDefault();
    if (savingName) return;

    if (trimmedName.length < 2 || trimmedName.length > 40) {
      toast('Tên hiển thị phải từ 2 đến 40 ký tự.');
      return;
    }

    setSavingName(true);
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.name) {
        throw new Error(data?.error || 'Không thể cập nhật tên hiển thị.');
      }

      setDraftName(null);
      await onNameUpdated?.(data.name);
      toast('Đã cập nhật tên hiển thị thành công!');
    } catch (err) {
      toast(err?.message || 'Lỗi khi cập nhật tên hiển thị.');
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (savingPassword) return;

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast('Vui lòng điền đầy đủ các ô mật khẩu.');
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      toast('Mật khẩu mới phải từ 6 đến 128 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast('Xác nhận mật khẩu mới chưa khớp.');
      return;
    }
    if (newPassword === currentPassword) {
      toast('Mật khẩu mới phải khác mật khẩu hiện tại.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch('/api/users/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể đổi mật khẩu.');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast(data?.message || 'Đổi mật khẩu thành công!');
    } catch (err) {
      toast(err?.message || 'Lỗi khi đổi mật khẩu.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
      {/* 1. THÔNG TIN CÁ NHÂN */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 flex flex-col gap-4">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--theme-text)]">
            <User className="size-4 text-[var(--theme-text-muted)]" aria-hidden="true" />
            Thông tin cá nhân
          </h2>
          <p className="text-xs text-[var(--theme-text-muted)]">
            Tên hiển thị sẽ đồng bộ trên hồ sơ, bình luận, Bảng Xếp Hạng và Watch Party.
          </p>
        </div>

        <form onSubmit={handleSaveName} className="flex flex-1 flex-col gap-3.5">
          <div className="space-y-1.5">
            <label htmlFor="account-display-name" className="block text-xs font-medium text-[var(--theme-text)]">
              Tên hiển thị
            </label>
            <ThemeInput
              id="account-display-name"
              size="md"
              value={displayName}
              onValueChange={setDraftName}
              placeholder="Nhập tên hiển thị (2 - 40 ký tự)"
              maxLength={40}
              clearable={false}
              disabled={savingName}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="account-email" className="block text-xs font-medium text-[var(--theme-text-muted)]">
              Email đăng nhập
            </label>
            <input
              id="account-email"
              type="email"
              value={email}
              disabled
              readOnly
              className="h-10 w-full rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.03] px-4 text-sm text-[var(--theme-text-muted)] opacity-75 cursor-not-allowed"
            />
          </div>

          {createdAt && formatJoinDate(createdAt) && (
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--theme-text-muted)] tabular-nums">
              <CalendarDays className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
              Tham gia Uynflix từ ngày {formatJoinDate(createdAt)}
            </p>
          )}

          <div className="mt-auto pt-2">
            <ThemeButton
              type="submit"
              size="md"
              material="tinted"
              disabled={savingName || !nameChanged || trimmedName.length < 2}
              className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)] disabled:opacity-45"
              icon={savingName ? <Loader2 className="size-4 animate-spin" /> : undefined}
            >
              {savingName ? 'Đang lưu…' : 'Lưu tên hiển thị'}
            </ThemeButton>
          </div>
        </form>
      </section>

      {/* 2. ĐỔI MẬT KHẨU */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--theme-text)]">
              <KeyRound className="size-4 text-[var(--theme-text-muted)]" aria-hidden="true" />
              Đổi mật khẩu
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Sử dụng mật khẩu tối thiểu 6 ký tự để bảo vệ tài khoản của bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] px-3 text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:border-[var(--theme-border-strong)] cursor-pointer shrink-0 transition-colors"
          >
            {showPasswords ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            {showPasswords ? 'Ẩn' : 'Hiện'}
          </button>
        </div>

        <form onSubmit={handleChangePassword} className="flex flex-1 flex-col gap-3">
          <div className="space-y-1">
            <label htmlFor="account-current-pw" className="block text-xs font-medium text-[var(--theme-text)]">
              Mật khẩu hiện tại
            </label>
            <ThemeInput
              id="account-current-pw"
              size="md"
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onValueChange={setCurrentPassword}
              placeholder="Nhập mật khẩu hiện tại"
              autoComplete="current-password"
              clearable={false}
              disabled={savingPassword}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="account-new-pw" className="block text-xs font-medium text-[var(--theme-text)]">
              Mật khẩu mới
            </label>
            <ThemeInput
              id="account-new-pw"
              size="md"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onValueChange={setNewPassword}
              placeholder="Ít nhất 6 ký tự"
              autoComplete="new-password"
              clearable={false}
              disabled={savingPassword}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="account-confirm-pw" className="block text-xs font-medium text-[var(--theme-text)]">
              Xác nhận mật khẩu mới
            </label>
            <ThemeInput
              id="account-confirm-pw"
              size="md"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onValueChange={setConfirmPassword}
              placeholder="Nhập lại mật khẩu mới"
              autoComplete="new-password"
              clearable={false}
              disabled={savingPassword}
            />
          </div>

          <div className="mt-auto pt-2">
            <ThemeButton
              type="submit"
              size="md"
              material="tinted"
              disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
              className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)] disabled:opacity-45"
              icon={savingPassword ? <Loader2 className="size-4 animate-spin" /> : undefined}
            >
              {savingPassword ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
            </ThemeButton>
          </div>
        </form>
      </section>

      {/* 3. QUYỀN RIÊNG TƯ & PHÁT PHIM */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-3">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--theme-text)]">
            <Shield className="size-4 text-[var(--theme-text-muted)]" aria-hidden="true" />
            Quyền riêng tư &amp; Trải nghiệm xem
          </h2>
          <p className="text-xs text-[var(--theme-text-muted)]">
            Kiểm soát hiển thị hoạt động cộng đồng và thói quen phát phim trên thiết bị này.
          </p>
        </div>

        <div className="divide-y divide-[var(--theme-border)]">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-medium text-[var(--theme-text)]">
                Ẩn khỏi Bảng Xếp Hạng công khai
              </p>
              <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                Bạn vẫn tích lũy XP và mở khóa thành tựu bình thường nhưng sẽ không hiện tên trên BXH tuần/tháng.
              </p>
            </div>
            <button
              type="button"
              disabled={savingPrivacy}
              onClick={onTogglePrivacy}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${
                hideFromLeaderboard ? 'bg-emerald-500' : 'bg-[var(--theme-progress-track)]'
              }`}
              role="switch"
              aria-checked={Boolean(hideFromLeaderboard)}
              aria-label="Ẩn khỏi bảng xếp hạng"
            >
              <span
                className={`inline-block size-5 transform rounded-full bg-white shadow transition-transform ${
                  hideFromLeaderboard ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-medium text-[var(--theme-text)]">
                Tự động chuyển tập tiếp theo
              </p>
              <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                Tự đếm ngược và phát tập kế tiếp khi xem hết tập hiện tại (đồng bộ với trình phát).
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleAutoNext}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                autoNext ? 'bg-emerald-500' : 'bg-[var(--theme-progress-track)]'
              }`}
              role="switch"
              aria-checked={autoNext}
              aria-label="Tự động chuyển tập tiếp theo"
            >
              <span
                className={`inline-block size-5 transform rounded-full bg-white shadow transition-transform ${
                  autoNext ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 4. GIAO DIỆN HIỂN THỊ */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--theme-text)]">
              <Palette className="size-4 text-[var(--theme-text-muted)]" aria-hidden="true" />
              Giao diện hiển thị
            </h2>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Chọn phong cách giao diện yêu thích cho riêng thiết bị này.
            </p>
          </div>
          {isCustomTheme && (
            <button
              type="button"
              onClick={() => {
                resetTheme();
                toast('Đã khôi phục giao diện mặc định.');
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.04] px-3 text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] cursor-pointer transition-colors"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Mặc định
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {themes.map((item) => {
            const selected = theme === item.id;
            const isSystemDefault = defaultTheme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTheme(item.id);
                  toast(`Đã chuyển sang giao diện ${item.label}`);
                }}
                className={`flex min-h-[56px] items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-[var(--theme-border-strong)] bg-white/[0.07]'
                    : 'border-[var(--theme-border)] bg-white/[0.02] hover:border-[var(--theme-border-strong)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border"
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
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--theme-text)]">
                    <span className="truncate">{item.label}</span>
                    {isSystemDefault && (
                      <span className="rounded-full border border-[var(--theme-border)] bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-[var(--theme-text-muted)]">
                        Mặc định
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-[var(--theme-text-muted)]">
                    {item.description}
                  </span>
                </span>
                {selected && (
                  <Check className="size-4 shrink-0 text-[var(--theme-text)]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
