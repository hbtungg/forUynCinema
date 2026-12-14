import test from 'node:test';
import assert from 'node:assert/strict';
import { checkMemoryRateLimit, getClientIp } from '../src/lib/rateLimit.js';

test('getClientIp extracts first IP from x-vercel-forwarded-for and x-forwarded-for', () => {
  const req1 = new Request('https://uynflix.vercel.app/api/movies', {
    headers: {
      'x-vercel-forwarded-for': '203.0.113.10, 10.0.0.1',
      'x-forwarded-for': '198.51.100.5, 10.0.0.2',
    },
  });
  assert.equal(getClientIp(req1), '203.0.113.10');

  const req2 = new Request('https://uynflix.vercel.app/api/movies', {
    headers: {
      'x-forwarded-for': ' 198.51.100.7 , 10.0.0.2 ',
    },
  });
  assert.equal(getClientIp(req2), '198.51.100.7');

  const req3 = new Request('https://uynflix.vercel.app/api/movies', {
    headers: {
      'x-real-ip': '192.0.2.42',
    },
  });
  assert.equal(getClientIp(req3), '192.0.2.42');

  const req4 = new Request('https://uynflix.vercel.app/api/movies');
  assert.equal(getClientIp(req4), 'unknown');
});

test('checkMemoryRateLimit enforces limit within window and returns retryAfterSec', () => {
  const key = `test-rl-${Date.now()}`;
  const r1 = checkMemoryRateLimit({ key, limit: 2, windowMs: 10000 });
  const r2 = checkMemoryRateLimit({ key, limit: 2, windowMs: 10000 });
  const r3 = checkMemoryRateLimit({ key, limit: 2, windowMs: 10000 });

  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);
  assert.equal(r3.allowed, false);
  assert.equal(r3.remaining, 0);
  assert.ok(r3.retryAfterSec >= 1);
});
