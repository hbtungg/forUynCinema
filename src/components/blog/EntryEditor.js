'use client';

import { useRef, useState } from 'react';
import { Bold, Image as ImageIcon, Italic, Link2, X } from 'lucide-react';
import { BLOG_CATEGORIES, BLOG_LIMITS, BLOG_MOODS } from '@/lib/blog';

export default function EntryEditor({ initialEntry = null, onClose, onSubmit }) {
  const [title, setTitle] = useState(() => initialEntry?.title || '');
  const [content, setContent] = useState(() => initialEntry?.content || '');
  const [mood, setMood] = useState(() => initialEntry?.mood || 'thoughtful');
  const [category, setCategory] = useState(() => initialEntry?.category || 'nhat-ky');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const textareaRef = useRef(null);

  const insertFormat = (prefix, suffix, placeholder) => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const next = `${content.slice(0, start)}${prefix}${selected}${suffix}${content.slice(end)}`;
    setContent(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + prefix.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle) {
      setError('Vui lòng nhập tiêu đề bài viết.');
      return;
    }
    if (!cleanContent) {
      setError('Vui lòng nhập nội dung bài viết.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const result = await onSubmit({
        id: initialEntry?.id || null,
        title: cleanTitle,
        content: cleanContent,
        mood,
        category,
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

  const toolbarBtnCls =
    'inline-flex items-center gap-1 px-2 py-1 rounded-[var(--theme-radius-badge)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] hover:border-[var(--theme-border-strong)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] text-[11px] font-semibold cursor-pointer transition-colors';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialEntry ? 'Sửa Entry' : 'Viết Entry mới'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="glass-backdrop-motion fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div className="glass-dialog-motion glass-popover-surface w-full max-w-[660px] rounded-[var(--theme-radius-dialog)] text-[var(--theme-text)] overflow-hidden my-auto">
        <div className="flex items-center justify-between px-4 py-3 text-sm font-bold bg-white/[0.04] border-b border-[var(--theme-border)]">
          <span>{initialEntry ? 'Chỉnh sửa Entry' : 'Viết Entry mới'}</span>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Đóng khung soạn thảo"
            className="p-1 rounded-[var(--theme-radius-btn)] text-[var(--theme-text-muted)] outline-none hover:text-[var(--theme-text)] hover:bg-[var(--theme-surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 text-xs">
          {error && (
            <div className="px-3 py-2 rounded-[var(--theme-radius-btn)] border border-rose-500/60 bg-rose-500/10 text-rose-300 font-semibold">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="blog-entry-title" className="block font-semibold text-[var(--theme-text)]">
              Tiêu đề bài viết
            </label>
            <input
              id="blog-entry-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={BLOG_LIMITS.entryTitle}
              placeholder="VD: Một chiều mưa tháng 12..."
              disabled={saving}
              className={`${inputCls} text-sm`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="blog-entry-mood" className="block font-semibold text-[var(--theme-text)]">
                Tâm trạng hiện tại
              </label>
              <select
                id="blog-entry-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                disabled={saving}
                className={inputCls}
              >
                {BLOG_MOODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.emoji} {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="blog-entry-category" className="block font-semibold text-[var(--theme-text)]">
                Chuyên mục
              </label>
              <select
                id="blog-entry-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={saving}
                className={inputCls}
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="blog-entry-content" className="font-semibold text-[var(--theme-text)]">
                Nội dung
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => insertFormat('**', '**', 'chữ in đậm')}
                  title="In đậm"
                  className={toolbarBtnCls}
                >
                  <Bold className="size-3" /> Đậm
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('*', '*', 'chữ in nghiêng')}
                  title="In nghiêng"
                  className={toolbarBtnCls}
                >
                  <Italic className="size-3" /> Nghiêng
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('[', '](https://example.com)', 'Tên liên kết')}
                  title="Chèn liên kết"
                  className={toolbarBtnCls}
                >
                  <Link2 className="size-3" /> Link
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('![', '](https://example.com/anh.jpg)', 'Mô tả ảnh')}
                  title="Chèn ảnh từ URL"
                  className={toolbarBtnCls}
                >
                  <ImageIcon className="size-3" /> Ảnh
                </button>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              id="blog-entry-content"
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={BLOG_LIMITS.entryContent}
              placeholder="Viết vài dòng nhật ký hôm nay..."
              disabled={saving}
              className={`${inputCls} text-[13px] leading-relaxed resize-y`}
            />
            <p className="text-[11px] text-[var(--theme-text-muted)]">
              Giữ nguyên xuống dòng. Hỗ trợ **in đậm**, *in nghiêng*, [chữ](https://...) và ![mô tả](https://link-ảnh).
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--theme-border)]">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] hover:bg-[var(--theme-surface-hover)] text-xs font-semibold cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] text-xs font-semibold cursor-pointer transition hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Đang đăng...' : initialEntry ? 'Lưu thay đổi' : 'Đăng Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
