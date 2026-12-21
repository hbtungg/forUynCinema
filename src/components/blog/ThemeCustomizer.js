'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { BLOG_LIMITS } from '@/lib/blog';

/**
 * Modal "Sửa thông tin Blog" synced with Uynflix global theme tokens.
 * Allows editing blog title, subtitle, bio, motto, hobbies, and background music.
 */
export default function ThemeCustomizer({ blog, onClose, onSave }) {
  const [blogTitle, setBlogTitle] = useState(() => blog?.blogTitle || '');
  const [blogSubtitle, setBlogSubtitle] = useState(() => blog?.blogSubtitle || '');
  const [bio, setBio] = useState(() => blog?.bio || '');
  const [motto, setMotto] = useState(() => blog?.motto || '');
  const [hobbies, setHobbies] = useState(() => blog?.hobbies || '');
  const [musicTitle, setMusicTitle] = useState(() => blog?.music?.title || '');
  const [musicUrl, setMusicUrl] = useState(() => blog?.music?.url || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    if (saving) return;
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
      });
      if (result?.error) {
        setError(result.error);
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-container)] text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)] border border-[var(--theme-border)] text-xs transition-[border-color,box-shadow] focus:outline-none focus:border-[var(--theme-focus-ring)] focus:ring-2 focus:ring-[var(--theme-focus-ring)]/40 disabled:opacity-50';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sửa thông tin Blog"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="glass-backdrop-motion fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div className="glass-dialog-motion glass-popover-surface w-full max-w-[600px] max-h-[90dvh] flex flex-col rounded-[var(--theme-radius-dialog)] text-[var(--theme-text)] overflow-hidden my-auto">
        <div className="flex items-center justify-between px-4 py-3 text-sm font-bold bg-white/[0.04] border-b border-[var(--theme-border)] shrink-0">
          <span>Sửa thông tin Blog</span>
          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            aria-label="Đóng hộp thoại"
            className="p-1 rounded-[var(--theme-radius-btn)] text-[var(--theme-text-muted)] outline-none hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {error && (
            <div className="px-3 py-2 rounded-[var(--theme-radius-btn)] border border-rose-500/60 bg-rose-500/10 text-rose-300 font-semibold">
              {error}
            </div>
          )}

          {/* 1. Tiêu đề & Mô tả */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--theme-text-muted)]">
              Tiêu đề &amp; Giới thiệu
            </h3>

            <div className="space-y-1">
              <label htmlFor="blog-title-input" className="block font-semibold text-[var(--theme-text)]">
                Tiêu đề Blog
              </label>
              <input
                id="blog-title-input"
                type="text"
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                maxLength={BLOG_LIMITS.blogTitle}
                placeholder="VD: Góc nhỏ của Mọt Phim..."
                disabled={saving}
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="blog-subtitle-input" className="block font-semibold text-[var(--theme-text)]">
                Dòng mô tả ngắn
              </label>
              <input
                id="blog-subtitle-input"
                type="text"
                value={blogSubtitle}
                onChange={(e) => setBlogSubtitle(e.target.value)}
                maxLength={BLOG_LIMITS.blogSubtitle}
                placeholder="Lưu giữ vài dòng nhật ký & kỷ niệm nhỏ..."
                disabled={saving}
                className={inputCls}
              />
            </div>
          </div>

          {/* 2. Thông tin cá nhân trên cột Profile */}
          <div className="space-y-3 pt-3 border-t border-[var(--theme-border)]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--theme-text-muted)]">
              Hồ sơ công khai (hiển thị trên /blog/[username])
            </h3>

            <div className="space-y-1">
              <label htmlFor="blog-bio-input" className="block font-semibold text-[var(--theme-text)]">
                Giới thiệu ngắn (Bio)
              </label>
              <textarea
                id="blog-bio-input"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={BLOG_LIMITS.bio}
                placeholder="Vài dòng về bản thân, gu phim yêu thích..."
                disabled={saving}
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="blog-motto-input" className="block font-semibold text-[var(--theme-text)]">
                  Châm ngôn
                </label>
                <input
                  id="blog-motto-input"
                  type="text"
                  value={motto}
                  onChange={(e) => setMotto(e.target.value)}
                  maxLength={BLOG_LIMITS.motto}
                  placeholder="VD: Phim hay là phải xem cùng nhau"
                  disabled={saving}
                  className={inputCls}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="blog-hobbies-input" className="block font-semibold text-[var(--theme-text)]">
                  Sở thích
                </label>
                <input
                  id="blog-hobbies-input"
                  type="text"
                  value={hobbies}
                  onChange={(e) => setHobbies(e.target.value)}
                  maxLength={BLOG_LIMITS.hobbies}
                  placeholder="VD: Anime, Sci-Fi, Lo-fi..."
                  disabled={saving}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* 3. Góc Nhạc */}
          <div className="space-y-3 pt-3 border-t border-[var(--theme-border)]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--theme-text-muted)]">
              Góc Nhạc (Tùy chọn)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="blog-music-title" className="block font-semibold text-[var(--theme-text)]">
                  Tên bài hát
                </label>
                <input
                  id="blog-music-title"
                  type="text"
                  value={musicTitle}
                  onChange={(e) => setMusicTitle(e.target.value)}
                  maxLength={BLOG_LIMITS.musicTitle}
                  placeholder="VD: Nhạc nền góc nhỏ"
                  disabled={saving}
                  className={inputCls}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="blog-music-url" className="block font-semibold text-[var(--theme-text)]">
                  Link nhạc (MP3, YouTube, Spotify)
                </label>
                <input
                  id="blog-music-url"
                  type="url"
                  value={musicUrl}
                  onChange={(e) => setMusicUrl(e.target.value)}
                  maxLength={BLOG_LIMITS.urlMax}
                  placeholder="https://..."
                  disabled={saving}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--theme-border)]">
            <button
              type="button"
              disabled={saving}
              onClick={handleClose}
              className="px-3.5 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] hover:bg-[var(--theme-surface-hover)] text-xs font-semibold cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] text-xs font-semibold cursor-pointer transition hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
