import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

function extractCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') ?? '';
  return raw.split(';')[0] ?? '';
}

describe('Phase 1 API Integration Tests', () => {
  let ctx: DbContext;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    ctx = createDatabase(':memory:');
    runMigrations(ctx.sqlite);
    seedDatabase(ctx);
    app = createApp(ctx, { disableRateLimit: true });
  });

  afterAll(() => {
    ctx.close();
  });

  it('exposes health and exactly 18 CEFR A1-C2 learning paths with zero Pre-A1', async () => {
    const healthRes = await app.request('/api/health');
    expect(healthRes.status).toBe(200);
    const health = await healthRes.json();
    expect(health.learningPathsCount).toBe(18);
    expect(health.paymentsEnabled).toBe(false);

    const pathsRes = await app.request('/api/curriculum/paths');
    expect(pathsRes.status).toBe(200);
    const data = await pathsRes.json();
    expect(data.languages).toHaveLength(3);
    expect(data.paths).toHaveLength(18);
    for (const p of data.paths) {
      expect(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).toContain(p.levelCode);
      expect(p.descriptors).toHaveLength(4);
      expect(p.publishedUnitsCount).toBeGreaterThanOrEqual(1);
    }
  });

  it('rejects Pre-A1 at API and database CHECK constraint level', async () => {
    const res = await app.request('/api/curriculum/paths/de-for-tr/Pre-A1');
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('PRE_A1_FORBIDDEN');

    expect(() => {
      ctx.sqlite
        .prepare(
          "INSERT INTO cefr_levels (id, language_id, code, order_index, title_i18n_json, can_do_summary_i18n_json) VALUES ('bad', 'lang_de-for-tr', 'Pre-A1', 0, '{}', '{}')",
        )
        .run();
    }).toThrow();
  });

  it('supports registration, HttpOnly login, independent preferences, and child privacy lock', async () => {
    const regRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'newlearner@example.com',
        password: 'StrongPassword!123',
        displayName: 'Yeni Öğrenci',
        uiLocale: 'en',
        activeLanguageCode: 'tr-for-foreigners',
        activeLevelCode: 'A2',
        isMinor: true,
        guardianApproved: true,
      }),
    });
    expect(regRes.status).toBe(201);
    const cookie = extractCookie(regRes);
    expect(cookie).toContain('tk_session=');
    expect(regRes.headers.get('set-cookie')).toContain('HttpOnly');

    // Independent UI language change (DE interface while learning Turkish)
    const prefRes = await app.request('/api/me/preferences', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ uiLocale: 'de', theme: 'dark' }),
    });
    expect(prefRes.status).toBe(200);

    // Minor cannot enable ANALYTICS
    const analyticsRes = await app.request('/api/me/consents', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ consentType: 'ANALYTICS', granted: true }),
    });
    expect(analyticsRes.status).toBe(403);
    expect((await analyticsRes.json()).error).toBe('MINOR_PRIVACY_LOCK');

    // Separate MICROPHONE_RECORDING consent works independently
    const micRes = await app.request('/api/me/consents', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ consentType: 'MICROPHONE_RECORDING', granted: true }),
    });
    expect(micRes.status).toBe(200);
    expect((await micRes.json()).consents.MICROPHONE_RECORDING).toBe(true);
  });

  it('enforces real server-side RBAC for STUDENT, TEACHER, and ADMIN', async () => {
    const loginAs = async (email: string, password: string) => {
      const r = await app.request('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      expect(r.status).toBe(200);
      return extractCookie(r);
    };

    const studentCookie = await loginAs('student@teacherskingdom.local', 'StudentDemo!2026');
    const teacherCookie = await loginAs('kamil@teacherskingdom.local', 'TeacherDemo!2026');
    const adminCookie = await loginAs('admin@teacherskingdom.local', 'AdminDemo!2026');

    // Guest blocked
    expect((await app.request('/api/admin/users')).status).toBe(401);
    expect((await app.request('/api/tutoring/applications')).status).toBe(401);

    // Student forbidden from teacher/admin endpoints
    expect(
      (await app.request('/api/admin/users', { headers: { Cookie: studentCookie } })).status,
    ).toBe(403);
    expect(
      (await app.request('/api/tutoring/applications', { headers: { Cookie: studentCookie } }))
        .status,
    ).toBe(403);

    // Teacher can view applications, but cannot access admin user directory or pricing mutation
    expect(
      (await app.request('/api/tutoring/applications', { headers: { Cookie: teacherCookie } }))
        .status,
    ).toBe(200);
    expect(
      (await app.request('/api/admin/users', { headers: { Cookie: teacherCookie } })).status,
    ).toBe(403);

    // Admin succeeds on both
    const adminUsers = await app.request('/api/admin/users', {
      headers: { Cookie: adminCookie },
    });
    expect(adminUsers.status).toBe(200);
    expect((await adminUsers.json()).users.length).toBeGreaterThanOrEqual(4);
  });

  it('serves approved pricing/contact (+90 505 099 07 43, 500 TL 1-to-1, 250 TL group, untimed FFC) and persists tutoring applications', async () => {
    const pubRes = await app.request('/api/tutoring/public');
    expect(pubRes.status).toBe(200);
    const pub = await pubRes.json();

    expect(pub.contact.phone).toBe('+90 505 099 07 43');
    expect(pub.contact.whatsappNumber).toBe('905050990743');
    expect(pub.paymentsEnabled).toBe(false);

    const oneToOne = pub.pricing.find((p: { mode: string }) => p.mode === 'ONE_TO_ONE');
    const smallGroup = pub.pricing.find((p: { mode: string }) => p.mode === 'SMALL_GROUP');
    const firstFree = pub.pricing.find((p: { mode: string }) => p.mode === 'FIRST_FREE');

    expect(oneToOne).toMatchObject({ priceTry: 500, durationMinutes: 60, isUntimed: false });
    expect(smallGroup).toMatchObject({
      priceTry: 250,
      durationMinutes: 60,
      minStudents: 2,
      maxStudents: 4,
    });
    expect(firstFree).toMatchObject({ priceTry: 0, durationMinutes: null, isUntimed: true });

    // Submit real tutoring application
    const submitRes = await app.request('/api/tutoring/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Deniz Kaya',
        contactInfo: '+90 555 000 11 22',
        languageCode: 'de-for-tr',
        currentLevelEstimate: 'A1',
        preferredFormat: 'IN_PERSON_ANTALYA',
        lessonMode: 'SMALL_GROUP',
        requestedFirstFreeClass: true,
        goalNote: 'Antalya Konyaaltı küçük grup Almanca A1',
      }),
    });
    expect(submitRes.status).toBe(201);
    const created = await submitRes.json();
    expect(created.application.id).toMatch(/^app_/);
    expect(created.application.whatsappUrl).toContain('905050990743');

    // Verify persisted in DB via teacher endpoint
    const loginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'kamil@teacherskingdom.local',
        password: 'TeacherDemo!2026',
      }),
    });
    const teacherCookie = extractCookie(loginRes);
    const listRes = await app.request('/api/tutoring/applications', {
      headers: { Cookie: teacherCookie },
    });
    const list = await listRes.json();
    expect(list.applications.some((a: { fullName: string }) => a.fullName === 'Deniz Kaya')).toBe(
      true,
    );
  });
});
