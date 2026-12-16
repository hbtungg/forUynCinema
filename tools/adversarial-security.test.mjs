import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import * as gamificationMod from '../src/lib/gamification.js';
import { checkDbRateLimit, getClientIp, readJsonWithLimit } from '../src/lib/rateLimit.js';

// ── 1. Concurrent recordWatchProgress + recordDailyVisitStreak must award achievement XP only once ──
globalThis.__advGamMod = gamificationMod;
globalThis.__advSiteSettings = async () => ({ noelEventEnabled: false });

const gamServerSource = (await readFile(new URL('../src/lib/gamificationServer.js', import.meta.url), 'utf8'))
  .replace("import { isBootstrapAdminEmail } from '@/lib/auth';", 'const isBootstrapAdminEmail = () => false;')
  .replace("import { getSiteSettings } from '@/lib/siteSettings';", 'const getSiteSettings = globalThis.__advSiteSettings;')
  .replace(/import \{([\s\S]*?)\} from '@\/lib\/gamification';/, 'const {$1} = globalThis.__advGamMod;');

const { recordWatchProgress, recordDailyVisitStreak, grantOrRevokeLimitedTitle } = await import(
  'data:text/javascript;base64,' + Buffer.from(gamServerSource).toString('base64')
);

function getNested(obj, keyPath) {
  return keyPath.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

function setNested(obj, keyPath, val) {
  const parts = keyPath.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = val;
}

function createGamMockDb(initialUser) {
  const userDoc = structuredClone(initialUser);
  const notifications = [];
  const buckets = new Map();

  const matchesFilter = (doc, filter) => {
    for (const [key, expected] of Object.entries(filter)) {
      if (key === 'gamification.achievements.id' && expected?.$ne) {
        const list = doc.gamification?.achievements || [];
        if (list.some((a) => a.id === expected.$ne)) return false;
        continue;
      }
      const actual = getNested(doc, key);
      if (expected && typeof expected === 'object' && '$ne' in expected) {
        if (actual === expected.$ne) return false;
      } else if (expected && typeof expected === 'object' && '$exists' in expected) {
        if ((actual !== undefined) !== expected.$exists) return false;
      } else if (expected instanceof Date && actual instanceof Date) {
        if (expected.getTime() !== actual.getTime()) return false;
      } else if (actual !== expected) {
        return false;
      }
    }
    return true;
  };

  return {
    userDoc,
    notifications,
    buckets,
    collection(name) {
      if (name === 'users') {
        return {
          async findOne(filter) {
            return matchesFilter(userDoc, filter) ? structuredClone(userDoc) : null;
          },
          async updateOne(filter, update) {
            if (!matchesFilter(userDoc, filter)) {
              return { matchedCount: 0, modifiedCount: 0 };
            }
            if (update.$set) {
              for (const [k, v] of Object.entries(update.$set)) setNested(userDoc, k, structuredClone(v));
            }
            if (update.$inc) {
              for (const [k, v] of Object.entries(update.$inc)) {
                setNested(userDoc, k, (Number(getNested(userDoc, k)) || 0) + v);
              }
            }
            if (update.$max) {
              for (const [k, v] of Object.entries(update.$max)) {
                setNested(userDoc, k, Math.max(Number(getNested(userDoc, k)) || 0, v));
              }
            }
            if (update.$push) {
              for (const [k, v] of Object.entries(update.$push)) {
                const arr = Array.isArray(getNested(userDoc, k)) ? getNested(userDoc, k) : [];
                arr.push(structuredClone(v));
                setNested(userDoc, k, arr);
              }
            }
            return { matchedCount: 1, modifiedCount: 1 };
          },
        };
      }
      if (name === 'leaderboard_buckets') {
        return {
          async updateOne() {
            return { matchedCount: 1, modifiedCount: 1 };
          },
          async updateMany() {
            return { matchedCount: 1, modifiedCount: 1 };
          },
        };
      }
      if (name === 'user_notifications') {
        return {
          async insertOne(doc) {
            notifications.push(structuredClone(doc));
            return { insertedId: `notif-${notifications.length}` };
          },
        };
      }
      throw new Error(`Unexpected collection: ${name}`);
    },
  };
}

test('concurrent recordWatchProgress + recordDailyVisitStreak claims streak achievement XP exactly once', async () => {
  const now = new Date('2026-12-16T12:00:00.000Z');
  const yesterdayKey = gamificationMod.getVietnamYesterdayKey(now);
  const db = createGamMockDb({
    email: 'race@example.com',
    name: 'Racer',
    role: 'user',
    gamification: {
      xp: 0,
      currentStreak: 2, // Next day hits streak_3 (3 days)!
      longestStreak: 2,
      lastWatchDate: yesterdayKey,
      dailyWatchDate: gamificationMod.getVietnamDateKey(now),
      dailyWatchSeconds: 45, // +30s crosses >= 60s threshold inside recordWatchProgress too
      achievements: [],
    },
  });

  const [watchRes, streakRes] = await Promise.all([
    recordWatchProgress(db, {
      userEmail: 'race@example.com',
      watchedDeltaSeconds: 30,
      canonicalKey: 'movie-race',
      episode: '1',
      positionSeconds: 75,
      durationSeconds: 1800,
      now,
    }),
    recordDailyVisitStreak(db, 'race@example.com', now),
  ]);

  const streak3Entries = (db.userDoc.gamification.achievements || []).filter((a) => a.id === 'streak_3');
  assert.equal(streak3Entries.length, 1, 'streak_3 achievement must be recorded exactly once');

  const totalClaimed =
    (watchRes.newlyUnlocked || []).filter((a) => a.id === 'streak_3').length +
    (streakRes.newlyUnlocked || []).filter((a) => a.id === 'streak_3').length;
  assert.equal(totalClaimed, 1, 'streak_3 must be claimed by only one concurrent call');
});

test('grantOrRevokeLimitedTitle never stores admin email in grantedBy notification', async () => {
  const db = createGamMockDb({
    email: 'member@example.com',
    name: 'Member',
    role: 'user',
    gamification: {},
  });

  const res = await grantOrRevokeLimitedTitle(db, {
    userEmail: 'member@example.com',
    titleId: 'limited_noel_2026',
    action: 'grant',
    grantedBy: 'secret-admin@example.com',
  });
  assert.equal(res.ok, true);
  assert.equal(db.notifications.length, 1);
  assert.equal(db.notifications[0].grantedBy, 'Admin');
  assert.ok(!String(db.notifications[0].grantedBy).includes('@'));
});

// ── 2. Login rate limit uses (IP + email) pair, preventing cross-IP account lockout DoS ──
test('auth route rate limit key scopes email limit to clientIp pair', async () => {
  const src = await readFile(new URL('../src/app/api/auth/[...nextauth]/route.js', import.meta.url), 'utf8');
  assert.ok(src.includes('login:pair:${clientIp}:${loginEmail}'), 'Expected IP+email pair key');
  assert.ok(!src.includes('`login:email:${loginEmail}`'), 'Must not use global email-only lockout key');
});

// ── 3. Public /api/register: rate-limits inviteCode, fails closed on DB error, never assigns admin ──
test('register route rate-limits before inviteCode check, fails closed, and never assigns admin', async () => {
  const src = await readFile(new URL('../src/app/api/register/route.js', import.meta.url), 'utf8');
  const rateLimitIdx = src.indexOf('checkDbRateLimit');
  const inviteCheckIdx = src.indexOf('REGISTER_INVITE_CODE');
  assert.ok(rateLimitIdx > 0 && inviteCheckIdx > 0 && rateLimitIdx < inviteCheckIdx, 'Rate limit must run before inviteCode check');
  assert.ok(src.includes('registrationEnabled: false'), 'getSiteSettings catch must fail closed');
  assert.ok(!src.includes('isBootstrapAdminEmail'), 'Public register must never reference isBootstrapAdminEmail');
  assert.ok(src.includes('const role = "user";'), 'Public register must always assign role "user"');
});

// ── 4. Auth bootstrap admin must not hardcode personal email ──
test('auth.js does not hardcode a default admin email', async () => {
  const src = await readFile(new URL('../src/lib/auth.js', import.meta.url), 'utf8');
  assert.ok(!src.includes('DEFAULT_ADMIN_EMAIL'), 'Must not hardcode DEFAULT_ADMIN_EMAIL');
  assert.ok(!src.includes('hb.tungg@gmail.com'), 'Must not hardcode personal admin email');
});

// ── 5. Watch Party PATCH caps huge client seq ──
test('watch-party PATCH caps client seq jump to prevent MAX_SAFE_INTEGER lockout', async () => {
  const src = await readFile(new URL('../src/app/api/watch-party/[code]/route.js', import.meta.url), 'utf8');
  assert.ok(src.includes('Math.min(clientSeq, existingSeq + 100)'), 'Expected bounded clientSeq jump');
});

// ── 6. History URL sanitizer blocks javascript: and http:// ──
test('history route sanitizes thumb_url and poster_url to allow only https or relative paths', async () => {
  const src = await readFile(new URL('../src/app/api/history/route.js', import.meta.url), 'utf8');
  assert.ok(src.includes('function cleanImageUrl'), 'Expected cleanImageUrl helper');
  assert.ok(src.includes('parsed.protocol === "https:"'), 'Expected strict https protocol check');
});

// ── 7. Static AuthZ Matrix: all /api/admin/**/route.js must enforce requireAdmin + middleware.js exists ──
async function collectRouteFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectRouteFiles(full)));
    } else if (entry.name === 'route.js' || entry.name === 'route.ts') {
      files.push(full);
    }
  }
  return files;
}

test('every /api/admin route calls requireAdmin and src/middleware.js protects admin paths', async () => {
  const adminDir = path.resolve(process.cwd(), 'src/app/api/admin');
  const routeFiles = await collectRouteFiles(adminDir);
  assert.ok(routeFiles.length >= 5, `Expected >= 5 admin routes, found ${routeFiles.length}`);

  for (const file of routeFiles) {
    const content = await readFile(file, 'utf8');
    assert.ok(content.includes('requireAdmin'), `${file} must call requireAdmin()`);
  }

  const mw = await readFile(path.resolve(process.cwd(), 'src/middleware.js'), 'utf8');
  assert.ok(mw.includes("'/admin/:path*'"), 'middleware must match /admin/:path*');
  assert.ok(mw.includes("'/api/admin/:path*'"), 'middleware must match /api/admin/:path*');
});
