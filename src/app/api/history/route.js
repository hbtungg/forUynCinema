import { requireUserEmail, apiError, validMovieKey } from "@/lib/userApi";
import { getDb } from "@/lib/mongodb";
import { recordWatchProgress } from "@/lib/gamificationServer";
import { checkMemoryRateLimit, readJsonWithLimit } from "@/lib/rateLimit";
import { NextResponse } from "next/server";

export const maxDuration = 10;

const HISTORY_MOVIE_PROJECTION = { _id: 0, movie: 1 };
const PRIVATE_NO_STORE = { "Cache-Control": "private, no-store" };
const HISTORY_POST_RATE_LIMIT = 8;
const HISTORY_POST_WINDOW_MS = 60 * 1000;
const HISTORY_DELETE_RATE_LIMIT = 20;
const HISTORY_DELETE_WINDOW_MS = 60 * 1000;
const HISTORY_GET_RATE_LIMIT = 40;
const HISTORY_GET_WINDOW_MS = 60 * 1000;
const MAX_HISTORY_PER_USER = 100;
const MAX_VALID_DURATION_SECONDS = 6 * 3600; // cap realistic single-episode/movie duration at 6h

function cleanString(value, maxLen = 300) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function cleanNonNegativeNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

function cleanImageUrl(value, maxLen = 600) {
  const cleaned = cleanString(value, maxLen);
  if (!cleaned) return "";
  if (cleaned.startsWith("/") && !cleaned.startsWith("//")) return cleaned;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "https:") return parsed.href.slice(0, maxLen);
  } catch {
    return "";
  }
  return "";
}

function sanitizeMoviePayload(raw) {
  const sanitized = {
    slug: raw.slug.trim(),
    canonicalKey: raw.canonicalKey.trim(),
    provider: cleanString(raw.provider, 40) || "nguonc",
    providerSlug: cleanString(raw.providerSlug, 300) || raw.slug.trim(),
    name: cleanString(raw.name, 200),
    origin_name: cleanString(raw.origin_name, 200),
    year: raw.year !== undefined && raw.year !== null ? String(raw.year).trim().slice(0, 16) : "",
    thumb_url: cleanImageUrl(raw.thumb_url, 600),
    poster_url: cleanImageUrl(raw.poster_url, 600),
    time: cleanString(raw.time, 40),
    episode: cleanString(raw.episode, 60) || "1",
    serverName: cleanString(raw.serverName, 120),
  };

  const episodeIndex = cleanNonNegativeNumber(raw.episodeIndex);
  if (episodeIndex !== undefined) sanitized.episodeIndex = Math.floor(episodeIndex);

  const serverIndex = cleanNonNegativeNumber(raw.serverIndex);
  if (serverIndex !== undefined) sanitized.serverIndex = Math.floor(serverIndex);

  const durationSeconds = cleanNonNegativeNumber(raw.durationSeconds);
  const clampedDuration =
    durationSeconds !== undefined ? Math.min(durationSeconds, MAX_VALID_DURATION_SECONDS) : undefined;
  if (clampedDuration !== undefined) sanitized.durationSeconds = clampedDuration;

  const positionSeconds = cleanNonNegativeNumber(raw.positionSeconds);
  if (positionSeconds !== undefined) {
    const maxPos = clampedDuration && clampedDuration > 0 ? clampedDuration : MAX_VALID_DURATION_SECONDS;
    sanitized.positionSeconds = Math.min(positionSeconds, maxPos);
  }

  return sanitized;
}

// 1. GHI NHỚ LỊCH SỬ XEM (POST)
export async function POST(req) {
  try {
    const userEmail = (await requireUserEmail(req)).trim().toLowerCase();

    const rate = checkMemoryRateLimit({
      key: `history:post:${userEmail}`,
      limit: HISTORY_POST_RATE_LIMIT,
      windowMs: HISTORY_POST_WINDOW_MS,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Đồng bộ lịch sử quá nhanh, vui lòng thử lại sau." },
        { status: 429, headers: { ...PRIVATE_NO_STORE, "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const parsed = await readJsonWithLimit(req, 32 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: "Dữ liệu gửi lên quá lớn" }, { status: 413, headers: PRIVATE_NO_STORE });
    }
    if (parsed.invalid) {
      return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ" }, { status: 400 });
    }
    const body = parsed.data;

    const movie = body?.movie;
    if (!movie || !validMovieKey(movie.slug)) {
      return NextResponse.json({ error: "Thiếu phim" }, { status: 400 });
    }

    if (!validMovieKey(movie.canonicalKey)) {
      console.warn("[history/POST] Thiếu canonicalKey, bỏ qua lưu lịch sử:", movie.slug);
      return NextResponse.json({ error: "Thiếu canonicalKey" }, { status: 400 });
    }

    const sanitizedMovie = sanitizeMoviePayload(movie);
    const db = await getDb();
    const now = new Date();

    const historyCol = db.collection("history");
    const upsertRes = await historyCol.updateOne(
      {
        userEmail,
        $or: [
          { "movie.canonicalKey": sanitizedMovie.canonicalKey },
          { "movie.slug": sanitizedMovie.slug },
        ],
      },
      {
        $set: {
          userEmail,
          movie: sanitizedMovie,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );

    // Cap history documents per user only when a new movie entry is inserted (0 overhead on regular heartbeats)
    if (upsertRes.upsertedCount > 0) {
      const overflowDocs = await historyCol
        .find({ userEmail }, { projection: { _id: 1 } })
        .sort({ updatedAt: -1 })
        .skip(MAX_HISTORY_PER_USER)
        .limit(20)
        .toArray();
      if (overflowDocs.length > 0) {
        await historyCol.deleteMany({ _id: { $in: overflowDocs.map((d) => d._id) } });
      }
    }
    const rawWatchedDelta = cleanNonNegativeNumber(body?.watchedDeltaSeconds) || 0;
    // Both WatchClient and WatchPartyClient always send episodeIndex, serverIndex, time, and positive positionSeconds.
    // Forged/stripped script payloads missing player telemetry cannot farm watch time or XP.
    const hasValidPlayerTelemetry =
      sanitizedMovie.episodeIndex !== undefined &&
      sanitizedMovie.serverIndex !== undefined &&
      Boolean(sanitizedMovie.time) &&
      Number.isFinite(sanitizedMovie.positionSeconds) &&
      sanitizedMovie.positionSeconds > 0;
    const watchedDeltaSeconds = hasValidPlayerTelemetry ? rawWatchedDelta : 0;
    let gamification = null;
    try {
      gamification = await recordWatchProgress(db, {
        userEmail,
        watchedDeltaSeconds,
        canonicalKey: sanitizedMovie.canonicalKey,
        episode: sanitizedMovie.episode,
        positionSeconds: sanitizedMovie.positionSeconds,
        durationSeconds: sanitizedMovie.durationSeconds,
        now,
      });
    } catch (gamErr) {
      console.error("[history/POST] gamification error:", gamErr);
    }

    return NextResponse.json({ message: "Đã ghi nhớ ❤️", gamification });
  } catch (error) {
    return apiError(error);
  }
}

// 2. LẤY LỊCH SỬ XEM VỀ (GET)
export async function GET(req) {
  try {
    const userEmail = (await requireUserEmail(req)).trim().toLowerCase();
    const rate = checkMemoryRateLimit({
      key: `history:get:${userEmail}`,
      limit: HISTORY_GET_RATE_LIMIT,
      windowMs: HISTORY_GET_WINDOW_MS,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Quá nhiều yêu cầu, vui lòng thử lại sau." },
        { status: 429, headers: { ...PRIVATE_NO_STORE, "Retry-After": String(rate.retryAfterSec) } }
      );
    }
    const { searchParams } = new URL(req.url);

    const slugParam = searchParams.get("slug");
    const canonicalKeyParam = searchParams.get("canonicalKey");
    const pageParam = searchParams.get("page");

    const db = await getDb();

    // TRƯỜNG HỢP 0: Trang xem phim tra cứu tiến độ 1 phim cụ thể (không bị giới hạn top 10)
    if (slugParam || canonicalKeyParam) {
      const orFilters = [];
      if (slugParam && validMovieKey(slugParam)) orFilters.push({ "movie.slug": slugParam });
      if (canonicalKeyParam && validMovieKey(canonicalKeyParam)) {
        orFilters.push({ "movie.canonicalKey": canonicalKeyParam });
      }
      if (orFilters.length === 0) {
        return NextResponse.json({ error: "Mã phim không hợp lệ" }, { status: 400 });
      }

      const item = await db.collection("history").findOne(
        {
          userEmail,
          $or: orFilters,
        },
        { projection: HISTORY_MOVIE_PROJECTION }
      );

      return NextResponse.json({ movie: item?.movie || null }, { headers: PRIVATE_NO_STORE });
    }

    // TRƯỜNG HỢP 1: Trang /history gọi (có truyền tham số page) -> Trả về Object phân trang
    if (pageParam) {
      const page = Math.max(1, Math.min(10000, parseInt(pageParam, 10) || 1));
      const limit = 8;
      const skip = (page - 1) * limit;

      const [total, historyData] = await Promise.all([
        db.collection("history").countDocuments({ userEmail }),
        db.collection("history")
          .find({ userEmail }, { projection: HISTORY_MOVIE_PROJECTION })
          .sort({ updatedAt: -1 })
          .skip(skip)
          .limit(limit)
          .toArray(),
      ]);

      return NextResponse.json(
        {
          movies: historyData.map(item => item.movie).filter(Boolean),
          total,
        },
        { headers: PRIVATE_NO_STORE }
      );
    }

    // TRƯỜNG HỢP 2: Trang chủ gọi (không truyền page) -> Trả về mảng phẳng 10 phim
    const history = await db.collection("history")
      .find({ userEmail }, { projection: HISTORY_MOVIE_PROJECTION })
      .sort({ updatedAt: -1 })
      .limit(10)
      .toArray();

    return NextResponse.json(history.map(item => item.movie).filter(Boolean), { headers: PRIVATE_NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}

// 3. XÓA MỘT BỘ PHIM KHỎI LỊCH SỬ (DELETE)
export async function DELETE(req) {
  try {
    const userEmail = (await requireUserEmail(req)).trim().toLowerCase();

    const rate = checkMemoryRateLimit({
      key: `history:delete:${userEmail}`,
      limit: HISTORY_DELETE_RATE_LIMIT,
      windowMs: HISTORY_DELETE_WINDOW_MS,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Bạn thao tác quá nhanh, vui lòng thử lại sau." },
        { status: 429, headers: { ...PRIVATE_NO_STORE, "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const parsed = await readJsonWithLimit(req, 8 * 1024);
    if (parsed.tooLarge) {
      return NextResponse.json({ error: "Dữ liệu gửi lên quá lớn" }, { status: 413, headers: PRIVATE_NO_STORE });
    }
    if (parsed.invalid) {
      return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ" }, { status: 400 });
    }
    const body = parsed.data;

    const { slug, canonicalKey } = body || {};
    if (!validMovieKey(slug) || (canonicalKey !== undefined && !validMovieKey(canonicalKey))) {
      return NextResponse.json({ error: "Mã phim không hợp lệ" }, { status: 400 });
    }

    const db = await getDb();
    const deleteFilter = {
      userEmail,
      $or: [
        ...(canonicalKey ? [{ "movie.canonicalKey": canonicalKey }] : []),
        { "movie.slug": slug },
      ],
    };

    const result = await db.collection("history").deleteMany(deleteFilter);

    if (result.deletedCount >= 1) {
      return NextResponse.json({ message: "Đã dọn dẹp" });
    }
    return NextResponse.json({ error: "Không tìm thấy phim để xóa" }, { status: 404 });
  } catch (error) {
    return apiError(error);
  }
}
