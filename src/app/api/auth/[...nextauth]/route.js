import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth"; // Import trực tiếp từ file cấu hình dùng chung vừa tạo
import { getDb } from "@/lib/mongodb";
import { checkDbRateLimit, getClientIp } from "@/lib/rateLimit";

export const maxDuration = 10;

const LOGIN_RATE_LIMIT = 10;
const LOGIN_RATE_WINDOW_MS = 10 * 60 * 1000;

const handler = NextAuth(authOptions);

export { handler as GET };

export async function POST(req, context) {
  const pathname = new URL(req.url).pathname;
  if (pathname.endsWith("/callback/credentials")) {
    try {
      const db = await getDb();
      const clientIp = getClientIp(req);
      const rate = await checkDbRateLimit(db, {
        key: `login:${clientIp}`,
        limit: LOGIN_RATE_LIMIT,
        windowMs: LOGIN_RATE_WINDOW_MS,
      });
      if (!rate.allowed) {
        return NextResponse.json(
          { error: "Quá nhiều lần đăng nhập thất bại, vui lòng thử lại sau." },
          {
            status: 429,
            headers: {
              "Cache-Control": "no-store",
              "Retry-After": String(rate.retryAfterSec),
            },
          }
        );
      }
    } catch {
      // Fail open on transient DB errors so login remains available
    }
  }
  return handler(req, context);
}