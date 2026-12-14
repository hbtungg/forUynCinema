'use client';

import { memo, useEffect, useRef } from 'react';
import { Crown, MessageSquare, Send, X } from 'lucide-react';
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
      className="cinema-panel flex h-[430px] lg:h-[calc(100dvh-var(--header-clearance)-40px)] lg:max-h-[680px] flex-col overflow-hidden rounded-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3 bg-white/[0.02]">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="size-4 text-white/80 shrink-0" aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white/90 truncate">
            Trò chuyện ({messages.length})
          </h2>
        </div>
        {onClose && (
          <GlassButton
            size="sm"
            material="clear"
            aria-label="Ẩn khung chat"
            onClick={onClose}
            className="text-white/80"
            icon={<X className="size-3.5" />}
          />
        )}
      </div>

      <div
        ref={listRef}
        className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2 text-white/45">
            <MessageSquare className="size-6 opacity-60" aria-hidden="true" />
            <p className="text-xs leading-relaxed">
              Chưa có bình luận nào. Gửi lời chào để chạy chữ trôi trên màn hình cùng mọi người!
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
                    ? 'bg-white/[0.09] border-white/20'
                    : 'bg-white/[0.03] border-white/[0.07]'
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
                  <span className="text-[10px] text-white/40 shrink-0 tabular-nums">
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-[13px] leading-snug text-white/90 break-words">{msg.content}</p>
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
        className="border-t border-white/10 p-3 bg-white/[0.02] space-y-1.5"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            maxLength={200}
            onChange={(event) => onDraftChange?.(event.target.value)}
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
            className="bg-white text-black shrink-0"
            icon={<Send className="size-4" />}
          />
        </div>
        <div className="flex items-center justify-between px-1 text-[10px] text-white/45">
          <span>Enter để gửi nhanh</span>
          <span className={remaining < 20 ? 'text-amber-300' : ''}>{draft.length}/200</span>
        </div>
      </form>
    </section>
  );
}

export default memo(WatchPartyChat);
