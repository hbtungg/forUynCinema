'use client';

import { BlogModuleBox } from './BlogShell';

export default function ProfileModule({ owner, blog }) {
  const initial = (owner?.name || 'U').trim().charAt(0).toUpperCase();
  const joinedYear = owner?.joinedAt ? new Date(owner.joinedAt).getFullYear() : null;

  return (
    <BlogModuleBox title="Hồ sơ chủ nhà">
      <div className="space-y-3">
        <div className="flex flex-col items-center text-center gap-2">
          {/* Classic framed square avatar */}
          <div
            className="size-[112px] overflow-hidden p-1 rounded-[2px] flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--blog-page-bg)',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: 'var(--blog-border)',
            }}
          >
            {owner?.avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={owner.avatarUrl}
                alt={owner.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-3xl font-bold select-none"
                style={{
                  backgroundColor: 'var(--blog-titlebar-bg)',
                  color: 'var(--blog-titlebar-text)',
                }}
              >
                {initial}
              </div>
            )}
          </div>

          <div className="min-w-0 w-full">
            <h2 className="text-[15px] font-bold break-words">{owner?.name || 'Thành viên'}</h2>
            {joinedYear && (
              <p className="text-[11px] opacity-65">Thành viên từ {joinedYear}</p>
            )}
          </div>
        </div>

        {blog?.bio && (
          <p
            className="text-[12px] whitespace-pre-line break-words pt-2"
            style={{
              borderTopWidth: '1px',
              borderTopStyle: 'var(--blog-border-style)',
              borderTopColor: 'var(--blog-border)',
            }}
          >
            {blog.bio}
          </p>
        )}

        {(blog?.motto || blog?.hobbies) && (
          <dl
            className="space-y-1.5 pt-2 text-[12px]"
            style={{
              borderTopWidth: '1px',
              borderTopStyle: 'var(--blog-border-style)',
              borderTopColor: 'var(--blog-border)',
            }}
          >
            {blog.motto && (
              <div>
                <dt className="font-bold text-[11px] opacity-75">Châm ngôn:</dt>
                <dd className="italic break-words">&ldquo;{blog.motto}&rdquo;</dd>
              </div>
            )}
            {blog.hobbies && (
              <div>
                <dt className="font-bold text-[11px] opacity-75">Sở thích:</dt>
                <dd className="break-words">{blog.hobbies}</dd>
              </div>
            )}
          </dl>
        )}
      </div>
    </BlogModuleBox>
  );
}
