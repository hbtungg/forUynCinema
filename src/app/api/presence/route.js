import getMongoClient from "@/lib/mongodb";
import { NextResponse } from "next/server";

// 🚀 NÂNG LÊN 60 GIÂY: Bù trừ độ trễ mạng, tránh hiện tượng Blink trạng thái
const ONLINE_TTL_MS = 60 * 1000; 

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const onlineOnly = searchParams.get("online") === "1";
    const userEmail = searchParams.get("userEmail");
    const client = await getMongoClient();
    const db = client.db("ForUynDB");
    const onlineSince = new Date(Date.now() - ONLINE_TTL_MS);

    if (onlineOnly) {
      const users = await db.collection("users")
        .find(
          { isOnline: true, lastSeenAt: { $gte: onlineSince } },
          { projection: { email: 1, name: 1, lastSeenAt: 1 } }
        )
        .sort({ lastSeenAt: -1 })
        .limit(12)
        .toArray();

      return NextResponse.json({
        users: users.map((user) => ({
          email: user.email,
          name: user.name,
          lastSeenAt: user.lastSeenAt || null,
        })),
      });
    }

    if (!userEmail) {
      return NextResponse.json({ error: "Thiếu email người dùng" }, { status: 400 });
    }

    const user = await db.collection("users").findOne(
      { email: userEmail },
      { projection: { email: 1, name: 1, isOnline: 1, lastSeenAt: 1, wentOfflineAt: 1 } }
    );

    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy người dùng" }, { status: 404 });
    }

    const lastSeenAt = user.lastSeenAt ? new Date(user.lastSeenAt).getTime() : 0;
    const isOnline = Boolean(user.isOnline && Date.now() - lastSeenAt <= ONLINE_TTL_MS);

    return NextResponse.json({
      email: user.email,
      name: user.name,
      isOnline,
      lastSeenAt: user.lastSeenAt || null,
      wentOfflineAt: user.wentOfflineAt || null,
    });
  } catch (error) {
    console.error("Lỗi lấy trạng thái online:", error);
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { userEmail, status } = await req.json();
    if (!userEmail) {
      return NextResponse.json({ error: "Thiếu email người dùng" }, { status: 400 });
    }

    const now = new Date();
    const isOnline = status !== "offline";
    const client = await getMongoClient();
    const db = client.db("ForUynDB");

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
    console.error("Lỗi cập nhật trạng thái online:", error);
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}