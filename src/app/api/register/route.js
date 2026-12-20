import crypto from "node:crypto";
import { getDb } from "@/lib/mongodb";
import { checkDbRateLimit, getClientIp, readJsonWithLimit } from "@/lib/rateLimit";
import { getSiteSettings } from "@/lib/siteSettings";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export const maxDuration = 10;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGISTER_RATE_LIMIT = 5;
const REGISTER_RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_USERS_LIMIT = Math.max(20, Number(process.env.MAX_USERS) || 50);
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req) {
  try {
    const origin = req.headers.get("origin");
    const secFetchSite = req.headers.get("sec-fetch-site");
    if (!origin || origin !== new URL(req.url).origin || secFetchSite === "cross-site") {
      return NextResponse.json({ error: "Origin không hợp lệ" }, { status: 403 });
    }

    const parsed = await readJsonWithLimit(req, 16 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: "Dữ liệu gửi lên quá lớn" }, { status: 413, headers: NO_STORE });
    }

    const settings = await getSiteSettings().catch(() => ({ registrationEnabled: false }));
    if (settings?.registrationEnabled === false) {
      return NextResponse.json(
        { error: "Hệ thống hiện đang tạm đóng đăng ký thành viên mới." },
        { status: 403, headers: NO_STORE }
      );
    }

    if (parsed.invalid) {
      return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ" }, { status: 400 });
    }
    const body = parsed.data;

    const db = await getDb();
    const clientIp = getClientIp(req);
    const rate = await checkDbRateLimit(db, {
      key: `register:${clientIp}`,
      limit: REGISTER_RATE_LIMIT,
      windowMs: REGISTER_RATE_WINDOW_MS,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." },
        {
          status: 429,
          headers: {
            ...NO_STORE,
            "Retry-After": String(rate.retryAfterSec),
          },
        }
      );
    }

    const requiredInviteCode = (process.env.REGISTER_INVITE_CODE || "").trim();
    if (requiredInviteCode) {
      const providedCode = typeof body?.inviteCode === "string" ? body.inviteCode.trim() : "";
      const expectedBuf = Buffer.from(requiredInviteCode, "utf8");
      const providedBuf = Buffer.from(providedCode, "utf8");
      const isMatch =
        expectedBuf.length === providedBuf.length &&
        crypto.timingSafeEqual(expectedBuf, providedBuf);
      if (!isMatch) {
        return NextResponse.json({ error: "Mã mời đăng ký không hợp lệ" }, { status: 403, headers: NO_STORE });
      }
    }

    const rawName = body?.name;
    const rawEmail = body?.email;
    const rawPassword = body?.password;

    if (typeof rawName !== "string" || typeof rawEmail !== "string" || typeof rawPassword !== "string") {
      return NextResponse.json({ error: "Vui lòng điền đầy đủ họ tên, email và mật khẩu" }, { status: 400 });
    }

    const name = rawName.trim();
    const email = rawEmail.trim().toLowerCase();
    const password = rawPassword;

    if (name.length < 1 || name.length > 80) {
      return NextResponse.json({ error: "Họ và tên phải từ 1 đến 80 ký tự" }, { status: 400 });
    }

    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: "Địa chỉ email không hợp lệ" }, { status: 400 });
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json({ error: "Mật khẩu phải từ 6 đến 128 ký tự" }, { status: 400 });
    }

    const reservedAdminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (reservedAdminEmail && email === reservedAdminEmail) {
      return NextResponse.json(
        { error: "Không thể đăng ký với địa chỉ email này." },
        { status: 403, headers: NO_STORE }
      );
    }

    // Chặn tạo hàng loạt tài khoản rác vượt quá quy mô rạp
    const totalUsers = await db.collection("users").estimatedDocumentCount();
    if (totalUsers >= MAX_USERS_LIMIT) {
      return NextResponse.json(
        { error: "Rạp đã đạt giới hạn thành viên tối đa. Vui lòng liên hệ Admin." },
        { status: 403, headers: NO_STORE }
      );
    }

    // Kiểm tra trùng lặp email trước khi hash mật khẩu
    const existingUser = await db.collection("users").findOne({ email }, { projection: { _id: 1 } });
    if (existingUser) {
      return NextResponse.json({ error: "Email này đã đăng ký! ❌" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    // Public registration must NEVER self-assign admin privileges
    const role = "user";

    const insertRes = await db.collection("users").insertOne({
      name,
      email,
      password: hashedPassword,
      role,
      isOnline: false,
      lastSeenAt: null,
      wentOfflineAt: null,
      createdAt: new Date(),
    });

    // Re-check cap after insert to prevent concurrent registrations from exceeding MAX_USERS_LIMIT
    const postInsertUsers = await db.collection("users").countDocuments();
    if (postInsertUsers > MAX_USERS_LIMIT) {
      await db.collection("users").deleteOne({ _id: insertRes.insertedId });
      return NextResponse.json(
        { error: "Rạp đã đạt giới hạn thành viên tối đa. Vui lòng liên hệ Admin." },
        { status: 403, headers: NO_STORE }
      );
    }

    return NextResponse.json({ message: "Đăng ký thành công! ❤️" }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json({ error: "Email này đã đăng ký! ❌" }, { status: 409 });
    }
    console.error("[register] Error:", error);
    return NextResponse.json({ error: "Lỗi hệ thống, vui lòng thử lại sau!" }, { status: 500 });
  }
}
