import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CEFR_LEVELS, LANGUAGE_TRACK_CODES } from '@tk/shared';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

function extractCookie(res: Response): string {
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('Phase 2 Learning Modules & 18 CEFR Paths Integration Tests', () => {
  let ctx: DbContext;
  let app: ReturnType<typeof createApp>;
  let studentCookie: string;

  beforeAll(async () => {
    ctx = createDatabase(':memory:');
    runMigrations(ctx.sqlite);
    seedDatabase(ctx);
    app = createApp(ctx, { disableRateLimit: true });

    const loginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'student@teacherskingdom.local',
        password: 'StudentDemo!2026',
      }),
    });
    studentCookie = extractCookie(loginRes);
  });

  afterAll(() => {
    ctx.close();
  });

  it('populates ALL 18 learning paths with 7 real modules and non-empty vocabulary (no empty paths)', async () => {
    let checked = 0;
    for (const lang of LANGUAGE_TRACK_CODES) {
      const prefix = lang === 'en-for-tr' ? 'en' : lang === 'de-for-tr' ? 'de' : 'tr';
      for (const lvl of CEFR_LEVELS) {
        const slug = `${prefix}-${lvl.toLowerCase()}-u1`;
        const res = await app.request(`/api/units/${slug}`, {
          headers: { Cookie: studentCookie },
        });
        expect(res.status, `Unit ${slug} should exist`).toBe(200);
        const data = await res.json();
        expect(data.unit.lessons.length).toBeGreaterThanOrEqual(1);
        expect(data.unit.lessons[0].activities).toHaveLength(7);
        expect(data.unit.vocabulary.length).toBeGreaterThanOrEqual(5);
        checked++;
      }
    }
    expect(checked).toBe(18);
  });

  it('keeps Listening transcript strictly locked before submission and unlocks it only after submission', async () => {
    const before = await app.request('/api/units/de-a1-u1', {
      headers: { Cookie: studentCookie },
    });
    const beforeData = await before.json();
    const listening = beforeData.unit.lessons[0].activities.find(
      (a: { moduleType: string }) => a.moduleType === 'LISTENING',
    );

    expect(listening.transcriptLocked).toBe(true);
    expect(listening.transcript).toBeNull();

    // Submit with one wrong and one right answer -> unlocks transcript + records mistake
    const submitRes = await app.request(`/api/activities/${listening.id}/attempt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        answers: {
          [listening.questions[0].id]: 'Montag', // wrong (correct is Dienstag)
          [listening.questions[1].id]: '10:00', // correct
        },
      }),
    });
    expect(submitRes.status).toBe(200);
    const graded = await submitRes.json();
    expect(graded.correctCount).toBe(1);
    expect(graded.transcriptUnlocked).toBe(true);
    expect(graded.transcript).toContain('Dienstag');

    // Verify mistake was automatically recorded in DB
    const mistakeCount = (
      ctx.sqlite.prepare("SELECT COUNT(*) AS cnt FROM mistakes WHERE user_id = 'usr_student_demo'").get() as {
        cnt: number;
      }
    ).cnt;
    expect(mistakeCount).toBeGreaterThanOrEqual(1);

    // Reloading unit now shows transcript unlocked for this user
    const after = await app.request('/api/units/de-a1-u1', {
      headers: { Cookie: studentCookie },
    });
    const afterData = await after.json();
    const listeningAfter = afterData.unit.lessons[0].activities.find(
      (a: { moduleType: string }) => a.moduleType === 'LISTENING',
    );
    expect(listeningAfter.transcriptLocked).toBe(false);
    expect(listeningAfter.transcript).toContain('Dienstag');
  });

  it('persists SM-2 spaced repetition review, writing feedback, mediation evaluation, and enforces microphone consent on speaking', async () => {
    // 1. SM-2 Vocab review
    const vocabRes = await app.request('/api/vocabulary?lang=de-for-tr&level=A1', {
      headers: { Cookie: studentCookie },
    });
    expect(vocabRes.status).toBe(200);
    const vocabData = await vocabRes.json();
    expect(vocabData.items.length).toBeGreaterThanOrEqual(5);

    const revRes = await app.request(`/api/vocabulary/${vocabData.items[0].id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ quality: 5 }),
    });
    expect(revRes.status).toBe(200);
    expect((await revRes.json()).srs.intervalDays).toBe(1);

    // 2. Writing submission
    const writeRes = await app.request('/api/writing/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        activityId: 'act_de-a1-u1_writing',
        contentText:
          'In meinem Zimmer gibt es einen Tisch und eine Lampe. Es gibt auch zwei Stühle und ein Buch auf dem Tisch.',
      }),
    });
    expect(writeRes.status).toBe(201);
    const writeBody = await writeRes.json();
    expect(writeBody.feedback.overallScore).toBeGreaterThanOrEqual(70);

    // 3. Speaking enforces explicit MICROPHONE_RECORDING consent
    const micBlocked = await app.request('/api/speaking/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        activityId: 'act_de-a1-u1_speaking',
        usedMicrophone: true,
        durationSeconds: 12,
      }),
    });
    expect(micBlocked.status).toBe(403);
    expect((await micBlocked.json()).error).toBe('MICROPHONE_CONSENT_REQUIRED');

    // Grant microphone consent -> now succeeds
    await app.request('/api/me/consents', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ consentType: 'MICROPHONE_RECORDING', granted: true }),
    });
    const micAllowed = await app.request('/api/speaking/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        activityId: 'act_de-a1-u1_speaking',
        usedMicrophone: true,
        durationSeconds: 12,
        selfNote: 'Rol yapma tamamlandı.',
      }),
    });
    expect(micAllowed.status).toBe(201);

    // 4. Mediation evaluation
    const medRes = await app.request('/api/mediation/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        activityId: 'act_de-a1-u1_mediation',
        responseText: 'Buluşma Perşembe 18:00 saatinde kütüphane 3. odada ve tamamen ücretsiz.',
      }),
    });
    expect(medRes.status).toBe(201);
    expect((await medRes.json()).scorePercent).toBe(100);
  });

  it('serves genuine WAV audio, Karaoke tracks, Scharade cards, searchable Dijipedi, and Favorites', async () => {
    const wavRes = await app.request('/api/media/audio/karaoke/kar_de_a1_1');
    expect(wavRes.status).toBe(200);
    expect(wavRes.headers.get('content-type')).toBe('audio/wav');
    const buf = Buffer.from(await wavRes.arrayBuffer());
    expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(buf.subarray(8, 12).toString('ascii')).toBe('WAVE');

    const karRes = await app.request('/api/karaoke');
    expect((await karRes.json()).tracks.length).toBeGreaterThanOrEqual(6);

    const chrRes = await app.request('/api/charades');
    expect((await chrRes.json()).cards.length).toBeGreaterThanOrEqual(18);

    const dijRes = await app.request('/api/dijipedi?q=artikel');
    expect((await dijRes.json()).articles.length).toBeGreaterThanOrEqual(1);

    const favOn = await app.request('/api/favorites/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        entityType: 'DIJIPEDI',
        entityId: 'dij_1',
        labelSnapshot: 'Almancada Artikel Sistemi',
      }),
    });
    expect(favOn.status).toBe(201);
    expect((await favOn.json()).isFavorite).toBe(true);
  });
});
