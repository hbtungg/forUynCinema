import { getServerSession } from 'next-auth';
import { authOptions, isBootstrapAdminEmail } from '@/lib/auth';
import { getDb } from '@/lib/mongodb';
import { checkMemoryRateLimit, getClientIp } from '@/lib/rateLimit';

const ADMIN_WRITE_RATE_LIMIT = 40;
const ADMIN_WRITE_WINDOW_MS = 60 * 1000;
export const ADMIN_AUDIT_LOGS_COLLECTION = 'admin_audit_logs';

export async function isAdminSession(session) {
  const rawEmail = session?.user?.email;
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) return false;
  const email = rawEmail.trim().toLowerCase();

  try {
    const db = await getDb();
    const user = await db.collection('users').findOne(
      { email },
      { projection: { email: 1, role: 1, banned: 1, passwordUpdatedAt: 1 } }
    );
    if (!user || user.banned) return false;

    const pwUpdatedMs = user.passwordUpdatedAt ? new Date(user.passwordUpdatedAt).getTime() : 0;
    const tokenIatMs = typeof session?.tokenIat === 'number' && session.tokenIat > 0 ? session.tokenIat * 1000 : 0;
    if (pwUpdatedMs > 0 && tokenIatMs > 0 && pwUpdatedMs > tokenIatMs + 1000) {
      return false;
    }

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
    const secFetchSite = req.headers.get('sec-fetch-site');
    if (!origin || origin !== new URL(req.url).origin || secFetchSite === 'cross-site') {
      throw new Response(JSON.stringify({ error: 'Origin không hợp lệ' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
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

  const email = session.user.email.trim().toLowerCase();
  if (req && req.method !== 'GET') {
    const rate = checkMemoryRateLimit({
      key: `admin:write:${email}`,
      limit: ADMIN_WRITE_RATE_LIMIT,
      windowMs: ADMIN_WRITE_WINDOW_MS,
    });
    if (!rate.allowed) {
      throw new Response(JSON.stringify({ error: 'Bạn thao tác quản trị quá nhanh, vui lòng thử lại sau.' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'Retry-After': String(rate.retryAfterSec),
        },
      });
    }
  }

  return {
    session,
    email,
    isBootstrapAdmin: isBootstrapAdminEmail(email),
  };
}

export async function recordAdminAuditLog(
  db,
  { actorEmail, action, targetId = null, targetEmail = null, metadata = null, req = null }
) {
  if (!db || !actorEmail || !action) return;
  try {
    await db.collection(ADMIN_AUDIT_LOGS_COLLECTION).insertOne({
      actorEmail: String(actorEmail).trim().toLowerCase(),
      action: String(action).trim().slice(0, 80),
      targetId: targetId ? String(targetId).slice(0, 64) : null,
      targetEmail: targetEmail ? String(targetEmail).trim().toLowerCase().slice(0, 254) : null,
      metadata: metadata && typeof metadata === 'object' ? metadata : null,
      ip: req ? getClientIp(req) : null,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error('[adminApi] Failed to write audit log:', error);
  }
}
