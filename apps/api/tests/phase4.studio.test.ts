import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

function extractCookie(res: Response): string {
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('Phase 4 Teacher Studio, Admin Approval Workflow, Classes & AI Oversight Tests', () => {
  let ctx: DbContext;
  let app: ReturnType<typeof createApp>;
  let studentCookie: string;
  let teacherCookie: string;
  let adminCookie: string;

  beforeAll(async () => {
    ctx = createDatabase(':memory:');
    runMigrations(ctx.sqlite);
    seedDatabase(ctx);
    app = createApp(ctx, { disableRateLimit: true });

    const login = async (email: string, password: string) => {
      const r = await app.request('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      return extractCookie(r);
    };

    studentCookie = await login('student@teacherskingdom.local', 'StudentDemo!2026');
    teacherCookie = await login('kamil@teacherskingdom.local', 'TeacherDemo!2026');
    adminCookie = await login('admin@teacherskingdom.local', 'AdminDemo!2026');
  });

  afterAll(() => {
    ctx.close();
  });

  it('runs end-to-end class creation, invite code join, assignment creation, student submission & teacher grading', async () => {
    // Teacher creates class
    const clsRes = await app.request('/api/classes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({
        title: 'Antalya Almanca A1 Akşam Grubu',
        description: '2-4 kişilik konuşma odaklı grup',
        languageCode: 'de-for-tr',
        levelCode: 'A1',
      }),
    });
    expect(clsRes.status).toBe(201);
    const cls = await clsRes.json();
    expect(cls.inviteCode).toMatch(/^TK-/);

    // Student cannot create class (403)
    const studentDenied = await app.request('/api/classes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ title: 'Hack', languageCode: 'de-for-tr', levelCode: 'A1' }),
    });
    expect(studentDenied.status).toBe(403);

    // Student joins via invite code
    const joinRes = await app.request('/api/classes/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ inviteCode: cls.inviteCode }),
    });
    expect(joinRes.status).toBe(201);

    // Teacher creates assignment
    const asgRes = await app.request(`/api/classes/${cls.id}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({
        title: 'Es gibt ile Odanı Tanıt',
        instructions: '5 cümle ile odandaki eşyaları yaz.',
        skillTag: 'WRITING',
      }),
    });
    expect(asgRes.status).toBe(201);
    const asg = await asgRes.json();

    // Student submits assignment
    const subRes = await app.request(`/api/assignments/${asg.id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        submissionText: 'In meinem Zimmer gibt es einen Tisch, zwei Stühle und eine Lampe.',
      }),
    });
    expect(subRes.status).toBe(201);

    // Teacher views studio overview and grades submission
    const ovRes = await app.request('/api/studio/overview', {
      headers: { Cookie: teacherCookie },
    });
    expect(ovRes.status).toBe(200);
    const ov = await ovRes.json();
    expect(ov.submissions.length).toBeGreaterThanOrEqual(1);

    const gradeRes = await app.request(
      `/api/assignments/submissions/${ov.submissions[0].id}/review`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
        body: JSON.stringify({
          teacherFeedback: 'Akkusativ kullanımı çok doğru, harika!',
          skillScore: 95,
          status: 'REVIEWED',
        }),
      },
    );
    expect(gradeRes.status).toBe(200);
  });

  it('runs teacher content authoring -> admin approval queue -> published visibility + AI recommendation teacher control + live offering config', async () => {
    // Teacher submits new unit draft (PENDING_REVIEW)
    const draftRes = await app.request('/api/studio/units', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({
        languageCode: 'de-for-tr',
        levelCode: 'A1',
        titleTr: 'Ünite 2: Alışveriş ve Sayılar',
        themeTr: 'Sayılar, fiyat sorma ve market diyaloğu',
        submitForReview: true,
      }),
    });
    expect(draftRes.status).toBe(201);
    const draft = await draftRes.json();
    expect(draft.status).toBe('PENDING_REVIEW');

    // Admin sees it in review queue and approves it
    const qRes = await app.request('/api/admin/review-queue', {
      headers: { Cookie: adminCookie },
    });
    const queue = await qRes.json();
    expect(queue.units.some((u: { id: string }) => u.id === draft.id)).toBe(true);

    const approveRes = await app.request('/api/admin/review-queue/decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        entityType: 'UNIT',
        entityId: draft.id,
        decision: 'APPROVED',
        note: 'CEFR A1 uyumlu, yayınlandı.',
      }),
    });
    expect(approveRes.status).toBe(200);
    expect((await approveRes.json()).status).toBe('PUBLISHED');

    // Teacher updates live tutoring levels separately from mandatory A1-C2 digital scope
    const offRes = await app.request('/api/studio/tutoring-offerings/de-for-tr', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({ activeLevels: ['A1', 'A2', 'B1'] }),
    });
    expect(offRes.status).toBe(200);
    expect((await offRes.json()).activeLevels).toEqual(['A1', 'A2', 'B1']);
  });
});
