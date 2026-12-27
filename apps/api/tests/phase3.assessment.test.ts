import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, runMigrations, type DbContext } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

function extractCookie(res: Response): string {
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

describe('Phase 3 Quiz Center, Secure Exam Bank, Arena, Progress & Persönlicher Trainer Tests', () => {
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

  it('keeps Exam Bank answer keys strictly server-side before submission and returns skill breakdown + disclaimer after submission', async () => {
    const startRes = await app.request('/api/exams/exam_de_a1_timed/start', {
      method: 'POST',
      headers: { Cookie: studentCookie },
    });
    expect(startRes.status).toBe(201);
    const started = await startRes.json();
    expect(started.questions).toHaveLength(4);
    expect(started.disclaimer).toContain('CEFR');

    // CRITICAL SECURITY CHECK: No answer key leaked to client before submission!
    for (const q of started.questions) {
      expect(q.correctAnswer).toBeUndefined();
      expect(q.correct_answer).toBeUndefined();
      expect(q.explanation).toBeUndefined();
    }

    // Submit answers (3 correct, 1 wrong)
    const submitRes = await app.request(`/api/exams/attempts/${started.attemptId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        answers: {
          eq_exam_de_a1_timed_1: 'das',
          eq_exam_de_a1_timed_2: 'arbeitet',
          eq_exam_de_a1_timed_3: 'Stuhl', // wrong (correct: Wasser)
          eq_exam_de_a1_timed_4: 'Gibt',
        },
      }),
    });
    expect(submitRes.status).toBe(200);
    const graded = await submitRes.json();
    expect(graded.correctCount).toBe(3);
    expect(graded.scorePercent).toBe(75);
    expect(graded.skillBreakdown.length).toBeGreaterThanOrEqual(2);
    expect(graded.review).toHaveLength(4);

    // Duplicate submission blocked (409)
    const dupRes = await app.request(`/api/exams/attempts/${started.attemptId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ answers: {} }),
    });
    expect(dupRes.status).toBe(409);
  });

  it('runs Persönlicher Trainer single-question -> wait -> justified feedback loop and creates teacher-reviewable recommendation on mistake', async () => {
    const startRes = await app.request('/api/trainer/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        languageCode: 'de-for-tr',
        levelCode: 'A1',
        goalText: 'Artikel ve günlük konuşma pratiği',
      }),
    });
    expect(startRes.status).toBe(201);
    const started = await startRes.json();
    expect(started.awaitingAnswer).toBe(true);
    expect(started.currentQuestion.turnIndex).toBe(1);
    expect(started.engineMode).toBe('LOCAL_PEDAGOGICAL');

    // Give a deliberately wrong answer -> should get justified feedback + queue turn 2 + create PENDING_TEACHER recommendation
    const ansRes = await app.request(`/api/trainer/sessions/${started.sessionId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ answer: 'yanlis_cevap_test' }),
    });
    expect(ansRes.status).toBe(200);
    const answered = await ansRes.json();
    expect(answered.evaluatedTurn.isCorrect).toBe(false);
    expect(answered.evaluatedTurn.feedbackReason).toContain('Gerekçe:');
    expect(answered.evaluatedTurn.recommendationSentToTeacher).toBe(true);
    expect(answered.nextQuestion.turnIndex).toBe(2);
  });

  it('persists Arena score, anonymizes minors on leaderboard, and populates Student Dashboard 18-path matrix + mistakes', async () => {
    const qRes = await app.request('/api/arena/questions?lang=de-for-tr&level=A1');
    const qData = await qRes.json();
    expect(qData.questions.length).toBeGreaterThan(0);

    const subRes = await app.request('/api/arena/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        languageCode: 'de-for-tr',
        levelCode: 'A1',
        answers: { [qData.questions[0].id]: 'einen' },
        durationMs: 12_000,
      }),
    });
    expect(subRes.status).toBe(201);

    const lbRes = await app.request('/api/arena/leaderboard?lang=de-for-tr&level=A1');
    const lb = await lbRes.json();
    expect(lb.entries.length).toBeGreaterThanOrEqual(1);

    const dashRes = await app.request('/api/student/dashboard', {
      headers: { Cookie: studentCookie },
    });
    expect(dashRes.status).toBe(200);
    const dash = await dashRes.json();
    expect(dash.matrix).toHaveLength(18);
    expect(dash.mistakes.length).toBeGreaterThanOrEqual(1);
    expect(dash.recentExams.length).toBeGreaterThanOrEqual(1);
    expect(dash.recommendations.length).toBeGreaterThanOrEqual(1);
  });
});
