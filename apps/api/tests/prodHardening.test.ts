import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';
import { config, validateProductionConfig, type AppConfig } from '../src/config.js';
import {
  createPrivilegedAccount,
  purgeDemoAccounts,
  validateStrongPassword,
} from '../src/cli/createAdmin.js';

function extractCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') ?? '';
  return raw.split(';')[0] ?? '';
}

describe('Production Readiness Hardening — Demo Isolation, Admin CLI, Env Validation, CSRF & Sessions', () => {
  let prodDb: DbContext;
  let prodApp: ReturnType<typeof createApp>;

  beforeAll(() => {
    prodDb = createDatabase(':memory:');
    runMigrations(prodDb.sqlite);
    seedDatabase(prodDb, { seedDemoUsers: false });
    prodApp = createApp(prodDb, {
      disableRateLimit: true,
      isProduction: true,
      webOrigin: 'https://v2.teacherskingdom.com',
      demoAccountsEnabled: false,
      trustProxy: true,
    });
  });

  afterAll(() => {
    prodDb.close();
  });

  it('seeds full 18 CEFR paths, 126 activities, 6 FFC books (360 sections), and pricing with ZERO demo users when seedDemoUsers=false', async () => {
    const userCount = (
      prodDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number }
    ).cnt;
    const levelCount = (
      prodDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM cefr_levels').get() as { cnt: number }
    ).cnt;
    const activityCount = (
      prodDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM activities').get() as { cnt: number }
    ).cnt;
    const ffcBookCount = (
      prodDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM ffc_books').get() as { cnt: number }
    ).cnt;
    const ffcSectionCount = (
      prodDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM ffc_sections').get() as { cnt: number }
    ).cnt;
    const dijipediCount = (
      prodDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM dijipedi_articles').get() as { cnt: number }
    ).cnt;
    const examCount = (
      prodDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM exam_definitions').get() as { cnt: number }
    ).cnt;

    expect(userCount).toBe(0);
    expect(levelCount).toBe(18);
    expect(activityCount).toBe(126);
    expect(ffcBookCount).toBe(6);
    expect(ffcSectionCount).toBe(360);
    expect(dijipediCount).toBe(6);
    expect(examCount).toBe(4);

    const healthRes = await prodApp.request('/api/health');
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as Record<string, unknown>;
    expect(health.paymentsEnabled).toBe(false);
    expect(health.demoAccountsEnabled).toBe(false);
    expect(health.learningPathsCount).toBe(18);
    expect(healthRes.headers.get('strict-transport-security')).toContain('max-age=');
    expect(healthRes.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(healthRes.headers.get('permissions-policy')).toContain('microphone=(self)');
  });

  it('rejects weak passwords & demo emails in createPrivilegedAccount, creates real ADMIN, and purges demo accounts safely', () => {
    expect(validateStrongPassword('short').length).toBeGreaterThan(0);
    expect(validateStrongPassword('AdminDemo!2026').length).toBeGreaterThan(0);
    expect(validateStrongPassword('alllowercase1234!').length).toBeGreaterThan(0);

    expect(() =>
      createPrivilegedAccount(prodDb, {
        email: 'admin@teacherskingdom.local',
        password: 'Str0ng!Prod#Pass2026',
        displayName: 'Bad Demo Email',
        role: 'ADMIN',
      }),
    ).toThrow(/\.local|Demo/i);

    const created = createPrivilegedAccount(prodDb, {
      email: 'kamil.admin@teacherskingdom.com',
      password: 'Str0ng!Prod#Pass2026',
      displayName: 'Kamil Kabar',
      role: 'ADMIN',
    });
    expect(created.role).toBe('ADMIN');
    expect(created.email).toBe('kamil.admin@teacherskingdom.com');

    // Verify purgeDemoAccounts removes ONLY is_demo_account=1 rows and leaves real admin intact
    const mixedDb = createDatabase(':memory:');
    try {
      runMigrations(mixedDb.sqlite);
      seedDatabase(mixedDb, { seedDemoUsers: true });
      createPrivilegedAccount(mixedDb, {
        email: 'owner@teacherskingdom.com',
        password: 'Real#Owner!Pass9876',
        displayName: 'Kamil Owner',
        role: 'ADMIN',
      });

      const purged = purgeDemoAccounts(mixedDb);
      expect(purged.removedCount).toBe(4);

      const remaining = mixedDb.sqlite
        .prepare('SELECT email, role, is_demo_account FROM users')
        .all() as Array<{ email: string; role: string; is_demo_account: number }>;
      expect(remaining).toHaveLength(1);
      expect(remaining[0]?.email).toBe('owner@teacherskingdom.com');
      expect(remaining[0]?.is_demo_account).toBe(0);

      // Published curriculum/dijipedi/exams must survive demo user purge (ON DELETE SET NULL)
      const dijCount = (
        mixedDb.sqlite.prepare('SELECT COUNT(*) AS cnt FROM dijipedi_articles').get() as {
          cnt: number;
        }
      ).cnt;
      expect(dijCount).toBe(6);
    } finally {
      mixedDb.close();
    }
  });

  it('blocks demo account login in production mode even if a demo row exists in DB', async () => {
    const leakyDb = createDatabase(':memory:');
    try {
      runMigrations(leakyDb.sqlite);
      seedDatabase(leakyDb, { seedDemoUsers: true });
      const strictProdApp = createApp(leakyDb, {
        disableRateLimit: true,
        isProduction: true,
        webOrigin: 'https://v2.teacherskingdom.com',
        demoAccountsEnabled: false,
      });

      const loginRes = await strictProdApp.request('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://v2.teacherskingdom.com',
        },
        body: JSON.stringify({
          email: 'admin@teacherskingdom.local',
          password: 'AdminDemo!2026',
        }),
      });
      expect(loginRes.status).toBe(403);
      const data = (await loginRes.json()) as { error: string };
      expect(data.error).toBe('DEMO_DISABLED_IN_PRODUCTION');
    } finally {
      leakyDb.close();
    }
  });

  it('enforces CSRF Origin and Sec-Fetch-Site checks on mutating API calls', async () => {
    const evilOriginRes = await prodApp.request('/api/auth/logout', {
      method: 'POST',
      headers: {
        Origin: 'https://evil-attacker.example',
      },
    });
    expect(evilOriginRes.status).toBe(403);
    expect(((await evilOriginRes.json()) as { error: string }).error).toBe('CSRF_ORIGIN_MISMATCH');

    const crossSiteRes = await prodApp.request('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Sec-Fetch-Site': 'cross-site',
      },
    });
    expect(crossSiteRes.status).toBe(403);
    expect(((await crossSiteRes.json()) as { error: string }).error).toBe(
      'CSRF_CROSS_SITE_BLOCKED',
    );

    // Localhost origin must also be rejected in production mode!
    const localhostOriginRes = await prodApp.request('/api/auth/logout', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost:5173',
      },
    });
    expect(localhostOriginRes.status).toBe(403);
  });

  it('revokes all active sessions across devices via POST /api/auth/logout-all', async () => {
    // Login from Device A and Device B
    const loginA = await prodApp.request('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://v2.teacherskingdom.com',
      },
      body: JSON.stringify({
        email: 'kamil.admin@teacherskingdom.com',
        password: 'Str0ng!Prod#Pass2026',
      }),
    });
    expect(loginA.status).toBe(200);
    const rawCookieA = loginA.headers.get('set-cookie') ?? '';
    expect(rawCookieA).toContain('HttpOnly');
    expect(rawCookieA).toContain('Secure');
    expect(rawCookieA).toContain('SameSite=Lax');
    const cookieA = extractCookie(loginA);

    const loginB = await prodApp.request('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://v2.teacherskingdom.com',
      },
      body: JSON.stringify({
        email: 'kamil.admin@teacherskingdom.com',
        password: 'Str0ng!Prod#Pass2026',
      }),
    });
    expect(loginB.status).toBe(200);
    const cookieB = extractCookie(loginB);

    // Device A revokes all sessions
    const logoutAllRes = await prodApp.request('/api/auth/logout-all', {
      method: 'POST',
      headers: {
        Cookie: cookieA,
        Origin: 'https://v2.teacherskingdom.com',
      },
    });
    expect(logoutAllRes.status).toBe(200);
    const body = (await logoutAllRes.json()) as { revokedSessions: number };
    expect(body.revokedSessions).toBeGreaterThanOrEqual(2);

    // Device B must now be unauthenticated
    const meB = await prodApp.request('/api/auth/me', {
      headers: { Cookie: cookieB },
    });
    expect(((await meB.json()) as { user: unknown }).user).toBeNull();
  });

  it('validates production environment configuration strictly and fails fast on insecure settings', () => {
    const validProd: AppConfig = {
      ...config,
      nodeEnv: 'production',
      isProduction: true,
      webOrigin: 'https://v2.teacherskingdom.com',
      sessionSecret: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4',
      seedDemoUsers: false,
      allowInsecureHttp: false,
      paymentsEnabled: false,
      paymentsEnabledEnv: 'false',
    };
    expect(validateProductionConfig(validProd)).toEqual({ ok: true });

    // Weak / default secret
    expect(() =>
      validateProductionConfig({
        ...validProd,
        sessionSecret: 'dev-only-teachers-kingdom-session-secret-change-in-prod',
      }),
    ).toThrow(/SESSION_SECRET/);

    // Non-HTTPS WEB_ORIGIN
    expect(() =>
      validateProductionConfig({
        ...validProd,
        webOrigin: 'http://v2.teacherskingdom.com',
      }),
    ).toThrow(/https:\/\//);

    // Demo accounts enabled in production
    expect(() =>
      validateProductionConfig({
        ...validProd,
        seedDemoUsers: true,
      }),
    ).toThrow(/SEED_DEMO_USERS/);

    // Payments accidentally enabled
    expect(() =>
      validateProductionConfig({
        ...validProd,
        paymentsEnabledEnv: 'true',
      }),
    ).toThrow(/PAYMENTS_ENABLED/);
  });
});
