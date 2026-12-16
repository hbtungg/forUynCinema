import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  WATCH_PARTY_TTL_SECONDS,
  WATCH_ROOMS_COLLECTION,
  WATCH_ROOM_MESSAGES_COLLECTION,
  ensureWatchPartyIndexes,
  generateRoomCode,
  normalizeRoomCode,
} from '../src/lib/watchParty.js';

function createMemoryDb() {
  const store = new Map();
  const indexes = [];
  let seq = 1;

  function getPath(obj, path) {
    if (!path.includes('.')) return obj?.[path];
    return path.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
  }

  function matchesFilter(doc, filter = {}) {
    return Object.entries(filter).every(([key, expected]) => {
      if (key === '$or' && Array.isArray(expected)) {
        return expected.some((sub) => matchesFilter(doc, sub));
      }
      const value = getPath(doc, key);
      if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
        if ('$gt' in expected) {
          return new Date(value).getTime() > new Date(expected.$gt).getTime();
        }
        if ('$gte' in expected) {
          return new Date(value).getTime() >= new Date(expected.$gte).getTime();
        }
        if ('$lt' in expected) {
          return Number(value) < Number(expected.$lt);
        }
        if ('$exists' in expected) {
          return expected.$exists ? value !== undefined : value === undefined;
        }
      }
      return value === expected;
    });
  }

  function getRows(name) {
    if (!store.has(name)) store.set(name, []);
    return store.get(name);
  }

  return {
    indexes,
    store,
    collection(name) {
      return {
        async createIndex(keys, options) {
          indexes.push({ collection: name, keys, options });
          return options?.name || 'idx';
        },
        async insertOne(doc) {
          const rows = getRows(name);
          if (name === WATCH_ROOMS_COLLECTION && rows.some((item) => item.roomCode === doc.roomCode)) {
            const err = new Error('Duplicate key');
            err.code = 11000;
            throw err;
          }
          const copy = { ...doc, _id: doc._id || `id-${seq++}` };
          rows.push(copy);
          return { insertedId: copy._id };
        },
        async countDocuments(filter) {
          return getRows(name).filter((doc) => matchesFilter(doc, filter)).length;
        },
        async findOne(filter, options = {}) {
          let rows = getRows(name).filter((doc) => matchesFilter(doc, filter));
          if (options.sort?.createdAt) {
            const dir = options.sort.createdAt;
            rows = [...rows].sort((a, b) => (new Date(a.createdAt) - new Date(b.createdAt)) * dir);
          }
          return rows[0] ? { ...rows[0] } : null;
        },
        find(filter) {
          let rows = getRows(name).filter((doc) => matchesFilter(doc, filter)).map((doc) => ({ ...doc }));
          return {
            sort(spec) {
              if (spec?.createdAt) {
                const dir = spec.createdAt;
                rows.sort((a, b) => (new Date(a.createdAt) - new Date(b.createdAt)) * dir);
              }
              return this;
            },
            limit(n) {
              rows = rows.slice(0, n);
              return this;
            },
            async toArray() {
              return rows;
            },
          };
        },
        async updateOne(filter, update) {
          const rows = getRows(name);
          const idx = rows.findIndex((doc) => matchesFilter(doc, filter));
          if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };
          if (update?.$set) {
            for (const [k, v] of Object.entries(update.$set)) {
              if (k.includes('.')) {
                const [head, tail] = k.split('.');
                rows[idx][head] = { ...(rows[idx][head] || {}), [tail]: v };
              } else {
                rows[idx][k] = v;
              }
            }
          }
          return { matchedCount: 1, modifiedCount: 1 };
        },
        async findOneAndUpdate(filter, update) {
          const rows = getRows(name);
          const idx = rows.findIndex((doc) => matchesFilter(doc, filter));
          if (idx === -1) return null;
          if (update?.$set) {
            for (const [k, v] of Object.entries(update.$set)) {
              if (k.includes('.')) {
                const [head, tail] = k.split('.');
                rows[idx][head] = { ...(rows[idx][head] || {}), [tail]: v };
              } else {
                rows[idx][k] = v;
              }
            }
          }
          return { ...rows[idx] };
        },
        async deleteOne(filter) {
          const rows = getRows(name);
          const idx = rows.findIndex((doc) => matchesFilter(doc, filter));
          if (idx === -1) return { deletedCount: 0 };
          rows.splice(idx, 1);
          return { deletedCount: 1 };
        },
        async deleteMany(filter) {
          const rows = getRows(name);
          const kept = rows.filter((doc) => !matchesFilter(doc, filter));
          const deletedCount = rows.length - kept.length;
          store.set(name, kept);
          return { deletedCount };
        },
      };
    },
  };
}

async function loadRouteModule(relativePath) {
  const fileUrl = new URL(relativePath, import.meta.url);
  const raw = await readFile(fileUrl, 'utf8');
  const watchPartyUrl = new URL('../src/lib/watchParty.js', import.meta.url).href;
  const rateLimitUrl = new URL('../src/lib/rateLimit.js', import.meta.url).href;
  const transformed = raw
    .replace("import { NextResponse } from 'next/server';", 'const NextResponse = { json: (data, init = {}) => new Response(JSON.stringify(data), { status: init.status || 200, headers: { "Content-Type": "application/json", ...(init.headers || {}) } }) };')
    .replace("import { getDb } from '@/lib/mongodb';", 'const getDb = () => globalThis.__wpDb;')
    .replace("import { apiError, requireUserSession, validMovieKey } from '@/lib/userApi';", 'const { apiError, requireUserSession, validMovieKey } = globalThis.__wpUserApi;')
    .replace("import { apiError, requireUserSession } from '@/lib/userApi';", 'const { apiError, requireUserSession } = globalThis.__wpUserApi;')
    .replace("import { recordWatchPartyEvent } from '@/lib/gamificationServer';", 'const recordWatchPartyEvent = async () => ({ newlyUnlocked: [], equippedTitleId: null, isAdmin: false });')
    .replace("from '@/lib/rateLimit'", `from '${rateLimitUrl}'`)
    .replace("from '@/lib/watchParty'", `from '${watchPartyUrl}'`);

  return import('data:text/javascript;base64,' + Buffer.from(transformed).toString('base64'));
}

let activeUser = null;
const memoryDb = createMemoryDb();
globalThis.__wpDb = memoryDb;
globalThis.__wpUserApi = {
  async requireUserSession(req) {
    if (!activeUser) {
      throw new Response(JSON.stringify({ error: 'Cần đăng nhập' }), { status: 401 });
    }
    if (req.method !== 'GET') {
      const origin = req.headers.get('origin');
      if (!origin || origin !== new URL(req.url).origin) {
        throw new Response(JSON.stringify({ error: 'Origin không hợp lệ' }), { status: 403 });
      }
    }
    return activeUser;
  },
  apiError(error) {
    return error instanceof Response ? error : Response.json({ error: 'Server error' }, { status: 500 });
  },
  validMovieKey(value) {
    return typeof value === 'string' && value.length > 0 && value.length <= 300;
  },
};

const rootRoute = await loadRouteModule('../src/app/api/watch-party/route.js');
const roomRoute = await loadRouteModule('../src/app/api/watch-party/[code]/route.js');
const messagesRoute = await loadRouteModule('../src/app/api/watch-party/[code]/messages/route.js');

const ORIGIN = 'https://uynflix.vercel.app';
const HOST = { id: 'host-1', email: 'host@uynflix.test', name: 'Chu Phong', role: 'user' };
const VIEWER = { id: 'viewer-2', email: 'viewer@uynflix.test', name: 'Ban Xem Chung', role: 'user' };

test('ensureWatchPartyIndexes registers unique roomCode and 4-hour TTL indexes', async () => {
  const db = createMemoryDb();
  await ensureWatchPartyIndexes(db);

  assert.equal(db.indexes.length, 5);
  assert.ok(db.indexes.some((i) => i.collection === WATCH_ROOMS_COLLECTION && i.keys.roomCode === 1 && i.options.unique === true));
  assert.ok(db.indexes.some((i) => i.collection === WATCH_ROOMS_COLLECTION && i.keys.lastActiveAt === 1 && i.options.expireAfterSeconds === WATCH_PARTY_TTL_SECONDS));
  assert.ok(db.indexes.some((i) => i.collection === WATCH_ROOM_MESSAGES_COLLECTION && i.keys.roomCode === 1 && i.keys.createdAt === 1));
  assert.ok(db.indexes.some((i) => i.collection === WATCH_ROOM_MESSAGES_COLLECTION && i.keys.roomCode === 1 && i.keys.userId === 1 && i.keys.createdAt === -1));
  assert.ok(db.indexes.some((i) => i.collection === WATCH_ROOM_MESSAGES_COLLECTION && i.keys.createdAt === 1 && i.options.expireAfterSeconds === WATCH_PARTY_TTL_SECONDS));
});

test('roomCode generator produces valid 6-char uppercase codes', () => {
  for (let i = 0; i < 20; i += 1) {
    const code = generateRoomCode();
    assert.equal(code.length, 6);
    assert.equal(normalizeRoomCode(code.toLowerCase()), code);
  }
  assert.equal(normalizeRoomCode('bad'), '');
  assert.equal(normalizeRoomCode('12345!'), '');
});

test('full lifecycle: create room, sync playback, send/poll messages, and wipe on delete', async () => {
  // 1. Unauthenticated POST fails closed
  activeUser = null;
  const unauthRes = await rootRoute.POST(new Request(`${ORIGIN}/api/watch-party`, {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: JSON.stringify({ movieSlug: 'dao-hai-tac', movieName: 'Dao Hai Tac', episodeSlug: '1' }),
  }));
  assert.equal(unauthRes.status, 401);

  // 2. Host creates room
  activeUser = HOST;
  const createRes = await rootRoute.POST(new Request(`${ORIGIN}/api/watch-party`, {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: JSON.stringify({ movieSlug: 'dao-hai-tac', movieName: 'Dao Hai Tac', episodeSlug: '1', currentTime: 12 }),
  }));
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  const roomCode = created.roomCode;
  assert.equal(roomCode.length, 6);
  assert.equal(created.invitePath, `/watch-party/${roomCode}`);
  assert.equal(created.room.isHost, true);

  // Create a second room to ensure DELETE only wipes target roomCode
  const otherRes = await rootRoute.POST(new Request(`${ORIGIN}/api/watch-party`, {
    method: 'POST',
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: JSON.stringify({ movieSlug: 'other-movie', movieName: 'Other', episodeSlug: '1' }),
  }));
  const otherRoom = await otherRes.json();

  // 3. Viewer cannot PATCH or DELETE
  activeUser = VIEWER;
  const forbiddenPatch = await roomRoute.PATCH(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}`, {
      method: 'PATCH',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ isPlaying: true, currentTime: 50 }),
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(forbiddenPatch.status, 403);

  const forbiddenDelete = await roomRoute.DELETE(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}`, {
      method: 'DELETE',
      headers: { origin: ORIGIN },
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(forbiddenDelete.status, 403);

  // 4. Host PATCHes playback and episode
  activeUser = HOST;
  const patchRes = await roomRoute.PATCH(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}`, {
      method: 'PATCH',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ isPlaying: true, currentTime: 125.5, episodeSlug: '2', seq: 5 }),
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.playback.isPlaying, true);
  assert.equal(patched.playback.currentTime, 125.5);
  assert.equal(patched.playback.seq, 5);
  assert.equal(patched.episodeSlug, '2');

  // Stale out-of-order PATCH with lower seq must be ignored
  const stalePatchRes = await roomRoute.PATCH(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}`, {
      method: 'PATCH',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ isPlaying: false, currentTime: 10, seq: 3 }),
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(stalePatchRes.status, 200);
  const stalePatched = await stalePatchRes.json();
  assert.equal(stalePatched.ignoredStale, true);
  assert.equal(stalePatched.playback.isPlaying, true);
  assert.equal(stalePatched.playback.currentTime, 125.5);
  assert.equal(stalePatched.playback.seq, 5);

  // 5. Messages: validate length, send message, anti-spam 429, incremental ?after polling
  activeUser = VIEWER;
  const oversizedRes = await messagesRoute.POST(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}/messages`, {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ content: 'a'.repeat(201) }),
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(oversizedRes.status, 400);

  const msg1Res = await messagesRoute.POST(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}/messages`, {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ content: 'Phim hay qua!' }),
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(msg1Res.status, 201);
  const { message: msg1 } = await msg1Res.json();
  assert.equal(msg1.content, 'Phim hay qua!');

  // Immediate second message from same user triggers 429 anti-spam
  const spamRes = await messagesRoute.POST(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}/messages`, {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ content: 'Spam!' }),
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(spamRes.status, 429);

  // Backdate msg1 slightly so host message has a strictly newer timestamp
  const storedMsgs = memoryDb.store.get(WATCH_ROOM_MESSAGES_COLLECTION);
  storedMsgs[0].createdAt = new Date(Date.now() - 5000);
  const afterTimestamp = storedMsgs[0].createdAt.toISOString();

  activeUser = HOST;
  const msg2Res = await messagesRoute.POST(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}/messages`, {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ content: 'Chao mung vao phong!' }),
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(msg2Res.status, 201);

  // Initial GET without after returns full history (2 messages in order)
  const fullPollRes = await roomRoute.GET(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}`),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(fullPollRes.status, 200);
  const fullPoll = await fullPollRes.json();
  assert.equal(fullPoll.messages.length, 2);
  assert.equal(fullPoll.messages[0].content, 'Phim hay qua!');
  assert.equal(fullPoll.messages[1].content, 'Chao mung vao phong!');

  // Incremental GET with ?after returns only msg2
  const incPollRes = await roomRoute.GET(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}?after=${encodeURIComponent(afterTimestamp)}`),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(incPollRes.status, 200);
  const incPoll = await incPollRes.json();
  assert.equal(incPoll.messages.length, 1);
  assert.equal(incPoll.messages[0].content, 'Chao mung vao phong!');

  // 6. Host DELETE wipes room and all its messages immediately, keeping otherRoom intact
  const delRes = await roomRoute.DELETE(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}`, {
      method: 'DELETE',
      headers: { origin: ORIGIN },
    }),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(delRes.status, 200);
  const deleted = await delRes.json();
  assert.equal(deleted.deleted, true);
  assert.equal(deleted.deletedMessagesCount, 2);

  // Subsequent GET returns 404 closed
  const closedRes = await roomRoute.GET(
    new Request(`${ORIGIN}/api/watch-party/${roomCode}`),
    { params: Promise.resolve({ code: roomCode }) }
  );
  assert.equal(closedRes.status, 404);
  const closedData = await closedRes.json();
  assert.equal(closedData.status, 'closed');

  // Other room is untouched
  const otherCheck = await roomRoute.GET(
    new Request(`${ORIGIN}/api/watch-party/${otherRoom.roomCode}`),
    { params: Promise.resolve({ code: otherRoom.roomCode }) }
  );
  assert.equal(otherCheck.status, 200);
});
