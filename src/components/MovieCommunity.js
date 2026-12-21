'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import TitleBadge from '@/components/TitleBadge';
import UserDisplayName from '@/components/UserDisplayName';
import UserProfileModal from '@/components/UserProfileModal';
import { ThemeButton as GlassButton, toast } from '@/components/theme';

const REACTIONS = [
  { id: 'fire', emoji: '🔥', label: 'Đỉnh nóc' },
  { id: 'funny', emoji: '😂', label: 'Cười xỉu' },
  { id: 'cry', emoji: '😭', label: 'Cảm động' },
  { id: 'mindblown', emoji: '🤯', label: 'Xoắn não' },
];

function formatRelative(iso) {
  if (!iso) return '';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'Vừa xong';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

export default function MovieCommunity({ movieSlug }) {
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === 'admin';
  const [reactionCounts, setReactionCounts] = useState({ fire: 0, funny: 0, cry: 0, mindblown: 0 });
  const [myReaction, setMyReaction] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [profileTarget, setProfileTarget] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const reactInFlightRef = useRef(false);

  const loadCommunity = useCallback(async (signal) => {
    if (!movieSlug) return;
    try {
      const res = await fetch(`/api/movies/${encodeURIComponent(movieSlug)}/community`, {
        cache: 'no-store',
        ...(signal ? { signal } : {}),
      });
      if (!res.ok || signal?.aborted) return;
      const data = await res.json();
      if (signal?.aborted) return;
      if (data.reactionCounts) setReactionCounts(data.reactionCounts);
      setMyReaction(data.myReaction || null);
      setComments(Array.isArray(data.comments) ? data.comments : []);
    } catch (error) {
      if (error?.name === 'AbortError') return;
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [movieSlug]);

  useEffect(() => {
    if (!expanded) return undefined;
    const controller = new AbortController();
    setLoading(true);
    void loadCommunity(controller.signal);
    return () => controller.abort();
  }, [expanded, loadCommunity]);

  const handleReact = async (reactionId) => {
    if (status !== 'authenticated') {
      toast('Đăng nhập để thả cảm xúc cho bộ phim này nhé!');
      return;
    }
    if (reactInFlightRef.current) return;
    reactInFlightRef.current = true;
    try {
      const res = await fetch(`/api/movies/${encodeURIComponent(movieSlug)}/community`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'reaction', reaction: reactionId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Không thể thả cảm xúc');
        return;
      }
      if (data.reactionCounts) setReactionCounts(data.reactionCounts);
      setMyReaction(data.myReaction || null);
    } catch {
      toast('Lỗi kết nối khi thả cảm xúc');
    } finally {
      reactInFlightRef.current = false;
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || submitting) return;
    if (status !== 'authenticated') {
      toast('Đăng nhập để bình luận cùng mọi người nhé!');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/movies/${encodeURIComponent(movieSlug)}/community`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'comment', content }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.comment) {
        toast(data?.error || 'Không thể gửi bình luận');
        return;
      }
      setComments((prev) => [data.comment, ...prev]);
      setDraft('');
    } catch {
      toast('Lỗi kết nối khi gửi bình luận');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      const res = await fetch(
        `/api/movies/${encodeURIComponent(movieSlug)}/community?commentId=${encodeURIComponent(commentId)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        toast('Không thể xóa bình luận');
        return;
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast('Đã xóa bình luận');
    } catch {
      toast('Lỗi kết nối khi xóa bình luận');
    }
  };

  if (!movieSlug) return null;

  if (!expanded) {
    return (
      <section className="rounded-[var(--theme-radius-card)] cinema-panel p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageCircle className="size-5 text-amber-300 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[var(--theme-text)]">Cảm xúc &amp; Bình luận</h2>
            <p className="text-xs text-[var(--theme-text-muted)]">Thả cảm xúc và xem bình luận của thành viên về bộ phim này.</p>
          </div>
        </div>
        <GlassButton
          type="button"
          size="md"
          material="clear"
          onClick={() => setExpanded(true)}
          className="shrink-0 text-white"
        >
          Xem bình luận &amp; cảm xúc
        </GlassButton>
      </section>
    );
  }

  return (
    <section className="rounded-[var(--theme-radius-card)] cinema-panel p-4 sm:p-6 space-y-5">
      {/* Header + Quick Reactions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageCircle className="size-5 text-amber-300" aria-hidden="true" />
          <h2 className="text-base sm:text-lg font-bold text-white">
            Cảm xúc &amp; Bình luận ({comments.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {REACTIONS.map((item) => {
            const active = myReaction === item.id;
            const count = reactionCounts[item.id] || 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleReact(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-[var(--theme-radius-control)] border px-3 py-1.5 text-xs font-semibold outline-none transition-all cursor-pointer active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] ${
                  active
                    ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                    : 'border-[var(--theme-border)] bg-white/[0.04] text-white/85 hover:bg-white/12 hover:text-white'
                }`}
              >
                <span>{item.emoji}</span>
                <span className="hidden sm:inline">{item.label}</span>
                {count > 0 && <span className="font-mono text-[11px] opacity-85">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Comment Composer */}
      {status === 'authenticated' ? (
        <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            maxLength={300}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Chia sẻ cảm nghĩ của bạn về bộ phim này…"
            className="min-h-[44px] flex-1 min-w-0 rounded-[var(--theme-radius-control)] border border-[var(--theme-border)] bg-white/[0.05] px-4 text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)]/75 transition-[border-color,box-shadow] focus:border-[var(--theme-focus-ring)] focus:ring-2 focus:ring-[var(--theme-focus-ring)]/40 focus:outline-none"
          />
          <GlassButton
            type="submit"
            size="md"
            material="tinted"
            disabled={submitting || !draft.trim()}
            className="min-h-[44px] bg-[var(--theme-accent)] text-[var(--theme-on-accent)] hover:bg-[var(--theme-accent-hover)] shrink-0"
            icon={<Send className="size-4" />}
          >
            <span className="hidden sm:inline">Gửi</span>
          </GlassButton>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-white/65">
          <span>Đăng nhập để thả cảm xúc và bình luận cùng mọi người nhé!</span>
          <Link href="/login" className="font-semibold text-amber-300 hover:underline">
            Đăng nhập ngay →
          </Link>
        </div>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="space-y-2.5">
          {[0, 1].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="py-4 text-center text-xs text-[var(--theme-text-muted)]">
          Chưa có bình luận nào. Hãy là người đầu tiên nhận xét bộ phim này!
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div
              key={c.id}
              className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5"
            >
              <button
                type="button"
                onClick={() => setProfileTarget({ id: c.userId, name: c.userName })}
                className="shrink-0 cursor-pointer transition-transform hover:scale-105"
                title={`Xem hồ sơ ${c.userName}`}
              >
                <UserAvatar
                  name={c.userName}
                  avatarUrl={c.userAvatarUrl || null}
                  frameId={c.userFrameId}
                  size="sm"
                  isAdmin={c.isAdmin}
                />
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setProfileTarget({ id: c.userId, name: c.userName })}
                      className="text-xs font-bold text-white hover:underline cursor-pointer min-w-0 max-w-full"
                    >
                      <UserDisplayName
                        name={c.userName}
                        colorId={c.userNameColorId || null}
                        className="truncate"
                      />
                    </button>
                    {c.userTitleId && <TitleBadge titleId={c.userTitleId} size="xs" />}
                    <span className="text-[11px] text-[var(--theme-text-muted)]">{formatRelative(c.createdAt)}</span>
                  </div>

                  {(c.isMine || isAdmin) && (
                    <button
                      type="button"
                      aria-label="Xóa bình luận"
                      onClick={() => handleDeleteComment(c.id)}
                      className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--theme-text-muted)] outline-none hover:bg-rose-500/15 hover:text-rose-300 focus-visible:ring-2 focus-visible:ring-[var(--theme-focus-ring)] cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-white/90 break-words">{c.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <UserProfileModal target={profileTarget} onClose={() => setProfileTarget(null)} />
    </section>
  );
}
