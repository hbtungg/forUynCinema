'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Crown,
  MessageSquare,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ThemeButton as GlassButton, useTheme } from '@/components/theme';
import TitleBadge from '@/components/TitleBadge';
import UserAvatar from '@/components/UserAvatar';
import UserDisplayName from '@/components/UserDisplayName';
import UserProfileModal from '@/components/UserProfileModal';
import { DANMAKU_COLOR_PRESETS, DEFAULT_DANMAKU_STYLE } from '@/lib/watchParty';

export const QUICK_REACTIONS = ['❤️', '😂', '🔥', '😱', '👏', '😭'];
export const NOEL_QUICK_REACTIONS = ['🎅', '🎄', '⛄', '🎁', '❄️'];
export const TET_QUICK_REACTIONS = ['🧧', '🏮', '🎆', '🌸', '🥂'];

const SIZE_OPTIONS = [
  { id: 'sm', label: 'Nhỏ' },
  { id: 'md', label: 'Vừa' },
  { id: 'lg', label: 'Lớn' },
];

const MODE_OPTIONS = [
  { id: 'pill', label: 'Khung tròn' },
  { id: 'clean', label: 'Chữ nổi' },
];

const SPEED_OPTIONS = [
  { id: 'slow', label: 'Chậm' },
  { id: 'normal', label: 'Vừa' },
  { id: 'fast', label: 'Nhanh' },
];

function formatTime(isoString) {
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function getInitial(name = '') {
  const clean = String(name || '').trim();
  return clean ? clean.charAt(0).toUpperCase() : 'U';
}

function WatchPartyChat({
  messages,
  participants = [],
  hostId,
  currentUserId,
  onSend,
  onQuickReaction,
  isSending,
  sendError,
  onClearError,
  onClose,
  danmakuPrefs,
  onDanmakuPrefsChange,
}) {
  const { noelEventEnabled, tetEventEnabled } = useTheme();
  const quickReactions = [
    ...QUICK_REACTIONS,
    ...(noelEventEnabled ? NOEL_QUICK_REACTIONS : []),
    ...(tetEventEnabled ? TET_QUICK_REACTIONS : []),
  ];
  const listRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevCountRef = useRef(messages.length);
  const [pendingUnread, setPendingUnread] = useState(0);
  const [showDanmakuPanel, setShowDanmakuPanel] = useState(false);
  const [profileTarget, setProfileTarget] = useState(null);
  const [draft, setDraft] = useState('');

  const handleSubmitDraft = useCallback(async () => {
    const textToSend = draft;
    if (!textToSend.trim()) return;
    setDraft('');
    const ok = await onSend?.(textToSend);
    if (!ok) {
      setDraft((prev) => (prev ? prev : textToSend));
    }
  }, [draft, onSend]);

  const prefs = {
    color: danmakuPrefs?.color || DEFAULT_DANMAKU_STYLE.color,
    size: danmakuPrefs?.size || DEFAULT_DANMAKU_STYLE.size,
    mode: danmakuPrefs?.mode || DEFAULT_DANMAKU_STYLE.mode,
    speed: danmakuPrefs?.speed || 'normal',
    opacity: typeof danmakuPrefs?.opacity === 'number' ? danmakuPrefs.opacity : 0.95,
  };

  const updatePref = (patch) => {
    onDanmakuPrefsChange?.({ ...prefs, ...patch });
  };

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
      className="wp-chat-panel cinema-panel flex flex-col overflow-hidden rounded-[var(--theme-radius-card)]"
    >
      {/* HEADER KÊNH CHAT */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-white/[0.06] via-white/[0.03] to-transparent px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/10 border border-white/15">
            <MessageSquare className="size-3.5 text-white" aria-hidden="true" />
            <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full bg-emerald-400 ring-2 ring-black/60" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white truncate">
              Phòng Chat
            </h2>
          </div>
          {viewerCount > 0 && (
            <span
              title={participants.map((p) => p.name).join(', ')}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-bold tabular-nums text-emerald-200 shrink-0"
            >
              <Users className="size-3" aria-hidden="true" />
              {viewerCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Tùy chỉnh chữ trôi Danmaku"
            aria-expanded={showDanmakuPanel}
            title="Tùy chỉnh màu & kiểu Danmaku"
            onClick={() => setShowDanmakuPanel((prev) => !prev)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-all cursor-pointer ${
              showDanmakuPanel
                ? 'border-white/35 bg-white/18 text-white'
                : 'border-white/12 bg-white/[0.05] text-white/80 hover:bg-white/12 hover:text-white'
            }`}
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full border border-black/40 shrink-0"
              style={{ backgroundColor: prefs.color }}
            />
            <SlidersHorizontal className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Danmaku</span>
          </button>

          {onClose && (
            <GlassButton
              size="sm"
              material="clear"
              aria-label="Thu gọn khung chat"
              onClick={onClose}
              className="min-h-[36px] min-w-[36px] !px-0 justify-center text-white/80"
              icon={<X className="size-4" />}
            />
          )}
        </div>
      </div>

      {/* THANH THÀNH VIÊN TRONG PHÒNG */}
      {participants.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y] border-b border-white/[0.06] bg-white/[0.015] px-3.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {participants.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => setProfileTarget({ id: member.id, name: member.name })}
              title={`Xem hồ sơ ${member.name}`}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0 border transition-colors cursor-pointer hover:brightness-125 ${
                member.isHost
                  ? 'border-amber-300/35 bg-amber-400/12 text-amber-100'
                  : member.id === currentUserId
                    ? 'border-white/28 bg-white/12 text-white'
                    : 'border-white/10 bg-white/[0.04] text-white/75'
              }`}
            >
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              {member.isHost && <Crown className="size-3 text-amber-300" aria-hidden="true" />}
              <UserDisplayName
                name={member.name}
                colorId={member.nameColorId || null}
                className="max-w-[110px] truncate"
              />
            </button>
          ))}
        </div>
      )}

      {/* BẢNG TÙY CHỈNH DANMAKU (MỞ/ĐÓNG GỌN) */}
      {showDanmakuPanel && (
        <div className="border-b border-white/10 bg-black/35 px-3.5 py-3 space-y-2.5 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
              <Sparkles className="size-3 text-amber-300" aria-hidden="true" />
              Tùy chỉnh Danmaku
            </span>
            <button
              type="button"
              onClick={() =>
                updatePref({
                  color: DEFAULT_DANMAKU_STYLE.color,
                  size: DEFAULT_DANMAKU_STYLE.size,
                  mode: DEFAULT_DANMAKU_STYLE.mode,
                  speed: 'normal',
                  opacity: 0.95,
                })
              }
              className="text-[10px] font-semibold text-white/55 hover:text-white cursor-pointer"
            >
              Đặt lại
            </button>
          </div>

          {/* Live Preview */}
          <div className="flex items-center justify-center rounded-xl bg-black/55 border border-white/10 py-2 px-3 overflow-hidden">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition-all ${
                prefs.mode === 'clean'
                  ? 'bg-transparent border-transparent px-1'
                  : 'bg-white/15 border px-3 py-0.5'
              } ${
                prefs.size === 'sm' ? 'text-[11px]' : prefs.size === 'lg' ? 'text-sm' : 'text-xs'
              }`}
              style={{
                opacity: prefs.opacity,
                borderColor: prefs.mode === 'pill' && prefs.color !== '#ffffff' ? `${prefs.color}88` : 'rgba(255,255,255,0.35)',
              }}
            >
              <span className="text-[10px] opacity-80 text-white">Bạn:</span>
              <span
                style={{
                  color: prefs.color,
                  textShadow: '0 1px 3px rgba(0,0,0,0.95)',
                }}
              >
                Phim hay quá trời ơi! ✨
              </span>
            </span>
          </div>

          {/* Màu chữ */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-white/65 shrink-0">Màu chữ</span>
            <div className="flex items-center gap-1.5">
              {DANMAKU_COLOR_PRESETS.map((c) => {
                const active = prefs.color.toLowerCase() === c.hex.toLowerCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    title={c.label}
                    aria-label={`Chọn màu ${c.label}`}
                    onClick={() => updatePref({ color: c.hex })}
                    className={`size-5 rounded-full border transition-transform cursor-pointer ${
                      active ? 'scale-115 ring-2 ring-white ring-offset-1 ring-offset-black border-white' : 'border-white/30 hover:scale-110'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Cỡ chữ & Kiểu */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="text-[10px] text-white/55">Cỡ chữ</span>
              <div className="grid grid-cols-3 gap-1">
                {SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePref({ size: opt.id })}
                    className={`rounded-md py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                      prefs.size === opt.id
                        ? 'bg-white text-black'
                        : 'bg-white/[0.07] text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-white/55">Kiểu hiển thị</span>
              <div className="grid grid-cols-2 gap-1">
                {MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePref({ mode: opt.id })}
                    className={`rounded-md py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                      prefs.mode === opt.id
                        ? 'bg-white text-black'
                        : 'bg-white/[0.07] text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tốc độ & Độ mờ */}
          <div className="grid grid-cols-2 gap-2 items-center">
            <div className="space-y-1">
              <span className="text-[10px] text-white/55">Tốc độ trôi</span>
              <div className="grid grid-cols-3 gap-1">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updatePref({ speed: opt.id })}
                    className={`rounded-md py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                      prefs.speed === opt.id
                        ? 'bg-white text-black'
                        : 'bg-white/[0.07] text-white/70 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-white/55">
                <span>Độ rõ</span>
                <span className="font-mono">{Math.round(prefs.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1}
                step={0.05}
                value={prefs.opacity}
                onChange={(e) => updatePref({ opacity: Number(e.target.value) })}
                className="w-full accent-white cursor-pointer"
                aria-label="Độ rõ của chữ trôi Danmaku"
              />
            </div>
          </div>
        </div>
      )}

      {/* DANH SÁCH TIN NHẮN */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-2.5"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2.5 text-white/50">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-white/10 to-white/[0.03] border border-white/12">
                <MessageSquare className="size-5 opacity-80" aria-hidden="true" />
              </div>
              <p className="text-xs leading-relaxed max-w-[230px]">
                Chưa có bình luận nào. Chọn màu Danmaku hoặc thả cảm xúc để chạy chữ trôi lên màn hình!
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isSelf = Boolean(currentUserId && msg.userId === currentUserId);
              const isHostMsg = Boolean(hostId && msg.userId === hostId);
              const msgColor = msg.danmakuStyle?.color || '#ffffff';
              const hasCustomColor = msgColor.toLowerCase() !== '#ffffff';
              const isReaction = /^[\p{Emoji}\p{Extended_Pictographic}\s]{1,6}$/u.test(msg.content || '');

              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 transition-opacity duration-150 ${isSelf ? 'flex-row-reverse' : 'flex-row'} ${msg._optimistic ? 'opacity-70' : 'opacity-100'}`}
                >
                  {/* Avatar tròn (bấm để xem hồ sơ thành viên) */}
                  <button
                    type="button"
                    onClick={() => setProfileTarget({ id: msg.userId, name: msg.userName })}
                    title={`Xem hồ sơ ${msg.userName}`}
                    className="mt-0.5 shrink-0 cursor-pointer transition-transform hover:scale-105"
                  >
                    <UserAvatar
                      name={msg.userName}
                      avatarUrl={msg.userAvatarUrl || null}
                      frameId={msg.userFrameId || null}
                      size="xs"
                      isAdmin={msg.isAdmin}
                    />
                  </button>

                  {/* Bong bóng tin nhắn */}
                  <div
                    className={`max-w-[84%] rounded-2xl px-3 py-2 border transition-colors ${
                      isSelf
                        ? 'rounded-tr-sm bg-white/[0.11] border-white/22'
                        : 'rounded-tl-sm bg-white/[0.045] border-white/[0.09]'
                    }`}
                    style={
                      hasCustomColor
                        ? { borderColor: `${msgColor}44` }
                        : undefined
                    }
                  >
                    <div className={`flex items-center gap-1.5 mb-1 ${isSelf ? 'justify-end' : 'justify-between'}`}>
                      <span className="inline-flex flex-wrap items-center gap-1 text-[11px] font-semibold text-white/90 min-w-0">
                        {isHostMsg && <Crown className="size-3 text-amber-300 shrink-0" aria-hidden="true" />}
                        <UserDisplayName
                          name={msg.userName}
                          colorId={msg.userNameColorId || null}
                          className="truncate max-w-[120px]"
                        />
                        {msg.userTitleId && <TitleBadge titleId={msg.userTitleId} size="xs" />}
                      </span>
                      <span className="text-[9px] text-white/40 shrink-0 tabular-nums">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>

                    <p
                      className={`break-words leading-snug ${
                        isReaction ? 'text-xl leading-none py-0.5' : 'text-[13px]'
                      }`}
                      style={hasCustomColor ? { color: msgColor } : undefined}
                    >
                      {msg.content}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {pendingUnread > 0 && (
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="glass-btn-surface absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-[var(--theme-radius-control)] border border-white/25 bg-black/85 px-3 py-1.5 text-xs font-semibold text-white shadow-lg outline-none hover:bg-black focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
          >
            <ArrowDown className="size-3.5" aria-hidden="true" />
            <span>{pendingUnread} tin mới</span>
          </button>
        )}
      </div>

      {/* KHUNG NHẬP TIN NHẮN & THẢ CẢM XÚC */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmitDraft();
        }}
        className="wp-chat-input-bar border-t border-white/10 px-3 pt-2.5 bg-white/[0.025] space-y-2"
      >
        {onQuickReaction && (
          <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5">
            {quickReactions.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={isSending}
                onClick={() => onQuickReaction(emoji)}
                aria-label={`Thả cảm xúc ${emoji}`}
                className="flex h-9 min-w-[36px] flex-1 items-center justify-center rounded-[var(--theme-radius-btn)] border border-[var(--theme-border)] bg-white/[0.04] text-base outline-none transition-all hover:bg-white/14 hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] disabled:opacity-40 cursor-pointer"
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
              onClick={() => void handleSubmitDraft()}
              className="inline-flex items-center gap-1 shrink-0 font-semibold text-white hover:underline cursor-pointer"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <div className="relative flex flex-1 min-w-0 items-center rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.06] transition-[border-color,box-shadow] focus-within:border-[var(--theme-focus-ring)] focus-within:ring-2 focus-within:ring-[var(--theme-focus-ring)]/40">
            <button
              type="button"
              title="Đổi màu chữ Danmaku"
              aria-label="Mở bảng chọn màu chữ Danmaku"
              onClick={() => setShowDanmakuPanel((prev) => !prev)}
              className="ml-2.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/30 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
              style={{ backgroundColor: prefs.color }}
            />
            <input
              type="text"
              value={draft}
              maxLength={200}
              onChange={(event) => {
                if (sendError) onClearError?.();
                setDraft(event.target.value);
              }}
              placeholder="Nhập bình luận trôi…"
              aria-label="Nhập bình luận xem chung"
              className="min-h-[44px] flex-1 min-w-0 bg-transparent px-2.5 text-[16px] sm:text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)]/75 focus:outline-none"
              style={prefs.color !== '#ffffff' ? { color: prefs.color } : undefined}
            />
          </div>
          <GlassButton
            type="submit"
            size="md"
            material="tinted"
            disabled={isSending || trimmedLength === 0}
            aria-label="Gửi bình luận"
            className="min-h-[44px] min-w-[44px] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] shrink-0"
            icon={<Send className="size-4" />}
          />
        </div>
        <div className="flex items-center justify-between px-1 text-[11px] text-[var(--theme-text-muted)]">
          <span>Enter để gửi • Chấm màu để chỉnh Danmaku</span>
          <span className={remaining < 20 ? 'text-amber-300 tabular-nums' : 'tabular-nums'}>
            {draft.length}/200
          </span>
        </div>
      </form>
      <UserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </section>
  );
}

export default memo(WatchPartyChat);
