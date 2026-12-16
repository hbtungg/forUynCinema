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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialEntry ? 'Sửa Entry' : 'Viết Entry mới'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 sm:p-5 overflow-y-auto"
    >
      <div
        className="w-full max-w-[660px] rounded-[2px] overflow-hidden my-auto"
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
          className="flex items-center justify-between px-3 py-2 text-[13px] font-bold"
          style={{
            backgroundColor: 'var(--blog-titlebar-bg)',
            color: 'var(--blog-titlebar-text)',
          }}
        >
          <span>{initialEntry ? 'Chỉnh sửa Entry' : 'Viết Entry mới'}</span>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Đóng khung soạn thảo"
            className="p-0.5 hover:opacity-80 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-[12px]">
          {error && (
            <div className="px-2.5 py-1.5 rounded-[2px] border border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-300 font-bold">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="blog-entry-title" className="block font-bold">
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
              className="w-full px-2.5 py-1.5 rounded-[2px] text-[13px] focus:outline-none"
              style={{
                backgroundColor: 'var(--blog-page-bg)',
                color: 'var(--blog-text)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-border)',
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="blog-entry-mood" className="block font-bold">
                Tâm trạng hiện tại
              </label>
              <select
                id="blog-entry-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                disabled={saving}
                className="w-full px-2 py-1.5 rounded-[2px] text-[12px] focus:outline-none"
                style={{
                  backgroundColor: 'var(--blog-page-bg)',
                  color: 'var(--blog-text)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--blog-border)',
                }}
              >
                {BLOG_MOODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.emoji} {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="blog-entry-category" className="block font-bold">
                Chuyên mục
              </label>
              <select
                id="blog-entry-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={saving}
                className="w-full px-2 py-1.5 rounded-[2px] text-[12px] focus:outline-none"
                style={{
                  backgroundColor: 'var(--blog-page-bg)',
                  color: 'var(--blog-text)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--blog-border)',
                }}
              >
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="blog-entry-content" className="font-bold">
                Nội dung
              </label>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertFormat('**', '**', 'chữ in đậm')}
                  title="In đậm"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[11px] font-bold cursor-pointer hover:opacity-80"
                  style={{ borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--blog-border)' }}
                >
                  <Bold className="size-3" /> Đậm
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('*', '*', 'chữ in nghiêng')}
                  title="In nghiêng"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[11px] font-bold cursor-pointer hover:opacity-80"
                  style={{ borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--blog-border)' }}
                >
                  <Italic className="size-3" /> Nghiêng
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('[', '](https://example.com)', 'Tên liên kết')}
                  title="Chèn liên kết"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[11px] font-bold cursor-pointer hover:opacity-80"
                  style={{ borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--blog-border)' }}
                >
                  <Link2 className="size-3" /> Link
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('![', '](https://example.com/anh.jpg)', 'Mô tả ảnh')}
                  title="Chèn ảnh từ URL"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[11px] font-bold cursor-pointer hover:opacity-80"
                  style={{ borderWidth: '1px', borderStyle: 'solid', borderColor: 'var(--blog-border)' }}
                >
                  <ImageIcon className="size-3" /> Ảnh
                </button>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              id="blog-entry-content"
              rows={10}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={BLOG_LIMITS.entryContent}
              placeholder="Viết vài dòng nhật ký hôm nay..."
              disabled={saving}
              className="w-full px-2.5 py-2 rounded-[2px] text-[13px] leading-relaxed focus:outline-none resize-y"
              style={{
                backgroundColor: 'var(--blog-page-bg)',
                color: 'var(--blog-text)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-border)',
              }}
            />
            <p className="text-[11px] opacity-65">
              Giữ nguyên xuống dòng. Hỗ trợ **in đậm**, *in nghiêng*, [chữ](https://...) và ![mô tả](https://link-ảnh).
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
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
              {saving ? 'Đang đăng...' : initialEntry ? 'Lưu thay đổi' : 'Đăng Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
