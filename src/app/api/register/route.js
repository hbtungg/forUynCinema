import { getDb } from "@/lib/mongodb";
import { isBootstrapAdminEmail } from "@/lib/auth";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export const maxDuration = 10;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req) {
  try {
    const origin = req.headers.get("origin");
    if (!origin || origin !== new URL(req.url).origin) {
      return NextResponse.json({ error: "Origin không hợp lệ" }, { status: 403 });
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ" }, { status: 400 });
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

    const db = await getDb();

    // Kiểm tra trùng lặp email trước khi hash mật khẩu
    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: "Email này đã đăng ký! ❌" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const role = isBootstrapAdminEmail(email) ? "admin" : "user";

    await db.collection("users").insertOne({
      name,
      email,
      password: hashedPassword,
      role,
      isOnline: false,
      lastSeenAt: null,
      wentOfflineAt: null,
      createdAt: new Date(),
    });

    return NextResponse.json({ message: "Đăng ký thành công! ❤️" }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json({ error: "Email này đã đăng ký! ❌" }, { status: 409 });
    }
    console.error("[register] Error:", error);
    return NextResponse.json({ error: "Lỗi hệ thống, vui lòng thử lại sau!" }, { status: 500 });
  }
}
