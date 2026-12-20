import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as gamificationMod from '../src/lib/gamification.js';

globalThis.__testGamification = gamificationMod;
globalThis.__testSiteSettings = async () => ({ noelEventEnabled: false });

const rawSource = await readFile(new URL('../src/lib/gamificationServer.js', import.meta.url), 'utf8');
const transformedSource = rawSource
  .replace("import { isBootstrapAdminEmail } from '@/lib/auth';", 'const isBootstrapAdminEmail = () => false;')
  .replace("import { getSiteSettings } from '@/lib/siteSettings';", 'const getSiteSettings = globalThis.__testSiteSettings;')
  .replace(/import \{([\s\S]*?)\} from '@\/lib\/gamification';/, 'const {$1} = globalThis.__testGamification;');

const { recordWatchProgress } = await import(
  'data:text/javascript;base64,' + Buffer.from(transformedSource).toString('base64')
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

function createMockDb(initialUser) {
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
        const exists = actual !== undefined;
        if (exists !== expected.$exists) return false;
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
              for (const [k, v] of Object.entries(update.$set)) {
                setNested(userDoc, k, structuredClone(v));
              }
            }
            if (update.$inc) {
              for (const [k, v] of Object.entries(update.$inc)) {
                const prev = Number(getNested(userDoc, k)) || 0;
                setNested(userDoc, k, prev + v);
              }
            }
            if (update.$max) {
              for (const [k, v] of Object.entries(update.$max)) {
                const prev = Number(getNested(userDoc, k)) || 0;
                setNested(userDoc, k, Math.max(prev, v));
              }
            }
            if (update.$push) {
              for (const [k, v] of Object.entries(update.$push)) {
                const arr = Array.isArray(getNested(userDoc, k)) ? getNested(userDoc, k) : [];
                arr.push(structuredClone(v));
                setNested(userDoc, k, arr);
              }
            }
            if (update.$addToSet) {
              for (const [k, v] of Object.entries(update.$addToSet)) {
                const arr = Array.isArray(getNested(userDoc, k)) ? getNested(userDoc, k) : [];
                const items = v?.$each || [v];
                arr.push(...items);
                setNested(userDoc, k, arr);
              }
            }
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

test('blocks rapid 2-second loop farming (no +20s free bonus)', async () => {
  const db = createMockDb({
    email: 'tester@example.com',
    name: 'Tester',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-16T12:00:00.000Z').getTime();
  // First sync: capped to FIRST_SYNC_MAX_DELTA_SEC (210s) even if client claims 260s
  await recordWatchProgress(db, {
    userEmail: 'tester@example.com',
    watchedDeltaSeconds: 260,
    canonicalKey: 'real-movie-2026',
    episode: '1',
    positionSeconds: 260,
    durationSeconds: 2400,
    now: new Date(t0),
  });
  assert.equal(db.userDoc.gamification.totalWatchSeconds, 210);

  // Send 15 rapid requests every 2 seconds (30s total wall-clock elapsed)
  for (let i = 1; i <= 15; i += 1) {
    await recordWatchProgress(db, {
      userEmail: 'tester@example.com',
      watchedDeltaSeconds: 260,
      canonicalKey: 'real-movie-2026',
      episode: '1',
      positionSeconds: 600,
      durationSeconds: 2400,
      now: new Date(t0 + i * 2000),
    });
  }

  // Over 30s real time after initial 210s, total should never exceed 210 + ~35s
  assert.ok(
    db.userDoc.gamification.totalWatchSeconds <= 245,
    `Expected <= 245s, got ${db.userDoc.gamification.totalWatchSeconds}s`
  );
});

test('blocks parallel race-condition farming via optimistic lastWatchSyncAt lock', async () => {
  const db = createMockDb({
    email: 'racer@example.com',
    name: 'Racer',
    role: 'user',
    gamification: {},
  });

  const now = new Date('2026-12-16T12:00:00.000Z');
  const results = await Promise.all(
    Array.from({ length: 10 }, () =>
      recordWatchProgress(db, {
        userEmail: 'racer@example.com',
        watchedDeltaSeconds: 260,
        canonicalKey: 'movie-race',
        episode: '1',
        positionSeconds: 260,
        durationSeconds: 2400,
        now,
      })
    )
  );

  // Exactly 1 request wins; 9 are race-skipped
  assert.equal(results.filter((r) => !r.raceSkipped).length, 1);
  assert.equal(results.filter((r) => r.raceSkipped).length, 9);
  assert.equal(db.userDoc.gamification.totalWatchSeconds, 210);
  assert.equal(db.userDoc.gamification.dailyWatchSeconds, 210);

  for (const bucket of db.buckets.values()) {
    assert.equal(bucket.watchSeconds, 210);
  }
});

test('credits full 180-second watch intervals on first sync and after pause', async () => {
  const db = createMockDb({
    email: 'normal180s@example.com',
    name: 'NormalViewer',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-16T12:00:00.000Z').getTime();
  // First 180s interval of a new session
  await recordWatchProgress(db, {
    userEmail: 'normal180s@example.com',
    watchedDeltaSeconds: 180,
    canonicalKey: 'feature-film-2026',
    episode: '1',
    positionSeconds: 180,
    durationSeconds: 3600,
    now: new Date(t0),
  });
  assert.equal(db.userDoc.gamification.totalWatchSeconds, 180);

  // User watches 170s, pauses for 120s, watches 10s -> syncs 180s at t0 + 300s (< 420s idle reset)
  await recordWatchProgress(db, {
    userEmail: 'normal180s@example.com',
    watchedDeltaSeconds: 180,
    canonicalKey: 'feature-film-2026',
    episode: '1',
    positionSeconds: 360,
    durationSeconds: 3600,
    now: new Date(t0 + 300 * 1000),
  });
  assert.equal(db.userDoc.gamification.totalWatchSeconds, 360);
});

test('blocks fake auto-quest episode completions without server-verified watch time', async () => {
  const db = createMockDb({
    email: 'farmer@example.com',
    name: 'Farmer',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-16T12:00:00.000Z').getTime();
  for (let i = 1; i <= 10; i += 1) {
    await recordWatchProgress(db, {
      userEmail: 'farmer@example.com',
      watchedDeltaSeconds: 0,
      canonicalKey: `auto-quest-${t0}-${i}`,
      episode: '1',
      positionSeconds: 115,
      durationSeconds: 120,
      now: new Date(t0 + i * 2000),
    });
  }

  assert.equal(db.userDoc.gamification.completedEpisodesCount || 0, 0);
  assert.equal(db.userDoc.gamification.completedMoviesCount || 0, 0);
  assert.equal(db.userDoc.gamification.xp || 0, 0);
});

test('allows legitimate episode completion after server-verified watch time', async () => {
  const db = createMockDb({
    email: 'viewer@example.com',
    name: 'Viewer',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-16T12:00:00.000Z').getTime();
  // Watch a 180s short episode in three 30s intervals (90s watched >= min(300, floor(180*0.4)=72))
  for (let i = 0; i < 3; i += 1) {
    await recordWatchProgress(db, {
      userEmail: 'viewer@example.com',
      watchedDeltaSeconds: 30,
      canonicalKey: 'short-film-2026',
      episode: '1',
      positionSeconds: (i + 1) * 30,
      durationSeconds: 180,
      now: new Date(t0 + i * 30000),
    });
  }

  // Final sync at 90% completion (162/180)
  await recordWatchProgress(db, {
    userEmail: 'viewer@example.com',
    watchedDeltaSeconds: 30,
    canonicalKey: 'short-film-2026',
    episode: '1',
    positionSeconds: 162,
    durationSeconds: 180,
    now: new Date(t0 + 90000),
  });

  assert.equal(db.userDoc.gamification.completedEpisodesCount, 1);
  assert.equal(db.userDoc.gamification.completedMoviesCount, 1);
  assert.equal(db.userDoc.gamification.totalWatchSeconds, 120);
});

test('blocks passive script sending hardcoded static positionSeconds repeatedly', async () => {
  const db = createMockDb({
    email: 'scripter@example.com',
    name: 'Scripter',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-20T00:00:00.000Z').getTime();
  // Send 10 periodic requests every 120s with identical positionSeconds=180
  for (let i = 0; i < 10; i += 1) {
    await recordWatchProgress(db, {
      userEmail: 'scripter@example.com',
      watchedDeltaSeconds: 120,
      canonicalKey: 'bucky-larson-born-to-be-a-star-2011',
      episode: '1',
      positionSeconds: 180,
      durationSeconds: 2700,
      now: new Date(t0 + i * 120000),
    });
  }

  // Only initial sync (120s) + 1 grace static sync (120s) = 240s max; remaining 8 syncs rejected
  assert.equal(db.userDoc.gamification.totalWatchSeconds, 240);
});

test('caps credited watch time per episode at 1.5x episode duration', async () => {
  const db = createMockDb({
    email: 'loopviewer@example.com',
    name: 'LoopViewer',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-20T00:00:00.000Z').getTime();
  const duration = 1200; // 20-minute episode -> 1.5x cap = 1800s (30 min)
  // Simulate 25 syncs of 120s each (3000s total) with advancing/wrapping positionSeconds
  for (let i = 0; i < 25; i += 1) {
    await recordWatchProgress(db, {
      userEmail: 'loopviewer@example.com',
      watchedDeltaSeconds: 120,
      canonicalKey: 'when-i-fly-towards-you-2023',
      episode: 'Tập 01',
      positionSeconds: ((i + 1) * 120) % duration,
      durationSeconds: duration,
      now: new Date(t0 + i * 120000),
    });
  }

  assert.equal(db.userDoc.gamification.totalWatchSeconds, 1800);
});

test('blocks missing/null positionSeconds and tiny 2s fake-jitter scripts', async () => {
  const db = createMockDb({
    email: 'jitter@example.com',
    name: 'Jitter',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-20T00:00:00.000Z').getTime();
  // Missing/null positionSeconds -> 0 credited
  await recordWatchProgress(db, {
    userEmail: 'jitter@example.com',
    watchedDeltaSeconds: 120,
    canonicalKey: 'fake-null-pos',
    episode: 'Tập 01',
    positionSeconds: null,
    durationSeconds: 2400,
    now: new Date(t0),
  });
  assert.equal(db.userDoc.gamification.totalWatchSeconds || 0, 0);

  // Tiny 2-second nudges every 120s (180 -> 182 -> 184 -> 186...)
  for (let i = 0; i < 6; i += 1) {
    await recordWatchProgress(db, {
      userEmail: 'jitter@example.com',
      watchedDeltaSeconds: 120,
      canonicalKey: 'fake-jitter-movie',
      episode: 'Tập 01',
      positionSeconds: 180 + i * 2,
      durationSeconds: 2400,
      now: new Date(t0 + (i + 1) * 120000),
    });
  }

  // Only initial sync (120s) + 1 grace sync (120s) = 240s
  assert.equal(db.userDoc.gamification.totalWatchSeconds, 240);
});

test('clamps fake huge durationSeconds to 6h max (prevents per-episode cap bypass)', async () => {
  const db = createMockDb({
    email: 'hugedur@example.com',
    name: 'HugeDur',
    role: 'user',
    gamification: {},
  });

  const t0 = new Date('2026-12-20T00:00:00.000Z').getTime();
  // Attacker claims durationSeconds = 9999999 (2777 hours) -> clamped to 6h -> 1.5x cap = 9h = 32400s
  // Simulate 200 syncs of 180s (36000s total)
  for (let i = 0; i < 200; i += 1) {
    await recordWatchProgress(db, {
      userEmail: 'hugedur@example.com',
      watchedDeltaSeconds: 180,
      canonicalKey: 'fake-huge-duration',
      episode: 'Tập 01',
      positionSeconds: ((i + 1) * 180) % 21000 + 60,
      durationSeconds: 9999999,
      now: new Date(t0 + i * 180000),
    });
  }

  assert.equal(db.userDoc.gamification.totalWatchSeconds, 32400);
});
