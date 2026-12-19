import { getDb } from "@/lib/mongodb";
import { requireUserEmail, apiError } from "@/lib/userApi";
import { requireAdmin } from "@/lib/adminApi";
import { recordDailyVisitStreak } from "@/lib/gamificationServer";
import { checkMemoryRateLimit, readJsonWithLimit } from "@/lib/rateLimit";
import { NextResponse } from "next/server";

export const maxDuration = 10;

// Nâng lên 5.5 phút tương ứng nhịp heartbeat 4 phút (+90s bù timer bị bóp ở tab nền)
const ONLINE_TTL_MS = 330 * 1000;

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

    const parsed = await readJsonWithLimit(req, 4 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: "Dữ liệu gửi lên quá lớn" }, { status: 413 });
    }
    const body = parsed.invalid ? {} : (parsed.data || {});

    const now = new Date();
    const isOnline = body?.status !== "offline";
    const db = await getDb();

    if (isOnline) {
      const throttleCutoff = new Date(now.getTime() - 120000);
      const skipStreak = body?.skipStreak === true;
      const [result, streakResult] = await Promise.all([
        db.collection("users").updateOne(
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
        ),
        skipStreak
          ? Promise.resolve({ streakUpdated: false, newlyUnlocked: [] })
          : recordDailyVisitStreak(db, userEmail, now).catch((err) => {
              console.error("[presence] visit streak error:", err);
              return { streakUpdated: false, newlyUnlocked: [] };
            }),
      ]);

      if (result.matchedCount === 0 && !streakResult?.streakUpdated) {
        return NextResponse.json({ success: true, throttled: true });
      }

      return NextResponse.json({
        success: true,
        isOnline,
        lastSeenAt: now,
        streakUpdated: Boolean(streakResult?.streakUpdated),
        currentStreak: streakResult?.currentStreak,
        newlyUnlocked: streakResult?.newlyUnlocked || [],
      });
    } else {
      const rate = checkMemoryRateLimit({
        key: `presence:offline:${userEmail}`,
        limit: 6,
        windowMs: 60 * 1000,
      });
      if (!rate.allowed) {
        return NextResponse.json({ success: true, throttled: true });
      }
      await db.collection("users").updateOne(
        { email: userEmail, isOnline: { $ne: false } },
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