import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth"; // Import trực tiếp từ file cấu hình dùng chung vừa tạo
import { getDb } from "@/lib/mongodb";
import { checkDbRateLimit, checkMemoryRateLimit, getClientIp } from "@/lib/rateLimit";

export const maxDuration = 10;

const LOGIN_RATE_LIMIT = 10;
const LOGIN_RATE_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_EMAIL_RATE_LIMIT = 8;
const LOGIN_EMAIL_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_DISTRIBUTED_ACCT_LIMIT = 30;
const LOGIN_DISTRIBUTED_ACCT_WINDOW_MS = 15 * 60 * 1000;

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
    const clientIp = getClientIp(req);
    const loginEmail = await extractLoginEmail(req);
    try {
      const db = await getDb();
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
          }),
          checkDbRateLimit(db, {
            key: `login:acct:${loginEmail}`,
            limit: LOGIN_DISTRIBUTED_ACCT_LIMIT,
            windowMs: LOGIN_DISTRIBUTED_ACCT_WINDOW_MS,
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
      // Fallback to in-memory rate limit on transient DB errors instead of failing completely open
      const fallbackChecks = [
        checkMemoryRateLimit({
          key: `login:${clientIp}`,
          limit: LOGIN_RATE_LIMIT,
          windowMs: LOGIN_RATE_WINDOW_MS,
        }),
      ];
      if (loginEmail) {
        fallbackChecks.push(
          checkMemoryRateLimit({
            key: `login:pair:${clientIp}:${loginEmail}`,
            limit: LOGIN_EMAIL_RATE_LIMIT,
            windowMs: LOGIN_EMAIL_WINDOW_MS,
          })
        );
      }
      const blocked = fallbackChecks.find((r) => !r.allowed);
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
    }
  }
  return handler(req, context);
}