import { getDb } from "@/lib/mongodb";
import { requireUserEmail, apiError } from "@/lib/userApi";
import { requireAdmin } from "@/lib/adminApi";
import { NextResponse } from "next/server";

export const maxDuration = 10;

// 🚀 NÂNG LÊN 60 GIÂY: Bù trừ độ trễ mạng, tránh hiện tượng Blink trạng thái
const ONLINE_TTL_MS = 60 * 1000;

export async function GET(req) {
  try {
    await requireAdmin(req);

    const { searchParams } = new URL(req.url);
    const onlineOnly = searchParams.get("online") === "1";
    if (!onlineOnly) {
      return NextResponse.json({ error: "Tham số truy vấn không hợp lệ" }, { status: 400 });
    }

    const db = await getDb();
    const onlineSince = new Date(Date.now() - ONLINE_TTL_MS);

    const users = await db.collection("users")
      .find(
        { isOnline: true, lastSeenAt: { $gte: onlineSince } },
        { projection: { email: 1, name: 1, lastSeenAt: 1 } }
      )
      .sort({ lastSeenAt: -1 })
      .limit(12)
      .toArray();

    return NextResponse.json(
      {
        users: users.map((user) => ({
          email: user.email,
          name: user.name,
          lastSeenAt: user.lastSeenAt || null,
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(req) {
  try {
    const userEmail = (await requireUserEmail(req)).trim().toLowerCase();

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const now = new Date();
    const isOnline = body?.status !== "offline";
    const db = await getDb();

    if (isOnline) {
      const throttleCutoff = new Date(now.getTime() - 40000);
      const result = await db.collection("users").updateOne(
        {
          email: userEmail,
          $or: [
            { isOnline: { $ne: true } },
            { lastSeenAt: { $exists: false } },
            { lastSeenAt: { $lt: throttleCutoff } },
          ],
        },
        {
          $set: {
            isOnline: true,
            lastSeenAt: now,
          },
        }
      );

      if (result.matchedCount === 0) {
        return NextResponse.json({ success: true, throttled: true });
      }
    } else {
      await db.collection("users").updateOne(
        { email: userEmail },
        {
          $set: {
            isOnline: false,
            lastSeenAt: now,
            wentOfflineAt: now,
          },
        }
      );
    }

    return NextResponse.json({ success: true, isOnline, lastSeenAt: now });
  } catch (error) {
    return apiError(error);
  }
}