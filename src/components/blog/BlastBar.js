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
    <section
      className="rounded-[4px] px-3.5 py-2.5 text-[12px]"
      style={{
        backgroundColor: 'var(--blog-box-bg)',
        backgroundImage: 'var(--blog-blast-gradient)',
        borderWidth: '1px',
        borderStyle: 'var(--blog-border-style)',
        borderColor: 'var(--blog-border)',
      }}
    >
      {editing ? (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <span className="inline-flex items-center gap-1 font-bold shrink-0" style={{ color: 'var(--blog-link)' }}>
            <Megaphone className="size-3.5" aria-hidden="true" />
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
            className="flex-1 min-w-0 px-2.5 py-1.5 text-[12px] rounded-[3px] focus:outline-none"
            style={{
              backgroundColor: 'var(--blog-box-bg)',
              color: 'var(--blog-text)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] text-[11px] font-bold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--blog-titlebar-bg)',
                color: 'var(--blog-titlebar-text)',
              }}
            >
              <Check className="size-3" aria-hidden="true" />
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[11px] font-bold cursor-pointer"
              style={{
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-border)',
              }}
            >
              <X className="size-3" aria-hidden="true" />
              Hủy
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 break-words flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span
              className="inline-flex items-center gap-1 font-extrabold shrink-0"
              style={{ color: 'var(--blog-link)' }}
            >
              <Megaphone className="size-3.5 translate-y-[1px]" aria-hidden="true" />
              Blast:
            </span>
            {blastText ? (
              <>
                <span className="font-medium">&ldquo;{blastText}&rdquo;</span>
                {blastTime && (
                  <span className="text-[11px] opacity-70">({blastTime})</span>
                )}
              </>
            ) : (
              <span className="italic opacity-75">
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
              className="inline-flex items-center gap-1 shrink-0 text-[11px] font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--blog-link)' }}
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
