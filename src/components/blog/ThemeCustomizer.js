'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import {
  BLOG_BORDER_STYLES,
  BLOG_FONTS,
  BLOG_LIMITS,
  BLOG_PRESET_LIST,
  normalizeBlogTheme,
} from '@/lib/blog';

export default function ThemeCustomizer({
  blog,
  onClose,
  onPreviewTheme,
  onSave,
}) {
  const [blogTitle, setBlogTitle] = useState(() => blog?.blogTitle || '');
  const [blogSubtitle, setBlogSubtitle] = useState(() => blog?.blogSubtitle || '');
  const [bio, setBio] = useState(() => blog?.bio || '');
  const [motto, setMotto] = useState(() => blog?.motto || '');
  const [hobbies, setHobbies] = useState(() => blog?.hobbies || '');
  const [musicTitle, setMusicTitle] = useState(() => blog?.music?.title || '');
  const [musicUrl, setMusicUrl] = useState(() => blog?.music?.url || '');
  const [theme, setTheme] = useState(() => normalizeBlogTheme(blog?.theme));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateThemeField = (patch) => {
    setTheme((prev) => {
      const next = { ...prev, ...patch };
      onPreviewTheme?.(next);
      return next;
    });
  };

  const applyPreset = (preset) => {
    const next = {
      ...preset.theme,
      headerBannerUrl: theme.headerBannerUrl,
      pageBgImageUrl: theme.pageBgImageUrl,
    };
    setTheme(next);
    onPreviewTheme?.(next);
  };

  const handleClose = () => {
    if (saving) return;
    onPreviewTheme?.(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const result = await onSave({
        blogTitle: blogTitle.trim(),
        blogSubtitle: blogSubtitle.trim(),
        bio: bio.trim(),
        motto: motto.trim(),
        hobbies: hobbies.trim(),
        music: {
          title: musicTitle.trim(),
          url: musicUrl.trim(),
        },
        theme,
      });
      if (result?.error) {
        setError(result.error);
      } else {
        onPreviewTheme?.(null);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    backgroundColor: 'var(--blog-page-bg)',
    color: 'var(--blog-text)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'var(--blog-border)',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trang trí Blog"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-5 overflow-y-auto"
    >
      <div
        className="w-full max-w-[740px] max-h-[90dvh] flex flex-col rounded-[2px] overflow-hidden my-auto"
        style={{
          backgroundColor: 'var(--blog-box-bg)',
          color: 'var(--blog-text)',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'var(--blog-border)',
          fontFamily: 'var(--blog-font)',
        }}
      >
        <div
          className="flex items-center justify-between px-3 py-2 text-[13px] font-bold shrink-0"
          style={{
            backgroundColor: 'var(--blog-titlebar-bg)',
            color: 'var(--blog-titlebar-text)',
          }}
        >
          <span>Trang trí Blog &amp; Thông tin cá nhân</span>
          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            aria-label="Đóng bảng trang trí"
            className="p-0.5 hover:opacity-80 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 space-y-4 text-[12px]">
          {error && (
            <div className="px-2.5 py-1.5 rounded-[2px] border border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-300 font-bold">
              {error}
            </div>
          )}

          {/* 1. PRESETS */}
          <div className="space-y-2">
            <h3 className="font-bold text-[13px]">1. Chọn nhanh giao diện mẫu (Preset)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BLOG_PRESET_LIST.map((preset) => {
                const active = theme.preset === preset.id;
                const isSync = Boolean(preset.syncWithAppTheme);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`flex items-center gap-2.5 p-2 text-left rounded-[2px] cursor-pointer transition-opacity hover:opacity-90 ${
                      isSync ? 'sm:col-span-2' : ''
                    }`}
                    style={
                      isSync
                        ? {
                            backgroundColor: 'var(--theme-surface)',
                            color: 'var(--theme-text)',
                            borderWidth: active ? '2px' : '1px',
                            borderStyle: 'solid',
                            borderColor: active ? 'var(--theme-accent)' : 'var(--theme-border-strong)',
                          }
                        : {
                            backgroundColor: preset.theme.moduleBgColor,
                            color: preset.theme.textColor,
                            borderWidth: active ? '2px' : '1px',
                            borderStyle: preset.theme.borderStyle,
                            borderColor: active ? preset.theme.titleBarBgColor : preset.theme.borderColor,
                          }
                    }
                  >
                    <span
                      className="size-7 shrink-0 rounded-[2px] border"
                      style={
                        isSync
                          ? {
                              backgroundColor: 'var(--theme-accent)',
                              borderColor: 'var(--theme-border-strong)',
                            }
                          : {
                              backgroundColor: preset.theme.titleBarBgColor,
                              borderColor: preset.theme.borderColor,
                            }
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-[12px] truncate">{preset.label}</span>
                      <span className="block text-[10px] opacity-75 truncate">{preset.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. HEADER & PROFILE INFO */}
          <div
            className="space-y-2.5 pt-3"
            style={{
              borderTopWidth: '1px',
              borderTopStyle: 'var(--blog-border-style)',
              borderTopColor: 'var(--blog-border)',
            }}
          >
            <h3 className="font-bold text-[13px]">2. Tiêu đề, Ảnh bìa &amp; Hồ sơ Sidebar</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block font-bold">Tiêu đề Blog</label>
                <input
                  type="text"
                  value={blogTitle}
                  onChange={(e) => setBlogTitle(e.target.value)}
                  maxLength={BLOG_LIMITS.blogTitle}
                  className="w-full px-2 py-1 rounded-[2px]"
                  style={inputStyle}
                />
              </div>
              <div className="space-y-1">
                <label className="block font-bold">Dòng mô tả phụ</label>
                <input
                  type="text"
                  value={blogSubtitle}
                  onChange={(e) => setBlogSubtitle(e.target.value)}
                  maxLength={BLOG_LIMITS.blogSubtitle}
                  className="w-full px-2 py-1 rounded-[2px]"
                  style={inputStyle}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-bold">Ảnh bìa đầu trang (Header Banner URL)</label>
              <input
                type="url"
                value={theme.headerBannerUrl}
                onChange={(e) => updateThemeField({ headerBannerUrl: e.target.value })}
                placeholder="https://... (để trống nếu dùng nền màu cổ điển)"
                className="w-full px-2 py-1 rounded-[2px]"
                style={inputStyle}
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold">Giới thiệu ngắn (Bio)</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={BLOG_LIMITS.bio}
                placeholder="Vài dòng giới thiệu bản thân..."
                className="w-full px-2 py-1 rounded-[2px] resize-y"
                style={inputStyle}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block font-bold">Châm ngôn (tùy chọn)</label>
                <input
                  type="text"
                  value={motto}
                  onChange={(e) => setMotto(e.target.value)}
                  maxLength={BLOG_LIMITS.motto}
                  placeholder="VD: Chậm lại một nhịp..."
                  className="w-full px-2 py-1 rounded-[2px]"
                  style={inputStyle}
                />
              </div>
              <div className="space-y-1">
                <label className="block font-bold">Sở thích (tùy chọn)</label>
                <input
                  type="text"
                  value={hobbies}
                  onChange={(e) => setHobbies(e.target.value)}
                  maxLength={BLOG_LIMITS.hobbies}
                  placeholder="VD: Xem phim đêm, nhạc Trịnh, cà phê..."
                  className="w-full px-2 py-1 rounded-[2px]"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* 3. MUSIC BOX */}
          <div
            className="space-y-2.5 pt-3"
            style={{
              borderTopWidth: '1px',
              borderTopStyle: 'var(--blog-border-style)',
              borderTopColor: 'var(--blog-border)',
            }}
          >
            <h3 className="font-bold text-[13px]">3. Góc Nhạc nền (tùy chọn)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block font-bold">Tên bài hát</label>
                <input
                  type="text"
                  value={musicTitle}
                  onChange={(e) => setMusicTitle(e.target.value)}
                  maxLength={BLOG_LIMITS.musicTitle}
                  placeholder="VD: Mưa Phi Trường - Lam Trường"
                  className="w-full px-2 py-1 rounded-[2px]"
                  style={inputStyle}
                />
              </div>
              <div className="space-y-1">
                <label className="block font-bold">Link nhạc (MP3 / YouTube / Spotify)</label>
                <input
                  type="url"
                  value={musicUrl}
                  onChange={(e) => setMusicUrl(e.target.value)}
                  placeholder="https://... (để trống để ẩn Góc Nhạc)"
                  className="w-full px-2 py-1 rounded-[2px]"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* 4. MANUAL THEME COLORS, PATTERN, BORDER & FONT */}
          <div
            className="space-y-2.5 pt-3"
            style={{
              borderTopWidth: '1px',
              borderTopStyle: 'var(--blog-border-style)',
              borderTopColor: 'var(--blog-border)',
            }}
          >
            <h3 className="font-bold text-[13px]">4. Tùy chỉnh thủ công (Màu sắc, Nền lặp, Viền &amp; Font)</h3>

            <div className="space-y-1">
              <label className="block font-bold">Ảnh nền lặp lại (Tiled Background URL)</label>
              <input
                type="url"
                value={theme.pageBgImageUrl}
                onChange={(e) => updateThemeField({ pageBgImageUrl: e.target.value, preset: 'custom' })}
                placeholder="https://... (để trống để dùng màu nền trơn)"
                className="w-full px-2 py-1 rounded-[2px]"
                style={inputStyle}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <ColorField
                label="Màu nền trang"
                value={theme.pageBgColor}
                onChange={(v) => updateThemeField({ pageBgColor: v, preset: 'custom' })}
              />
              <ColorField
                label="Màu nền hộp module"
                value={theme.moduleBgColor}
                onChange={(v) => updateThemeField({ moduleBgColor: v, preset: 'custom' })}
              />
              <ColorField
                label="Màu thanh tiêu đề"
                value={theme.titleBarBgColor}
                onChange={(v) => updateThemeField({ titleBarBgColor: v, preset: 'custom' })}
              />
              <ColorField
                label="Màu chữ tiêu đề"
                value={theme.titleBarTextColor}
                onChange={(v) => updateThemeField({ titleBarTextColor: v, preset: 'custom' })}
              />
              <ColorField
                label="Màu chữ chính"
                value={theme.textColor}
                onChange={(v) => updateThemeField({ textColor: v, preset: 'custom' })}
              />
              <ColorField
                label="Màu viền hộp"
                value={theme.borderColor}
                onChange={(v) => updateThemeField({ borderColor: v, preset: 'custom' })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="space-y-1">
                <label className="block font-bold">Kiểu viền hộp</label>
                <select
                  value={theme.borderStyle}
                  onChange={(e) => updateThemeField({ borderStyle: e.target.value, preset: 'custom' })}
                  className="w-full px-2 py-1.5 rounded-[2px]"
                  style={inputStyle}
                >
                  {BLOG_BORDER_STYLES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-bold">Font chữ cổ điển</label>
                <select
                  value={theme.fontFamily}
                  onChange={(e) => updateThemeField({ fontFamily: e.target.value, preset: 'custom' })}
                  className="w-full px-2 py-1.5 rounded-[2px]"
                  style={inputStyle}
                >
                  {BLOG_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={handleClose}
              className="px-3 py-1.5 rounded-[2px] text-[12px] font-bold cursor-pointer"
              style={{
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-border)',
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-[2px] text-[12px] font-bold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--blog-titlebar-bg)',
                color: 'var(--blog-titlebar-text)',
              }}
            >
              {saving ? 'Đang lưu...' : 'Lưu giao diện'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[2px] cursor-pointer"
      style={{
        backgroundColor: 'var(--blog-page-bg)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'var(--blog-border)',
      }}
    >
      <span className="text-[11px] font-bold truncate">{label}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="size-6 shrink-0 cursor-pointer border-0 bg-transparent p-0"
      />
    </label>
  );
}
