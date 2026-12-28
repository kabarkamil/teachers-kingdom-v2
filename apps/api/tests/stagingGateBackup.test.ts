import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';
import { createPrivilegedAccount } from '../src/cli/createAdmin.js';

function basicAuthHeader(user: string, pass: string): string {
  return `Basic ${Buffer.from(`${user}:${pass}`, 'utf8').toString('base64')}`;
}

function extractCookie(res: Response): string {
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('Staging Access Control Gate, Noindex & Admin SQLite Backup/Restore Verification', () => {
  let tempDir: string;
  let dbPath: string;
  let ctx: DbContext;
  let app: ReturnType<typeof createApp>;

  const gateUser = 'tktest';
  const gatePass = 'Gate!Test#2026Strong';
  const origin = 'https://tk-v2-app-test.up.railway.app';

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-v2-backup-test-'));
    dbPath = path.join(tempDir, 'teachers-kingdom.db');
    ctx = createDatabase(dbPath);
    runMigrations(ctx.sqlite);
    seedDatabase(ctx, { seedDemoUsers: false });
    createPrivilegedAccount(ctx, {
      email: 'ops.admin@teacherskingdom.com',
      password: 'Ops!Admin#Strong2026',
      displayName: 'Test Admin',
      role: 'ADMIN',
    });
    app = createApp(ctx, {
      disableRateLimit: true,
      isProduction: true,
      webOrigin: origin,
      noindexSite: true,
      stagingAccessUser: gateUser,
      stagingAccessPassword: gatePass,
    });
  });

  afterAll(() => {
    ctx.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('blocks unauthorized traffic with 401 Basic Auth while keeping /api/health and /robots.txt accessible with noindex headers', async () => {
    const healthRes = await app.request('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('x-robots-tag')).toContain('noindex');
    const health = (await healthRes.json()) as { accessGateEnabled: boolean; paymentsEnabled: boolean };
    expect(health.accessGateEnabled).toBe(true);
    expect(health.paymentsEnabled).toBe(false);

    const robotsRes = await app.request('/robots.txt');
    expect(robotsRes.status).toBe(200);
    expect(await robotsRes.text()).toContain('Disallow: /');

    const unauthRes = await app.request('/api/curriculum/paths');
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.headers.get('www-authenticate')).toContain('Basic');

    const wrongRes = await app.request('/api/curriculum/paths', {
      headers: { Authorization: basicAuthHeader(gateUser, 'wrong-password') },
    });
    expect(wrongRes.status).toBe(401);

    const okRes = await app.request('/api/curriculum/paths', {
      headers: { Authorization: basicAuthHeader(gateUser, gatePass) },
    });
    expect(okRes.status).toBe(200);
  });

  it('creates an online SQLite VACUUM INTO backup and passes isolated restore verification for a fictional First Free Class application', async () => {
    const authHdr = basicAuthHeader(gateUser, gatePass);

    // 1. Submit fictional First Free Class application
    const appRes = await app.request('/api/tutoring/applications', {
      method: 'POST',
      headers: {
        Authorization: authHdr,
        'Content-Type': 'application/json',
        Origin: origin,
      },
      body: JSON.stringify({
        fullName: 'Kurgusal Yedek Adayı',
        contactInfo: '+90 500 000 00 99',
        languageCode: 'de-for-tr',
        currentLevelEstimate: 'A1',
        preferredFormat: 'ONLINE',
        lessonMode: 'ONE_TO_ONE',
        requestedFirstFreeClass: true,
        goalNote: 'Yedek ve geri yükleme testi',
      }),
    });
    expect(appRes.status).toBe(201);
    const appId = ((await appRes.json()) as { application: { id: string } }).application.id;

    // 2. Authenticate as ADMIN
    const loginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: {
        Authorization: authHdr,
        'Content-Type': 'application/json',
        Origin: origin,
      },
      body: JSON.stringify({
        email: 'ops.admin@teacherskingdom.com',
        password: 'Ops!Admin#Strong2026',
      }),
    });
    expect(loginRes.status).toBe(200);
    const cookie = extractCookie(loginRes);

    // 3. Create atomic SQLite backup
    const createRes = await app.request('/api/admin/backups/create', {
      method: 'POST',
      headers: {
        Authorization: authHdr,
        Cookie: cookie,
        Origin: origin,
      },
    });
    expect(createRes.status).toBe(201);
    const createBody = (await createRes.json()) as {
      backup: { filename: string; sizeBytes: number; sha256: string; integrityCheck: string };
    };
    expect(createBody.backup.integrityCheck).toBe('ok');
    expect(createBody.backup.sizeBytes).toBeGreaterThan(50_000);
    expect(createBody.backup.sha256).toHaveLength(64);

    // 4. List backups
    const listRes = await app.request('/api/admin/backups', {
      headers: { Authorization: authHdr, Cookie: cookie },
    });
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { backups: Array<{ filename: string }> };
    expect(listBody.backups.some((b) => b.filename === createBody.backup.filename)).toBe(true);

    // 5. Run isolated restore verification drill
    const verifyRes = await app.request('/api/admin/backups/verify-restore', {
      method: 'POST',
      headers: {
        Authorization: authHdr,
        Cookie: cookie,
        'Content-Type': 'application/json',
        Origin: origin,
      },
      body: JSON.stringify({
        filename: createBody.backup.filename,
        checkApplicationId: appId,
      }),
    });
    expect(verifyRes.status).toBe(200);
    const verifyBody = (await verifyRes.json()) as {
      ok: boolean;
      integrityCheck: string;
      counts: { cefrLevels: number; ffcBooks: number; ffcSections: number; tutoringApplications: number };
      containsApplicationId: boolean;
    };
    expect(verifyBody.ok).toBe(true);
    expect(verifyBody.integrityCheck).toBe('ok');
    expect(verifyBody.counts.cefrLevels).toBe(18);
    expect(verifyBody.counts.ffcBooks).toBe(6);
    expect(verifyBody.counts.ffcSections).toBe(360);
    expect(verifyBody.counts.tutoringApplications).toBe(1);
    expect(verifyBody.containsApplicationId).toBe(true);
  });
});
