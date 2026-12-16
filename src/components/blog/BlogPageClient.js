'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PenSquare } from 'lucide-react';
import { BLOG_CATEGORIES, DEFAULT_BLOG_THEME } from '@/lib/blog';
import BlogShell, { BlogModuleBox } from './BlogShell';
import BlogHeader from './BlogHeader';
import BlastBar from './BlastBar';
import ProfileModule from './ProfileModule';
import MusicModule from './MusicModule';
import HitCounter from './HitCounter';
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

  // 1. 404 Not Found State
  if (notFound) {
    return (
      <BlogShell
        embedded={embedded}
        theme={DEFAULT_BLOG_THEME}
        header={
          <div
            className="px-3 py-2 rounded-[2px] text-[12px]"
            style={{
              backgroundColor: 'var(--blog-box-bg)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          >
            <Link href="/home" className="font-bold hover:underline" style={{ color: 'var(--blog-link)' }}>
              « Quay lại Uynflix
            </Link>
          </div>
        }
        sidebar={
          <BlogModuleBox title="Thông báo 404">
            <p className="text-[12px]">Địa chỉ blog này chưa được đăng ký hoặc không tồn tại.</p>
          </BlogModuleBox>
        }
        main={
          <BlogModuleBox title="Không tìm thấy góc Blog 360°">
            <div className="py-8 text-center space-y-3">
              <p className="text-base font-bold">404 — Không tìm thấy thành viên &ldquo;{username}&rdquo;</p>
              <p className="text-[12px] opacity-75">
                Có thể đường dẫn đã thay đổi hoặc tài khoản này không tồn tại trên Uynflix.
              </p>
              <Link
                href="/home"
                className="inline-block px-3 py-1.5 rounded-[2px] text-[12px] font-bold"
                style={{
                  backgroundColor: 'var(--blog-titlebar-bg)',
                  color: 'var(--blog-titlebar-text)',
                }}
              >
                Trở về Trang chủ Uynflix
              </Link>
            </div>
          </BlogModuleBox>
        }
      />
    );
  }

  // 2. Initial Loading State
  if (loading && !data) {
    return (
      <BlogShell
        embedded={embedded}
        theme={DEFAULT_BLOG_THEME}
        header={
          <div
            className="h-28 rounded-[2px] animate-pulse"
            style={{
              backgroundColor: 'var(--blog-box-bg)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          />
        }
        sidebar={
          <div
            className="h-64 rounded-[2px] animate-pulse"
            style={{
              backgroundColor: 'var(--blog-box-bg)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          />
        }
        main={
          <div
            className="h-80 rounded-[2px] animate-pulse"
            style={{
              backgroundColor: 'var(--blog-box-bg)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          />
        }
      />
    );
  }

  // 3. Error State
  if (error && !data) {
    return (
      <BlogShell
        embedded={embedded}
        theme={DEFAULT_BLOG_THEME}
        header={null}
        sidebar={null}
        main={
          <BlogModuleBox title="Lỗi kết nối">
            <div className="py-6 text-center space-y-3">
              <p className="font-bold">{error}</p>
              <button
                type="button"
                onClick={triggerReload}
                className="px-3 py-1.5 rounded-[2px] text-[12px] font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--blog-titlebar-bg)',
                  color: 'var(--blog-titlebar-text)',
                }}
              >
                Thử tải lại
              </button>
            </div>
          </BlogModuleBox>
        }
      />
    );
  }

  const activeTheme = previewTheme || data.blog.theme;
  const entries = data.entries || [];
  const pagination = data.pagination || { page: 1, totalPages: 1, totalEntries: 0 };

  return (
    <BlogShell
      embedded={embedded}
      theme={activeTheme}
      header={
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
      }
      sidebar={
        <>
          <ProfileModule owner={data.owner} blog={data.blog} />
          <MusicModule music={data.blog.music} />
          <BlogModuleBox title="Chuyên mục">
            <ul className="space-y-1 text-[12px]">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setPage(1);
                  }}
                  className={`w-full text-left px-1.5 py-0.5 rounded-[2px] cursor-pointer hover:underline ${
                    category === 'all' ? 'font-bold' : ''
                  }`}
                  style={{
                    color: category === 'all' ? 'var(--blog-titlebar-text)' : 'var(--blog-link)',
                    backgroundColor: category === 'all' ? 'var(--blog-titlebar-bg)' : 'transparent',
                  }}
                >
                  » Tất cả bài viết
                </button>
              </li>
              {BLOG_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(cat.id);
                        setPage(1);
                      }}
                      className={`w-full text-left px-1.5 py-0.5 rounded-[2px] cursor-pointer hover:underline ${
                        active ? 'font-bold' : ''
                      }`}
                      style={{
                        color: active ? 'var(--blog-titlebar-text)' : 'var(--blog-link)',
                        backgroundColor: active ? 'var(--blog-titlebar-bg)' : 'transparent',
                      }}
                    >
                      » {cat.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </BlogModuleBox>
          <HitCounter count={data.blog.visitCount} />
        </>
      }
      main={
        <>
          {notice && (
            <div
              role="status"
              className="px-3 py-1.5 rounded-[2px] text-[12px] font-bold"
              style={{
                backgroundColor: 'var(--blog-titlebar-bg)',
                color: 'var(--blog-titlebar-text)',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: 'var(--blog-border)',
              }}
            >
              {notice}
            </div>
          )}

          <BlastBar
            blast={data.blog.blast}
            isOwner={data.isOwner}
            onSaveBlast={handleSaveBlast}
          />

          <BlogModuleBox
            title={`Nhật ký (${pagination.totalEntries} bài)`}
            rightSlot={
              data.isOwner ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntry(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline cursor-pointer"
                  style={{ color: 'var(--blog-titlebar-text)' }}
                >
                  <PenSquare className="size-3" aria-hidden="true" />
                  Viết mới
                </button>
              ) : null
            }
            bodyClassName="p-4"
          >
            {loading ? (
              <div className="py-10 text-center text-[12px] opacity-70">Đang tải danh sách entry...</div>
            ) : entries.length === 0 ? (
              <div className="py-10 text-center space-y-2.5">
                <p className="text-[14px] font-bold">Chưa có entry nào ở đây.</p>
                <p className="text-[12px] opacity-70">
                  {data.isOwner
                    ? 'Hãy viết dòng nhật ký đầu tiên để lưu lại kỷ niệm trên góc 360° của bạn!'
                    : 'Chủ nhà hiện chưa đăng bài viết nào trong mục này.'}
                </p>
                {data.isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEntry(null);
                      setEditorOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-[12px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--blog-titlebar-bg)',
                      color: 'var(--blog-titlebar-text)',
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
                    className="mt-5 pt-3 flex flex-wrap items-center justify-between gap-2 text-[12px]"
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

                    <span className="font-bold opacity-80">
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
        </>
      }
      footer={
        <>
          <footer
            className="px-3 py-2 rounded-[2px] text-center text-[11px] opacity-75"
            style={{
              backgroundColor: 'var(--blog-box-bg)',
              borderWidth: '1px',
              borderStyle: 'var(--blog-border-style)',
              borderColor: 'var(--blog-border)',
            }}
          >
            {data.blog.blogTitle} · Góc 360° cổ điển trên Uynflix · Chỉ đọc &amp; lưu giữ kỷ niệm.
          </footer>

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
        </>
      }
    />
  );
}
