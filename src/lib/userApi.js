import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function requireUserSession(req) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) throw new Response(JSON.stringify({ error: 'Cần đăng nhập' }), {
    status: 401, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
  if (req.method !== 'GET') {
    const origin = req.headers.get('origin');
    const secFetchSite = req.headers.get('sec-fetch-site');
    if (!origin || origin !== new URL(req.url).origin || secFetchSite === 'cross-site') throw new Response(JSON.stringify({ error: 'Origin không hợp lệ' }), {
      status: 403, headers: { 'Content-Type': 'application/json' },
    });
  }
  const email = session.user.email.trim().toLowerCase();
  const id = typeof session.user.id === 'string' && session.user.id.trim() ? session.user.id.trim() : email;
  const fallbackName = email.split('@')[0] || 'Thành viên';
  const name = typeof session.user.name === 'string' && session.user.name.trim()
    ? session.user.name.trim().slice(0, 60)
    : fallbackName.slice(0, 60);
  return { id, email, name, role: session.user.role || 'user' };
}

// Legacy clients may still send userEmail; it must never select the account.
export async function requireUserEmail(req) {
  const user = await requireUserSession(req);
  return user.email;
}

export function apiError(error) {
  if (error instanceof Response) return error;
  console.error('[apiError]', error);
  return Response.json({ error: 'Không thể xử lý dữ liệu' }, { status: 500 });
}

export function validMovieKey(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 300;
}
