import { isBootstrapAdminEmail } from '@/lib/auth';
import { getSiteSettings } from '@/lib/siteSettings';
import {
  ACHIEVEMENTS,
  AVATAR_FRAMES,
  LEADERBOARD_BUCKETS_COLLECTION,
  LEADERBOARD_BUCKET_TTL_SECONDS,
  TITLES,
  buildUnlockedCardThemeIds,
  buildUnlockedFrameIds,
  buildUnlockedNameColorIds,
  buildUnlockedTitleIds,
  computeLevelInfo,
  getLeaderboardTitleId,
  getVietnamDateKey,
  getVietnamHour,
  getVietnamMonthKey,
  getVietnamWeekKey,
  getVietnamYesterdayKey,
  isUserWeeklyKing,
  resolveUserLeaderboardTitles,
  resolveWeeklyKingEmails,
  sanitizeLeaderboardEquippedTitle,
} from '@/lib/gamification';

const MAX_WATCH_DELTA_PER_CALL = 240; // cap at 4 min per sync (client syncs every 180s)
const MIN_WATCH_SYNC_INTERVAL_SEC = 10; // minimum server-side interval between credited syncs
const FIRST_SYNC_MAX_DELTA_SEC = 210; // cap first sync after idle >= 7 min (matches 180s client interval + jitter)
const IDLE_SYNC_RESET_SEC = 420; // reset to first-sync cap after >= 7 min idle
const MAX_DAILY_WATCH_SECONDS = 14 * 3600; // cap at 14h/day
const MAX_DAILY_COMPLETIONS = 25; // cap completed episodes/day to prevent farming
const COMPLETION_RATIO = 0.85;
const MIN_COMPLETION_DURATION_SEC = 180;
const MIN_EPISODE_WATCH_FOR_COMPLETION_MIN = 120; // minimum 2 min real watch time even for short episodes
const MIN_EPISODE_WATCH_FOR_COMPLETION_CAP = 300; // require up to 5 min real watch time before completion
const MAX_RECENT_EPISODE_WATCH_TRACKED = 30;
const MAX_VALID_DURATION_SECONDS = 6 * 3600; // prevent fake huge durationSeconds from bypassing per-episode cap
const MAX_EPISODE_WATCH_RATIO = 1.5; // cap credited watch time per episode at 1.5x its duration
const MIN_EPISODE_WATCH_CAP_SEC = 600; // allow at least 10 min per episode for short clips
const FALLBACK_EPISODE_WATCH_CAP_SEC = 3 * 3600; // cap at 3h per episode if duration is unknown
const MAX_STATIC_POSITION_SYNCS = 1; // block watch-time credit when positionSeconds is frozen/stalled across syncs
const XP_PER_MINUTE = 1;
const XP_PER_COMPLETION = 25;
const XP_PER_STREAK_DAY = 15;
const MAX_RECENT_COMPLETED_EPISODES = 250;
const MAX_COMPLETED_MOVIES_TRACKED = 500;

const LEADERBOARD_CACHE_TTL_MS = 60 * 1000;
globalThis._uynLeaderboardCache ??= new Map();
globalThis._uynWeeklyKingCache ??= new Map();

function clearLeaderboardCaches() {
  globalThis._uynLeaderboardCache.clear();
  globalThis._uynWeeklyKingCache.clear();
}

function createDefaultGamification() {
  return {
    xp: 0,
    totalWatchSeconds: 0,
    unconvertedWatchSeconds: 0,
    completedEpisodesCount: 0,
    completedMoviesCount: 0,
    completedEpisodeKeys: [],
    completedMovieKeys: [],
    currentStreak: 0,
    longestStreak: 0,
    lastWatchDate: '',
    dailyWatchDate: '',
    dailyWatchSeconds: 0,
    dailyCompletionsDate: '',
    dailyCompletionsCount: 0,
    recentEpisodeWatch: [], // [{ key, seconds }]
    maxDailyWatchSeconds: 0,
    nightOwlCount: 0,
    roomsHosted: 0,
    chatMessagesSent: 0,
    maxPartySize: 0,
    achievements: [], // [{ id, unlockedAt }]
    grantedTitleIds: [], // Limited titles granted by Admin or Events
    grantedFrameIds: [], // Limited avatar frames granted by Admin or Events
    noelGiftLastDate: '',
    tetGiftLastDate: '',
    equippedTitleId: null,
    equippedFrameId: null,
    equippedNameColorId: null,
    equippedCardThemeId: null,
    profileBio: '',
    hideFromLeaderboard: false,
  };
}

function normalizeGamification(raw) {
  const base = createDefaultGamification();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    completedEpisodeKeys: Array.isArray(raw.completedEpisodeKeys) ? raw.completedEpisodeKeys : [],
    completedMovieKeys: Array.isArray(raw.completedMovieKeys) ? raw.completedMovieKeys : [],
    recentEpisodeWatch: Array.isArray(raw.recentEpisodeWatch)
      ? raw.recentEpisodeWatch
          .filter((item) => item && typeof item.key === 'string' && Number.isFinite(Number(item.seconds)))
          .map((item) => ({
            key: item.key.slice(0, 220),
            seconds: Math.max(0, Math.floor(Number(item.seconds))),
            ...(Number.isFinite(Number(item.lastPos))
              ? { lastPos: Math.max(0, Math.floor(Number(item.lastPos))) }
              : {}),
            ...(Number.isFinite(Number(item.staticHits))
              ? { staticHits: Math.max(0, Math.floor(Number(item.staticHits))) }
              : {}),
          }))
          .slice(-MAX_RECENT_EPISODE_WATCH_TRACKED)
      : [],
    achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
    grantedTitleIds: Array.isArray(raw.grantedTitleIds) ? raw.grantedTitleIds : [],
    grantedFrameIds: Array.isArray(raw.grantedFrameIds) ? raw.grantedFrameIds : [],
  };
}

function isUserAdminDoc(userDoc, email) {
  return userDoc?.role === 'admin' || isBootstrapAdminEmail(email);
}

function formatGrantedBy(raw) {
  const text = String(raw || '').trim();
  if (!text || text.includes('@')) return 'Admin';
  return text.slice(0, 60);
}

async function claimAchievementsAtomically(users, email, candidateUnlocked, now) {
  const claimedUnlocked = [];
  let claimedBonusXp = 0;

  for (const ach of candidateUnlocked) {
    const claimRes = await users.updateOne(
      { email, 'gamification.achievements.id': { $ne: ach.id } },
      {
        $push: { 'gamification.achievements': { id: ach.id, unlockedAt: now.toISOString() } },
        $inc: { 'gamification.xp': ach.xp },
      }
    );
    if (claimRes.modifiedCount === 1) {
      claimedUnlocked.push(ach);
      claimedBonusXp += ach.xp;
    }
  }

  return { claimedUnlocked, claimedBonusXp };
}

function evaluateAchievements(g, now) {
  const unlockedSet = new Set((g.achievements || []).map((a) => a.id));
  const newlyUnlocked = [];
  let bonusXp = 0;

  for (const ach of ACHIEVEMENTS) {
    if (unlockedSet.has(ach.id)) continue;
    const current = ach.getValue(g);
    if (current >= ach.target) {
      unlockedSet.add(ach.id);
      g.achievements.push({ id: ach.id, unlockedAt: now });
      bonusXp += ach.xp;
      const title = TITLES[ach.titleId] || null;
      newlyUnlocked.push({
        id: ach.id,
        name: ach.name,
        description: ach.description,
        xp: ach.xp,
        titleId: ach.titleId,
        titleLabel: title?.label || '',
        titleIcon: title?.icon || '',
        titleRarity: title?.rarity || 'common',
        titleEffectClass: title?.effectClass || 'uyn-title-common',
      });
    }
  }

  if (bonusXp > 0) {
    g.xp += bonusXp;
  }

  return { newlyUnlocked, bonusXp };
}

async function upsertLeaderboardBuckets(db, {
  userEmail,
  userName,
  isAdmin,
  equippedTitleId,
  equippedFrameId,
  equippedNameColorId,
  avatarUrl,
  hideFromLeaderboard,
  watchSecondsDelta = 0,
  xpDelta = 0,
  completedDelta = 0,
  now = new Date(),
}) {
  if (!watchSecondsDelta && !xpDelta && !completedDelta) return;

  const expiresAt = new Date(now.getTime() + LEADERBOARD_BUCKET_TTL_SECONDS * 1000);
  const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
  const buckets = db.collection(LEADERBOARD_BUCKETS_COLLECTION);

  const incFields = {};
  if (watchSecondsDelta > 0) incFields.watchSeconds = watchSecondsDelta;
  if (xpDelta > 0) incFields.xp = xpDelta;
  if (completedDelta > 0) incFields.completedCount = completedDelta;

  const setDoc = {
    userName: userName || 'Thành viên',
    equippedTitleId: equippedTitleId || null,
    isAdmin: Boolean(isAdmin),
    hideFromLeaderboard: Boolean(hideFromLeaderboard),
    updatedAt: now,
    expiresAt,
  };
  if (equippedFrameId !== undefined) {
    setDoc.equippedFrameId = equippedFrameId || null;
  }
  if (equippedNameColorId !== undefined) {
    setDoc.equippedNameColorId = equippedNameColorId || null;
  }
  if (avatarUrl !== undefined) {
    setDoc.avatarUrl = avatarUrl || null;
  }

  await Promise.all(
    periods.map((periodKey) =>
      buckets.updateOne(
        { periodKey, userEmail },
        {
          $inc: incFields,
          $set: setDoc,
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true }
      )
    )
  );
}

export async function getLeaderboardCrownHolders(db, now = new Date()) {
  if (!globalThis._uynLeaderboardCrownsCache) {
    globalThis._uynLeaderboardCrownsCache = new Map();
  }
  const weekKey = getVietnamWeekKey(now);
  const monthKey = getVietnamMonthKey(now);
  const cacheKey = `${weekKey}|${monthKey}`;
  const cached = globalThis._uynLeaderboardCrownsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.holders;
  }

  const buckets = db.collection(LEADERBOARD_BUCKETS_COLLECTION);
  const users = db.collection('users');
  const [weekWatch, weekXp, monthWatch, monthXp, allWatch, allXp] = await Promise.all([
    buckets
      .find({ periodKey: weekKey, hideFromLeaderboard: { $ne: true }, watchSeconds: { $gt: 0 } })
      .sort({ watchSeconds: -1, xp: -1 })
      .limit(1)
      .project({ userEmail: 1 })
      .toArray(),
    buckets
      .find({ periodKey: weekKey, hideFromLeaderboard: { $ne: true }, xp: { $gt: 0 } })
      .sort({ xp: -1, watchSeconds: -1 })
      .limit(1)
      .project({ userEmail: 1 })
      .toArray(),
    buckets
      .find({ periodKey: monthKey, hideFromLeaderboard: { $ne: true }, watchSeconds: { $gt: 0 } })
      .sort({ watchSeconds: -1, xp: -1 })
      .limit(1)
      .project({ userEmail: 1 })
      .toArray(),
    buckets
      .find({ periodKey: monthKey, hideFromLeaderboard: { $ne: true }, xp: { $gt: 0 } })
      .sort({ xp: -1, watchSeconds: -1 })
      .limit(1)
      .project({ userEmail: 1 })
      .toArray(),
    users
      .find({ 'gamification.hideFromLeaderboard': { $ne: true }, 'gamification.totalWatchSeconds': { $gt: 0 } })
      .sort({ 'gamification.totalWatchSeconds': -1, 'gamification.xp': -1 })
      .limit(1)
      .project({ email: 1 })
      .toArray(),
    users
      .find({ 'gamification.hideFromLeaderboard': { $ne: true }, 'gamification.xp': { $gt: 0 } })
      .sort({ 'gamification.xp': -1, 'gamification.totalWatchSeconds': -1 })
      .limit(1)
      .project({ email: 1 })
      .toArray(),
  ]);

  const norm = (val) => (typeof val === 'string' && val.trim() ? val.trim().toLowerCase() : null);
  const holders = {
    'week:watchSeconds': norm(weekWatch[0]?.userEmail),
    'week:xp': norm(weekXp[0]?.userEmail),
    'month:watchSeconds': norm(monthWatch[0]?.userEmail),
    'month:xp': norm(monthXp[0]?.userEmail),
    'all:watchSeconds': norm(allWatch[0]?.email),
    'all:xp': norm(allXp[0]?.email),
  };

  globalThis._uynLeaderboardCrownsCache.set(cacheKey, {
    holders,
    expiresAt: Date.now() + LEADERBOARD_CACHE_TTL_MS,
  });

  return holders;
}

export async function getWeeklyKingEmails(db, now = new Date()) {
  const holders = await getLeaderboardCrownHolders(db, now);
  return resolveWeeklyKingEmails({
    watchTopEmail: holders['week:watchSeconds'],
    xpTopEmail: holders['week:xp'],
  });
}

export async function getWeeklyKingEmail(db, now = new Date()) {
  const emails = await getWeeklyKingEmails(db, now);
  return emails[0] || null;
}

export async function recordWatchProgress(db, {
  userEmail,
  watchedDeltaSeconds = 0,
  canonicalKey = '',
  episode = '1',
  positionSeconds = 0,
  durationSeconds = 0,
  now = new Date(),
}) {
  const email = String(userEmail || '').trim().toLowerCase();
  if (!email) return { newlyUnlocked: [], xpGained: 0 };

  const rawDelta = Number(watchedDeltaSeconds);
  const clampedDelta = Number.isFinite(rawDelta) && rawDelta > 0
    ? Math.min(Math.floor(rawDelta), MAX_WATCH_DELTA_PER_CALL)
    : 0;

  const safeDurationSeconds = Number.isFinite(durationSeconds) && durationSeconds >= 0
    ? Math.min(durationSeconds, MAX_VALID_DURATION_SECONDS)
    : 0;
  const safePositionSeconds = Number.isFinite(positionSeconds) && positionSeconds >= 0
    ? Math.min(positionSeconds, safeDurationSeconds > 0 ? safeDurationSeconds : MAX_VALID_DURATION_SECONDS)
    : null;

  const isCompletedNow =
    Boolean(canonicalKey) &&
    safeDurationSeconds >= MIN_COMPLETION_DURATION_SEC &&
    safePositionSeconds !== null &&
    safePositionSeconds / safeDurationSeconds >= COMPLETION_RATIO;

  if (clampedDelta <= 0 && !isCompletedNow) {
    return { newlyUnlocked: [], xpGained: 0 };
  }

  const users = db.collection('users');
  const [userDoc, siteSettings] = await Promise.all([
    users.findOne(
      { email },
      { projection: { name: 1, role: 1, avatarUrl: 1, gamification: 1 } }
    ),
    getSiteSettings().catch(() => ({ noelEventEnabled: false, tetEventEnabled: false })),
  ]);
  if (!userDoc) return { newlyUnlocked: [], xpGained: 0 };

  const isAdmin = isUserAdminDoc(userDoc, email);
  const g = normalizeGamification(userDoc.gamification);

  const todayKey = getVietnamDateKey(now);
  const yesterdayKey = getVietnamYesterdayKey(now);
  const vnHour = getVietnamHour(now);

  // Daily watch tracking + cap + strict server-side elapsed anti-farm cap
  const isNewDailyWatchDay = g.dailyWatchDate !== todayKey;
  if (isNewDailyWatchDay) {
    g.dailyWatchDate = todayKey;
    g.dailyWatchSeconds = 0;
  }
  const isNewCompletionDay = g.dailyCompletionsDate !== todayKey;
  if (isNewCompletionDay) {
    g.dailyCompletionsDate = todayKey;
    g.dailyCompletionsCount = 0;
  }

  const remainingDailyBudget = Math.max(0, MAX_DAILY_WATCH_SECONDS - g.dailyWatchSeconds);
  const prevSyncAt = userDoc.gamification?.lastWatchSyncAt ?? null;
  const lastSyncMs = prevSyncAt ? new Date(prevSyncAt).getTime() : 0;
  const elapsedSec = lastSyncMs > 0 ? Math.max(0, (now.getTime() - lastSyncMs) / 1000) : Infinity;

  let elapsedCap = 0;
  if (elapsedSec >= IDLE_SYNC_RESET_SEC) {
    elapsedCap = FIRST_SYNC_MAX_DELTA_SEC;
  } else if (elapsedSec >= MIN_WATCH_SYNC_INTERVAL_SEC) {
    // Strictly bound to real server elapsed time (allow <= 5% jitter, max +2s)
    elapsedCap = Math.min(
      MAX_WATCH_DELTA_PER_CALL,
      Math.floor(elapsedSec) + Math.min(2, Math.floor(elapsedSec * 0.05))
    );
  } else {
    elapsedCap = 0;
  }

  const rawAcceptedDelta = Math.min(clampedDelta, remainingDailyBudget, elapsedCap);
  const xpMultiplier = siteSettings?.noelEventEnabled || siteSettings?.tetEventEnabled ? 2 : 1;

  // Track server-verified watch seconds per active episode to prevent fake/scrubbed completions
  // and block passive scripts farming static/stalled positions or >1.5x an episode's duration
  const epKey = canonicalKey
    ? `${canonicalKey}#${String(episode || '1').slice(0, 40)}`.slice(0, 220)
    : '';
  const curPos = safePositionSeconds !== null ? Math.floor(safePositionSeconds) : null;
  const episodeWatchCap = safeDurationSeconds >= 60
    ? Math.max(MIN_EPISODE_WATCH_CAP_SEC, Math.floor(safeDurationSeconds * MAX_EPISODE_WATCH_RATIO))
    : FALLBACK_EPISODE_WATCH_CAP_SEC;

  let acceptedDelta = rawAcceptedDelta;
  let epWatchedSeconds = 0;
  let staticPositionBlocked = false;

  if (epKey) {
    const existingIdx = g.recentEpisodeWatch.findIndex((entry) => entry.key === epKey);
    const existingEntry = existingIdx >= 0 ? g.recentEpisodeWatch[existingIdx] : null;
    const prevEpSec = existingEntry ? existingEntry.seconds : 0;
    const prevPos = existingEntry && Number.isFinite(existingEntry.lastPos) ? existingEntry.lastPos : null;
    const prevStaticHits = existingEntry && Number.isFinite(existingEntry.staticHits) ? existingEntry.staticHits : 0;

    let nextStaticHits = prevStaticHits;
    if (rawAcceptedDelta > 0) {
      if (curPos === null || curPos <= 0) {
        // Missing or zero playback position cannot accrue watch time
        acceptedDelta = 0;
        staticPositionBlocked = true;
      } else if (prevPos !== null) {
        const minExpectedMovement = rawAcceptedDelta >= 30
          ? Math.min(10, Math.floor(rawAcceptedDelta * 0.25))
          : 2;
        if (Math.abs(curPos - prevPos) < minExpectedMovement) {
          nextStaticHits = prevStaticHits + 1;
        } else {
          nextStaticHits = 0;
        }
      }
    }

    if (!staticPositionBlocked && nextStaticHits > MAX_STATIC_POSITION_SYNCS) {
      acceptedDelta = 0;
      staticPositionBlocked = true;
    } else if (!staticPositionBlocked) {
      const remainingEpisodeBudget = Math.max(0, episodeWatchCap - prevEpSec);
      acceptedDelta = Math.min(rawAcceptedDelta, remainingEpisodeBudget);
    }

    epWatchedSeconds = prevEpSec + acceptedDelta;
    if (acceptedDelta > 0) {
      if (existingIdx >= 0) g.recentEpisodeWatch.splice(existingIdx, 1);
      g.recentEpisodeWatch.push({
        key: epKey,
        seconds: epWatchedSeconds,
        ...(curPos !== null ? { lastPos: curPos, staticHits: nextStaticHits } : {}),
      });
      if (g.recentEpisodeWatch.length > MAX_RECENT_EPISODE_WATCH_TRACKED) {
        g.recentEpisodeWatch = g.recentEpisodeWatch.slice(-MAX_RECENT_EPISODE_WATCH_TRACKED);
      }
    }
  }

  const minWatchForCompletion = safeDurationSeconds > 0
    ? Math.min(
        MIN_EPISODE_WATCH_FOR_COMPLETION_CAP,
        Math.max(MIN_EPISODE_WATCH_FOR_COMPLETION_MIN, Math.floor(safeDurationSeconds * 0.4))
      )
    : MIN_EPISODE_WATCH_FOR_COMPLETION_CAP;
  const canCompleteNow =
    isCompletedNow &&
    Boolean(epKey) &&
    epWatchedSeconds >= minWatchForCompletion &&
    g.dailyCompletionsCount < MAX_DAILY_COMPLETIONS;

  // Fast-path skip: if throttled (< MIN_WATCH_SYNC_INTERVAL_SEC), static-position blocked, or episode-capped and not eligible to complete, avoid DB writes
  if (acceptedDelta <= 0 && !canCompleteNow) {
    return {
      newlyUnlocked: [],
      xpGained: 0,
      throttled: elapsedSec < MIN_WATCH_SYNC_INTERVAL_SEC,
      ...(staticPositionBlocked ? { staticPositionBlocked: true } : {}),
    };
  }

  let xpGained = 0;
  let completedDelta = 0;

  if (acceptedDelta > 0) {
    g.totalWatchSeconds += acceptedDelta;
    g.dailyWatchSeconds += acceptedDelta;
    if (g.dailyWatchSeconds > g.maxDailyWatchSeconds) {
      g.maxDailyWatchSeconds = g.dailyWatchSeconds;
    }

    // Convert accumulated seconds to XP (1 XP / 60s, x2 during Noel Event)
    const carry = g.unconvertedWatchSeconds + acceptedDelta;
    const wholeMinutes = Math.floor(carry / 60);
    g.unconvertedWatchSeconds = carry % 60;
    if (wholeMinutes > 0) {
      const watchXp = wholeMinutes * XP_PER_MINUTE * xpMultiplier;
      g.xp += watchXp;
      xpGained += watchXp;
    }

    // Night owl (00:00 - 04:59 VN time, at least 60s watched in session)
    if (vnHour >= 0 && vnHour <= 4 && g.dailyWatchSeconds >= 60) {
      g.nightOwlCount = Math.max(g.nightOwlCount || 0, 1);
    }

    // Streak update (once per VN calendar day when user watches >= 60s today)
    if (g.lastWatchDate !== todayKey && g.dailyWatchSeconds >= 60) {
      if (g.lastWatchDate === yesterdayKey) {
        g.currentStreak = (g.currentStreak || 0) + 1;
      } else {
        g.currentStreak = 1;
      }
      g.lastWatchDate = todayKey;
      if (g.currentStreak > (g.longestStreak || 0)) {
        g.longestStreak = g.currentStreak;
      }
      g.xp += XP_PER_STREAK_DAY;
      xpGained += XP_PER_STREAK_DAY;
    }
  }

  // Completion check (requires server-verified episode watch time & daily completion budget)
  if (canCompleteNow) {
    if (!g.completedEpisodeKeys.includes(epKey)) {
      g.completedEpisodeKeys.push(epKey);
      if (g.completedEpisodeKeys.length > MAX_RECENT_COMPLETED_EPISODES) {
        g.completedEpisodeKeys = g.completedEpisodeKeys.slice(-MAX_RECENT_COMPLETED_EPISODES);
      }
      g.completedEpisodesCount += 1;
      g.dailyCompletionsCount += 1;
      const completionXp = XP_PER_COMPLETION * xpMultiplier;
      g.xp += completionXp;
      xpGained += completionXp;
      completedDelta += 1;
    }

    const movieKey = String(canonicalKey).slice(0, 180);
    if (!g.completedMovieKeys.includes(movieKey)) {
      g.completedMovieKeys.push(movieKey);
      if (g.completedMovieKeys.length > MAX_COMPLETED_MOVIES_TRACKED) {
        g.completedMovieKeys = g.completedMovieKeys.slice(-MAX_COMPLETED_MOVIES_TRACKED);
      }
      g.completedMoviesCount += 1;
    }
  }

  const { newlyUnlocked: candidateUnlocked } = evaluateAchievements(g, now);

  // Auto-equip admin sovereign if admin has no title equipped yet
  if (isAdmin && !g.equippedTitleId) {
    g.equippedTitleId = 'admin_sovereign';
  }

  const setFields = {
    'gamification.dailyWatchDate': g.dailyWatchDate,
    'gamification.dailyCompletionsDate': g.dailyCompletionsDate,
    'gamification.unconvertedWatchSeconds': g.unconvertedWatchSeconds,
    'gamification.lastWatchDate': g.lastWatchDate,
    'gamification.currentStreak': g.currentStreak,
    'gamification.lastWatchSyncAt': now,
    'gamification.completedEpisodeKeys': g.completedEpisodeKeys,
    'gamification.completedMovieKeys': g.completedMovieKeys,
    'gamification.recentEpisodeWatch': g.recentEpisodeWatch,
  };
  if (isNewDailyWatchDay) {
    setFields['gamification.dailyWatchSeconds'] = g.dailyWatchSeconds;
  }
  if (isNewCompletionDay) {
    setFields['gamification.dailyCompletionsCount'] = g.dailyCompletionsCount;
  }
  if (isAdmin && !userDoc.gamification?.equippedTitleId) {
    setFields['gamification.equippedTitleId'] = g.equippedTitleId;
  }
  const incFields = {};
  if (xpGained > 0) incFields['gamification.xp'] = xpGained;
  if (acceptedDelta > 0) {
    incFields['gamification.totalWatchSeconds'] = acceptedDelta;
    if (!isNewDailyWatchDay) {
      incFields['gamification.dailyWatchSeconds'] = acceptedDelta;
    }
  }
  if (completedDelta > 0) {
    incFields['gamification.completedEpisodesCount'] = completedDelta;
    if (!isNewCompletionDay) {
      incFields['gamification.dailyCompletionsCount'] = completedDelta;
    }
  }
  const completedMoviesAdded =
    g.completedMoviesCount - (Number(userDoc.gamification?.completedMoviesCount) || 0);
  if (completedMoviesAdded > 0) incFields['gamification.completedMoviesCount'] = completedMoviesAdded;

  const updateDoc = {
    $set: setFields,
    $max: {
      'gamification.maxDailyWatchSeconds': g.maxDailyWatchSeconds,
      'gamification.longestStreak': g.longestStreak,
      'gamification.nightOwlCount': g.nightOwlCount || 0,
    },
  };
  if (Object.keys(incFields).length > 0) updateDoc.$inc = incFields;

  // Optimistic concurrency lock on lastWatchSyncAt prevents parallel request race-condition farming
  const syncFilter = prevSyncAt
    ? { email, 'gamification.lastWatchSyncAt': prevSyncAt }
    : { email, 'gamification.lastWatchSyncAt': { $exists: false } };

  const updateRes = await users.updateOne(syncFilter, updateDoc);
  if (updateRes.modifiedCount === 0) {
    return { newlyUnlocked: [], xpGained: 0, raceSkipped: true };
  }

  const { claimedUnlocked, claimedBonusXp } = await claimAchievementsAtomically(
    users,
    email,
    candidateUnlocked,
    now
  );
  const totalXpGained = xpGained + claimedBonusXp;

  await upsertLeaderboardBuckets(db, {
    userEmail: email,
    userName: userDoc.name || email.split('@')[0],
    isAdmin,
    equippedTitleId: g.equippedTitleId,
    equippedFrameId: g.equippedFrameId || null,
    equippedNameColorId: g.equippedNameColorId || null,
    avatarUrl: userDoc.avatarUrl || null,
    hideFromLeaderboard: g.hideFromLeaderboard,
    watchSecondsDelta: acceptedDelta,
    xpDelta: totalXpGained,
    completedDelta,
    now,
  });

  return {
    newlyUnlocked: claimedUnlocked,
    xpGained: totalXpGained,
    level: computeLevelInfo((Number(userDoc.gamification?.xp) || 0) + totalXpGained).level,
    currentStreak: g.currentStreak,
  };
}

export async function recordDailyVisitStreak(db, userEmail, now = new Date()) {
  const email = String(userEmail || '').trim().toLowerCase();
  if (!email) return { streakUpdated: false, newlyUnlocked: [] };

  const todayKey = getVietnamDateKey(now);
  const users = db.collection('users');
  const [userDoc, siteSettings] = await Promise.all([
    users.findOne(
      { email, 'gamification.lastWatchDate': { $ne: todayKey } },
      { projection: { name: 1, email: 1, role: 1, avatarUrl: 1, gamification: 1 } }
    ),
    getSiteSettings().catch(() => ({ noelEventEnabled: false, tetEventEnabled: false })),
  ]);

  // Already recorded today's visit streak
  if (!userDoc) return { streakUpdated: false, newlyUnlocked: [] };

  const g = normalizeGamification(userDoc.gamification);
  if (g.lastWatchDate === todayKey) {
    return { streakUpdated: false, newlyUnlocked: [] };
  }

  const yesterdayKey = getVietnamYesterdayKey(now);
  const isAdmin = isUserAdminDoc(userDoc, email);
  const xpMultiplier = siteSettings?.noelEventEnabled || siteSettings?.tetEventEnabled ? 2 : 1;

  if (g.lastWatchDate === yesterdayKey) {
    g.currentStreak = (g.currentStreak || 0) + 1;
  } else {
    g.currentStreak = 1;
  }
  g.lastWatchDate = todayKey;
  if (g.currentStreak > (g.longestStreak || 0)) {
    g.longestStreak = g.currentStreak;
  }

  const streakXp = XP_PER_STREAK_DAY * xpMultiplier;
  g.xp += streakXp;

  const { newlyUnlocked: candidateUnlocked } = evaluateAchievements(g, now);

  if (isAdmin && !g.equippedTitleId) {
    g.equippedTitleId = 'admin_sovereign';
  }

  const setFields = {
    'gamification.lastWatchDate': todayKey,
    'gamification.currentStreak': g.currentStreak,
  };
  if (isAdmin && !userDoc.gamification?.equippedTitleId) {
    setFields['gamification.equippedTitleId'] = g.equippedTitleId;
  }
  const updateDoc = {
    $set: setFields,
    $inc: { 'gamification.xp': streakXp },
    $max: { 'gamification.longestStreak': g.longestStreak },
  };

  const updateRes = await users.updateOne(
    { email, 'gamification.lastWatchDate': { $ne: todayKey } },
    updateDoc
  );
  if (updateRes.modifiedCount === 0) {
    return { streakUpdated: false, newlyUnlocked: [] };
  }

  const { claimedUnlocked, claimedBonusXp } = await claimAchievementsAtomically(
    users,
    email,
    candidateUnlocked,
    now
  );
  const totalXpGained = streakXp + claimedBonusXp;

  await upsertLeaderboardBuckets(db, {
    userEmail: email,
    userName: userDoc.name || email.split('@')[0],
    isAdmin,
    equippedTitleId: g.equippedTitleId,
    equippedFrameId: g.equippedFrameId || null,
    equippedNameColorId: g.equippedNameColorId || null,
    avatarUrl: userDoc.avatarUrl || null,
    hideFromLeaderboard: g.hideFromLeaderboard,
    xpDelta: totalXpGained,
    now,
  });

  if (claimedUnlocked.length > 0) {
    clearLeaderboardCaches();
  }

  return {
    streakUpdated: true,
    currentStreak: g.currentStreak,
    xpGained: totalXpGained,
    newlyUnlocked: claimedUnlocked,
  };
}

export async function recordWatchPartyEvent(db, {
  userEmail,
  type,
  viewerCount = 1,
  now = new Date(),
}) {
  const email = String(userEmail || '').trim().toLowerCase();
  if (!email) return { newlyUnlocked: [], equippedTitleId: null, isAdmin: false };

  const users = db.collection('users');
  const projection = { name: 1, role: 1, avatarUrl: 1, gamification: 1 };
  const statUpdate = {};

  if (type === 'create_room') {
    statUpdate.$inc = { 'gamification.roomsHosted': 1 };
  } else if (type === 'chat_message') {
    statUpdate.$inc = { 'gamification.chatMessagesSent': 1 };
  } else if (type === 'crowd_join') {
    const count = Math.max(1, Math.floor(Number(viewerCount) || 1));
    statUpdate.$max = { 'gamification.maxPartySize': count };
  }

  // Atomically update counter first and read post-update snapshot to prevent stale reads
  const userDoc = Object.keys(statUpdate).length > 0
    ? await users.findOneAndUpdate(
        { email },
        statUpdate,
        { returnDocument: 'after', projection }
      )
    : await users.findOne({ email }, { projection });

  if (!userDoc) return { newlyUnlocked: [], equippedTitleId: null, isAdmin: false };

  const isAdmin = isUserAdminDoc(userDoc, email);
  const g = normalizeGamification(userDoc.gamification);

  if (isAdmin && !userDoc.gamification?.equippedTitleId) {
    g.equippedTitleId = 'admin_sovereign';
    await users.updateOne(
      { email, 'gamification.equippedTitleId': { $in: [null, ''] } },
      { $set: { 'gamification.equippedTitleId': 'admin_sovereign' } }
    );
  }

  const { newlyUnlocked: candidateUnlocked } = evaluateAchievements(g, now);
  const { claimedUnlocked, claimedBonusXp } = await claimAchievementsAtomically(
    users,
    email,
    candidateUnlocked,
    now
  );

  if (claimedBonusXp > 0) {
    await upsertLeaderboardBuckets(db, {
      userEmail: email,
      userName: userDoc.name || email.split('@')[0],
      isAdmin,
      equippedTitleId: g.equippedTitleId,
      equippedFrameId: g.equippedFrameId || null,
      equippedNameColorId: g.equippedNameColorId || null,
      avatarUrl: userDoc.avatarUrl || null,
      hideFromLeaderboard: g.hideFromLeaderboard,
      xpDelta: claimedBonusXp,
      now,
    });
  }

  return {
    newlyUnlocked: claimedUnlocked,
    equippedTitleId: g.equippedTitleId || (isAdmin ? 'admin_sovereign' : null),
    equippedFrameId: g.equippedFrameId || null,
    equippedNameColorId: g.equippedNameColorId || null,
    avatarUrl: userDoc.avatarUrl || null,
    isAdmin,
  };
}

export async function getUserEquippedTitle(db, userEmail) {
  const email = String(userEmail || '').trim().toLowerCase();
  if (!email) return { equippedTitleId: null, isAdmin: false };
  const userDoc = await db.collection('users').findOne(
    { email },
    { projection: { role: 1, 'gamification.equippedTitleId': 1 } }
  );
  const isAdmin = isUserAdminDoc(userDoc, email);
  const equippedTitleId = userDoc?.gamification?.equippedTitleId || (isAdmin ? 'admin_sovereign' : null);
  return { equippedTitleId, isAdmin };
}

export async function getUserGamificationProfile(db, userEmail) {
  const email = String(userEmail || '').trim().toLowerCase();
  const now = new Date();
  const monthKey = getVietnamMonthKey(now);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);

  const [userDoc, crownHolders, monthBucket, recentHistoryDocs] = await Promise.all([
    db.collection('users').findOne(
      { email },
      { projection: { name: 1, email: 1, role: 1, avatarUrl: 1, createdAt: 1, gamification: 1 } }
    ),
    getLeaderboardCrownHolders(db, now),
    db.collection(LEADERBOARD_BUCKETS_COLLECTION).findOne(
      { periodKey: monthKey, userEmail: email },
      { projection: { watchSeconds: 1, xp: 1, completedCount: 1 } }
    ),
    db
      .collection('history')
      .find(
        { userEmail: email, updatedAt: { $gte: thirtyDaysAgo } },
        { sort: { updatedAt: -1 }, limit: 4, projection: { 'movie.name': 1, 'movie.slug': 1, 'movie.episode': 1 } }
      )
      .toArray(),
  ]);

  if (!userDoc) return null;

  const isAdmin = isUserAdminDoc(userDoc, email);
  const leaderboardTitleIds = resolveUserLeaderboardTitles(email, crownHolders);
  const isWeeklyKing = leaderboardTitleIds.includes('weekly_king') || leaderboardTitleIds.includes('weekly_xp_king');
  const g = normalizeGamification(userDoc.gamification);

  // Check if streak is still active (watched today or yesterday)
  const todayKey = getVietnamDateKey();
  const yesterdayKey = getVietnamYesterdayKey();
  const activeStreak =
    g.lastWatchDate === todayKey || g.lastWatchDate === yesterdayKey ? g.currentStreak : 0;

  const unlockedMap = new Map((g.achievements || []).map((a) => [a.id, a.unlockedAt]));
  const unlockedAchievementIds = Array.from(unlockedMap.keys());
  const levelInfo = computeLevelInfo(g.xp);
  const unlockedTitleIds = buildUnlockedTitleIds(unlockedAchievementIds, {
    isAdmin,
    leaderboardTitleIds,
    grantedTitleIds: g.grantedTitleIds,
  });
  const unlockedFrameIds = buildUnlockedFrameIds(unlockedAchievementIds, {
    level: levelInfo.level,
    isAdmin,
    grantedFrameIds: g.grantedFrameIds,
  });
  const unlockedNameColorIds = buildUnlockedNameColorIds(unlockedAchievementIds, {
    level: levelInfo.level,
    isAdmin,
  });
  const unlockedCardThemeIds = buildUnlockedCardThemeIds(unlockedAchievementIds, {
    level: levelInfo.level,
    isAdmin,
  });

  let equippedTitleId = g.equippedTitleId || null;
  if (!equippedTitleId && isAdmin) {
    equippedTitleId = 'admin_sovereign';
  }
  if (equippedTitleId && !unlockedTitleIds.includes(equippedTitleId)) {
    equippedTitleId = isAdmin ? 'admin_sovereign' : null;
  }

  let equippedFrameId = g.equippedFrameId || null;
  if (equippedFrameId && !unlockedFrameIds.includes(equippedFrameId)) {
    equippedFrameId = null;
  }

  let equippedNameColorId = g.equippedNameColorId || null;
  if (equippedNameColorId && !unlockedNameColorIds.includes(equippedNameColorId)) {
    equippedNameColorId = null;
  }

  let equippedCardThemeId = g.equippedCardThemeId || null;
  if (equippedCardThemeId && !unlockedCardThemeIds.includes(equippedCardThemeId)) {
    equippedCardThemeId = null;
  }

  const achievements = ACHIEVEMENTS.map((ach) => {
    const rawVal = ach.getValue(g);
    const unlockedAt = unlockedMap.get(ach.id) || null;
    const progressPct = unlockedAt ? 100 : Math.min(100, Math.round((rawVal / ach.target) * 100));
    const title = TITLES[ach.titleId] || null;
    return {
      id: ach.id,
      name: ach.name,
      description: ach.description,
      category: ach.category,
      xp: ach.xp,
      unlocked: Boolean(unlockedAt),
      unlockedAt: unlockedAt ? new Date(unlockedAt).toISOString() : null,
      currentDisplay: ach.formatValue(Math.min(rawVal, ach.target)),
      targetDisplay: ach.formatTarget(),
      unit: ach.unit,
      progressPct,
      titleId: ach.titleId,
      title,
    };
  });

  const monthWatchSec = Number(monthBucket?.watchSeconds) || 0;
  const monthXp = Number(monthBucket?.xp) || 0;
  const monthCompleted = Number(monthBucket?.completedCount) || 0;
  const monthLabel = monthKey.replace('month:', '').split('-').reverse().join('/');
  const personaTitle =
    monthWatchSec >= 20 * 3600
      ? 'Chiến Thần Cày Đêm'
      : g.nightOwlCount > 0
        ? 'Cú Đêm Điện Ảnh'
        : activeStreak >= 7
          ? 'Tín Đồ Không Ngủ Nghỉ'
          : monthCompleted >= 3
            ? 'Nhà Sưu Tầm Tinh Tế'
            : 'Khán Giả Tận Tâm';

  const monthlyRecap = {
    monthLabel,
    watchSeconds: monthWatchSec,
    xp: monthXp,
    completedCount: monthCompleted,
    personaTitle,
    recentMovies: recentHistoryDocs
      .filter((d) => d?.movie?.name && d?.movie?.slug)
      .slice(0, 3)
      .map((d) => ({
        name: d.movie.name,
        slug: d.movie.slug,
        episode: d.movie.episode || null,
      })),
  };

  return {
    user: {
      name: userDoc.name || email.split('@')[0],
      email: userDoc.email,
      avatarUrl: userDoc.avatarUrl || null,
      isAdmin,
      isWeeklyKing,
      createdAt: userDoc.createdAt ? new Date(userDoc.createdAt).toISOString() : null,
    },
    levelInfo,
    stats: {
      totalWatchSeconds: g.totalWatchSeconds,
      completedEpisodesCount: g.completedEpisodesCount,
      completedMoviesCount: g.completedMoviesCount,
      currentStreak: activeStreak,
      longestStreak: g.longestStreak,
      roomsHosted: g.roomsHosted,
      chatMessagesSent: g.chatMessagesSent,
      unlockedCount: unlockedAchievementIds.length,
      totalAchievements: ACHIEVEMENTS.length,
    },
    equippedTitleId,
    unlockedTitleIds,
    equippedFrameId,
    unlockedFrameIds,
    equippedNameColorId,
    unlockedNameColorIds,
    equippedCardThemeId,
    unlockedCardThemeIds,
    profileBio: typeof g.profileBio === 'string' ? g.profileBio : '',
    monthlyRecap,
    hideFromLeaderboard: Boolean(g.hideFromLeaderboard),
    achievements,
  };
}

export async function updateUserGamificationSettings(
  db,
  userEmail,
  {
    equippedTitleId,
    equippedFrameId,
    equippedNameColorId,
    equippedCardThemeId,
    profileBio,
    hideFromLeaderboard,
  }
) {
  const email = String(userEmail || '').trim().toLowerCase();
  const [userDoc, crownHolders] = await Promise.all([
    db.collection('users').findOne(
      { email },
      { projection: { role: 1, gamification: 1 } }
    ),
    getLeaderboardCrownHolders(db),
  ]);

  if (!userDoc) return { error: 'Không tìm thấy tài khoản', status: 404 };

  const isAdmin = isUserAdminDoc(userDoc, email);
  const leaderboardTitleIds = resolveUserLeaderboardTitles(email, crownHolders);
  const g = normalizeGamification(userDoc.gamification);
  const levelInfo = computeLevelInfo(g.xp);
  const unlockedAchievementIds = (g.achievements || []).map((a) => a.id);
  const unlockedTitleIds = buildUnlockedTitleIds(unlockedAchievementIds, {
    isAdmin,
    leaderboardTitleIds,
    grantedTitleIds: g.grantedTitleIds,
  });
  const unlockedFrameIds = buildUnlockedFrameIds(unlockedAchievementIds, {
    level: levelInfo.level,
    isAdmin,
    grantedFrameIds: g.grantedFrameIds,
  });
  const unlockedNameColorIds = buildUnlockedNameColorIds(unlockedAchievementIds, {
    level: levelInfo.level,
    isAdmin,
  });
  const unlockedCardThemeIds = buildUnlockedCardThemeIds(unlockedAchievementIds, {
    level: levelInfo.level,
    isAdmin,
  });

  const setUser = {};
  const setBucket = {};

  if (equippedTitleId !== undefined) {
    if (equippedTitleId === null || equippedTitleId === '') {
      setUser['gamification.equippedTitleId'] = null;
      setBucket.equippedTitleId = null;
    } else if (typeof equippedTitleId === 'string' && unlockedTitleIds.includes(equippedTitleId)) {
      setUser['gamification.equippedTitleId'] = equippedTitleId;
      setBucket.equippedTitleId = equippedTitleId;
    } else {
      return { error: 'Bạn chưa mở khóa danh hiệu này', status: 400 };
    }
  }

  if (equippedFrameId !== undefined) {
    if (equippedFrameId === null || equippedFrameId === '') {
      setUser['gamification.equippedFrameId'] = null;
      setBucket.equippedFrameId = null;
    } else if (typeof equippedFrameId === 'string' && unlockedFrameIds.includes(equippedFrameId)) {
      setUser['gamification.equippedFrameId'] = equippedFrameId;
      setBucket.equippedFrameId = equippedFrameId;
    } else {
      return { error: 'Bạn chưa mở khóa khung avatar này', status: 400 };
    }
  }

  if (equippedNameColorId !== undefined) {
    if (equippedNameColorId === null || equippedNameColorId === '') {
      setUser['gamification.equippedNameColorId'] = null;
      setBucket.equippedNameColorId = null;
    } else if (typeof equippedNameColorId === 'string' && unlockedNameColorIds.includes(equippedNameColorId)) {
      setUser['gamification.equippedNameColorId'] = equippedNameColorId;
      setBucket.equippedNameColorId = equippedNameColorId;
    } else {
      return { error: 'Bạn chưa mở khóa màu tên này', status: 400 };
    }
  }

  if (equippedCardThemeId !== undefined) {
    if (equippedCardThemeId === null || equippedCardThemeId === '') {
      setUser['gamification.equippedCardThemeId'] = null;
    } else if (typeof equippedCardThemeId === 'string' && unlockedCardThemeIds.includes(equippedCardThemeId)) {
      setUser['gamification.equippedCardThemeId'] = equippedCardThemeId;
    } else {
      return { error: 'Bạn chưa mở khóa giao diện thẻ hồ sơ này', status: 400 };
    }
  }

  if (profileBio !== undefined) {
    if (profileBio === null) {
      setUser['gamification.profileBio'] = '';
    } else if (typeof profileBio === 'string') {
      const cleanedBio = profileBio.replace(/\s+/g, ' ').trim().slice(0, 120);
      setUser['gamification.profileBio'] = cleanedBio;
    } else {
      return { error: 'Giới thiệu cá nhân không hợp lệ', status: 400 };
    }
  }

  if (typeof hideFromLeaderboard === 'boolean') {
    setUser['gamification.hideFromLeaderboard'] = hideFromLeaderboard;
    setBucket.hideFromLeaderboard = hideFromLeaderboard;
  }

  if (Object.keys(setUser).length > 0) {
    await db.collection('users').updateOne({ email }, { $set: setUser });

    if (Object.keys(setBucket).length > 0) {
      const now = new Date();
      const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
      await db.collection(LEADERBOARD_BUCKETS_COLLECTION).updateMany(
        { userEmail: email, periodKey: { $in: periods } },
        { $set: setBucket }
      );
      clearLeaderboardCaches();
    }
  }

  return { ok: true };
}

export async function grantOrRevokeLimitedTitle(
  db,
  { userEmail, titleId, action = 'grant', autoEquip = true, message = '', grantedBy = '' }
) {
  const email = String(userEmail || '').trim().toLowerCase();
  const title = TITLES[titleId];
  if (!title || !title.limited) {
    return { error: 'Danh hiệu Limited không hợp lệ', status: 400 };
  }

  const users = db.collection('users');
  const userDoc = await users.findOne(
    { email },
    { projection: { name: 1, email: 1, role: 1, gamification: 1 } }
  );
  if (!userDoc) return { error: 'Không tìm thấy người dùng', status: 404 };

  const g = normalizeGamification(userDoc.gamification);
  const nextGranted = new Set(g.grantedTitleIds || []);
  const now = new Date();

  if (action === 'revoke') {
    nextGranted.delete(titleId);
    g.grantedTitleIds = Array.from(nextGranted);
    if (g.equippedTitleId === titleId) {
      g.equippedTitleId = isUserAdminDoc(userDoc, email) ? 'admin_sovereign' : null;
    }
  } else {
    nextGranted.add(titleId);
    g.grantedTitleIds = Array.from(nextGranted);
    if (autoEquip) {
      g.equippedTitleId = titleId;
    }
  }

  const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
  const customMsg = String(message || '').trim().slice(0, 240);
  await Promise.all([
    users.updateOne(
      { email },
      {
        $set: {
          'gamification.grantedTitleIds': g.grantedTitleIds,
          'gamification.equippedTitleId': g.equippedTitleId || null,
        },
      }
    ),
    db.collection(LEADERBOARD_BUCKETS_COLLECTION).updateMany(
      { userEmail: email, periodKey: { $in: periods } },
      { $set: { equippedTitleId: g.equippedTitleId || null } }
    ),
    action !== 'revoke'
      ? db.collection('user_notifications').insertOne({
          userEmail: email,
          type: 'limited_title_granted',
          titleId: title.id,
          titleLabel: title.label,
          message:
            customMsg ||
            `Chúc mừng! Admin vừa trao tặng bạn danh hiệu Limited "${title.label}".`,
          grantedBy: formatGrantedBy(grantedBy),
          read: false,
          createdAt: now,
        })
      : Promise.resolve(),
  ]);
  clearLeaderboardCaches();

  return {
    ok: true,
    grantedTitleIds: g.grantedTitleIds,
    equippedTitleId: g.equippedTitleId || null,
  };
}

const NOEL_WISHES = [
  '🎄 Chúc bạn một mùa Giáng Sinh an lành, ấm áp và cày phim thật đã trên Uynflix!',
  '❄️ Tuyết rơi nhẹ, phim hay sẵn sàng — chúc bạn đêm Noel tràn ngập niềm vui!',
  '🎅 Ông già Noel vừa gửi tặng bạn thêm XP cày phim xuyên mùa đông nhé!',
  '⛄ Giáng Sinh vui vẻ! Nhớ rủ bạn bè mở Phòng Xem Chung để cùng thả tuyết nha!',
];

export async function claimNoelDailyGift(db, userEmail) {
  const email = String(userEmail || '').trim().toLowerCase();
  const users = db.collection('users');
  const [siteSettings, userDoc] = await Promise.all([
    getSiteSettings().catch(() => ({ noelEventEnabled: false })),
    users.findOne(
      { email },
      { projection: { name: 1, email: 1, role: 1, avatarUrl: 1, gamification: 1 } }
    ),
  ]);
  if (!siteSettings?.noelEventEnabled) {
    return { error: 'Sự kiện Giáng Sinh hiện đang tạm đóng', status: 400 };
  }
  if (!userDoc) return { error: 'Không tìm thấy tài khoản', status: 404 };

  const g = normalizeGamification(userDoc.gamification);
  const now = new Date();
  const todayKey = getVietnamDateKey(now);

  if (g.noelGiftLastDate === todayKey) {
    return { error: 'Hôm nay bạn đã mở hộp quà Giáng Sinh rồi! Quay lại vào ngày mai nhé 🎄', status: 409 };
  }

  const xpOptions = [75, 100, 125, 150, 175, 200];
  const xpGained = xpOptions[Math.floor(Math.random() * xpOptions.length)];
  g.xp += xpGained;
  g.noelGiftLastDate = todayKey;

  let unlockedNoelTitle = null;
  if (!g.grantedTitleIds.includes('limited_noel_2026')) {
    g.grantedTitleIds.push('limited_noel_2026');
    unlockedNoelTitle = TITLES.limited_noel_2026;
  }
  let unlockedNoelFrame = null;
  if (!g.grantedFrameIds.includes('frame_noel_wreath')) {
    g.grantedFrameIds.push('frame_noel_wreath');
    unlockedNoelFrame = AVATAR_FRAMES.frame_noel_wreath;
  }

  const claimRes = await users.updateOne(
    { email, 'gamification.noelGiftLastDate': { $ne: todayKey } },
    {
      $inc: { 'gamification.xp': xpGained },
      $set: { 'gamification.noelGiftLastDate': todayKey },
      $addToSet: {
        'gamification.grantedTitleIds': 'limited_noel_2026',
        'gamification.grantedFrameIds': 'frame_noel_wreath',
      },
    }
  );
  if (claimRes.modifiedCount === 0) {
    return { error: 'Hôm nay bạn đã mở hộp quà Giáng Sinh rồi! Quay lại vào ngày mai nhé 🎄', status: 409 };
  }

  await upsertLeaderboardBuckets(db, {
    userEmail: email,
    userName: userDoc.name || email.split('@')[0],
    isAdmin: isUserAdminDoc(userDoc, email),
    equippedTitleId: g.equippedTitleId || (isUserAdminDoc(userDoc, email) ? 'admin_sovereign' : null),
    equippedFrameId: g.equippedFrameId || null,
    avatarUrl: userDoc.avatarUrl || null,
    hideFromLeaderboard: Boolean(g.hideFromLeaderboard),
    xpDelta: xpGained,
    now,
  });
  clearLeaderboardCaches();

  const specialNoelEmail = (process.env.NOEL_SPECIAL_EMAIL || '').trim().toLowerCase();
  const wish =
    specialNoelEmail && email === specialNoelEmail
      ? '💖 Giáng Sinh an lành nha vợ iu của anh! Anh iu vk nhấttt trên đời 🎄✨'
      : NOEL_WISHES[Math.floor(Math.random() * NOEL_WISHES.length)];

  return {
    ok: true,
    xpGained,
    wish,
    todayKey,
    unlockedNoelTitle,
    unlockedNoelFrame,
    levelInfo: computeLevelInfo(g.xp),
  };
}

const TET_WISHES = [
  '🧧 Chúc mừng năm mới Đinh Mùi 2027! An khang thịnh vượng, vạn sự như ý và cày phim thật đã trên Uynflix!',
  '🏮 Khai xuân phát lộc! Chúc bạn năm 2027 tràn đầy sức khỏe, niềm vui và những bộ phim đỉnh cao!',
  '🌸 Hoa mai hoa đào khoe sắc — chúc bạn một mùa Tết ấm áp bên người thương và ngập tràn XP!',
  '🎆 Năm mới Đinh Mùi bứt phá! Rủ bạn bè mở Phòng Xem Chung cùng thả pháo hoa đón giao thừa nha!',
  '✨ Tấn tài tấn lộc, bình an trọn năm 2027! Bao lì xì hôm nay đã cộng thêm XP cho tài khoản của bạn!',
];

export async function claimTetDailyGift(db, userEmail) {
  const email = String(userEmail || '').trim().toLowerCase();
  const users = db.collection('users');
  const [siteSettings, userDoc] = await Promise.all([
    getSiteSettings().catch(() => ({ tetEventEnabled: false })),
    users.findOne(
      { email },
      { projection: { name: 1, email: 1, role: 1, avatarUrl: 1, gamification: 1 } }
    ),
  ]);
  if (!siteSettings?.tetEventEnabled) {
    return { error: 'Sự kiện Tết 2027 hiện đang tạm đóng', status: 400 };
  }
  if (!userDoc) return { error: 'Không tìm thấy tài khoản', status: 404 };

  const g = normalizeGamification(userDoc.gamification);
  const now = new Date();
  const todayKey = getVietnamDateKey(now);

  if (g.tetGiftLastDate === todayKey) {
    return { error: 'Hôm nay bạn đã mở Bao Lì Xì Tết 2027 rồi! Quay lại vào ngày mai nhé 🧧', status: 409 };
  }

  const xpOptions = [88, 128, 168, 188, 208, 228];
  const xpGained = xpOptions[Math.floor(Math.random() * xpOptions.length)];
  g.xp += xpGained;
  g.tetGiftLastDate = todayKey;

  let unlockedTetTitle = null;
  if (!g.grantedTitleIds.includes('limited_tet_2027')) {
    g.grantedTitleIds.push('limited_tet_2027');
    unlockedTetTitle = TITLES.limited_tet_2027;
  }
  let unlockedTetFrame = null;
  if (!g.grantedFrameIds.includes('frame_tet_2027')) {
    g.grantedFrameIds.push('frame_tet_2027');
    unlockedTetFrame = AVATAR_FRAMES.frame_tet_2027;
  }

  const claimRes = await users.updateOne(
    { email, 'gamification.tetGiftLastDate': { $ne: todayKey } },
    {
      $inc: { 'gamification.xp': xpGained },
      $set: { 'gamification.tetGiftLastDate': todayKey },
      $addToSet: {
        'gamification.grantedTitleIds': 'limited_tet_2027',
        'gamification.grantedFrameIds': 'frame_tet_2027',
      },
    }
  );
  if (claimRes.modifiedCount === 0) {
    return { error: 'Hôm nay bạn đã mở Bao Lì Xì Tết 2027 rồi! Quay lại vào ngày mai nhé 🧧', status: 409 };
  }

  await upsertLeaderboardBuckets(db, {
    userEmail: email,
    userName: userDoc.name || email.split('@')[0],
    isAdmin: isUserAdminDoc(userDoc, email),
    equippedTitleId: g.equippedTitleId || (isUserAdminDoc(userDoc, email) ? 'admin_sovereign' : null),
    equippedFrameId: g.equippedFrameId || null,
    avatarUrl: userDoc.avatarUrl || null,
    hideFromLeaderboard: Boolean(g.hideFromLeaderboard),
    xpDelta: xpGained,
    now,
  });
  clearLeaderboardCaches();

  const specialTetEmail = (process.env.TET_SPECIAL_EMAIL || process.env.NOEL_SPECIAL_EMAIL || '').trim().toLowerCase();
  const wish =
    specialTetEmail && email === specialTetEmail
      ? '💖 Chúc mừng năm mới 2027 vợ iu của anh! Năm mới thật nhiều sức khỏe, xinh đẹp và luôn hạnh phúc bên anh nhé 🧧🌸✨'
      : TET_WISHES[Math.floor(Math.random() * TET_WISHES.length)];

  return {
    ok: true,
    xpGained,
    wish,
    todayKey,
    unlockedTetTitle,
    unlockedTetFrame,
    levelInfo: computeLevelInfo(g.xp),
  };
}

export async function grantOrRevokeLimitedFrame(
  db,
  { userEmail, frameId, action = 'grant', autoEquip = true, message = '', grantedBy = '' }
) {
  const email = String(userEmail || '').trim().toLowerCase();
  const frame = AVATAR_FRAMES[frameId];
  if (!frame || !frame.limited) {
    return { error: 'Khung Avatar Limited không hợp lệ', status: 400 };
  }

  const users = db.collection('users');
  const userDoc = await users.findOne(
    { email },
    { projection: { name: 1, email: 1, role: 1, gamification: 1 } }
  );
  if (!userDoc) return { error: 'Không tìm thấy người dùng', status: 404 };

  const g = normalizeGamification(userDoc.gamification);
  const nextGranted = new Set(g.grantedFrameIds || []);
  const now = new Date();

  if (action === 'revoke') {
    nextGranted.delete(frameId);
    g.grantedFrameIds = Array.from(nextGranted);
    if (g.equippedFrameId === frameId) {
      g.equippedFrameId = null;
    }
  } else {
    nextGranted.add(frameId);
    g.grantedFrameIds = Array.from(nextGranted);
    if (autoEquip) {
      g.equippedFrameId = frameId;
    }
  }

  const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
  const customMsg = String(message || '').trim().slice(0, 240);
  await Promise.all([
    users.updateOne(
      { email },
      {
        $set: {
          'gamification.grantedFrameIds': g.grantedFrameIds,
          'gamification.equippedFrameId': g.equippedFrameId || null,
        },
      }
    ),
    db.collection(LEADERBOARD_BUCKETS_COLLECTION).updateMany(
      { userEmail: email, periodKey: { $in: periods } },
      { $set: { equippedFrameId: g.equippedFrameId || null } }
    ),
    action !== 'revoke'
      ? db.collection('user_notifications').insertOne({
          userEmail: email,
          type: 'limited_frame_granted',
          frameId: frame.id,
          frameLabel: frame.label,
          message:
            customMsg ||
            `Chúc mừng! Admin vừa trao tặng bạn Khung Avatar Limited "${frame.label}".`,
          grantedBy: formatGrantedBy(grantedBy),
          read: false,
          createdAt: now,
        })
      : Promise.resolve(),
  ]);
  clearLeaderboardCaches();

  return {
    ok: true,
    grantedFrameIds: g.grantedFrameIds,
    equippedFrameId: g.equippedFrameId || null,
  };
}

export async function getLeaderboard(db, {
  period = 'week',
  metric = 'watchSeconds',
  currentUserEmail = '',
}) {
  const safePeriod = ['week', 'month', 'all'].includes(period) ? period : 'week';
  const safeMetric = ['watchSeconds', 'xp'].includes(metric) ? metric : 'watchSeconds';
  const now = new Date();
  const periodKey = safePeriod === 'week'
    ? getVietnamWeekKey(now)
    : safePeriod === 'month'
      ? getVietnamMonthKey(now)
      : 'all';

  const activeBoardTitleId = getLeaderboardTitleId(safePeriod, safeMetric);
  const cacheKey = `${periodKey}:${safeMetric}`;
  const cached = globalThis._uynLeaderboardCache.get(cacheKey);
  let entries;
  let crownHolders;

  if (cached && cached.expiresAt > Date.now() && cached.crownHolders) {
    entries = cached.entries;
    crownHolders = cached.crownHolders;
  } else {
    crownHolders = await getLeaderboardCrownHolders(db, now);

    if (safePeriod === 'all') {
      const sortField = safeMetric === 'xp' ? 'gamification.xp' : 'gamification.totalWatchSeconds';
      const docs = await db
        .collection('users')
        .find(
          {
            'gamification.hideFromLeaderboard': { $ne: true },
            [sortField]: { $gt: 0 },
          },
          {
            projection: {
              email: 1,
              name: 1,
              role: 1,
              avatarUrl: 1,
              'gamification.xp': 1,
              'gamification.totalWatchSeconds': 1,
              'gamification.completedMoviesCount': 1,
              'gamification.currentStreak': 1,
              'gamification.equippedTitleId': 1,
              'gamification.equippedFrameId': 1,
              'gamification.equippedNameColorId': 1,
              'gamification.achievements': 1,
            },
          }
        )
        .sort({ [sortField]: -1, 'gamification.xp': -1 })
        .limit(50)
        .toArray();

      entries = docs.map((doc, idx) => {
        const g = doc.gamification || {};
        const isAdmin = isUserAdminDoc(doc, doc.email);
        const leaderboardTitleIds = resolveUserLeaderboardTitles(doc.email, crownHolders);
        const isWeeklyKing = leaderboardTitleIds.includes('weekly_king') || leaderboardTitleIds.includes('weekly_xp_king');
        const xp = g.xp || 0;
        const levelInfo = computeLevelInfo(xp);
        return {
          rank: idx + 1,
          email: doc.email,
          name: doc.name || doc.email?.split('@')[0] || 'Thành viên',
          isAdmin,
          isWeeklyKing,
          leaderboardTitleIds,
          activeBoardTitleId: leaderboardTitleIds.includes(activeBoardTitleId) ? activeBoardTitleId : null,
          equippedTitleId: sanitizeLeaderboardEquippedTitle(g.equippedTitleId, { leaderboardTitleIds, isAdmin }),
          equippedFrameId: g.equippedFrameId || null,
          equippedNameColorId: g.equippedNameColorId || null,
          avatarUrl: doc.avatarUrl || null,
          watchSeconds: g.totalWatchSeconds || 0,
          xp,
          level: levelInfo.level,
          rankName: levelInfo.rankName,
          completedCount: g.completedMoviesCount || 0,
          achievementsCount: Array.isArray(g.achievements) ? g.achievements.length : 0,
        };
      });
    } else {
      const sortField = safeMetric === 'xp' ? 'xp' : 'watchSeconds';
      const docs = await db
        .collection(LEADERBOARD_BUCKETS_COLLECTION)
        .find(
          {
            periodKey,
            hideFromLeaderboard: { $ne: true },
            [sortField]: { $gt: 0 },
          },
          {
            projection: {
              userEmail: 1,
              userName: 1,
              isAdmin: 1,
              equippedTitleId: 1,
              equippedFrameId: 1,
              equippedNameColorId: 1,
              avatarUrl: 1,
              watchSeconds: 1,
              xp: 1,
              completedCount: 1,
            },
          }
        )
        .sort({ [sortField]: -1, xp: -1 })
        .limit(50)
        .toArray();

      const bucketEmails = docs.map((d) => d.userEmail).filter(Boolean);
      const userTotalXpDocs = bucketEmails.length
        ? await db
            .collection('users')
            .find({ email: { $in: bucketEmails } }, { projection: { email: 1, 'gamification.xp': 1 } })
            .toArray()
        : [];
      const totalXpByEmail = new Map(
        userTotalXpDocs.map((u) => [u.email, Number(u.gamification?.xp) || 0])
      );

      entries = docs.map((doc, idx) => {
        const xp = doc.xp || 0;
        const lifetimeXp = totalXpByEmail.has(doc.userEmail) ? totalXpByEmail.get(doc.userEmail) : xp;
        const levelInfo = computeLevelInfo(lifetimeXp);
        const isAdmin = Boolean(doc.isAdmin);
        const leaderboardTitleIds = resolveUserLeaderboardTitles(doc.userEmail, crownHolders);
        const isWeeklyKing = leaderboardTitleIds.includes('weekly_king') || leaderboardTitleIds.includes('weekly_xp_king');
        return {
          rank: idx + 1,
          email: doc.userEmail,
          name: doc.userName || 'Thành viên',
          isAdmin,
          isWeeklyKing,
          leaderboardTitleIds,
          activeBoardTitleId: leaderboardTitleIds.includes(activeBoardTitleId) ? activeBoardTitleId : null,
          equippedTitleId: sanitizeLeaderboardEquippedTitle(doc.equippedTitleId, { leaderboardTitleIds, isAdmin }),
          equippedFrameId: doc.equippedFrameId || null,
          equippedNameColorId: doc.equippedNameColorId || null,
          avatarUrl: doc.avatarUrl || null,
          watchSeconds: doc.watchSeconds || 0,
          xp,
          level: levelInfo.level,
          rankName: levelInfo.rankName,
          completedCount: doc.completedCount || 0,
        };
      });
    }

    globalThis._uynLeaderboardCache.set(cacheKey, {
      entries,
      crownHolders,
      expiresAt: Date.now() + LEADERBOARD_CACHE_TTL_MS,
    });
  }

  // Strip raw emails from public response, keep isMe flag
  const normalizedCurrent = String(currentUserEmail || '').trim().toLowerCase();
  const publicEntries = entries.map(({ email, ...rest }) => ({
    ...rest,
    isMe: Boolean(normalizedCurrent && email === normalizedCurrent),
  }));

  let myStanding = publicEntries.find((e) => e.isMe) || null;
  if (!myStanding && normalizedCurrent) {
    if (safePeriod === 'all') {
      const meDoc = await db.collection('users').findOne(
        { email: normalizedCurrent },
        { projection: { name: 1, role: 1, gamification: 1 } }
      );
      if (meDoc) {
        const g = meDoc.gamification || {};
        const isAdmin = isUserAdminDoc(meDoc, normalizedCurrent);
        const leaderboardTitleIds = resolveUserLeaderboardTitles(normalizedCurrent, crownHolders);
        const isWeeklyKing = leaderboardTitleIds.includes('weekly_king') || leaderboardTitleIds.includes('weekly_xp_king');
        const sortField = safeMetric === 'xp' ? 'gamification.xp' : 'gamification.totalWatchSeconds';
        const myVal = safeMetric === 'xp' ? (g.xp || 0) : (g.totalWatchSeconds || 0);
        const higherCount = myVal > 0 && !g.hideFromLeaderboard
          ? await db.collection('users').countDocuments({
              'gamification.hideFromLeaderboard': { $ne: true },
              [sortField]: { $gt: myVal },
            })
          : null;
        const levelInfo = computeLevelInfo(g.xp || 0);
        myStanding = {
          rank: higherCount !== null ? higherCount + 1 : null,
          name: meDoc.name || normalizedCurrent.split('@')[0],
          isAdmin,
          isWeeklyKing,
          leaderboardTitleIds,
          activeBoardTitleId: leaderboardTitleIds.includes(activeBoardTitleId) ? activeBoardTitleId : null,
          equippedTitleId: sanitizeLeaderboardEquippedTitle(g.equippedTitleId, { leaderboardTitleIds, isAdmin }),
          equippedFrameId: g.equippedFrameId || null,
          equippedNameColorId: g.equippedNameColorId || null,
          watchSeconds: g.totalWatchSeconds || 0,
          xp: g.xp || 0,
          level: levelInfo.level,
          rankName: levelInfo.rankName,
          completedCount: g.completedMoviesCount || 0,
          hidden: Boolean(g.hideFromLeaderboard),
          isMe: true,
        };
      }
    } else {
      const [meBucket, meUserDoc] = await Promise.all([
        db.collection(LEADERBOARD_BUCKETS_COLLECTION).findOne({ periodKey, userEmail: normalizedCurrent }),
        db.collection('users').findOne({ email: normalizedCurrent }, { projection: { 'gamification.xp': 1 } }),
      ]);
      if (meBucket) {
        const sortField = safeMetric === 'xp' ? 'xp' : 'watchSeconds';
        const myVal = meBucket[sortField] || 0;
        const higherCount = myVal > 0 && !meBucket.hideFromLeaderboard
          ? await db.collection(LEADERBOARD_BUCKETS_COLLECTION).countDocuments({
              periodKey,
              hideFromLeaderboard: { $ne: true },
              [sortField]: { $gt: myVal },
            })
          : null;
        const lifetimeXp = Number(meUserDoc?.gamification?.xp);
        const levelInfo = computeLevelInfo(Number.isFinite(lifetimeXp) ? lifetimeXp : (meBucket.xp || 0));
        const isAdmin = Boolean(meBucket.isAdmin);
        const leaderboardTitleIds = resolveUserLeaderboardTitles(normalizedCurrent, crownHolders);
        const isWeeklyKing = leaderboardTitleIds.includes('weekly_king') || leaderboardTitleIds.includes('weekly_xp_king');
        myStanding = {
          rank: higherCount !== null ? higherCount + 1 : null,
          name: meBucket.userName || normalizedCurrent.split('@')[0],
          isAdmin,
          isWeeklyKing,
          leaderboardTitleIds,
          activeBoardTitleId: leaderboardTitleIds.includes(activeBoardTitleId) ? activeBoardTitleId : null,
          equippedTitleId: sanitizeLeaderboardEquippedTitle(meBucket.equippedTitleId, { leaderboardTitleIds, isAdmin }),
          equippedFrameId: meBucket.equippedFrameId || null,
          equippedNameColorId: meBucket.equippedNameColorId || null,
          watchSeconds: meBucket.watchSeconds || 0,
          xp: meBucket.xp || 0,
          level: levelInfo.level,
          rankName: levelInfo.rankName,
          completedCount: meBucket.completedCount || 0,
          hidden: Boolean(meBucket.hideFromLeaderboard),
          isMe: true,
        };
      }
    }
  }

  return {
    period: safePeriod,
    metric: safeMetric,
    periodKey,
    entries: publicEntries,
    myStanding,
  };
}
