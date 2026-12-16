'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PenSquare } from 'lucide-react';
import {
  BLOG_CATEGORIES,
  DEFAULT_BLOG_THEME,
  isLightHexColor,
  normalizeBlogTheme,
} from '@/lib/blog';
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
  const [previewTheme, setPreviewTheme] = useState(null);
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
        showNotice('Đã cập nhật Entry!');
      } else {
        setPage(1);
        setCategory('all');
        triggerReload();
        showNotice('Đã đăng Entry mới!');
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
      showNotice('Đã xóa Entry.');
      const remainingOnPage = (data?.entries?.length || 1) - 1;
      const nextPage = remainingOnPage <= 0 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      triggerReload();
    } catch {
      showNotice('Lỗi kết nối khi xóa bài viết.');
    }
  };

  // Wrapper for public /blog/[username] matching /account's 1600px layout
  const wrapStandalone = (content) =>
    embedded ? (
      content
    ) : (
      <div className="mx-auto w-full max-w-[1600px] py-2 md:py-4 pb-12">{content}</div>
    );

  // 1. 404 Not Found State
  if (notFound) {
    return wrapStandalone(
      <BlogShell theme={DEFAULT_BLOG_THEME}>
        <BlogModuleBox title="404 — Không tìm thấy góc Blog 360°">
          <div className="py-10 text-center space-y-3">
            <p className="text-base font-bold">Không tìm thấy thành viên &ldquo;{username}&rdquo;</p>
            <p className="text-[12px] opacity-75">
              Có thể đường dẫn đã thay đổi hoặc tài khoản này không tồn tại trên Uynflix.
            </p>
            <Link
              href="/home"
              className="inline-block px-3.5 py-1.5 rounded-[4px] text-[12px] font-bold"
              style={{
                backgroundColor: 'var(--blog-titlebar-bg)',
                color: 'var(--blog-titlebar-text)',
              }}
            >
              Trở về Trang chủ Uynflix
            </Link>
          </div>
        </BlogModuleBox>
      </BlogShell>
    );
  }

  // 2. Initial Loading State
  if (loading && !data) {
    return wrapStandalone(
      <BlogShell theme={DEFAULT_BLOG_THEME}>
        <div className="space-y-3 animate-pulse">
          <div
            className="h-10 rounded-[4px]"
            style={{ backgroundColor: 'var(--blog-box-bg)' }}
          />
          <div
            className="h-36 rounded-[4px]"
            style={{ backgroundColor: 'var(--blog-box-bg)' }}
          />
          <div
            className="h-64 rounded-[4px]"
            style={{ backgroundColor: 'var(--blog-box-bg)' }}
          />
        </div>
      </BlogShell>
    );
  }

  // 3. Error State
  if (error && !data) {
    return wrapStandalone(
      <BlogShell theme={DEFAULT_BLOG_THEME}>
        <BlogModuleBox title="Lỗi kết nối">
          <div className="py-8 text-center space-y-3">
            <p className="font-bold">{error}</p>
            <button
              type="button"
              onClick={triggerReload}
              className="px-3.5 py-1.5 rounded-[4px] text-[12px] font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--blog-titlebar-bg)',
                color: 'var(--blog-titlebar-text)',
              }}
            >
              Thử tải lại
            </button>
          </div>
        </BlogModuleBox>
      </BlogShell>
    );
  }

  const activeTheme = normalizeBlogTheme(previewTheme || data.blog.theme);
  const isLightSurface = isLightHexColor(activeTheme.moduleBgColor);
  const entries = data.entries || [];
  const pagination = data.pagination || { page: 1, totalPages: 1, totalEntries: 0 };

  const blogWorkspace = (
    <BlogShell theme={activeTheme}>
      {notice && (
        <div
          role="status"
          className="px-3.5 py-2 rounded-[4px] text-[12px] font-bold"
          style={{
            background: 'var(--blog-banner-gradient)',
            color: '#FFFFFF',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'rgba(255,255,255,0.35)',
          }}
        >
          ✦ {notice}
        </div>
      )}

      <BlogHeader
        blog={{ ...data.blog, theme: activeTheme }}
        owner={data.owner}
        isOwner={data.isOwner}
        embedded={embedded}
        onOpenEditor={() => {
          setEditingEntry(null);
          setEditorOpen(true);
        }}
        onOpenCustomizer={() => setCustomizerOpen(true)}
      />

      <BlastBar
        blast={data.blog.blast}
        isOwner={data.isOwner}
        onSaveBlast={handleSaveBlast}
      />

      {data.blog.music?.url && <MusicModule music={data.blog.music} />}

      {/* Horizontal Colorful Category Filter Pills */}
      <div
        className="flex flex-wrap items-center gap-2 px-3 py-2.5 rounded-[4px]"
        style={{
          backgroundColor: 'var(--blog-box-bg)',
          borderWidth: '1px',
          borderStyle: 'var(--blog-border-style)',
          borderColor: 'var(--blog-border)',
        }}
      >
        <span className="text-[11px] font-bold uppercase tracking-wider opacity-75 mr-1">
          Chuyên mục:
        </span>
        <button
          type="button"
          onClick={() => {
            setCategory('all');
            setPage(1);
          }}
          className="px-2.5 py-1 rounded-[3px] text-[11px] font-bold cursor-pointer transition-all"
          style={
            category === 'all'
              ? {
                  background: 'var(--blog-banner-gradient)',
                  color: '#FFFFFF',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'rgba(255,255,255,0.35)',
                }
              : {
                  backgroundColor: 'transparent',
                  color: 'var(--blog-text)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--blog-border)',
                  opacity: 0.85,
                }
          }
        >
          ✦ Tất cả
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
              className="px-2.5 py-1 rounded-[3px] text-[11px] font-bold cursor-pointer transition-all"
              style={
                active
                  ? {
                      backgroundColor: cat.accent,
                      color: '#FFFFFF',
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: cat.border,
                      boxShadow: `0 0 10px ${cat.bg}`,
                    }
                  : {
                      backgroundColor: cat.bg,
                      color: isLightSurface ? cat.lightText : cat.text,
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: cat.border,
                    }
              }
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Main Entries Feed (no duplicate Write button in title bar) */}
      <BlogModuleBox title={`Nhật ký (${pagination.totalEntries} bài)`} bodyClassName="p-4 sm:p-5">
        {loading ? (
          <div className="py-10 text-center text-[12px] opacity-75">Đang tải danh sách entry...</div>
        ) : entries.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-[15px] font-extrabold">Chưa có entry nào trong mục này.</p>
            <p className="text-[12px] opacity-75">
              {data.isOwner
                ? 'Hãy viết dòng nhật ký đầu tiên để lưu lại kỷ niệm trên góc 360° của bạn!'
                : 'Chủ nhà hiện chưa đăng bài viết nào trong chuyên mục này.'}
            </p>
            {data.isOwner && (
              <button
                type="button"
                onClick={() => {
                  setEditingEntry(null);
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] text-[12px] font-bold cursor-pointer"
                style={{
                  background: 'var(--blog-banner-gradient)',
                  color: '#FFFFFF',
                }}
              >
                <PenSquare className="size-3.5" aria-hidden="true" />
                Viết Entry đầu tiên
              </button>
            )}
          </div>
        ) : (
          <div>
            {entries.map((entry, idx) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                owner={data.owner}
                moduleBgColor={activeTheme.moduleBgColor}
                isOwner={data.isOwner}
                isLast={idx === entries.length - 1}
                onEdit={(item) => {
                  setEditingEntry(item);
                  setEditorOpen(true);
                }}
                onDelete={handleDeleteEntry}
              />
            ))}

            {/* Classic 2000s Pagination */}
            {pagination.totalPages > 1 && (
              <nav
                aria-label="Phân trang bài viết"
                className="mt-5 pt-3.5 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                style={{
                  borderTopWidth: '1px',
                  borderTopStyle: 'var(--blog-border-style)',
                  borderTopColor: 'var(--blog-border)',
                }}
              >
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="font-bold hover:underline cursor-pointer disabled:opacity-35 disabled:no-underline disabled:cursor-default"
                  style={{ color: 'var(--blog-link)' }}
                >
                  « Bài mới hơn
                </button>

                <span className="font-bold opacity-85">
                  Trang {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="font-bold hover:underline cursor-pointer disabled:opacity-35 disabled:no-underline disabled:cursor-default"
                  style={{ color: 'var(--blog-link)' }}
                >
                  Bài cũ hơn »
                </button>
              </nav>
            )}
          </div>
        )}
      </BlogModuleBox>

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
          onPreviewTheme={setPreviewTheme}
          onSave={handleSaveBlogSettings}
        />
      )}
    </BlogShell>
  );

  // Embedded inside /account -> 100% full width of the tab panel (zero duplicate sidebar)
  if (embedded) {
    return blogWorkspace;
  }

  // Public /blog/[username] -> mirrors /account's 2-column layout with read-only Profile sidebar on left
  return (
    <div className="mx-auto w-full max-w-[1600px] py-2 md:py-4 pb-12">
      <div className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
        <aside className="xl:sticky xl:top-[calc(var(--header-clearance)+20px)] space-y-5">
          <ProfileModule owner={data.owner} blog={data.blog} />
        </aside>
        <div className="min-w-0">{blogWorkspace}</div>
      </div>
    </div>
  );
}
