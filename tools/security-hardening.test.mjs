import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as gamificationMod from '../src/lib/gamification.js';
import { checkDbRateLimit, readJsonWithLimit } from '../src/lib/rateLimit.js';
import nextConfig from '../next.config.mjs';

// ── 1. Auth JWT revocation & trigger="update" bypass regression ──
let mockAuthDbUser = null;
globalThis.__secAuthDb = async () => ({
  collection: () => ({
    findOne: async () => mockAuthDbUser,
  }),
});

const authSource = (await readFile(new URL('../src/lib/auth.js', import.meta.url), 'utf8'))
  .replace('import CredentialsProvider from "next-auth/providers/credentials";', 'const CredentialsProvider = (cfg) => cfg;')
  .replace('import { getDb } from "@/lib/mongodb";', 'const getDb = globalThis.__secAuthDb;')
  .replace('import bcrypt from "bcryptjs";', 'const bcrypt = { compare: async () => false };');

const { authOptions } = await import(
  'data:text/javascript;base64,' + Buffer.from(authSource).toString('base64')
);

test('jwt callback forces DB sync on trigger="update" and revokes banned user immediately', async () => {
  mockAuthDbUser = {
    name: 'BannedUser',
    email: 'banned@example.com',
    role: 'user',
    banned: true,
    passwordUpdatedAt: null,
  };

  const token = {
    id: '507f1f77bcf86cd799439011',
    name: 'BannedUser',
    email: 'banned@example.com',
    role: 'user',
    revoked: false,
    checkedAt: Date.now(), // Checked 0ms ago; previously trigger="update" kept skipping DB sync!
    iat: Math.floor(Date.now() / 1000) - 30,
  };

  const nextToken = await authOptions.callbacks.jwt({
    token,
    trigger: 'update',
    session: { name: 'AttemptKeepAlive' },
  });

  assert.equal(nextToken.revoked, true);
  assert.equal(nextToken.email, undefined);
  assert.equal(nextToken.role, undefined);

  const nextSession = await authOptions.callbacks.session({
    session: { user: {} },
    token: nextToken,
  });
  assert.equal(nextSession, null);
});

test('jwt callback revokes session when passwordUpdatedAt is newer than token.iat even on trigger="update"', async () => {
  const now = Date.now();
  mockAuthDbUser = {
    name: 'Victim',
    email: 'victim@example.com',
    role: 'user',
    banned: false,
    passwordUpdatedAt: new Date(now - 5000),
  };

  const token = {
    id: '507f1f77bcf86cd799439012',
    name: 'Victim',
    email: 'victim@example.com',
    role: 'user',
    revoked: false,
    checkedAt: now,
    iat: Math.floor((now - 60000) / 1000),
  };

  const nextToken = await authOptions.callbacks.jwt({
    token,
    trigger: 'update',
    session: { name: 'Hijacked' },
  });

  assert.equal(nextToken.revoked, true);
  assert.equal(nextToken.email, undefined);
});

// ── 2. Admin ban check in isAdminSession / requireAdmin ──
let mockAdminDbUser = null;
let mockAdminSession = null;
globalThis.__secAdminSession = async () => mockAdminSession;
globalThis.__secAdminDb = async () => ({
  collection: () => ({
    findOne: async () => mockAdminDbUser,
  }),
});

const adminApiSource = (await readFile(new URL('../src/lib/adminApi.js', import.meta.url), 'utf8'))
  .replace("import { getServerSession } from 'next-auth';", 'const getServerSession = globalThis.__secAdminSession;')
  .replace("import { authOptions, isBootstrapAdminEmail } from '@/lib/auth';", 'const authOptions = {}; const isBootstrapAdminEmail = () => false;')
  .replace("import { getDb } from '@/lib/mongodb';", 'const getDb = globalThis.__secAdminDb;')
  .replace("import { checkMemoryRateLimit, getClientIp } from '@/lib/rateLimit';", 'const checkMemoryRateLimit = () => ({ allowed: true, retryAfterSec: 1 }); const getClientIp = () => "127.0.0.1";');

const { isAdminSession, requireAdmin } = await import(
  'data:text/javascript;base64,' + Buffer.from(adminApiSource).toString('base64')
);

test('isAdminSession and requireAdmin reject banned admin accounts', async () => {
  mockAdminSession = { user: { email: 'banned-admin@example.com', role: 'admin' } };
  mockAdminDbUser = { email: 'banned-admin@example.com', role: 'admin', banned: true };

  assert.equal(await isAdminSession(mockAdminSession), false);
  await assert.rejects(
    requireAdmin(new Request('https://uynflix.vercel.app/api/admin/users')),
    (err) => err instanceof Response && err.status === 403
  );
});

test('isAdminSession rejects admin token issued before passwordUpdatedAt', async () => {
  const now = Date.now();
  mockAdminSession = {
    user: { email: 'admin@example.com', role: 'admin' },
    tokenIat: Math.floor((now - 60_000) / 1000),
  };
  mockAdminDbUser = {
    email: 'admin@example.com',
    role: 'admin',
    banned: false,
    passwordUpdatedAt: new Date(now - 5_000),
  };

  assert.equal(await isAdminSession(mockAdminSession), false);
});

test('requireAdmin rejects cross-site Sec-Fetch-Site on write requests', async () => {
  mockAdminSession = {
    user: { email: 'admin@example.com', role: 'admin' },
    tokenIat: Math.floor(Date.now() / 1000),
  };
  mockAdminDbUser = { email: 'admin@example.com', role: 'admin', banned: false };

  const req = new Request('https://uynflix.vercel.app/api/admin/users', {
    method: 'POST',
    headers: {
      origin: 'https://uynflix.vercel.app',
      'sec-fetch-site': 'cross-site',
    },
  });

  await assert.rejects(
    requireAdmin(req),
    (err) => err instanceof Response && err.status === 403
  );
});

// ── 3. Concurrent recordWatchPartyEvent achievement claim & short-duration completion block ──
globalThis.__secGamMod = gamificationMod;
globalThis.__secSiteSettings = async () => ({ noelEventEnabled: false });

const gamSource = (await readFile(new URL('../src/lib/gamificationServer.js', import.meta.url), 'utf8'))
  .replace("import { isBootstrapAdminEmail } from '@/lib/auth';", 'const isBootstrapAdminEmail = () => false;')
  .replace("import { getSiteSettings } from '@/lib/siteSettings';", 'const getSiteSettings = globalThis.__secSiteSettings;')
  .replace(/import \{([\s\S]*?)\} from '@\/lib\/gamification';/, 'const {$1} = globalThis.__secGamMod;');

const { recordWatchPartyEvent, recordWatchProgress } = await import(
  'data:text/javascript;base64,' + Buffer.from(gamSource).toString('base64')
);

function getNested(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

function setNested(obj, path, val) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = val;
}

function createAtomicMockDb(initialUser) {
  const userDoc = structuredClone(initialUser);
  const buckets = new Map();

  const matchesFilter = (doc, filter) => {
    for (const [key, expected] of Object.entries(filter)) {
      if (key === 'gamification.achievements.id' && expected?.$ne) {
        const list = doc.gamification?.achievements || [];
        if (list.some((a) => a.id === expected.$ne)) return false;
        continue;
      }
      const actual = getNested(doc, key);
      if (expected && typeof expected === 'object' && '$exists' in expected) {
        if ((actual !== undefined) !== expected.$exists) return false;
      } else if (expected instanceof Date && actual instanceof Date) {
        if (expected.getTime() !== actual.getTime()) return false;
      } else if (actual !== expected) {
        return false;
      }
    }
    return true;
  };

  const applyUpdate = (update) => {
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
  };

  return {
    userDoc,
    buckets,
    collection(name) {
      if (name === 'users') {
        return {
          async findOne(filter) {
            return matchesFilter(userDoc, filter) ? structuredClone(userDoc) : null;
          },
          async findOneAndUpdate(filter, update) {
            if (!matchesFilter(userDoc, filter)) return null;
            applyUpdate(update);
            return structuredClone(userDoc);
          },
          async updateOne(filter, update) {
            if (!matchesFilter(userDoc, filter)) return { matchedCount: 0, modifiedCount: 0 };
            applyUpdate(update);
            return { matchedCount: 1, modifiedCount: 1 };
          },
        };
      }
      if (name === 'leaderboard_buckets') {
        return {
          async updateOne(filter, update) {
            const key = `${filter.periodKey}|${filter.userEmail}`;
            const cur = buckets.get(key) || { watchSeconds: 0, xp: 0, completedCount: 0 };
            if (update.$inc) {
              for (const [k, v] of Object.entries(update.$inc)) {
                cur[k] = (Number(cur[k]) || 0) + v;
              }
            }
            buckets.set(key, cur);
            return { matchedCount: 1, modifiedCount: 1 };
          },
        };
      }
      throw new Error(`Unexpected collection: ${name}`);
    },
  };
}

test('recordWatchPartyEvent awards achievement and XP exactly once under parallel requests', async () => {
  const db = createAtomicMockDb({
    email: 'host@example.com',
    name: 'Host',
    role: 'user',
    gamification: { roomsHosted: 0, xp: 0, achievements: [] },
  });

  const now = new Date('2026-12-16T12:00:00.000Z');
  const results = await Promise.all(
    Array.from({ length: 10 }, () =>
      recordWatchPartyEvent(db, {
        userEmail: 'host@example.com',
        type: 'create_room',
        now,
      })
    )
  );

  const achIds = db.userDoc.gamification.achievements.map((a) => a.id);
  const uniqueAchIds = new Set(achIds);
  assert.equal(achIds.length, uniqueAchIds.size, 'No duplicate achievement entries allowed');

  const firstRoomUnlocks = results.flatMap((r) => r.newlyUnlocked).filter((a) => a.id === 'wp_host');
  assert.equal(firstRoomUnlocks.length, 1, 'wp_host must unlock exactly once');

  const expectedXp = db.userDoc.gamification.achievements.reduce((sum, a) => {
    const def = gamificationMod.ACHIEVEMENTS.find((x) => x.id === a.id);
    return sum + (def?.xp || 0);
  }, 0);
  assert.equal(db.userDoc.gamification.xp, expectedXp);
});

test('recordWatchProgress blocks 120s short-duration completion farming', async () => {
  const db = createAtomicMockDb({
    email: 'shortfarm@example.com',
    name: 'ShortFarm',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-16T12:00:00.000Z').getTime();
  await recordWatchProgress(db, {
    userEmail: 'shortfarm@example.com',
    watchedDeltaSeconds: 45,
    canonicalKey: 'fake-short-1',
    episode: '1',
    positionSeconds: 45,
    durationSeconds: 120,
    now: new Date(t0),
  });
  await recordWatchProgress(db, {
    userEmail: 'shortfarm@example.com',
    watchedDeltaSeconds: 30,
    canonicalKey: 'fake-short-1',
    episode: '1',
    positionSeconds: 115,
    durationSeconds: 120,
    now: new Date(t0 + 30000),
  });

  assert.equal(db.userDoc.gamification.completedEpisodesCount || 0, 0);
});

// ── 4. Atomic checkDbRateLimit & chunked readJsonWithLimit ──
test('checkDbRateLimit enforces exact limit under concurrent calls on fresh/expired bucket', async () => {
  const store = new Map();
  const mockDb = {
    collection: () => ({
      async findOneAndUpdate(filter, pipeline) {
        assert.ok(Array.isArray(pipeline), 'Must use atomic aggregation pipeline update');
        const key = filter._id;
        const setStage = pipeline[0].$set;
        const now = setStage.count.$cond[0].$gt[1];
        const nextExpires = setStage.expiresAt.$cond[2];
        const existing = store.get(key);
        const isActive = existing && existing.expiresAt > now;
        const nextDoc = {
          _id: key,
          count: isActive ? existing.count + 1 : 1,
          expiresAt: isActive ? existing.expiresAt : nextExpires,
        };
        store.set(key, nextDoc);
        return { ...nextDoc };
      },
    }),
  };

  const results = await Promise.all(
    Array.from({ length: 10 }, () =>
      checkDbRateLimit(mockDb, { key: 'atomic:test', limit: 3, windowMs: 60000 })
    )
  );
  assert.equal(results.filter((r) => r.allowed).length, 3);
  assert.equal(results.filter((r) => !r.allowed).length, 7);
});

test('readJsonWithLimit rejects oversized chunked stream without Content-Length header', async () => {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('{"payload":"' + 'A'.repeat(2048) + '"}'));
      controller.close();
    },
  });

  const req = new Request('https://uynflix.vercel.app/api/history', {
    method: 'POST',
    body: stream,
    duplex: 'half',
  });

  const result = await readJsonWithLimit(req, 512);
  assert.equal(result.tooLarge, true);
  assert.equal(result.data, null);
});

// ── 5. Embed URL sanitization & Security Headers ──
test('WatchPlayer sanitizeEmbedUrl allows only https URLs and rejects javascript/data/http', async () => {
  const playerSrc = await readFile(new URL('../src/components/watch/WatchPlayer.js', import.meta.url), 'utf8');
  const fnMatch = playerSrc.match(/export function sanitizeEmbedUrl\([\s\S]*?\n\}/);
  assert.ok(fnMatch, 'sanitizeEmbedUrl must be defined in WatchPlayer.js');
  const sanitizeEmbedUrl = new Function(`${fnMatch[0].replace('export ', '')}; return sanitizeEmbedUrl;`)();

  assert.equal(sanitizeEmbedUrl('https://player.phimapi.com/player/?url=abc'), 'https://player.phimapi.com/player/?url=abc');
  assert.equal(sanitizeEmbedUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeEmbedUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeEmbedUrl('http://insecure.example.com/embed'), '');
  assert.equal(sanitizeEmbedUrl(''), '');
});

test('WatchPlayer embed iframe sends origin Referer and avoids sandbox block on NguonC', async () => {
  const playerSrc = await readFile(new URL('../src/components/watch/WatchPlayer.js', import.meta.url), 'utf8');
  const iframeMatch = playerSrc.match(/<iframe[\s\S]*?\/>/);
  assert.ok(iframeMatch, 'WatchPlayer.js must render an embed iframe');
  const iframeTag = iframeMatch[0];

  assert.ok(
    iframeTag.includes('referrerPolicy="origin"'),
    'Embed iframe must send origin Referer so streamc.xyz/NguonC does not return 403 + X-Frame-Options: SAMEORIGIN'
  );
  assert.ok(
    !iframeTag.includes('referrerPolicy="no-referrer"'),
    'Embed iframe must not strip Referer with no-referrer'
  );
  assert.ok(
    !iframeTag.includes('sandbox='),
    'Embed iframe must not attach sandbox attribute that breaks third-party players like streamc.xyz'
  );
});

test('next.config.mjs includes Content-Security-Policy and core security headers', async () => {
  const rules = await nextConfig.headers();
  const globalHeaders = rules.find((r) => r.source === '/(.*)')?.headers || [];
  const headerMap = new Map(globalHeaders.map((h) => [h.key, h.value]));

  assert.ok(headerMap.get('Content-Security-Policy')?.includes("default-src 'self'"));
  assert.ok(headerMap.get('Content-Security-Policy')?.includes("object-src 'none'"));
  assert.ok(headerMap.get('Content-Security-Policy')?.includes("frame-ancestors 'self'"));
  assert.equal(headerMap.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(headerMap.get('X-Frame-Options'), 'SAMEORIGIN');
  assert.equal(headerMap.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.ok(headerMap.get('Strict-Transport-Security')?.includes('max-age='));
});
