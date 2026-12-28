import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';
import { createPrivilegedAccount } from '../src/cli/createAdmin.js';

function extractCookie(res: Response): string {
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('Single-Service SPA Serving & Separate Persistent Disk SQLite WAL Restart Persistence', () => {
  let tempDir: string;
  let dbPath: string;
  let fakeWebDist: string;

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-v2-vol-test-'));
    dbPath = path.join(tempDir, 'volume', 'teachers-kingdom.db');
    fakeWebDist = path.join(tempDir, 'web-dist');
    fs.mkdirSync(path.join(fakeWebDist, 'assets'), { recursive: true });
    fs.writeFileSync(
      path.join(fakeWebDist, 'index.html'),
      '<!doctype html><html><body><div id="root">TK-SPA</div></body></html>',
    );
    fs.writeFileSync(path.join(fakeWebDist, 'theme-init.js'), '/* theme init */');
    fs.writeFileSync(path.join(fakeWebDist, 'assets', 'app-123.js'), 'console.log("tk");');
  });

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('serves built SPA, hashed assets with immutable cache, and blocks path traversal while keeping /api/* intact', async () => {
    const ctx = createDatabase(dbPath);
    try {
      runMigrations(ctx.sqlite);
      seedDatabase(ctx, { seedDemoUsers: false });
      const app = createApp(ctx, {
        disableRateLimit: true,
        isProduction: true,
        webOrigin: 'https://tk-test.up.railway.app',
        serveStaticWeb: true,
        webDistDir: fakeWebDist,
      });

      const rootRes = await app.request('/');
      expect(rootRes.status).toBe(200);
      expect(await rootRes.text()).toContain('TK-SPA');
      expect(rootRes.headers.get('cache-control')).toBe('no-cache');
      expect(rootRes.headers.get('content-security-policy')).toContain("script-src 'self'");

      const spaRouteRes = await app.request('/ozel-ders');
      expect(spaRouteRes.status).toBe(200);
      expect(await spaRouteRes.text()).toContain('TK-SPA');

      const assetRes = await app.request('/assets/app-123.js');
      expect(assetRes.status).toBe(200);
      expect(assetRes.headers.get('cache-control')).toContain('immutable');

      // Path traversal attempt must NEVER leak parent files
      const traversalRes = await app.request('/..%2Fvolume%2Fteachers-kingdom.db');
      expect(traversalRes.status).toBe(200);
      expect(await traversalRes.text()).toContain('TK-SPA');

      // API route still works cleanly
      const apiRes = await app.request('/api/health');
      expect(apiRes.status).toBe(200);
      expect(((await apiRes.json()) as { paymentsEnabled: boolean }).paymentsEnabled).toBe(false);
    } finally {
      ctx.close();
    }
  });

  it('persists a First Free Class application and FFC book session on separate SQLite WAL disk across full close & restart', async () => {
    const restartDbPath = path.join(tempDir, 'restart-vol', 'teachers-kingdom.db');
    let createdAppId = '';
    let createdSessionId = '';

    // --- BOOT #1: Migrate, seed (no demos), create real admin, submit First Free Class application ---
    const boot1 = createDatabase(restartDbPath);
    try {
      runMigrations(boot1.sqlite);
      seedDatabase(boot1, { seedDemoUsers: false });
      createPrivilegedAccount(boot1, {
        email: 'owner.restart@teacherskingdom.com',
        password: 'Rest@rt!Prod#Pass2026',
        displayName: 'Kamil Owner',
        role: 'ADMIN',
      });

      const app1 = createApp(boot1, {
        disableRateLimit: true,
        isProduction: true,
        webOrigin: 'https://tk-test.up.railway.app',
      });

      const applyRes = await app1.request('/api/tutoring/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://tk-test.up.railway.app',
        },
        body: JSON.stringify({
          fullName: 'Ayşe Test Öğrenci',
          contactInfo: '+90 555 123 45 67',
          languageCode: 'de-for-tr',
          currentLevelEstimate: 'A1',
          preferredFormat: 'ONLINE',
          lessonMode: 'ONE_TO_ONE',
          requestedFirstFreeClass: true,
          goalNote: 'First Free Class restart kalıcılık doğrulaması',
          preferredSchedule: 'Hafta içi akşam 19:00',
        }),
      });
      expect(applyRes.status).toBe(201);
      const applyBody = (await applyRes.json()) as { application: { id: string } };
      createdAppId = applyBody.application.id;
      expect(createdAppId).toMatch(/^app_/);

      // Also create & save a First Free Class digital book session
      const ffcCreateRes = await app1.request('/api/ffc/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://tk-test.up.railway.app',
        },
        body: JSON.stringify({ bookSlug: 'de-a1-a2-tr' }),
      });
      expect(ffcCreateRes.status).toBe(201);
      const ffcBody = (await ffcCreateRes.json()) as { session: { id: string } };
      createdSessionId = ffcBody.session.id;

      const ffcSaveRes = await app1.request(`/api/ffc/sessions/${createdSessionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://tk-test.up.railway.app',
        },
        body: JSON.stringify({
          responses: { '1.7': 'Merhaba, Antalya’dan katılıyorum.', '3.2': 'arbeitet' },
        }),
      });
      expect(ffcSaveRes.status).toBe(200);
    } finally {
      // Runs PRAGMA wal_checkpoint(TRUNCATE) + closes SQLite cleanly
      boot1.close();
    }

    // Verify DB file physically exists on the separate disk path
    expect(fs.existsSync(restartDbPath)).toBe(true);
    expect(fs.statSync(restartDbPath).size).toBeGreaterThan(50_000);

    // --- BOOT #2: Brand-new DbContext + App instance pointing to the same persistent disk ---
    const boot2 = createDatabase(restartDbPath);
    try {
      runMigrations(boot2.sqlite);
      seedDatabase(boot2, { seedDemoUsers: false });

      const app2 = createApp(boot2, {
        disableRateLimit: true,
        isProduction: true,
        webOrigin: 'https://tk-test.up.railway.app',
      });

      const loginRes = await app2.request('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://tk-test.up.railway.app',
        },
        body: JSON.stringify({
          email: 'owner.restart@teacherskingdom.com',
          password: 'Rest@rt!Prod#Pass2026',
        }),
      });
      expect(loginRes.status).toBe(200);
      const cookie = extractCookie(loginRes);

      const listRes = await app2.request('/api/tutoring/applications', {
        headers: { Cookie: cookie },
      });
      expect(listRes.status).toBe(200);
      const listBody = (await listRes.json()) as {
        applications: Array<{
          id: string;
          fullName: string;
          requestedFirstFreeClass: boolean;
          goalNote: string;
        }>;
      };

      const persisted = listBody.applications.find((a) => a.id === createdAppId);
      expect(persisted).toBeDefined();
      expect(persisted?.fullName).toBe('Ayşe Test Öğrenci');
      expect(persisted?.requestedFirstFreeClass).toBe(true);
      expect(persisted?.goalNote).toContain('kalıcılık doğrulaması');

      const ffcRow = boot2.sqlite
        .prepare('SELECT id, responses_json FROM ffc_sessions WHERE id = ?')
        .get(createdSessionId) as { id: string; responses_json: string } | undefined;
      expect(ffcRow).toBeDefined();
      expect(ffcRow?.responses_json).toContain('Antalya');

      const integrity = boot2.sqlite.prepare('PRAGMA integrity_check').get() as {
        integrity_check: string;
      };
      expect(integrity.integrity_check).toBe('ok');
    } finally {
      boot2.close();
    }
  });
});
