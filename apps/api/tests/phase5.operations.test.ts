import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

function extractCookie(res: Response): string {
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('Phase 5 First Free Class (6 Books / 60 Sections / Locked Keys) & Tutoring Operations Tests', () => {
  let ctx: DbContext;
  let app: ReturnType<typeof createApp>;
  let studentCookie: string;
  let teacherCookie: string;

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
  });

  afterAll(() => {
    ctx.close();
  });

  it('serves 6 FFC student books with 9 stages / 60 sections each, keeps answer keys locked before submission, and unlocks after Stage 3 & 5 submission', async () => {
    const booksRes = await app.request('/api/ffc/books');
    expect(booksRes.status).toBe(200);
    const booksData = await booksRes.json();
    expect(booksData.books).toHaveLength(6);
    for (const b of booksData.books) {
      expect(b.stagesCount).toBe(9);
      expect(b.sectionsCount).toBe(60);
    }

    // Book detail must NEVER contain the 3.5 listening script
    const detailRes = await app.request('/api/ffc/books/de-a1-a2-tr');
    const detailText = await detailRes.text();
    expect(detailText).not.toContain('Dein Termin ist am Dienstag um zehn Uhr');

    // Start student session -> answer key MUST be locked (403)
    const sesRes = await app.request('/api/ffc/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ bookSlug: 'de-a1-a2-tr' }),
    });
    const ses = (await sesRes.json()).session;

    const lockedRes = await app.request(`/api/ffc/sessions/${ses.id}/answer-key`, {
      headers: { Cookie: studentCookie },
    });
    expect(lockedRes.status).toBe(403);
    expect((await lockedRes.json()).error).toBe('ANSWER_KEY_LOCKED');

    // Submit Stage 3 & Stage 5 exercises -> answer key & 3.5 listening script unlock!
    const submitRes = await app.request(`/api/ffc/sessions/${ses.id}/submit-exercises`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        responses: {
          '3.2': 'arbeitet',
          '3.3': 'Wasser',
          '5.5': 'einen',
          '5.6': 'Es gibt keinen Stuhl im Zimmer.',
        },
      }),
    });
    expect(submitRes.status).toBe(200);

    const unlockedRes = await app.request(`/api/ffc/sessions/${ses.id}/answer-key`, {
      headers: { Cookie: studentCookie },
    });
    expect(unlockedRes.status).toBe(200);
    const unlocked = await unlockedRes.json();
    expect(unlocked.answerKey.listeningScript35).toContain('Dienstag');
    expect(unlocked.answerKey.answers['5.5']).toBe('einen');
  });

  it('enforces untimed First Free Class, 24h cancellation rule, Support grant, Loyalty 10+1, and Referral +1', async () => {
    // 1. First Free Class booking MUST have durationMinutes: null & isUntimed: true
    const ffcBookRes = await app.request('/api/operations/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({
        studentId: 'usr_student_demo',
        languageCode: 'de-for-tr',
        format: 'ONLINE',
        lessonMode: 'ONE_TO_ONE',
        lessonType: 'FIRST_FREE',
        scheduledStartAt: '2026-12-30T14:00:00.000Z',
      }),
    });
    expect(ffcBookRes.status).toBe(201);
    const ffcBook = await ffcBookRes.json();
    expect(ffcBook.durationMinutes).toBeNull();
    expect(ffcBook.isUntimed).toBe(true);
    expect(ffcBook.unitPriceTry).toBe(0);

    // 2. Grant 12 paid credits (500 TL * 12 = 6000 TL)
    const credRes = await app.request('/api/operations/credits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({
        studentId: 'usr_student_demo',
        credits: 12,
        lessonMode: 'ONE_TO_ONE',
        paymentStatus: 'RECORDED_MANUAL',
      }),
    });
    expect(credRes.status).toBe(201);
    expect((await credRes.json()).amountTry).toBe(6000);

    // 3. Test 24h cancellation rule: >=24h free vs <24h deducts 1 credit
    const bFree = await (
      await app.request('/api/operations/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
        body: JSON.stringify({
          studentId: 'usr_student_demo',
          languageCode: 'de-for-tr',
          format: 'ONLINE',
          lessonMode: 'ONE_TO_ONE',
          lessonType: 'PAID_60',
          scheduledStartAt: '2026-12-31T15:00:00.000Z',
        }),
      })
    ).json();
    const cancelFree = await (
      await app.request(`/api/operations/bookings/${bFree.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
        body: JSON.stringify({ cancelledAt: '2026-12-30T10:00:00.000Z' }),
      })
    ).json();
    expect(cancelFree.evaluation.status).toBe('CANCELLED_FREE_24H');
    expect(cancelFree.evaluation.creditCharged).toBe(0);

    const bLate = await (
      await app.request('/api/operations/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
        body: JSON.stringify({
          studentId: 'usr_student_demo',
          languageCode: 'de-for-tr',
          format: 'ONLINE',
          lessonMode: 'ONE_TO_ONE',
          lessonType: 'PAID_60',
          scheduledStartAt: '2026-12-31T15:00:00.000Z',
        }),
      })
    ).json();
    const cancelLate = await (
      await app.request(`/api/operations/bookings/${bLate.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
        body: JSON.stringify({ cancelledAt: '2026-12-31T10:00:00.000Z' }),
      })
    ).json();
    expect(cancelLate.evaluation.status).toBe('CANCELLED_LATE_CHARGED');
    expect(cancelLate.evaluation.creditCharged).toBe(1);

    // 4. Complete 10 paid lessons -> triggers automatic Loyalty +1!
    for (let i = 0; i < 10; i++) {
      const b = await (
        await app.request('/api/operations/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
          body: JSON.stringify({
            studentId: 'usr_student_demo',
            languageCode: 'de-for-tr',
            format: 'ONLINE',
            lessonMode: 'ONE_TO_ONE',
            lessonType: 'PAID_60',
            scheduledStartAt: `2027-01-${String(i + 2).padStart(2, '0')}T15:00:00.000Z`,
          }),
        })
      ).json();
      const comp = await (
        await app.request(`/api/operations/bookings/${b.id}/complete`, {
          method: 'POST',
          headers: { Cookie: teacherCookie },
        })
      ).json();
      if (i === 9) {
        expect(comp.loyaltyGranted).toBe(1);
      }
    }

    // 5. Referral +1 when referred friend completes their FIRST paid lesson
    await app.request('/api/operations/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({
        userId: 'usr_minor_demo',
        languageCode: 'en-for-tr',
        currentLevel: 'A1',
        preferredFormat: 'ONLINE',
        lessonMode: 'SMALL_GROUP',
        referredByCode: 'REF-DEMO1', // Demo student's referral code
      }),
    });
    const friendBooking = await (
      await app.request('/api/operations/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
        body: JSON.stringify({
          studentId: 'usr_minor_demo',
          languageCode: 'en-for-tr',
          format: 'ONLINE',
          lessonMode: 'SMALL_GROUP',
          lessonType: 'PAID_60',
          scheduledStartAt: '2027-01-15T15:00:00.000Z',
        }),
      })
    ).json();
    expect(friendBooking.unitPriceTry).toBe(250); // Small group 250 TL / person!

    const friendComp = await (
      await app.request(`/api/operations/bookings/${friendBooking.id}/complete`, {
        method: 'POST',
        headers: { Cookie: teacherCookie },
      })
    ).json();
    expect(friendComp.referralGrantedTo).toBe('usr_student_demo');

    // 6. Teacher-approved Support Free Class + Verify student's balances
    await app.request('/api/operations/support-free-grant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
      body: JSON.stringify({
        studentId: 'usr_student_demo',
        reason: 'Akkusativ pekiştirme desteği',
      }),
    });

    const mySum = await (
      await app.request('/api/operations/my-summary', { headers: { Cookie: studentCookie } })
    ).json();
    expect(mySum.freeClassBalances).toEqual({
      FIRST: 1,
      SUPPORT: 1,
      LOYALTY: 1,
      REFERRAL: 1,
    });
  });
});
