import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Hono } from 'hono';
import { z } from 'zod';
import { cefrLevelSchema, languageTrackSchema, userRoleSchema } from '@tk/shared';
import type { DbContext } from '../db/connection.js';
import { requireAuth, requireRole, type AppVariables } from '../security/auth.js';

const createClassSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400).optional().default(''),
  languageCode: languageTrackSchema,
  levelCode: cefrLevelSchema,
});

const createAssignmentSchema = z.object({
  title: z.string().trim().min(3).max(160),
  instructions: z.string().trim().min(5).max(2000),
  skillTag: z.enum(['VOCABULARY', 'GRAMMAR', 'LISTENING', 'READING', 'WRITING', 'SPEAKING', 'MEDIATION']),
  dueAt: z.string().optional().default(''),
});

const submitAssignmentSchema = z.object({
  submissionText: z.string().trim().min(5).max(4000),
});

const reviewSubmissionSchema = z.object({
  teacherFeedback: z.string().trim().min(3).max(2000),
  skillScore: z.number().int().min(0).max(100),
  status: z.enum(['REVIEWED', 'NEEDS_REVISION']).optional().default('REVIEWED'),
});

const createUnitDraftSchema = z.object({
  languageCode: languageTrackSchema,
  levelCode: cefrLevelSchema,
  titleTr: z.string().trim().min(3).max(160),
  titleEn: z.string().trim().min(3).max(160).optional(),
  titleDe: z.string().trim().min(3).max(160).optional(),
  themeTr: z.string().trim().min(3).max(300),
  submitForReview: z.boolean().optional().default(true),
});

const createQuestionSchema = z.object({
  activityId: z.string().min(1),
  promptText: z.string().trim().min(4).max(400),
  options: z.array(z.string().trim().min(1)).min(2).max(5),
  correctAnswer: z.string().trim().min(1),
  explanationTr: z.string().trim().min(3).max(400),
  skillTag: z.string().trim().min(2).max(40),
});

const createExamSchema = z.object({
  languageCode: languageTrackSchema,
  levelCode: cefrLevelSchema,
  examType: z.enum(['PLACEMENT', 'LEVEL_TIMED', 'SKILL_CHECK']),
  titleTr: z.string().trim().min(3).max(160),
  descriptionTr: z.string().trim().min(5).max(500),
  timeLimitSeconds: z.number().int().min(60).max(7200),
  questions: z
    .array(
      z.object({
        skillTag: z.string().min(2),
        promptText: z.string().min(4),
        options: z.array(z.string().min(1)).min(2),
        correctAnswer: z.string().min(1),
        explanationTr: z.string().min(3),
      }),
    )
    .min(1),
});

const createDijipediSchema = z.object({
  languageCode: z.enum(['en-for-tr', 'de-for-tr', 'tr-for-foreigners', 'all']),
  levelCode: cefrLevelSchema,
  topic: z.string().trim().min(2).max(80),
  titleTr: z.string().trim().min(4).max(160),
  summaryTr: z.string().trim().min(10).max(400),
  bodyTr: z.string().trim().min(20).max(5000),
});

const reviewTrainerRecSchema = z.object({
  status: z.enum(['APPROVED', 'EDITED', 'DISMISSED']),
  recommendationText: z.string().trim().min(5).max(500).optional(),
  teacherNote: z.string().trim().max(500).optional().default(''),
});

const updateOfferingSchema = z.object({
  activeLevels: z.array(cefrLevelSchema).min(1),
  onlineEnabled: z.boolean().optional(),
  inPersonAntalyaEnabled: z.boolean().optional(),
  smallGroupEnabled: z.boolean().optional(),
});

const adminUserUpdateSchema = z.object({
  role: userRoleSchema.optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
});

const contentDecisionSchema = z.object({
  entityType: z.enum(['UNIT', 'EXAM', 'DIJIPEDI']),
  entityId: z.string().min(1),
  decision: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(500).optional().default(''),
});

function makeInviteCode(): string {
  return `TK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function createStudioAdminRoutes(ctx: DbContext) {
  const routes = new Hono<{ Variables: AppVariables }>();

  // ============================================================
  // STUDENT: JOIN CLASS BY INVITE CODE, VIEW MY CLASSES & SUBMIT ASSIGNMENTS
  // ============================================================
  routes.post('/classes/join', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = z.object({ inviteCode: z.string().trim().min(4).max(24) }).safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const cls = ctx.sqlite
      .prepare('SELECT id, title, language_code, level_code FROM classes WHERE UPPER(invite_code) = UPPER(?) AND is_active = 1')
      .get(parsed.data.inviteCode) as Record<string, unknown> | undefined;

    if (!cls) {
      return c.json({ error: 'INVALID_INVITE_CODE', message: 'Geçersiz veya aktif olmayan davet kodu.' }, 404);
    }

    ctx.sqlite
      .prepare('INSERT OR IGNORE INTO class_memberships (id, class_id, student_id, joined_at) VALUES (?, ?, ?, ?)')
      .run(`cm_${crypto.randomUUID().slice(0, 12)}`, String(cls.id), user.id, new Date().toISOString());

    return c.json({ ok: true, class: cls }, 201);
  });

  routes.get('/student/classes-and-assignments', requireAuth, (c) => {
    const user = c.get('user')!;
    const classes = ctx.sqlite
      .prepare(
        `SELECT cl.id, cl.title, cl.description, cl.language_code, cl.level_code, cl.invite_code,
                u.display_name AS teacher_name, cm.joined_at
         FROM class_memberships cm
         JOIN classes cl ON cl.id = cm.class_id
         JOIN users u ON u.id = cl.teacher_id
         WHERE cm.student_id = ?
         ORDER BY cm.joined_at DESC`,
      )
      .all(user.id) as Array<Record<string, unknown>>;

    const assignments = ctx.sqlite
      .prepare(
        `SELECT a.id, a.class_id, cl.title AS class_title, a.title, a.instructions, a.skill_tag, a.due_at, a.created_at,
                s.id AS submission_id, s.submission_text, s.status AS submission_status,
                s.teacher_feedback, s.skill_score, s.submitted_at
         FROM assignments a
         JOIN classes cl ON cl.id = a.class_id
         JOIN class_memberships cm ON cm.class_id = cl.id AND cm.student_id = ?
         LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
         ORDER BY a.created_at DESC`,
      )
      .all(user.id, user.id) as Array<Record<string, unknown>>;

    return c.json({ classes, assignments });
  });

  routes.post('/assignments/:assignmentId/submit', requireAuth, async (c) => {
    const user = c.get('user')!;
    const assignmentId = c.req.param('assignmentId');
    const body = await c.req.json().catch(() => null);
    const parsed = submitAssignmentSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    // Ensure student belongs to the class of this assignment
    const membership = ctx.sqlite
      .prepare(
        `SELECT a.id FROM assignments a
         JOIN class_memberships cm ON cm.class_id = a.class_id
         WHERE a.id = ? AND cm.student_id = ?`,
      )
      .get(assignmentId, user.id);

    if (!membership) {
      return c.json({ error: 'FORBIDDEN', message: 'Bu ödevin sınıfına kayıtlı değilsiniz.' }, 403);
    }

    const now = new Date().toISOString();
    const id = `sub_${crypto.randomUUID().slice(0, 12)}`;
    ctx.sqlite
      .prepare(
        `INSERT INTO assignment_submissions (id, assignment_id, student_id, submission_text, status, submitted_at)
         VALUES (?, ?, ?, ?, 'SUBMITTED', ?)
         ON CONFLICT(assignment_id, student_id)
         DO UPDATE SET submission_text = excluded.submission_text, status = 'SUBMITTED', submitted_at = excluded.submitted_at`,
      )
      .run(id, assignmentId, user.id, parsed.data.submissionText, now);

    return c.json({ ok: true, assignmentId, submittedAt: now }, 201);
  });

  // ============================================================
  // TEACHER STUDIO (TEACHER OR ADMIN)
  // ============================================================
  routes.get('/studio/overview', requireRole('TEACHER', 'ADMIN'), (c) => {
    const user = c.get('user')!;
    const classClause = user.role === 'ADMIN' ? '' : 'WHERE cl.teacher_id = ?';
    const classParams = user.role === 'ADMIN' ? [] : [user.id];

    const classes = ctx.sqlite
      .prepare(
        `SELECT cl.*,
                (SELECT COUNT(*) FROM class_memberships cm WHERE cm.class_id = cl.id) AS student_count,
                (SELECT COUNT(*) FROM assignments a WHERE a.class_id = cl.id) AS assignment_count
         FROM classes cl ${classClause} ORDER BY cl.created_at DESC`,
      )
      .all(...classParams) as Array<Record<string, unknown>>;

    const submissions = ctx.sqlite
      .prepare(
        `SELECT s.id, s.assignment_id, a.title AS assignment_title, cl.title AS class_title,
                u.display_name AS student_name, s.submission_text, s.status, s.teacher_feedback, s.skill_score, s.submitted_at
         FROM assignment_submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN classes cl ON cl.id = a.class_id
         JOIN users u ON u.id = s.student_id
         ${user.role === 'ADMIN' ? '' : 'WHERE cl.teacher_id = ?'}
         ORDER BY s.submitted_at DESC LIMIT 50`,
      )
      .all(...classParams) as Array<Record<string, unknown>>;

    const recommendations = ctx.sqlite
      .prepare(
        `SELECT tr.*, u.display_name AS student_name
         FROM trainer_recommendations tr
         JOIN users u ON u.id = tr.student_id
         ORDER BY CASE tr.status WHEN 'PENDING_TEACHER' THEN 0 ELSE 1 END, tr.created_at DESC LIMIT 30`,
      )
      .all() as Array<Record<string, unknown>>;

    const studentAnalytics = ctx.sqlite
      .prepare(
        `SELECT u.id, u.display_name, u.active_language_code, u.active_level_code,
                (SELECT COUNT(*) FROM user_progress up WHERE up.user_id = u.id) AS completed_activities,
                (SELECT COUNT(*) FROM mistakes m WHERE m.user_id = u.id AND m.resolved_at IS NULL) AS open_mistakes,
                (SELECT ROUND(AVG(ea.score_percent)) FROM exam_attempts ea WHERE ea.user_id = u.id AND ea.status != 'IN_PROGRESS') AS avg_exam_score
         FROM users u WHERE u.role = 'STUDENT' ORDER BY completed_activities DESC LIMIT 30`,
      )
      .all() as Array<Record<string, unknown>>;

    const offerings = (
      ctx.sqlite.prepare('SELECT * FROM tutoring_offerings ORDER BY language_code ASC').all() as Array<Record<string, unknown>>
    ).map((o) => ({
      languageCode: o.language_code,
      activeLevels: JSON.parse(String(o.active_levels_json)) as string[],
      onlineEnabled: Boolean(o.online_enabled),
      inPersonAntalyaEnabled: Boolean(o.in_person_antalya_enabled),
      smallGroupEnabled: Boolean(o.small_group_enabled),
    }));

    return c.json({
      classes,
      submissions,
      recommendations,
      studentAnalytics,
      offerings,
    });
  });

  routes.post('/classes', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const id = `cls_${crypto.randomUUID().slice(0, 12)}`;
    const inviteCode = makeInviteCode();
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO classes (id, teacher_id, title, description, language_code, level_code, invite_code, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      )
      .run(
        id,
        user.id,
        parsed.data.title,
        parsed.data.description || null,
        parsed.data.languageCode,
        parsed.data.levelCode,
        inviteCode,
        now,
      );

    return c.json({ id, inviteCode, ...parsed.data }, 201);
  });

  routes.post('/classes/:classId/regenerate-code', requireRole('TEACHER', 'ADMIN'), (c) => {
    const user = c.get('user')!;
    const classId = c.req.param('classId');
    const newCode = makeInviteCode();
    const res =
      user.role === 'ADMIN'
        ? ctx.sqlite.prepare('UPDATE classes SET invite_code = ? WHERE id = ?').run(newCode, classId)
        : ctx.sqlite
            .prepare('UPDATE classes SET invite_code = ? WHERE id = ? AND teacher_id = ?')
            .run(newCode, classId, user.id);
    if (res.changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);
    return c.json({ ok: true, inviteCode: newCode });
  });

  routes.post('/classes/:classId/assignments', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const user = c.get('user')!;
    const classId = c.req.param('classId');
    const body = await c.req.json().catch(() => null);
    const parsed = createAssignmentSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const cls = ctx.sqlite
      .prepare('SELECT id, teacher_id FROM classes WHERE id = ?')
      .get(classId) as { id: string; teacher_id: string } | undefined;
    if (!cls || (user.role !== 'ADMIN' && cls.teacher_id !== user.id)) {
      return c.json({ error: 'FORBIDDEN' }, 403);
    }

    const id = `asg_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    ctx.sqlite
      .prepare(
        `INSERT INTO assignments (id, class_id, teacher_id, title, instructions, skill_tag, due_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        classId,
        user.id,
        parsed.data.title,
        parsed.data.instructions,
        parsed.data.skillTag,
        parsed.data.dueAt || null,
        now,
      );

    return c.json({ id, classId, ...parsed.data }, 201);
  });

  routes.patch('/assignments/submissions/:submissionId/review', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const submissionId = c.req.param('submissionId');
    const body = await c.req.json().catch(() => null);
    const parsed = reviewSubmissionSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const now = new Date().toISOString();
    const res = ctx.sqlite
      .prepare(
        `UPDATE assignment_submissions SET teacher_feedback = ?, skill_score = ?, status = ?, reviewed_at = ?
         WHERE id = ?`,
      )
      .run(parsed.data.teacherFeedback, parsed.data.skillScore, parsed.data.status, now, submissionId);

    if (res.changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);
    return c.json({ ok: true, reviewedAt: now });
  });

  // Author original unit draft (goes to PENDING_REVIEW for Admin approval unless Admin publishes)
  routes.post('/studio/units', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = createUnitDraftSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const levelRow = ctx.sqlite
      .prepare(
        `SELECT l.id FROM cefr_levels l
         JOIN languages lang ON lang.id = l.language_id
         WHERE lang.code = ? AND l.code = ?`,
      )
      .get(parsed.data.languageCode, parsed.data.levelCode) as { id: string } | undefined;
    if (!levelRow) return c.json({ error: 'LEVEL_NOT_FOUND' }, 404);

    const countRow = ctx.sqlite
      .prepare('SELECT COUNT(*) AS cnt FROM units WHERE level_id = ?')
      .get(levelRow.id) as { cnt: number };
    const orderIndex = countRow.cnt + 1;
    const slug = `${parsed.data.languageCode.slice(0, 2)}-${parsed.data.levelCode.toLowerCase()}-u${orderIndex}-${crypto.randomBytes(2).toString('hex')}`;
    const id = `unit_${slug}`;
    const status = user.role === 'ADMIN' ? 'PUBLISHED' : parsed.data.submitForReview ? 'PENDING_REVIEW' : 'DRAFT';
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO units (id, level_id, slug, order_index, title_i18n_json, theme_i18n_json, can_do_focus_i18n_json, status, author_id, approved_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        levelRow.id,
        slug,
        orderIndex,
        JSON.stringify({
          tr: parsed.data.titleTr,
          en: parsed.data.titleEn ?? parsed.data.titleTr,
          de: parsed.data.titleDe ?? parsed.data.titleTr,
        }),
        JSON.stringify({ tr: parsed.data.themeTr, en: parsed.data.themeTr, de: parsed.data.themeTr }),
        JSON.stringify({ tr: parsed.data.themeTr, en: parsed.data.themeTr, de: parsed.data.themeTr }),
        status,
        user.id,
        user.role === 'ADMIN' ? user.id : null,
        now,
        now,
      );

    return c.json({ id, slug, status }, 201);
  });

  routes.post('/studio/questions', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = createQuestionSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const act = ctx.sqlite.prepare('SELECT id FROM activities WHERE id = ?').get(parsed.data.activityId);
    if (!act) return c.json({ error: 'ACTIVITY_NOT_FOUND' }, 404);

    const cnt = (
      ctx.sqlite.prepare('SELECT COUNT(*) AS c FROM questions WHERE activity_id = ?').get(parsed.data.activityId) as {
        c: number;
      }
    ).c;
    const id = `q_custom_${crypto.randomUUID().slice(0, 10)}`;
    ctx.sqlite
      .prepare(
        `INSERT INTO questions (id, activity_id, order_index, question_type, prompt_json, options_json, correct_answer_json, explanation_i18n_json, skill_tag)
         VALUES (?, ?, ?, 'MCQ', ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        parsed.data.activityId,
        cnt + 1,
        JSON.stringify({ text: parsed.data.promptText }),
        JSON.stringify(parsed.data.options),
        JSON.stringify(parsed.data.correctAnswer),
        JSON.stringify({ tr: parsed.data.explanationTr, en: parsed.data.explanationTr, de: parsed.data.explanationTr }),
        parsed.data.skillTag,
      );

    return c.json({ id }, 201);
  });

  routes.post('/studio/exams', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = createExamSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const examId = `exam_custom_${crypto.randomUUID().slice(0, 10)}`;
    const status = user.role === 'ADMIN' ? 'PUBLISHED' : 'PENDING_REVIEW';
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO exam_definitions (id, language_id, level_code, exam_type, title_i18n_json, description_i18n_json, time_limit_seconds, pass_percent, status, author_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 65, ?, ?, ?)`,
      )
      .run(
        examId,
        `lang_${parsed.data.languageCode}`,
        parsed.data.levelCode,
        parsed.data.examType,
        JSON.stringify({ tr: parsed.data.titleTr, en: parsed.data.titleTr, de: parsed.data.titleTr }),
        JSON.stringify({ tr: parsed.data.descriptionTr, en: parsed.data.descriptionTr, de: parsed.data.descriptionTr }),
        parsed.data.timeLimitSeconds,
        status,
        user.id,
        now,
      );

    const insQ = ctx.sqlite.prepare(
      `INSERT INTO exam_questions (id, exam_id, order_index, skill_tag, level_weight, prompt_text, options_json, correct_answer, explanation_i18n_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    parsed.data.questions.forEach((q, idx) => {
      insQ.run(
        `eq_${examId}_${idx + 1}`,
        examId,
        idx + 1,
        q.skillTag,
        parsed.data.levelCode,
        q.promptText,
        JSON.stringify(q.options),
        q.correctAnswer,
        JSON.stringify({ tr: q.explanationTr, en: q.explanationTr, de: q.explanationTr }),
      );
    });

    return c.json({ id: examId, status }, 201);
  });

  routes.post('/studio/dijipedi', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = createDijipediSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const id = `dij_${crypto.randomUUID().slice(0, 10)}`;
    const slug = `${parsed.data.titleTr.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${crypto.randomBytes(2).toString('hex')}`;
    const status = user.role === 'ADMIN' ? 'PUBLISHED' : 'PENDING_REVIEW';
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO dijipedi_articles (id, slug, language_code, level_code, topic, title_i18n_json, summary_i18n_json, body_i18n_json, status, author_id, approved_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        slug,
        parsed.data.languageCode,
        parsed.data.levelCode,
        parsed.data.topic,
        JSON.stringify({ tr: parsed.data.titleTr, en: parsed.data.titleTr, de: parsed.data.titleTr }),
        JSON.stringify({ tr: parsed.data.summaryTr, en: parsed.data.summaryTr, de: parsed.data.summaryTr }),
        JSON.stringify({ tr: parsed.data.bodyTr, en: parsed.data.bodyTr, de: parsed.data.bodyTr }),
        status,
        user.id,
        user.role === 'ADMIN' ? user.id : null,
        now,
        now,
      );

    return c.json({ id, slug, status }, 201);
  });

  // Teacher oversight over AI Trainer recommendations
  routes.patch('/studio/trainer-recommendations/:recId', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const user = c.get('user')!;
    const recId = c.req.param('recId');
    const body = await c.req.json().catch(() => null);
    const parsed = reviewTrainerRecSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const now = new Date().toISOString();
    const res = ctx.sqlite
      .prepare(
        `UPDATE trainer_recommendations
         SET status = ?,
             recommendation_text = COALESCE(?, recommendation_text),
             teacher_note = ?,
             reviewed_by = ?,
             updated_at = ?
         WHERE id = ?`,
      )
      .run(
        parsed.data.status,
        parsed.data.recommendationText ?? null,
        parsed.data.teacherNote,
        user.id,
        now,
        recId,
      );

    if (res.changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);
    return c.json({ ok: true, status: parsed.data.status });
  });

  // Teacher configures real live 1-to-1 / small group active levels separately from mandatory A1-C2 digital scope
  routes.patch('/studio/tutoring-offerings/:languageCode', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const user = c.get('user')!;
    const languageCode = c.req.param('languageCode');
    const body = await c.req.json().catch(() => null);
    const parsed = updateOfferingSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const now = new Date().toISOString();
    const res = ctx.sqlite
      .prepare(
        `UPDATE tutoring_offerings
         SET active_levels_json = ?,
             online_enabled = COALESCE(?, online_enabled),
             in_person_antalya_enabled = COALESCE(?, in_person_antalya_enabled),
             small_group_enabled = COALESCE(?, small_group_enabled),
             updated_by = ?,
             updated_at = ?
         WHERE language_code = ?`,
      )
      .run(
        JSON.stringify(parsed.data.activeLevels),
        parsed.data.onlineEnabled === undefined ? null : parsed.data.onlineEnabled ? 1 : 0,
        parsed.data.inPersonAntalyaEnabled === undefined ? null : parsed.data.inPersonAntalyaEnabled ? 1 : 0,
        parsed.data.smallGroupEnabled === undefined ? null : parsed.data.smallGroupEnabled ? 1 : 0,
        user.id,
        now,
        languageCode,
      );

    if (res.changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);
    return c.json({ ok: true, languageCode, activeLevels: parsed.data.activeLevels });
  });

  // ============================================================
  // ADMIN PANEL: USER/ROLE MGMT, CONTENT APPROVAL QUEUE, BUG REPORTS & APPLICATIONS
  // ============================================================
  routes.patch('/admin/users/:userId', requireRole('ADMIN'), async (c) => {
    const targetId = c.req.param('userId');
    const body = await c.req.json().catch(() => null);
    const parsed = adminUserUpdateSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const res = ctx.sqlite
      .prepare(
        `UPDATE users SET role = COALESCE(?, role), status = COALESCE(?, status), updated_at = ?
         WHERE id = ?`,
      )
      .run(parsed.data.role ?? null, parsed.data.status ?? null, new Date().toISOString(), targetId);

    if (res.changes === 0) return c.json({ error: 'USER_NOT_FOUND' }, 404);
    return c.json({ ok: true });
  });

  routes.get('/admin/review-queue', requireRole('ADMIN'), (c) => {
    const units = ctx.sqlite
      .prepare(
        `SELECT u.id, u.slug, u.title_i18n_json, u.status, u.created_at, lang.code AS language_code, l.code AS level_code, usr.display_name AS author_name
         FROM units u
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         LEFT JOIN users usr ON usr.id = u.author_id
         WHERE u.status IN ('DRAFT', 'PENDING_REVIEW')
         ORDER BY u.created_at DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    const exams = ctx.sqlite
      .prepare(
        `SELECT e.id, e.title_i18n_json, e.status, e.level_code, e.created_at, lang.code AS language_code, usr.display_name AS author_name
         FROM exam_definitions e
         JOIN languages lang ON lang.id = e.language_id
         LEFT JOIN users usr ON usr.id = e.author_id
         WHERE e.status IN ('DRAFT', 'PENDING_REVIEW')
         ORDER BY e.created_at DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    const articles = ctx.sqlite
      .prepare(
        `SELECT d.id, d.slug, d.title_i18n_json, d.status, d.level_code, d.language_code, d.created_at, usr.display_name AS author_name
         FROM dijipedi_articles d
         LEFT JOIN users usr ON usr.id = d.author_id
         WHERE d.status IN ('DRAFT', 'PENDING_REVIEW')
         ORDER BY d.created_at DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    return c.json({
      units: units.map((u) => ({ ...u, title: JSON.parse(String(u.title_i18n_json)) })),
      exams: exams.map((e) => ({ ...e, title: JSON.parse(String(e.title_i18n_json)) })),
      articles: articles.map((a) => ({ ...a, title: JSON.parse(String(a.title_i18n_json)) })),
    });
  });

  routes.post('/admin/review-queue/decision', requireRole('ADMIN'), async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = contentDecisionSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const newStatus = parsed.data.decision === 'APPROVED' ? 'PUBLISHED' : 'REJECTED';
    const now = new Date().toISOString();
    let changes: number | bigint = 0;

    if (parsed.data.entityType === 'UNIT') {
      changes = ctx.sqlite
        .prepare('UPDATE units SET status = ?, approved_by = ?, updated_at = ? WHERE id = ?')
        .run(newStatus, user.id, now, parsed.data.entityId).changes;
    } else if (parsed.data.entityType === 'EXAM') {
      changes = ctx.sqlite
        .prepare('UPDATE exam_definitions SET status = ? WHERE id = ?')
        .run(newStatus, parsed.data.entityId).changes;
    } else {
      changes = ctx.sqlite
        .prepare('UPDATE dijipedi_articles SET status = ?, approved_by = ?, updated_at = ? WHERE id = ?')
        .run(newStatus, user.id, now, parsed.data.entityId).changes;
    }

    if (changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);

    ctx.sqlite
      .prepare(
        `INSERT INTO content_review_logs (id, entity_type, entity_id, action, actor_id, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        `rev_${crypto.randomUUID().slice(0, 12)}`,
        parsed.data.entityType,
        parsed.data.entityId,
        parsed.data.decision,
        user.id,
        parsed.data.note || null,
        now,
      );

    return c.json({ ok: true, status: newStatus });
  });

  routes.get('/admin/bug-reports', requireRole('ADMIN'), (c) => {
    const rows = ctx.sqlite
      .prepare('SELECT * FROM bug_reports ORDER BY created_at DESC LIMIT 100')
      .all();
    return c.json({ bugReports: rows });
  });

  routes.patch('/admin/bug-reports/:id', requireRole('ADMIN'), async (c) => {
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => null);
    const parsed = z
      .object({
        status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
        adminNote: z.string().trim().max(500).optional().default(''),
      })
      .safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const res = ctx.sqlite
      .prepare('UPDATE bug_reports SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?')
      .run(parsed.data.status, parsed.data.adminNote, new Date().toISOString(), id);
    if (res.changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);
    return c.json({ ok: true });
  });

  routes.patch('/admin/applications/:id', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => null);
    const parsed = z
      .object({
        status: z.enum(['NEW', 'CONTACTED', 'FFC_SCHEDULED', 'ENROLLED', 'CLOSED']),
        adminNote: z.string().trim().max(500).optional().default(''),
      })
      .safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const res = ctx.sqlite
      .prepare('UPDATE tutoring_applications SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?')
      .run(parsed.data.status, parsed.data.adminNote, new Date().toISOString(), id);
    if (res.changes === 0) return c.json({ error: 'NOT_FOUND' }, 404);
    return c.json({ ok: true });
  });

  // ============================================================
  // ADMIN SQLITE BACKUP & ISOLATED RESTORE VERIFICATION (ZERO-COST PERSISTENT VOLUME OPS)
  // ============================================================
  function getBackupsDir(): string | null {
    if (!ctx.dbPath || ctx.dbPath === ':memory:') return null;
    const dir = path.join(path.dirname(path.resolve(ctx.dbPath)), 'backups');
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  const SAFE_BACKUP_NAME = /^backup-[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}-[0-9]{2}-[0-9]{2}-[0-9]{3}Z\.db$/;

  routes.get('/admin/backups', requireRole('ADMIN'), (c) => {
    const dir = getBackupsDir();
    if (!dir) {
      return c.json({ backups: [], note: 'In-memory database does not store disk backups.' });
    }
    const files = fs
      .readdirSync(dir)
      .filter((f) => SAFE_BACKUP_NAME.test(f))
      .sort()
      .reverse()
      .map((filename) => {
        const st = fs.statSync(path.join(dir, filename));
        return {
          filename,
          sizeBytes: st.size,
          createdAt: st.mtime.toISOString(),
        };
      });
    return c.json({ backups: files });
  });

  routes.post('/admin/backups/create', requireRole('ADMIN'), (c) => {
    const dir = getBackupsDir();
    if (!dir) {
      return c.json(
        { error: 'UNSUPPORTED_IN_MEMORY', message: 'Dosya tabanlı SQLite veritabanı gereklidir.' },
        400,
      );
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `backup-${stamp}.db`;
    const targetPath = path.join(dir, filename);
    const escapedPath = targetPath.replace(/'/g, "''");

    ctx.sqlite.exec(`VACUUM INTO '${escapedPath}';`);

    const buf = fs.readFileSync(targetPath);
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

    const verifyDb = new DatabaseSync(targetPath, { readOnly: true });
    let integrityCheck = 'unknown';
    try {
      const row = verifyDb.prepare('PRAGMA integrity_check').get() as { integrity_check: string };
      integrityCheck = row.integrity_check;
    } finally {
      verifyDb.close();
    }

    return c.json(
      {
        backup: {
          filename,
          sizeBytes: buf.length,
          sha256,
          integrityCheck,
          createdAt: new Date().toISOString(),
        },
      },
      201,
    );
  });

  routes.post('/admin/backups/verify-restore', requireRole('ADMIN'), async (c) => {
    const dir = getBackupsDir();
    if (!dir) {
      return c.json({ error: 'UNSUPPORTED_IN_MEMORY' }, 400);
    }

    const body = await c.req.json().catch(() => null);
    const parsed = z
      .object({
        filename: z.string().regex(SAFE_BACKUP_NAME, 'Geçersiz yedek dosya adı.'),
        checkApplicationId: z.string().trim().max(80).optional(),
      })
      .safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors }, 400);
    }

    const sourcePath = path.join(dir, parsed.data.filename);
    if (!fs.existsSync(sourcePath)) {
      return c.json({ error: 'BACKUP_NOT_FOUND' }, 404);
    }

    const drillPath = path.join(dir, `.restore-drill-${crypto.randomUUID().slice(0, 12)}.db`);
    fs.copyFileSync(sourcePath, drillPath);

    try {
      const restored = new DatabaseSync(drillPath);
      try {
        const integrity = (
          restored.prepare('PRAGMA integrity_check').get() as { integrity_check: string }
        ).integrity_check;
        const countOf = (table: string) =>
          (restored.prepare(`SELECT COUNT(*) AS cnt FROM ${table}`).get() as { cnt: number }).cnt;

        const counts = {
          cefrLevels: countOf('cefr_levels'),
          ffcBooks: countOf('ffc_books'),
          ffcSections: countOf('ffc_sections'),
          users: countOf('users'),
          tutoringApplications: countOf('tutoring_applications'),
          ffcSessions: countOf('ffc_sessions'),
        };

        let containsApplicationId: boolean | null = null;
        if (parsed.data.checkApplicationId) {
          const found = restored
            .prepare('SELECT 1 FROM tutoring_applications WHERE id = ?')
            .get(parsed.data.checkApplicationId);
          containsApplicationId = Boolean(found);
        }

        return c.json({
          ok: integrity === 'ok',
          filename: parsed.data.filename,
          integrityCheck: integrity,
          restoredBytes: fs.statSync(drillPath).size,
          counts,
          containsApplicationId,
        });
      } finally {
        restored.close();
      }
    } finally {
      fs.rmSync(drillPath, { force: true });
    }
  });

  return routes;
}
