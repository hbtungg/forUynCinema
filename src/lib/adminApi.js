import { getServerSession } from 'next-auth';
import { authOptions, isBootstrapAdminEmail } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';

export async function isAdminSession(session) {
  const rawEmail = session?.user?.email;
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) return false;
  const email = rawEmail.trim().toLowerCase();

  try {
    const db = await getDb();
    const user = await db.collection('users').findOne(
      { email },
      { projection: { email: 1, role: 1, banned: 1 } }
    );
    if (!user || user.banned) return false;
    return user.role === 'admin' || isBootstrapAdminEmail(user.email);
  } catch (error) {
    console.error('[adminApi] Failed to verify admin role:', error);
    return false;
  }
}

export async function requireAdmin(req) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    throw new Response(JSON.stringify({ error: 'Cần đăng nhập' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  if (req && req.method !== 'GET') {
    const origin = req.headers.get('origin');
    if (!origin || origin !== new URL(req.url).origin) {
      throw new Response(JSON.stringify({ error: 'Origin không hợp lệ' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  const allowed = await isAdminSession(session);
  if (!allowed) {
    throw new Response(JSON.stringify({ error: 'Không có quyền truy cập' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }

  return {
    session,
    email: session.user.email.trim().toLowerCase(),
  };
}
