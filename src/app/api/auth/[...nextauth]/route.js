import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth"; // Import trực tiếp từ file cấu hình dùng chung vừa tạo
import { getDb } from "@/lib/mongodb";
import { checkDbRateLimit, getClientIp } from "@/lib/rateLimit";

export const maxDuration = 10;

const LOGIN_RATE_LIMIT = 10;
const LOGIN_RATE_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_EMAIL_RATE_LIMIT = 8;
const LOGIN_EMAIL_WINDOW_MS = 15 * 60 * 1000;

const handler = NextAuth(authOptions);

export { handler as GET };

async function extractLoginEmail(req) {
  try {
    const cloned = req.clone();
    const contentType = cloned.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await cloned.json();
      return typeof json?.email === "string" ? json.email.trim().toLowerCase().slice(0, 254) : "";
    }
    const text = await cloned.text();
    const params = new URLSearchParams(text);
    const raw = params.get("email");
    return typeof raw === "string" ? raw.trim().toLowerCase().slice(0, 254) : "";
  } catch {
    return "";
  }
}

export async function POST(req, context) {
  const pathname = new URL(req.url).pathname.replace(/\/+$/, "");
  if (pathname.endsWith("/callback/credentials")) {
    try {
      const [db, loginEmail] = await Promise.all([getDb(), extractLoginEmail(req)]);
      const clientIp = getClientIp(req);
      const checks = [
        checkDbRateLimit(db, {
          key: `login:${clientIp}`,
          limit: LOGIN_RATE_LIMIT,
          windowMs: LOGIN_RATE_WINDOW_MS,
        }),
      ];
      if (loginEmail) {
        checks.push(
          checkDbRateLimit(db, {
            key: `login:pair:${clientIp}:${loginEmail}`,
            limit: LOGIN_EMAIL_RATE_LIMIT,
            windowMs: LOGIN_EMAIL_WINDOW_MS,
          })
        );
      }
      const results = await Promise.all(checks);
      const blocked = results.find((r) => !r.allowed);
      if (blocked) {
        return NextResponse.json(
          { error: "Quá nhiều lần đăng nhập thất bại, vui lòng thử lại sau." },
          {
            status: 429,
            headers: {
              "Cache-Control": "no-store",
              "Retry-After": String(blocked.retryAfterSec),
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