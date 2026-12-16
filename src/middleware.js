import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

/**
 * Defense-in-depth edge middleware for /admin/* and /api/admin/*.
 * Note: Individual admin routes still perform authoritative DB verification via requireAdmin().
 */
export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const isAdminApi = pathname.startsWith('/api/admin');

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (!token || token.revoked || !token.email) {
    if (isAdminApi) {
      return NextResponse.json(
        { error: 'Cần đăng nhập' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (token.role !== 'admin') {
    if (isAdminApi) {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.redirect(new URL('/home', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
