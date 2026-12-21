'use client';

import { useState } from 'react';
import { Check, Megaphone, Pencil, X } from 'lucide-react';
import { BLOG_LIMITS, formatBlastTimestamp } from '@/lib/blog';
import { ThemeButton, ThemeInput } from '@/components/theme';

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
    <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--theme-border)] text-xs">
      {editing ? (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--theme-text-muted)] shrink-0">
            <Megaphone className="size-3.5" aria-hidden="true" />
            Trạng thái
          </span>
          <div className="flex-1 min-w-0">
            <ThemeInput
              size="sm"
              value={draft}
              onValueChange={setDraft}
              maxLength={BLOG_LIMITS.blast}
              placeholder="Viết một dòng trạng thái ngắn (để trống để xóa)…"
              autoFocus
              clearable={false}
              disabled={saving}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeButton
              type="submit"
              size="sm"
              material="tinted"
              disabled={saving}
              className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]"
              icon={<Check className="size-3.5" aria-hidden="true" />}
              iconPosition="start"
            >
              {saving ? 'Đang lưu…' : 'Lưu'}
            </ThemeButton>
            <ThemeButton
              type="button"
              size="sm"
              material="clear"
              disabled={saving}
              onClick={() => setEditing(false)}
              icon={<X className="size-3.5" aria-hidden="true" />}
              iconPosition="start"
            >
              Hủy
            </ThemeButton>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 break-words flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--theme-text-muted)] shrink-0">
              <Megaphone className="size-3.5 translate-y-[1px] opacity-80" aria-hidden="true" />
              Blast
            </span>
            {blastText ? (
              <>
                <span className="text-[var(--theme-text)]/95">&ldquo;{blastText}&rdquo;</span>
                {blastTime && (
                  <span className="text-[11px] text-[var(--theme-text-muted)] tabular-nums">
                    {blastTime}
                  </span>
                )}
              </>
            ) : (
              <span className="text-[var(--theme-text-muted)]">
                {isOwner
                  ? 'Chưa có trạng thái. Bấm Sửa để chia sẻ một dòng ngắn.'
                  : 'Chưa cập nhật trạng thái.'}
              </span>
            )}
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex min-h-[32px] items-center gap-1 shrink-0 rounded-[var(--theme-radius-control)] px-2.5 text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-white/[0.06] cursor-pointer transition-colors"
            >
              <Pencil className="size-3" aria-hidden="true" />
              Sửa
            </button>
          )}
        </div>
      )}
    </div>
  );
}
