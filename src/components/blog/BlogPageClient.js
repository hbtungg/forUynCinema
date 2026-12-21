'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BLOG_CATEGORIES } from '@/lib/blog';
import { ThemeButton } from '@/components/theme';
import BlogShell, { BlogModuleBox } from './BlogShell';
import BlogHeader from './BlogHeader';
import BlastBar from './BlastBar';
import ProfileModule from './ProfileModule';
import MusicModule from './MusicModule';
import EntryCard from './EntryCard';
import EntryEditor from './EntryEditor';
import ThemeCustomizer from './ThemeCustomizer';

export default function BlogPageClient({ username, embedded = false }) {
  const [data, setData] = useState(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const encodedUsername = encodeURIComponent(username);
  const requestKey = `${encodedUsername}:${page}:${category}:${reloadTick}`;
  const loading = loadedKey !== requestKey;

  const showNotice = (msg) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? '' : curr));
    }, 3200);
  };

  const triggerReload = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page) });
    if (category && category !== 'all') params.set('category', category);

    fetch(`/api/blog/${encodedUsername}?${params.toString()}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          setNotFound(true);
          setData(null);
          setError('');
          return;
        }
        const json = await res.json().catch(() => null);
        if (!res.ok || !json) {
          throw new Error(json?.error || 'Không thể tải trang blog.');
        }
        setNotFound(false);
        setError('');
        setData(json);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Lỗi kết nối máy chủ.');
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [encodedUsername, page, category, requestKey]);

  useEffect(() => {
    if (embedded) return;
    if (data?.blog?.blogTitle) {
      document.title = `${data.blog.blogTitle} - 360° Blog | Uynflix`;
    } else if (notFound) {
      document.title = 'Không tìm thấy Blog - Uynflix';
    }
  }, [data?.blog?.blogTitle, notFound, embedded]);

  // Increment hit counter once per browser session for visitors (non-owner)
  useEffect(() => {
    if (!data?.blog?.slug || data.isOwner) return;
    const visitKey = `uyn_blog_visited:${data.blog.slug}`;
    try {
      if (sessionStorage.getItem(visitKey)) return;
      sessionStorage.setItem(visitKey, '1');
    } catch {
      // sessionStorage may be unavailable in strict privacy modes
    }

    fetch(`/api/blog/${encodedUsername}/visit`, { method: 'POST' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && typeof json.visitCount === 'number') {
          setData((prev) =>
            prev ? { ...prev, blog: { ...prev.blog, visitCount: json.visitCount } } : prev
          );
        }
      })
      .catch(() => {});
  }, [data?.blog?.slug, data?.isOwner, encodedUsername]);

  const handleSaveBlast = async (text) => {
    try {
      const res = await fetch(`/api/blog/${encodedUsername}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blast: { text } }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.blog) {
        showNotice(json?.error || 'Không thể cập nhật Blast.');
        return false;
      }
      setData((prev) => (prev ? { ...prev, blog: json.blog } : prev));
      showNotice(text ? 'Đã cập nhật Blast!' : 'Đã xóa Blast.');
      return true;
    } catch {
      showNotice('Lỗi kết nối khi cập nhật Blast.');
      return false;
    }
  };

  const handleSaveBlogSettings = async (payload) => {
    try {
      const res = await fetch(`/api/blog/${encodedUsername}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.blog) {
        return { error: json?.error || 'Không thể lưu cấu hình blog.' };
      }
      setData((prev) => (prev ? { ...prev, blog: json.blog } : prev));
      showNotice('Đã lưu giao diện & thông tin Blog!');
      return { ok: true };
    } catch {
      return { error: 'Lỗi kết nối máy chủ.' };
    }
  };

  const handleSubmitEntry = async ({ id, title, content, mood, category: entryCategory }) => {
    try {
      const isEdit = Boolean(id);
      const url = isEdit
        ? `/api/blog/${encodedUsername}/entries/${id}`
        : `/api/blog/${encodedUsername}/entries`;
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, mood, category: entryCategory }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.entry) {
        return { error: json?.error || 'Không thể lưu bài viết.' };
      }
      if (isEdit) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                entries: prev.entries.map((item) => (item.id === id ? json.entry : item)),
              }
            : prev
        );
        showNotice('Đã cập nhật bài viết.');
      } else {
        setPage(1);
        setCategory('all');
        triggerReload();
        showNotice('Đã đăng bài viết mới.');
      }
      return { ok: true };
    } catch {
      return { error: 'Lỗi kết nối máy chủ.' };
    }
  };

  const handleDeleteEntry = async (entryId) => {
    try {
      const res = await fetch(`/api/blog/${encodedUsername}/entries/${entryId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        showNotice(json?.error || 'Không thể xóa bài viết.');
        return;
      }
      showNotice('Đã xóa bài viết.');
      const remainingOnPage = (data?.entries?.length || 1) - 1;
      const nextPage = remainingOnPage <= 0 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      triggerReload();
    } catch {
      showNotice('Lỗi kết nối khi xóa bài viết.');
    }
  };

  const wrapStandalone = (content) =>
    embedded ? (
      content
    ) : (
      <div className="w-full py-2 md:py-4 pb-12">{content}</div>
    );

  // 1. 404 Not Found State
  if (notFound) {
    return wrapStandalone(
      <BlogShell>
        <BlogModuleBox title="Không tìm thấy 360° Wall">
          <div className="py-10 text-center space-y-3">
            <p className="text-base font-semibold text-[var(--theme-text)]">
              Không tìm thấy thành viên &ldquo;{username}&rdquo;
            </p>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Có thể đường dẫn đã thay đổi hoặc tài khoản này không tồn tại trên Uynflix.
            </p>
            <ThemeButton asChild size="sm" material="tinted" className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]">
              <Link href="/home">Trở về Trang chủ</Link>
            </ThemeButton>
          </div>
        </BlogModuleBox>
      </BlogShell>
    );
  }

  // 2. Initial Loading State
  if (loading && !data) {
    return wrapStandalone(
      <BlogShell>
        <div className="rounded-[var(--theme-radius-card)] cinema-panel p-6 space-y-5 animate-pulse">
          <div className="h-7 w-48 rounded-md bg-[var(--theme-surface-elevated)]" />
          <div className="h-4 w-72 rounded-md bg-[var(--theme-surface-elevated)]" />
          <div className="h-48 rounded-xl bg-[var(--theme-surface-elevated)]/60" />
        </div>
      </BlogShell>
    );
  }

  // 3. Error State
  if (error && !data) {
    return wrapStandalone(
      <BlogShell>
        <BlogModuleBox title="Lỗi kết nối">
          <div className="py-8 text-center space-y-3">
            <p className="font-semibold text-[var(--theme-text)]">{error}</p>
            <ThemeButton
              size="sm"
              material="tinted"
              className="bg-[var(--theme-accent)] text-[var(--theme-on-accent)]"
              onClick={triggerReload}
            >
              Thử tải lại
            </ThemeButton>
          </div>
        </BlogModuleBox>
      </BlogShell>
    );
  }

  const entries = data.entries || [];
  const pagination = data.pagination || { page: 1, totalPages: 1, totalEntries: 0 };

  const blogWorkspace = (
    <BlogShell>
      {/* Unified Frosted-Glass Journal Surface (single backdrop-filter layer) */}
      <section className="rounded-[var(--theme-radius-card)] cinema-panel overflow-hidden">
        {notice && (
          <div
            role="status"
            className="px-5 sm:px-6 py-2.5 border-b border-[var(--theme-border)] bg-white/[0.04] text-xs font-medium text-[var(--theme-text)]"
          >
            {notice}
          </div>
        )}

        {/* Integrated Toolbar + Journal Title */}
        <BlogHeader
          blog={data.blog}
          owner={data.owner}
          isOwner={data.isOwner}
          embedded={embedded}
          onOpenEditor={() => {
            setEditingEntry(null);
            setEditorOpen(true);
          }}
          onOpenCustomizer={() => setCustomizerOpen(true)}
        />

        {/* Integrated Status / Blast Strip */}
        <BlastBar
          blast={data.blog.blast}
          isOwner={data.isOwner}
          onSaveBlast={handleSaveBlast}
        />

        {data.blog.music?.url && (
          <div className="px-5 sm:px-6 py-3.5 border-b border-[var(--theme-border)]">
            <MusicModule music={data.blog.music} />
          </div>
        )}

        {/* Integrated Category Filter Strip + Count */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3 border-b border-[var(--theme-border)]">
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5 -mb-0.5">
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setPage(1);
              }}
              className={`min-h-[34px] shrink-0 px-3 rounded-[var(--theme-radius-control)] text-xs font-medium cursor-pointer transition-colors border ${
                category === 'all'
                  ? 'bg-white/[0.12] text-[var(--theme-text)] border-[var(--theme-border-strong)]'
                  : 'border-transparent text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-white/[0.05]'
              }`}
            >
              Tất cả
            </button>

            {BLOG_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setPage(1);
                  }}
                  className={`min-h-[34px] shrink-0 px-3 rounded-[var(--theme-radius-control)] text-xs font-medium cursor-pointer transition-colors border ${
                    active
                      ? 'bg-white/[0.12] text-[var(--theme-text)] border-[var(--theme-border-strong)]'
                      : 'border-transparent text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] hover:bg-white/[0.05]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-medium text-[var(--theme-text-muted)] tabular-nums shrink-0">
            {pagination.totalEntries.toLocaleString('vi-VN')} bài viết
          </span>
        </div>

        {/* Main Entries Feed */}
        <div className="px-5 sm:px-6">
          {loading ? (
            <div className="py-12 text-center text-xs text-[var(--theme-text-muted)]">
              Đang tải bài viết…
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--theme-text)]">
                Chưa có bài viết nào trong mục này
              </p>
              <p className="text-xs text-[var(--theme-text-muted)]">
                {data.isOwner
                  ? 'Chọn "Viết Entry mới" ở thanh công cụ phía trên để ghi lại nhật ký đầu tiên của bạn.'
                  : 'Chủ nhà hiện chưa đăng bài viết nào trong chuyên mục này.'}
              </p>
            </div>
          ) : (
            <div>
              <div className="divide-y divide-[var(--theme-border)]">
                {entries.map((entry, idx) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    owner={data.owner}
                    blogIdentifier={data.blog?.slug || username}
                    isOwner={data.isOwner}
                    isLast={idx === entries.length - 1}
                    onEdit={(item) => {
                      setEditingEntry(item);
                      setEditorOpen(true);
                    }}
                    onDelete={handleDeleteEntry}
                  />
                ))}
              </div>

              {/* Clean Hairline Pagination */}
              {pagination.totalPages > 1 && (
                <nav
                  aria-label="Phân trang bài viết"
                  className="py-4 flex flex-wrap items-center justify-between gap-2 text-xs border-t border-[var(--theme-border)]"
                >
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[36px] px-2 font-medium text-[var(--theme-text)] hover:underline cursor-pointer disabled:opacity-35 disabled:no-underline disabled:cursor-default"
                  >
                    ‹ Bài mới hơn
                  </button>

                  <span className="font-medium text-[var(--theme-text-muted)] tabular-nums">
                    Trang {pagination.page} / {pagination.totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="min-h-[36px] px-2 font-medium text-[var(--theme-text)] hover:underline cursor-pointer disabled:opacity-35 disabled:no-underline disabled:cursor-default"
                  >
                    Bài cũ hơn ›
                  </button>
                </nav>
              )}
            </div>
          )}
        </div>
      </section>

      {editorOpen && (
        <EntryEditor
          key={editingEntry?.id || 'new-entry'}
          initialEntry={editingEntry}
          onClose={() => {
            setEditorOpen(false);
            setEditingEntry(null);
          }}
          onSubmit={handleSubmitEntry}
        />
      )}

      {customizerOpen && (
        <ThemeCustomizer
          key={data.blog.slug || 'customizer'}
          blog={data.blog}
          onClose={() => setCustomizerOpen(false)}
          onSave={handleSaveBlogSettings}
        />
      )}
    </BlogShell>
  );

  // Embedded inside /account -> full width of tab panel
  if (embedded) {
    return blogWorkspace;
  }

  // Public /blog/[username] -> 2-column layout with read-only Profile sidebar on left
  return (
    <div className="w-full py-2 md:py-4 pb-12">
      <div className="grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
        <aside className="xl:sticky xl:top-[calc(var(--header-clearance)+20px)] space-y-5">
          <ProfileModule owner={data.owner} blog={data.blog} />
        </aside>
        <div className="min-w-0">{blogWorkspace}</div>
      </div>
    </div>
  );
}
