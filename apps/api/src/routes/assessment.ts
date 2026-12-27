import crypto from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  CEFR_LEVELS,
  cefrLevelSchema,
  isForbiddenPreA1,
  LANGUAGE_TRACK_CODES,
  languageTrackSchema,
} from '@tk/shared';
import type { DbContext } from '../db/connection.js';
import { requireAuth, type AppVariables } from '../security/auth.js';
import { config } from '../config.js';

const examSubmitSchema = z.object({
  answers: z.record(z.string(), z.string()),
});

const arenaSubmitSchema = z.object({
  languageCode: languageTrackSchema,
  levelCode: cefrLevelSchema,
  answers: z.record(z.string(), z.string()),
  durationMs: z.number().int().min(500).max(600_000),
});

const trainerStartSchema = z.object({
  languageCode: languageTrackSchema,
  levelCode: cefrLevelSchema,
  goalText: z.string().trim().max(300).optional().default(''),
});

const trainerAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(600),
});

const CEFR_DISCLAIMER =
  'Bu değerlendirme eğitim ve pratik amaçlıdır; resmî bir CEFR (Goethe, TELC, IELTS, TÖMER vb.) sertifikası yerine geçmez.';

function normalize(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

function pickNextTrainerQuestion(
  ctx: DbContext,
  userId: string,
  languageCode: string,
  levelCode: string,
  askedCount: number,
): {
  prompt: string;
  options: string[];
  expected: string;
  skillTag: string;
  sourceNote: string;
  explanation: string;
} {
  // 1. Prioritize unresolved mistakes for this user/language first!
  const mistakeRow = ctx.sqlite
    .prepare(
      `SELECT id, prompt_snapshot, expected_answer, explanation_text, skill_tag
       FROM mistakes
       WHERE user_id = ? AND language_code = ? AND resolved_at IS NULL
       ORDER BY created_at DESC LIMIT 1 OFFSET ?`,
    )
    .get(userId, languageCode, askedCount % 3) as Record<string, unknown> | undefined;

  if (mistakeRow) {
    return {
      prompt: `[Hata Tekrarı · ${mistakeRow.skill_tag}] ${String(mistakeRow.prompt_snapshot)}`,
      options: [],
      expected: String(mistakeRow.expected_answer),
      skillTag: String(mistakeRow.skill_tag),
      sourceNote: 'Önceki hata kaydınızdan seçildi',
      explanation: String(mistakeRow.explanation_text),
    };
  }

  // 2. Otherwise pull verified curriculum question for this exact language + level (0 API cost!)
  const qRows = ctx.sqlite
    .prepare(
      `SELECT q.prompt_json, q.options_json, q.correct_answer_json, q.explanation_i18n_json, q.skill_tag
       FROM questions q
       JOIN activities a ON a.id = q.activity_id
       JOIN lessons les ON les.id = a.lesson_id
       JOIN units u ON u.id = les.unit_id
       JOIN cefr_levels l ON l.id = u.level_id
       JOIN languages lang ON lang.id = l.language_id
       WHERE lang.code = ? AND l.code = ?
       ORDER BY q.id ASC`,
    )
    .all(languageCode, levelCode) as Array<Record<string, unknown>>;

  if (qRows.length > 0) {
    const picked = qRows[askedCount % qRows.length]!;
    const pObj = JSON.parse(String(picked.prompt_json));
    const expObj = JSON.parse(String(picked.explanation_i18n_json));
    return {
      prompt: String(pObj.text),
      options: picked.options_json ? JSON.parse(String(picked.options_json)) : [],
      expected: String(JSON.parse(String(picked.correct_answer_json))),
      skillTag: String(picked.skill_tag),
      sourceNote: `${languageCode} · ${levelCode} müfredatından seçildi`,
      explanation: String(expObj.tr ?? expObj.en ?? ''),
    };
  }

  return {
    prompt: 'Hedef dilde bugünkü çalışma amacınızı tek bir cümleyle yazın.',
    options: [],
    expected: '',
    skillTag: 'PRODUCTION',
    sourceNote: 'Kişisel hedef pratiği',
    explanation: 'Kısa ve net hedef cümleleri aktif üretimi destekler.',
  };
}

export function createAssessmentRoutes(ctx: DbContext) {
  const routes = new Hono<{ Variables: AppVariables }>();

  // ============================================================
  // QUIZ CENTER (FILTERED BY LANGUAGE, LEVEL A1-C2, SKILL)
  // ============================================================
  routes.get('/quizzes', (c) => {
    const lang = c.req.query('lang');
    const level = c.req.query('level');
    const skill = c.req.query('skill');

    if (level && isForbiddenPreA1(level)) {
      return c.json({ error: 'PRE_A1_FORBIDDEN' }, 400);
    }

    const clauses: string[] = ["a.status = 'PUBLISHED'", "u.status = 'PUBLISHED'"];
    const params: string[] = [];
    if (lang) {
      clauses.push('lang.code = ?');
      params.push(lang);
    }
    if (level) {
      clauses.push('l.code = ?');
      params.push(level);
    }
    if (skill) {
      clauses.push('q.skill_tag = ?');
      params.push(skill);
    }

    const rows = ctx.sqlite
      .prepare(
        `SELECT q.id, q.activity_id, q.prompt_json, q.options_json, q.skill_tag,
                lang.code AS language_code, l.code AS level_code, u.slug AS unit_slug, u.title_i18n_json AS unit_title_json
         FROM questions q
         JOIN activities a ON a.id = q.activity_id
         JOIN lessons les ON les.id = a.lesson_id
         JOIN units u ON u.id = les.unit_id
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         WHERE ${clauses.join(' AND ')}
         ORDER BY lang.code ASC, l.order_index ASC, q.id ASC
         LIMIT 60`,
      )
      .all(...params) as Array<Record<string, unknown>>;

    // Note: correct_answer is NOT exposed in listing; graded server-side via POST /api/quizzes/check
    return c.json({
      questions: rows.map((r) => ({
        id: String(r.id),
        activityId: String(r.activity_id),
        languageCode: String(r.language_code),
        levelCode: String(r.level_code),
        unitSlug: String(r.unit_slug),
        unitTitle: JSON.parse(String(r.unit_title_json)),
        skillTag: String(r.skill_tag),
        prompt: JSON.parse(String(r.prompt_json)).text,
        options: r.options_json ? JSON.parse(String(r.options_json)) : [],
      })),
    });
  });

  routes.post('/quizzes/check', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = z
      .object({ answers: z.record(z.string(), z.string()) })
      .safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const user = c.get('user');
    const now = new Date().toISOString();
    const ids = Object.keys(parsed.data.answers);
    let correctCount = 0;
    const results: Array<{
      questionId: string;
      isCorrect: boolean;
      expected: string;
      explanation: Record<string, string>;
    }> = [];

    for (const qId of ids) {
      const row = ctx.sqlite
        .prepare(
          `SELECT q.*, lang.code AS language_code, l.code AS level_code
           FROM questions q
           JOIN activities a ON a.id = q.activity_id
           JOIN lessons les ON les.id = a.lesson_id
           JOIN units u ON u.id = les.unit_id
           JOIN cefr_levels l ON l.id = u.level_id
           JOIN languages lang ON lang.id = l.language_id
           WHERE q.id = ?`,
        )
        .get(qId) as Record<string, unknown> | undefined;
      if (!row) continue;

      const expected = String(JSON.parse(String(row.correct_answer_json)));
      const submitted = parsed.data.answers[qId] ?? '';
      const isCorrect = normalize(submitted) === normalize(expected);
      if (isCorrect) correctCount += 1;
      const explanation = JSON.parse(String(row.explanation_i18n_json));

      if (user && !isCorrect) {
        const pObj = JSON.parse(String(row.prompt_json));
        ctx.sqlite
          .prepare(
            `INSERT INTO mistakes (id, user_id, language_code, level_code, skill_tag, source_type, source_id, prompt_snapshot, user_answer, expected_answer, explanation_text, created_at)
             VALUES (?, ?, ?, ?, ?, 'QUIZ', ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            `mst_${crypto.randomUUID().slice(0, 12)}`,
            user.id,
            String(row.language_code),
            String(row.level_code),
            String(row.skill_tag),
            qId,
            String(pObj.text ?? ''),
            submitted || '(Boş)',
            expected,
            String(explanation.tr ?? explanation.en ?? ''),
            now,
          );
      }

      results.push({ questionId: qId, isCorrect, expected, explanation });
    }

    return c.json({
      correctCount,
      total: results.length,
      scorePercent: results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0,
      results,
    });
  });

  // ============================================================
  // EXAM BANK — SERVER-SIDE TIMED EXAMS & SECURE ANSWER KEYS
  // ============================================================
  routes.get('/exams', (c) => {
    const lang = c.req.query('lang');
    const rows = ctx.sqlite
      .prepare(
        `SELECT e.*, lang.code AS language_code,
                (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count
         FROM exam_definitions e
         JOIN languages lang ON lang.id = e.language_id
         WHERE e.status = 'PUBLISHED' ${lang ? 'AND lang.code = ?' : ''}
         ORDER BY e.exam_type ASC, lang.code ASC`,
      )
      .all(...(lang ? [lang] : [])) as Array<Record<string, unknown>>;

    return c.json({
      disclaimer: CEFR_DISCLAIMER,
      exams: rows.map((r) => ({
        id: String(r.id),
        languageCode: String(r.language_code),
        levelCode: String(r.level_code),
        examType: String(r.exam_type),
        title: JSON.parse(String(r.title_i18n_json)),
        description: JSON.parse(String(r.description_i18n_json)),
        timeLimitSeconds: Number(r.time_limit_seconds),
        passPercent: Number(r.pass_percent),
        questionCount: Number(r.question_count),
      })),
    });
  });

  routes.post('/exams/:examId/start', requireAuth, (c) => {
    const user = c.get('user')!;
    const examId = c.req.param('examId');
    const exam = ctx.sqlite
      .prepare("SELECT * FROM exam_definitions WHERE id = ? AND status = 'PUBLISHED'")
      .get(examId) as Record<string, unknown> | undefined;

    if (!exam) return c.json({ error: 'EXAM_NOT_FOUND' }, 404);

    const now = new Date();
    const expiresAt = new Date(now.getTime() + Number(exam.time_limit_seconds) * 1000);
    const attemptId = `exa_${crypto.randomUUID().slice(0, 12)}`;

    ctx.sqlite
      .prepare(
        `INSERT INTO exam_attempts (id, exam_id, user_id, started_at, expires_at, status)
         VALUES (?, ?, ?, ?, ?, 'IN_PROGRESS')`,
      )
      .run(attemptId, examId, user.id, now.toISOString(), expiresAt.toISOString());

    // STRICT SECURITY: NEVER send correct_answer or explanation_i18n_json to client before submission!
    const questions = (
      ctx.sqlite
        .prepare(
          'SELECT id, order_index, skill_tag, level_weight, prompt_text, options_json FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC',
        )
        .all(examId) as Array<Record<string, unknown>>
    ).map((q) => ({
      id: String(q.id),
      orderIndex: Number(q.order_index),
      skillTag: String(q.skill_tag),
      levelWeight: String(q.level_weight),
      promptText: String(q.prompt_text),
      options: JSON.parse(String(q.options_json)) as string[],
    }));

    return c.json(
      {
        attemptId,
        examId,
        title: JSON.parse(String(exam.title_i18n_json)),
        startedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        timeLimitSeconds: Number(exam.time_limit_seconds),
        disclaimer: CEFR_DISCLAIMER,
        questions,
      },
      201,
    );
  });

  routes.post('/exams/attempts/:attemptId/submit', requireAuth, async (c) => {
    const user = c.get('user')!;
    const attemptId = c.req.param('attemptId');
    const body = await c.req.json().catch(() => null);
    const parsed = examSubmitSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const attempt = ctx.sqlite
      .prepare(
        `SELECT a.*, e.exam_type, e.pass_percent, lang.code AS language_code, e.level_code
         FROM exam_attempts a
         JOIN exam_definitions e ON e.id = a.exam_id
         JOIN languages lang ON lang.id = e.language_id
         WHERE a.id = ? AND a.user_id = ?`,
      )
      .get(attemptId, user.id) as Record<string, unknown> | undefined;

    if (!attempt) return c.json({ error: 'ATTEMPT_NOT_FOUND' }, 404);
    if (attempt.status !== 'IN_PROGRESS') {
      return c.json({ error: 'ALREADY_SUBMITTED', message: 'Bu sınav denemesi zaten teslim edildi.' }, 409);
    }

    const now = new Date();
    const expired = now.getTime() > new Date(String(attempt.expires_at)).getTime() + 15_000; // 15s network grace
    const qRows = ctx.sqlite
      .prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC')
      .all(String(attempt.exam_id)) as Array<Record<string, unknown>>;

    let correctCount = 0;
    const skillStats: Record<string, { correct: number; total: number }> = {};
    const levelPassed: string[] = [];

    const review = qRows.map((q) => {
      const qId = String(q.id);
      const skill = String(q.skill_tag);
      const weight = String(q.level_weight);
      const expected = String(q.correct_answer);
      const submitted = parsed.data.answers[qId] ?? '';
      const isCorrect = normalize(submitted) === normalize(expected);

      if (!skillStats[skill]) skillStats[skill] = { correct: 0, total: 0 };
      skillStats[skill]!.total += 1;
      if (isCorrect) {
        correctCount += 1;
        skillStats[skill]!.correct += 1;
        levelPassed.push(weight);
      } else {
        const expObj = JSON.parse(String(q.explanation_i18n_json));
        ctx.sqlite
          .prepare(
            `INSERT INTO mistakes (id, user_id, language_code, level_code, skill_tag, source_type, source_id, prompt_snapshot, user_answer, expected_answer, explanation_text, created_at)
             VALUES (?, ?, ?, ?, ?, 'EXAM', ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            `mst_${crypto.randomUUID().slice(0, 12)}`,
            user.id,
            String(attempt.language_code),
            weight,
            skill,
            attemptId,
            String(q.prompt_text),
            submitted || '(Boş)',
            expected,
            String(expObj.tr ?? expObj.en ?? ''),
            now.toISOString(),
          );
      }

      return {
        questionId: qId,
        promptText: String(q.prompt_text),
        skillTag: skill,
        levelWeight: weight,
        submitted,
        expected,
        isCorrect,
        explanation: JSON.parse(String(q.explanation_i18n_json)),
      };
    });

    const scorePercent = qRows.length > 0 ? Math.round((correctCount / qRows.length) * 100) : 0;
    const skillBreakdown = Object.entries(skillStats).map(([skill, st]) => ({
      skill,
      correct: st.correct,
      total: st.total,
      percent: Math.round((st.correct / st.total) * 100),
    }));

    const highestLevel =
      CEFR_LEVELS.filter((lvl) => levelPassed.includes(lvl)).slice(-1)[0] ?? 'A1';
    const estimatedLevelNote =
      attempt.exam_type === 'PLACEMENT'
        ? `Tahmini önerilen çalışma seviyesi: ${highestLevel} (Eğitim amaçlıdır; resmî CEFR sertifikası değildir.)`
        : scorePercent >= Number(attempt.pass_percent)
          ? `Hedef eşik (%${attempt.pass_percent}) geçildi. (Resmî CEFR sertifikası değildir.)`
          : `Hedef eşik (%${attempt.pass_percent}) altında; hata kuyruğundaki konuları tekrar etmeniz önerilir.`;

    const finalStatus = expired ? 'EXPIRED' : 'SUBMITTED';
    ctx.sqlite
      .prepare(
        `UPDATE exam_attempts
         SET submitted_at = ?, answers_json = ?, score_percent = ?, skill_breakdown_json = ?,
             estimated_level_note = ?, status = ?
         WHERE id = ?`,
      )
      .run(
        now.toISOString(),
        JSON.stringify(parsed.data.answers),
        scorePercent,
        JSON.stringify(skillBreakdown),
        estimatedLevelNote,
        finalStatus,
        attemptId,
      );

    return c.json({
      attemptId,
      status: finalStatus,
      correctCount,
      totalQuestions: qRows.length,
      scorePercent,
      skillBreakdown,
      estimatedLevelNote,
      disclaimer: CEFR_DISCLAIMER,
      review,
    });
  });

  // ============================================================
  // ARENA — TIMED LEVEL CHALLENGES & REAL-ONLY LEADERBOARD
  // ============================================================
  routes.get('/arena/questions', (c) => {
    const lang = c.req.query('lang') ?? 'de-for-tr';
    const level = c.req.query('level') ?? 'A1';
    if (isForbiddenPreA1(level) || !cefrLevelSchema.safeParse(level).success) {
      return c.json({ error: 'INVALID_LEVEL' }, 400);
    }

    const rows = ctx.sqlite
      .prepare(
        `SELECT q.id, q.prompt_json, q.options_json, q.skill_tag
         FROM questions q
         JOIN activities a ON a.id = q.activity_id
         JOIN lessons les ON les.id = a.lesson_id
         JOIN units u ON u.id = les.unit_id
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         WHERE lang.code = ? AND l.code = ?
         ORDER BY q.id ASC LIMIT 10`,
      )
      .all(lang, level) as Array<Record<string, unknown>>;

    return c.json({
      languageCode: lang,
      levelCode: level,
      questions: rows.map((r) => ({
        id: String(r.id),
        prompt: JSON.parse(String(r.prompt_json)).text,
        options: r.options_json ? JSON.parse(String(r.options_json)) : [],
        skillTag: String(r.skill_tag),
      })),
    });
  });

  routes.post('/arena/submit', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = arenaSubmitSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const ids = Object.keys(parsed.data.answers);
    let correctCount = 0;
    for (const qId of ids) {
      const row = ctx.sqlite
        .prepare('SELECT correct_answer_json FROM questions WHERE id = ?')
        .get(qId) as { correct_answer_json: string } | undefined;
      if (!row) continue;
      const expected = String(JSON.parse(row.correct_answer_json));
      if (normalize(parsed.data.answers[qId] ?? '') === normalize(expected)) {
        correctCount += 1;
      }
    }

    const total = Math.max(1, ids.length);
    const speedBonus = Math.max(0, Math.round((60_000 - Math.min(60_000, parsed.data.durationMs)) / 1000));
    const score = correctCount * 100 + (correctCount > 0 ? speedBonus : 0);
    const id = `arn_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO arena_sessions (id, user_id, language_code, level_code, score, correct_count, total_questions, duration_ms, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        user.id,
        parsed.data.languageCode,
        parsed.data.levelCode,
        score,
        correctCount,
        total,
        parsed.data.durationMs,
        now,
      );

    return c.json(
      {
        id,
        score,
        correctCount,
        totalQuestions: total,
        accuracyPercent: Math.round((correctCount / total) * 100),
        durationMs: parsed.data.durationMs,
      },
      201,
    );
  });

  routes.get('/arena/leaderboard', (c) => {
    const lang = c.req.query('lang');
    const level = c.req.query('level');
    const clauses: string[] = [];
    const params: string[] = [];
    if (lang) {
      clauses.push('a.language_code = ?');
      params.push(lang);
    }
    if (level) {
      clauses.push('a.level_code = ?');
      params.push(level);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

    // Real user attempts only — zero fabricated players! Minors are anonymized for child privacy.
    const rows = ctx.sqlite
      .prepare(
        `SELECT a.id, a.language_code, a.level_code, a.score, a.correct_count, a.total_questions, a.duration_ms, a.created_at,
                u.display_name, u.is_minor
         FROM arena_sessions a
         JOIN users u ON u.id = a.user_id
         ${where}
         ORDER BY a.score DESC, a.duration_ms ASC
         LIMIT 20`,
      )
      .all(...params) as Array<Record<string, unknown>>;

    return c.json({
      entries: rows.map((r, i) => ({
        rank: i + 1,
        id: String(r.id),
        playerLabel: r.is_minor ? `Öğrenci #${String(r.id).slice(-4)}` : String(r.display_name),
        languageCode: String(r.language_code),
        levelCode: String(r.level_code),
        score: Number(r.score),
        correctCount: Number(r.correct_count),
        totalQuestions: Number(r.total_questions),
        durationMs: Number(r.duration_ms),
        createdAt: String(r.created_at),
      })),
    });
  });

  // ============================================================
  // STUDENT DASHBOARD (18-PATH PROGRESS, HISTORY, MISTAKES, FAVORITES, EXAMS, RECOMMENDATIONS)
  // ============================================================
  routes.get('/student/dashboard', requireAuth, (c) => {
    const user = c.get('user')!;

    // 18-path progress summary
    const progressRows = ctx.sqlite
      .prepare(
        `SELECT lang.code AS language_code, up.level_code, COUNT(*) AS completed_count, AVG(up.best_score) AS avg_score
         FROM user_progress up
         JOIN languages lang ON lang.id = up.language_id
         WHERE up.user_id = ?
         GROUP BY lang.code, up.level_code`,
      )
      .all(user.id) as Array<Record<string, unknown>>;

    const progMap = new Map<string, { completedCount: number; avgScore: number }>();
    for (const r of progressRows) {
      progMap.set(`${r.language_code}:${r.level_code}`, {
        completedCount: Number(r.completed_count),
        avgScore: Math.round(Number(r.avg_score)),
      });
    }

    const matrix = [];
    for (const langCode of LANGUAGE_TRACK_CODES) {
      for (const levelCode of CEFR_LEVELS) {
        const hit = progMap.get(`${langCode}:${levelCode}`);
        matrix.push({
          languageCode: langCode,
          levelCode,
          completedActivities: hit?.completedCount ?? 0,
          totalCoreActivities: 7,
          averageScore: hit?.avgScore ?? 0,
        });
      }
    }

    const mistakes = (
      ctx.sqlite
        .prepare(
          `SELECT * FROM mistakes WHERE user_id = ? AND resolved_at IS NULL ORDER BY created_at DESC LIMIT 30`,
        )
        .all(user.id) as Array<Record<string, unknown>>
    ).map((m) => ({
      id: String(m.id),
      languageCode: String(m.language_code),
      levelCode: String(m.level_code),
      skillTag: String(m.skill_tag),
      promptSnapshot: String(m.prompt_snapshot),
      userAnswer: String(m.user_answer),
      expectedAnswer: String(m.expected_answer),
      explanationText: String(m.explanation_text),
      createdAt: String(m.created_at),
    }));

    const favorites = (
      ctx.sqlite
        .prepare('SELECT id, entity_type, entity_id, label_snapshot, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
        .all(user.id) as Array<Record<string, unknown>>
    ).map((f) => ({
      id: String(f.id),
      entityType: String(f.entity_type),
      entityId: String(f.entity_id),
      labelSnapshot: String(f.label_snapshot),
      createdAt: String(f.created_at),
    }));

    const recentExams = (
      ctx.sqlite
        .prepare(
          `SELECT a.id, a.score_percent, a.status, a.estimated_level_note, a.submitted_at, a.skill_breakdown_json,
                  e.title_i18n_json, lang.code AS language_code
           FROM exam_attempts a
           JOIN exam_definitions e ON e.id = a.exam_id
           JOIN languages lang ON lang.id = e.language_id
           WHERE a.user_id = ? AND a.status != 'IN_PROGRESS'
           ORDER BY a.submitted_at DESC LIMIT 10`,
        )
        .all(user.id) as Array<Record<string, unknown>>
    ).map((e) => ({
      id: String(e.id),
      title: JSON.parse(String(e.title_i18n_json)),
      languageCode: String(e.language_code),
      scorePercent: Number(e.score_percent ?? 0),
      status: String(e.status),
      estimatedLevelNote: String(e.estimated_level_note ?? ''),
      skillBreakdown: e.skill_breakdown_json ? JSON.parse(String(e.skill_breakdown_json)) : [],
      submittedAt: String(e.submitted_at),
    }));

    const recommendations = (
      ctx.sqlite
        .prepare(
          `SELECT * FROM trainer_recommendations WHERE student_id = ? AND status != 'DISMISSED' ORDER BY created_at DESC LIMIT 10`,
        )
        .all(user.id) as Array<Record<string, unknown>>
    ).map((r) => ({
      id: String(r.id),
      languageCode: String(r.language_code),
      levelCode: String(r.level_code),
      focusSkill: String(r.focus_skill),
      recommendationText: String(r.recommendation_text),
      status: String(r.status),
      teacherNote: r.teacher_note ? String(r.teacher_note) : null,
      createdAt: String(r.created_at),
    }));

    const history = (
      ctx.sqlite
        .prepare(
          `SELECT aa.id, aa.score, aa.max_score, aa.created_at, a.module_type, a.title_i18n_json
           FROM activity_attempts aa
           JOIN activities a ON a.id = aa.activity_id
           WHERE aa.user_id = ?
           ORDER BY aa.created_at DESC LIMIT 12`,
        )
        .all(user.id) as Array<Record<string, unknown>>
    ).map((h) => ({
      id: String(h.id),
      moduleType: String(h.module_type),
      title: JSON.parse(String(h.title_i18n_json)),
      score: Number(h.score),
      maxScore: Number(h.max_score),
      createdAt: String(h.created_at),
    }));

    return c.json({
      matrix,
      mistakes,
      favorites,
      recentExams,
      recommendations,
      history,
    });
  });

  routes.post('/student/mistakes/:mistakeId/resolve', requireAuth, (c) => {
    const user = c.get('user')!;
    const mistakeId = c.req.param('mistakeId');
    const res = ctx.sqlite
      .prepare('UPDATE mistakes SET resolved_at = ? WHERE id = ? AND user_id = ?')
      .run(new Date().toISOString(), mistakeId, user.id);
    if (res.changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);
    return c.json({ ok: true });
  });

  // ============================================================
  // PERSÖNLICHER TRAINER (SINGLE QUESTION -> WAIT -> JUSTIFIED FEEDBACK + TEACHER CONTROL)
  // Zero external API cost by default (LOCAL_PEDAGOGICAL); optional server LLM hook.
  // ============================================================
  routes.post('/trainer/sessions', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = trainerStartSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const sessionId = `trn_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const firstQ = pickNextTrainerQuestion(
      ctx,
      user.id,
      parsed.data.languageCode,
      parsed.data.levelCode,
      0,
    );

    const engineMode = config.aiApiKey ? `EXTERNAL_${config.aiProvider}` : 'LOCAL_PEDAGOGICAL';

    ctx.sqlite
      .prepare(
        `INSERT INTO trainer_sessions (id, user_id, language_code, level_code, goal_text, awaiting_answer, current_question_json, engine_mode, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
      )
      .run(
        sessionId,
        user.id,
        parsed.data.languageCode,
        parsed.data.levelCode,
        parsed.data.goalText || null,
        JSON.stringify(firstQ),
        engineMode,
        now,
        now,
      );

    ctx.sqlite
      .prepare(
        `INSERT INTO trainer_turns (id, session_id, turn_index, question_text, skill_tag, expected_hint, created_at)
         VALUES (?, ?, 1, ?, ?, ?, ?)`,
      )
      .run(
        `ttr_${crypto.randomUUID().slice(0, 12)}`,
        sessionId,
        firstQ.prompt,
        firstQ.skillTag,
        firstQ.expected,
        now,
      );

    return c.json(
      {
        sessionId,
        engineMode,
        awaitingAnswer: true,
        disclaimer: CEFR_DISCLAIMER,
        currentQuestion: {
          turnIndex: 1,
          prompt: firstQ.prompt,
          options: firstQ.options,
          skillTag: firstQ.skillTag,
          sourceNote: firstQ.sourceNote,
        },
      },
      201,
    );
  });

  routes.post('/trainer/sessions/:sessionId/answer', requireAuth, async (c) => {
    const user = c.get('user')!;
    const sessionId = c.req.param('sessionId');
    const body = await c.req.json().catch(() => null);
    const parsed = trainerAnswerSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const session = ctx.sqlite
      .prepare('SELECT * FROM trainer_sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, user.id) as Record<string, unknown> | undefined;

    if (!session) return c.json({ error: 'SESSION_NOT_FOUND' }, 404);
    if (!session.awaiting_answer) {
      return c.json({ error: 'NOT_AWAITING_ANSWER' }, 400);
    }

    const currentQ = JSON.parse(String(session.current_question_json)) as {
      prompt: string;
      options: string[];
      expected: string;
      skillTag: string;
      sourceNote: string;
      explanation: string;
    };

    const studentAnswer = parsed.data.answer;
    const isCorrect = currentQ.expected
      ? normalize(studentAnswer) === normalize(currentQ.expected) ||
        normalize(studentAnswer).includes(normalize(currentQ.expected))
      : studentAnswer.trim().length >= 8;

    const feedbackReason = isCorrect
      ? `Doğru yaklaşım! "${studentAnswer}" yanıtınız ${currentQ.skillTag} hedefiyle örtüşüyor. Gerekçe: ${currentQ.explanation}`
      : `Yaklaştınız, ancak beklenen yapı "${currentQ.expected}" idi. Gerekçe: ${currentQ.explanation}`;

    const turnCountRow = ctx.sqlite
      .prepare('SELECT COUNT(*) AS cnt FROM trainer_turns WHERE session_id = ?')
      .get(sessionId) as { cnt: number };
    const currentTurnIdx = turnCountRow.cnt;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `UPDATE trainer_turns SET student_answer = ?, is_correct = ?, feedback_reason = ?
         WHERE session_id = ? AND turn_index = ?`,
      )
      .run(studentAnswer, isCorrect ? 1 : 0, feedbackReason, sessionId, currentTurnIdx);

    // Create a teacher-reviewable recommendation when an error pattern appears
    let createdRecommendationId: string | null = null;
    if (!isCorrect) {
      createdRecommendationId = `rec_${crypto.randomUUID().slice(0, 12)}`;
      ctx.sqlite
        .prepare(
          `INSERT INTO trainer_recommendations (id, student_id, session_id, language_code, level_code, recommendation_text, focus_skill, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING_TEACHER', ?, ?)`,
        )
        .run(
          createdRecommendationId,
          user.id,
          sessionId,
          String(session.language_code),
          String(session.level_code),
          `${String(session.level_code)} ${currentQ.skillTag} odağında ek tekrar önerilir ("${currentQ.expected}" kalıbı).`,
          currentQ.skillTag,
          now,
          now,
        );
    }

    // Queue strictly ONE next question
    const nextQ = pickNextTrainerQuestion(
      ctx,
      user.id,
      String(session.language_code),
      String(session.level_code),
      currentTurnIdx,
    );

    ctx.sqlite
      .prepare('UPDATE trainer_sessions SET current_question_json = ?, awaiting_answer = 1, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(nextQ), now, sessionId);

    ctx.sqlite
      .prepare(
        `INSERT INTO trainer_turns (id, session_id, turn_index, question_text, skill_tag, expected_hint, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        `ttr_${crypto.randomUUID().slice(0, 12)}`,
        sessionId,
        currentTurnIdx + 1,
        nextQ.prompt,
        nextQ.skillTag,
        nextQ.expected,
        now,
      );

    return c.json({
      evaluatedTurn: {
        turnIndex: currentTurnIdx,
        isCorrect,
        studentAnswer,
        expected: currentQ.expected,
        feedbackReason,
        recommendationSentToTeacher: Boolean(createdRecommendationId),
      },
      nextQuestion: {
        turnIndex: currentTurnIdx + 1,
        prompt: nextQ.prompt,
        options: nextQ.options,
        skillTag: nextQ.skillTag,
        sourceNote: nextQ.sourceNote,
      },
    });
  });

  return routes;
}
