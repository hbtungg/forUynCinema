import BlogPageClient from '@/components/blog/BlogPageClient';

export default async function UserBlogPage({ params }) {
  const resolved = await params;
  const username = decodeURIComponent(resolved?.username || '');
  return <BlogPageClient username={username} />;
}
