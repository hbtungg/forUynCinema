'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, Crown, MessageSquare, RotateCcw, Send, Users, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import TitleBadge from '@/components/TitleBadge';

export const QUICK_REACTIONS = ['❤️', '😂', '🔥', '😱', '👏', '😭'];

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
  participants = [],
  hostId,
  currentUserId,
  draft,
  onDraftChange,
  onSend,
  onQuickReaction,
  isSending,
  sendError,
  onClearError,
  onClose,
}) {
  const listRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevCountRef = useRef(messages.length);
  const [pendingUnread, setPendingUnread] = useState(0);

  const scrollToBottom = useCallback((behavior = 'auto') => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isNearBottomRef.current = true;
    setPendingUnread(0);
  }, []);

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance <= 72;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) setPendingUnread(0);
  }, []);

  useEffect(() => {
    const diff = messages.length - prevCountRef.current;
    prevCountRef.current = messages.length;
    if (diff <= 0) return;

    if (isNearBottomRef.current) {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    } else {
      setPendingUnread((prev) => prev + diff);
    }
  }, [messages.length]);

  const trimmedLength = draft.trim().length;
  const remaining = 200 - draft.length;
  const viewerCount = participants.length;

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
          {viewerCount > 0 && (
            <span
              title={participants.map((p) => p.name).join(', ')}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-400/12 border border-emerald-400/25 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-emerald-200 shrink-0"
            >
              <Users className="size-3" aria-hidden="true" />
              {viewerCount}
            </span>
          )}
        </div>
        {onClose && (
          <GlassButton
            size="sm"
            material="clear"
            aria-label="Thu gọn khung chat"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] !px-0 justify-center text-white/80"
            icon={<X className="size-4" />}
          />
        )}
      </div>

      {participants.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y] border-b border-white/[0.06] bg-white/[0.015] px-3.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {participants.map((member) => (
            <span
              key={member.id}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0 border ${
                member.isHost
                  ? 'border-amber-300/30 bg-amber-300/10 text-amber-100'
                  : member.id === currentUserId
                    ? 'border-white/25 bg-white/10 text-white'
                    : 'border-white/10 bg-white/[0.04] text-white/75'
              }`}
            >
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              {member.isHost && <Crown className="size-3 text-amber-300" aria-hidden="true" />}
              <span className="max-w-[110px] truncate">{member.name}</span>
            </span>
          ))}
        </div>
      )}

      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3 space-y-2.5"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2.5 text-white/50">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-white/[0.06] border border-white/10">
                <MessageSquare className="size-5 opacity-75" aria-hidden="true" />
              </div>
              <p className="text-xs leading-relaxed max-w-[240px]">
                Chưa có bình luận nào. Thả cảm xúc hoặc nhắn một câu để chạy chữ trôi trên màn hình!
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
                    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold text-white/90 min-w-0">
                      {isHostMsg && <Crown className="size-3 text-amber-300 shrink-0" aria-hidden="true" />}
                      <span className="truncate">{msg.userName}</span>
                      {msg.userTitleId && <TitleBadge titleId={msg.userTitleId} size="xs" />}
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

        {pendingUnread > 0 && (
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/85 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md hover:bg-black cursor-pointer"
          >
            <ArrowDown className="size-3.5" aria-hidden="true" />
            <span>{pendingUnread} tin mới</span>
          </button>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSend?.();
        }}
        className="wp-chat-input-bar border-t border-white/10 px-3 pt-2 bg-white/[0.025] space-y-2"
      >
        {onQuickReaction && (
          <div className="flex items-center justify-between gap-1">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={isSending}
                onClick={() => onQuickReaction(emoji)}
                aria-label={`Thả cảm xúc ${emoji}`}
                className="flex h-11 sm:h-8 flex-1 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-base sm:text-sm transition-transform hover:bg-white/12 active:scale-90 disabled:opacity-40 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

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
