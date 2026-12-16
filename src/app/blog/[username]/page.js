import BlogPageClient from '@/components/blog/BlogPageClient';

export const dynamic = 'force-dynamic';

export default async function UserBlogPage({ params }) {
  const resolved = await params;
  const username = decodeURIComponent(resolved?.username || '');
  return <BlogPageClient username={username} />;
}
