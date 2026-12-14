'use client';

import { memo, useEffect, useRef } from 'react';
import { AlertCircle, Crown, MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';

function formatTime(isoString) {
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function WatchPartyChat({
  messages,
  hostId,
  currentUserId,
  draft,
  onDraftChange,
  onSend,
  isSending,
  sendError,
  onClearError,
  onClose,
}) {
  const listRef = useRef(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const trimmedLength = draft.trim().length;
  const remaining = 200 - draft.length;

  return (
    <section
      aria-label="Khung trò chuyện phòng xem chung"
      className="wp-chat-panel cinema-panel flex flex-col overflow-hidden rounded-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 bg-white/[0.03]">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="size-4 text-white/80 shrink-0" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white/90 truncate">
            Trò chuyện
          </h2>
          <span className="rounded-full bg-white/10 border border-white/12 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white/75">
            {messages.length}
          </span>
        </div>
        {onClose && (
          <GlassButton
            size="sm"
            material="clear"
            aria-label="Thu gọn khung chat"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] !px-0 justify-center text-white/80"
            icon={<X className="size-4" />}
          />
        )}
      </div>

      <div
        ref={listRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 space-y-2.5"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2.5 text-white/50">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-white/[0.06] border border-white/10">
              <MessageSquare className="size-5 opacity-75" aria-hidden="true" />
            </div>
            <p className="text-xs leading-relaxed max-w-[240px]">
              Chưa có bình luận nào. Nhắn một câu để chạy chữ trôi trên màn hình cùng cả phòng!
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = Boolean(currentUserId && msg.userId === currentUserId);
            const isHostMsg = Boolean(hostId && msg.userId === hostId);
            return (
              <div
                key={msg.id}
                className={`rounded-xl px-3 py-2 text-sm border transition-colors ${
                  isSelf
                    ? 'bg-white/[0.10] border-white/22'
                    : 'bg-white/[0.035] border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 truncate">
                    {isHostMsg && <Crown className="size-3 text-amber-300 shrink-0" aria-hidden="true" />}
                    <span className="truncate">{msg.userName}</span>
                    {isHostMsg && (
                      <span className="rounded-full bg-amber-300/15 border border-amber-300/30 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-200">
                        Host
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-white/45 shrink-0 tabular-nums">
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-[13px] leading-snug text-white/95 break-words">{msg.content}</p>
              </div>
            );
          })
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSend?.();
        }}
        className="wp-chat-input-bar border-t border-white/10 px-3 pt-2.5 bg-white/[0.025] space-y-2"
      >
        {sendError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-xl border border-red-400/25 bg-red-500/12 px-3 py-1.5 text-[11px] text-red-100"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <AlertCircle className="size-3.5 shrink-0 text-red-300" aria-hidden="true" />
              <span className="truncate">{sendError}</span>
            </span>
            <button
              type="button"
              onClick={() => onSend?.()}
              className="inline-flex items-center gap-1 shrink-0 font-semibold text-white hover:underline cursor-pointer"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            maxLength={200}
            onChange={(event) => {
              if (sendError) onClearError?.();
              onDraftChange?.(event.target.value);
            }}
            placeholder="Nhập bình luận trôi…"
            aria-label="Nhập bình luận xem chung"
            className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-[16px] sm:text-sm text-white placeholder:text-white/40 focus:border-white/35 focus:outline-none transition-colors"
          />
          <GlassButton
            type="submit"
            size="md"
            material="tinted"
            disabled={isSending || trimmedLength === 0}
            aria-label="Gửi bình luận"
            className="min-h-[44px] min-w-[44px] bg-white text-black shrink-0"
            icon={<Send className="size-4" />}
          />
        </div>
        <div className="flex items-center justify-between px-1 text-[10px] text-white/45">
          <span>Enter để gửi nhanh</span>
          <span className={remaining < 20 ? 'text-amber-300 tabular-nums' : 'tabular-nums'}>
            {draft.length}/200
          </span>
        </div>
      </form>
    </section>
  );
}

export default memo(WatchPartyChat);
