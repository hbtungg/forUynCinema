'use client';

import { useState } from 'react';
import { Check, Megaphone, Pencil, X } from 'lucide-react';
import { BLOG_LIMITS, formatBlastTimestamp } from '@/lib/blog';

export default function BlastBar({ blast, isOwner, onSaveBlast }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const blastText = blast?.text || '';
  const blastTime = blast?.updatedAt ? formatBlastTimestamp(blast.updatedAt) : '';

  const startEdit = () => {
    setDraft(blastText);
    setEditing(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const ok = await onSaveBlast(draft.trim());
      if (ok) setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[var(--theme-radius-card)] cinema-panel px-4 py-3 text-xs">
      {editing ? (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--theme-text)] shrink-0">
            <Megaphone className="size-3.5 text-[var(--theme-accent)]" aria-hidden="true" />
            Blast:
          </span>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={BLOG_LIMITS.blast}
            placeholder="Viết 1 dòng tâm trạng ngắn (để trống để xóa Blast)..."
            autoFocus
            disabled={saving}
            className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-container)] text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)] border border-[var(--theme-border)] focus:outline-none focus:border-[var(--theme-border-strong)]"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Check className="size-3" aria-hidden="true" />
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[var(--theme-radius-btn)] bg-[var(--theme-surface-elevated)] text-[var(--theme-text)] border border-[var(--theme-border)] text-xs font-semibold cursor-pointer"
            >
              <X className="size-3" aria-hidden="true" />
              Hủy
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 break-words flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--theme-text)] shrink-0">
              <Megaphone className="size-3.5 text-[var(--theme-accent)] translate-y-[1px]" aria-hidden="true" />
              Blast:
            </span>
            {blastText ? (
              <>
                <span className="font-medium text-[var(--theme-text)]">&ldquo;{blastText}&rdquo;</span>
                {blastTime && (
                  <span className="text-[11px] text-[var(--theme-text-muted)]">({blastTime})</span>
                )}
              </>
            ) : (
              <span className="italic text-[var(--theme-text-muted)]">
                {isOwner
                  ? 'Chưa có Blast nào. Bấm "Sửa" để viết 1 dòng tâm trạng hôm nay...'
                  : 'Chưa cập nhật Blast.'}
              </span>
            )}
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1 shrink-0 text-[11px] font-semibold text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:underline cursor-pointer transition-colors"
            >
              <Pencil className="size-3" aria-hidden="true" />
              Sửa
            </button>
          )}
        </div>
      )}
    </section>
  );
}
