const MAX_MEMORY_ENTRIES = 2000;
const memoryBuckets = new Map();

export function getClientIp(req) {
  if (!req?.headers?.get) return 'unknown';
  const isVercel = process.env.VERCEL === '1';
  const isProduction = process.env.NODE_ENV === 'production';
  const trustProxy = process.env.TRUST_PROXY === '1';

  if (isVercel) {
    const candidates = [
      req.headers.get('x-vercel-forwarded-for'),
      req.headers.get('x-real-ip'),
    ];
    for (const raw of candidates) {
      if (typeof raw !== 'string' || !raw.trim()) continue;
      const first = raw.split(',')[0].trim();
      if (first && first.length <= 64) return first;
    }
    return 'unknown';
  }

  if (isProduction) {
    if (trustProxy) {
      const cfIp = req.headers.get('cf-connecting-ip');
      if (typeof cfIp === 'string' && cfIp.trim() && cfIp.trim().length <= 64) {
        return cfIp.trim();
      }
      const realIp = req.headers.get('x-real-ip');
      if (typeof realIp === 'string' && realIp.trim() && realIp.trim().length <= 64) {
        return realIp.trim();
      }
      const xff = req.headers.get('x-forwarded-for');
      if (typeof xff === 'string' && xff.trim()) {
        const hops = xff.split(',').map((s) => s.trim()).filter(Boolean);
        const rightmost = hops[hops.length - 1];
        if (rightmost && rightmost.length <= 64) return rightmost;
      }
    } else {
      const realIp = req.headers.get('x-real-ip');
      if (typeof realIp === 'string' && realIp.trim() && realIp.trim().length <= 64) {
        return realIp.trim();
      }
    }
    return 'unknown';
  }

  const candidates = [
    req.headers.get('x-vercel-forwarded-for'),
    req.headers.get('x-forwarded-for'),
    req.headers.get('x-real-ip'),
    req.headers.get('cf-connecting-ip'),
  ];

  for (const raw of candidates) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const first = raw.split(',')[0].trim();
    if (first && first.length <= 64) {
      return first;
    }
  }
  return 'unknown';
}

export function isBodyTooLarge(req, maxBytes = 32768) {
  const rawLen = req?.headers?.get?.('content-length');
  if (!rawLen) return false;
  const len = Number(rawLen);
  return Number.isFinite(len) && len > maxBytes;
}

export async function readJsonWithLimit(req, maxBytes = 32768) {
  if (isBodyTooLarge(req, maxBytes)) {
    return { tooLarge: true, invalid: false, data: null };
  }

  let text;
  try {
    if (req.body && typeof req.body.getReader === 'function') {
      const reader = req.body.getReader();
      const chunks = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel().catch(() => {});
            return { tooLarge: true, invalid: false, data: null };
          }
          chunks.push(value);
        }
      }
      text = Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength))).toString('utf8');
    } else {
      text = await req.text();
      if (Buffer.byteLength(text, 'utf8') > maxBytes) {
        return { tooLarge: true, invalid: false, data: null };
      }
    }
  } catch {
    return { tooLarge: false, invalid: true, data: null };
  }

  try {
    const data = JSON.parse(text);
    return { tooLarge: false, invalid: false, data };
  } catch {
    return { tooLarge: false, invalid: true, data: null };
  }
}

function pruneMemoryBuckets(now) {
  if (memoryBuckets.size < MAX_MEMORY_ENTRIES) return;
  for (const [key, entry] of memoryBuckets.entries()) {
    if (entry.resetAt <= now) {
      memoryBuckets.delete(key);
    }
  }
  while (memoryBuckets.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryBuckets.keys().next().value;
    if (oldestKey === undefined) break;
    memoryBuckets.delete(oldestKey);
  }
}

export function checkMemoryRateLimit({ key, limit, windowMs }) {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    pruneMemoryBuckets(now);
    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt,
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, limit - existing.count);
  const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining,
    resetAt: existing.resetAt,
    retryAfterSec,
  };
}

export async function checkDbRateLimit(db, { key, limit, windowMs }) {
  if (!db) {
    return checkMemoryRateLimit({ key, limit, windowMs });
  }

  const nowMs = Date.now();
  const now = new Date(nowMs);
  const expiresAt = new Date(nowMs + windowMs);

  const runAtomicIncrement = async () => {
    const col = db.collection('rate_limits');
    return col.findOneAndUpdate(
      { _id: key },
      [
        {
          $set: {
            count: {
              $cond: [
                { $gt: [{ $ifNull: ['$expiresAt', new Date(0)] }, now] },
                { $add: [{ $ifNull: ['$count', 0] }, 1] },
                1,
              ],
            },
            expiresAt: {
              $cond: [
                { $gt: [{ $ifNull: ['$expiresAt', new Date(0)] }, now] },
                '$expiresAt',
                expiresAt,
              ],
            },
          },
        },
      ],
      { upsert: true, returnDocument: 'after' }
    );
  };

  try {
    let updated;
    try {
      updated = await runAtomicIncrement();
    } catch (err) {
      // Retry once if two concurrent upserts collide on initial _id insert
      if (err?.code === 11000) {
        updated = await runAtomicIncrement();
      } else {
        throw err;
      }
    }

    if (updated) {
      const resetAt = new Date(updated.expiresAt).getTime();
      const retryAfterSec = Math.max(1, Math.ceil((resetAt - nowMs) / 1000));
      return {
        allowed: updated.count <= limit,
        remaining: Math.max(0, limit - updated.count),
        resetAt,
        retryAfterSec,
      };
    }

    return checkMemoryRateLimit({ key, limit, windowMs });
  } catch {
    return checkMemoryRateLimit({ key, limit, windowMs });
  }
}
