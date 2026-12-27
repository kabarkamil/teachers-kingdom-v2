import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

describe('Phase 6 Security, Rate Limit, SQLi/Input Validation & Pre-A1 Invariant Audit', () => {
  let ctx: DbContext;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    ctx = createDatabase(':memory:');
    runMigrations(ctx.sqlite);
    seedDatabase(ctx);
    // Keep rate limiter ENABLED for security testing!
    app = createApp(ctx, { disableRateLimit: false });
  });

  afterAll(() => {
    ctx.close();
  });

  it('sets defensive HTTP security headers on responses', async () => {
    const res = await app.request('/api/health');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  });

  it('rejects Pre-A1 consistently across curriculum, vocabulary, quizzes, karaoke, charades, dijipedi, and arena', async () => {
    const urls = [
      '/api/curriculum/paths/de-for-tr/Pre-A1',
      '/api/vocabulary?level=Pre-A1',
      '/api/quizzes?level=Pre-A1',
      '/api/karaoke?level=Pre-A1',
      '/api/charades?level=Pre-A1',
      '/api/dijipedi?level=Pre-A1',
      '/api/arena/questions?lang=de-for-tr&level=Pre-A1',
    ];
    for (const url of urls) {
      const res = await app.request(url);
      expect(res.status, `URL ${url} must reject Pre-A1`).toBe(400);
    }
  });

  it('handles malformed JSON and SQL-injection payloads safely without crashing or mutating tables', async () => {
    const badJson = await app.request('/api/tutoring/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    expect(badJson.status).toBe(400);

    const sqliSearch = await app.request(
      `/api/dijipedi?q=${encodeURIComponent("'; DROP TABLE users; --")}`,
    );
    expect(sqliSearch.status).toBe(200);

    // Verify users table intact
    const count = (ctx.sqlite.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number }).cnt;
    expect(count).toBeGreaterThanOrEqual(4);
  });

  it('enforces sliding-window rate limiting on auth login bursts (429 + Retry-After)', async () => {
    let hit429 = false;
    for (let i = 0; i < 30; i++) {
      const res = await app.request('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.42',
        },
        body: JSON.stringify({ email: 'student@teacherskingdom.local', password: 'wrong' }),
      });
      if (res.status === 429) {
        hit429 = true;
        expect(res.headers.get('retry-after')).toBeTruthy();
        break;
      }
    }
    expect(hit429).toBe(true);
  });
});
