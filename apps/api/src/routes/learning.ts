import crypto from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  calculateSm2Review,
  cefrLevelSchema,
  isForbiddenPreA1,
} from '@tk/shared';
import type { DbContext } from '../db/connection.js';
import { requireAuth, type AppVariables } from '../security/auth.js';
import { synthesizeEducationalWav } from '../media/audioGenerator.js';

const attemptBodySchema = z.object({
  answers: z.record(z.string(), z.string()),
});

const vocabReviewSchema = z.object({
  quality: z.number().int().min(0).max(5),
});

const writingSubmitSchema = z.object({
  activityId: z.string().min(1),
  contentText: z.string().trim().min(5).max(5000),
});

const speakingSubmitSchema = z.object({
  activityId: z.string().min(1),
  usedMicrophone: z.boolean(),
  durationSeconds: z.number().int().min(0).max(600).optional().default(0),
  selfNote: z.string().trim().max(1000).optional().default(''),
});

const mediationSubmitSchema = z.object({
  activityId: z.string().min(1),
  responseText: z.string().trim().min(5).max(3000),
});

const favoriteToggleSchema = z.object({
  entityType: z.enum(['VOCAB', 'DIJIPEDI', 'ACTIVITY', 'UNIT']),
  entityId: z.string().min(1),
  labelSnapshot: z.string().trim().min(1).max(200),
});

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function createLearningRoutes(ctx: DbContext) {
  const routes = new Hono<{ Variables: AppVariables }>();

  // ============================================================
  // ORIGINAL SYNTHESIZED WAV AUDIO STREAM (ZERO COPYRIGHT ISSUES)
  // ============================================================
  routes.get('/media/audio/:kind/:id', (c) => {
    const kind = c.req.param('kind');
    const id = c.req.param('id');
    if (kind !== 'karaoke' && kind !== 'listening') {
      return c.json({ error: 'INVALID_AUDIO_KIND' }, 400);
    }

    let durationSeconds = kind === 'karaoke' ? 16 : 6;
    let bpm = kind === 'karaoke' ? 96 : 84;
    if (kind === 'karaoke') {
      const row = ctx.sqlite
        .prepare('SELECT duration_seconds, bpm FROM karaoke_tracks WHERE id = ?')
        .get(id) as { duration_seconds: number; bpm: number } | undefined;
      if (row) {
        durationSeconds = row.duration_seconds;
        bpm = row.bpm;
      }
    }

    const wav = synthesizeEducationalWav({
      seed: `${kind}:${id}`,
      durationSeconds,
      bpm,
      kind,
    });

    return new Response(new Uint8Array(wav), {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': String(wav.byteLength),
        'Cache-Control': 'public, max-age=3600',
      },
    });
  });

  // ============================================================
  // FULL UNIT WORKSPACE (7 MODULES PER UNIT ACROSS ALL 18 PATHS)
  // ============================================================
  routes.get('/units/:unitSlug', (c) => {
    const slug = c.req.param('unitSlug');
    const user = c.get('user');

    const unitRow = ctx.sqlite
      .prepare(
        `SELECT u.*, l.code AS level_code, lang.id AS language_id, lang.code AS language_code,
                lang.name_i18n_json AS language_name_json
         FROM units u
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         WHERE u.slug = ? AND u.status = 'PUBLISHED'`,
      )
      .get(slug) as Record<string, unknown> | undefined;

    if (!unitRow) {
      return c.json({ error: 'UNIT_NOT_FOUND', message: 'Ünite bulunamadı.' }, 404);
    }

    const lessonRows = ctx.sqlite
      .prepare("SELECT * FROM lessons WHERE unit_id = ? AND status = 'PUBLISHED' ORDER BY order_index ASC")
      .all(String(unitRow.id)) as Array<Record<string, unknown>>;

    const vocabRows = ctx.sqlite
      .prepare('SELECT * FROM vocabulary_items WHERE unit_id = ? ORDER BY id ASC')
      .all(String(unitRow.id)) as Array<Record<string, unknown>>;

    const reviewMap = new Map<string, Record<string, unknown>>();
    const favoriteIds = new Set<string>();
    const progressMap = new Map<string, { bestScore: number; completedAt: string }>();
    const unlockedListeningIds = new Set<string>();

    if (user) {
      const revs = ctx.sqlite
        .prepare('SELECT * FROM vocabulary_reviews WHERE user_id = ?')
        .all(user.id) as Array<Record<string, unknown>>;
      for (const r of revs) reviewMap.set(String(r.vocabulary_id), r);

      const favs = ctx.sqlite
        .prepare('SELECT entity_type, entity_id FROM favorites WHERE user_id = ?')
        .all(user.id) as Array<{ entity_type: string; entity_id: string }>;
      for (const f of favs) favoriteIds.add(`${f.entity_type}:${f.entity_id}`);

      const progs = ctx.sqlite
        .prepare('SELECT activity_id, best_score, completed_at FROM user_progress WHERE user_id = ? AND unit_id = ?')
        .all(user.id, String(unitRow.id)) as Array<{ activity_id: string; best_score: number; completed_at: string }>;
      for (const p of progs) {
        progressMap.set(p.activity_id, { bestScore: p.best_score, completedAt: p.completed_at });
      }

      const unlocked = ctx.sqlite
        .prepare('SELECT DISTINCT activity_id FROM activity_attempts WHERE user_id = ? AND transcript_unlocked = 1')
        .all(user.id) as Array<{ activity_id: string }>;
      for (const u of unlocked) unlockedListeningIds.add(u.activity_id);
    }

    const lessons = lessonRows.map((les) => {
      const actRows = ctx.sqlite
        .prepare("SELECT * FROM activities WHERE lesson_id = ? AND status = 'PUBLISHED' ORDER BY order_index ASC")
        .all(String(les.id)) as Array<Record<string, unknown>>;

      const activities = actRows.map((act) => {
        const actId = String(act.id);
        const qRows = ctx.sqlite
          .prepare('SELECT id, order_index, question_type, prompt_json, options_json, skill_tag FROM questions WHERE activity_id = ? ORDER BY order_index ASC')
          .all(actId) as Array<Record<string, unknown>>;

        const isListening = act.module_type === 'LISTENING';
        const transcriptUnlocked = isListening ? unlockedListeningIds.has(actId) : false;

        return {
          id: actId,
          moduleType: String(act.module_type),
          orderIndex: Number(act.order_index),
          title: JSON.parse(String(act.title_i18n_json)),
          instructions: JSON.parse(String(act.instructions_i18n_json)),
          payload: JSON.parse(String(act.payload_json)),
          audioAssetUrl: act.audio_asset_url ? String(act.audio_asset_url) : null,
          // CRITICAL: Transcript is strictly hidden until after submission!
          transcriptLocked: isListening && !transcriptUnlocked,
          transcript: isListening && transcriptUnlocked ? String(act.transcript_locked_text ?? '') : null,
          completed: progressMap.has(actId),
          bestScore: progressMap.get(actId)?.bestScore ?? null,
          questions: qRows.map((q) => ({
            id: String(q.id),
            orderIndex: Number(q.order_index),
            questionType: String(q.question_type),
            prompt: JSON.parse(String(q.prompt_json)),
            options: q.options_json ? JSON.parse(String(q.options_json)) : [],
            skillTag: String(q.skill_tag),
          })),
        };
      });

      return {
        id: String(les.id),
        title: JSON.parse(String(les.title_i18n_json)),
        objective: JSON.parse(String(les.objective_i18n_json)),
        grammarNote: les.grammar_note_json ? JSON.parse(String(les.grammar_note_json)) : null,
        activities,
      };
    });

    const vocabulary = vocabRows.map((v) => {
      const rev = reviewMap.get(String(v.id));
      return {
        id: String(v.id),
        term: String(v.term),
        article: v.article ? String(v.article) : null,
        plural: v.plural ? String(v.plural) : null,
        phoneticIpa: v.phonetic_ipa ? String(v.phonetic_ipa) : null,
        translation: JSON.parse(String(v.translation_i18n_json)),
        exampleSentence: String(v.example_sentence),
        exampleTranslation: JSON.parse(String(v.example_translation_i18n_json)),
        topicTag: String(v.topic_tag),
        audioAssetUrl: v.audio_asset_url ? String(v.audio_asset_url) : null,
        isFavorite: favoriteIds.has(`VOCAB:${v.id}`),
        srs: rev
          ? {
              easeFactor: Number(rev.ease_factor),
              intervalDays: Number(rev.interval_days),
              repetitions: Number(rev.repetitions),
              nextReviewAt: String(rev.next_review_at),
            }
          : null,
      };
    });

    return c.json({
      unit: {
        id: String(unitRow.id),
        slug: String(unitRow.slug),
        languageCode: String(unitRow.language_code),
        languageName: JSON.parse(String(unitRow.language_name_json)),
        levelCode: String(unitRow.level_code),
        title: JSON.parse(String(unitRow.title_i18n_json)),
        theme: JSON.parse(String(unitRow.theme_i18n_json)),
        canDoFocus: JSON.parse(String(unitRow.can_do_focus_i18n_json)),
        isFavorite: favoriteIds.has(`UNIT:${unitRow.id}`),
        lessons,
        vocabulary,
      },
    });
  });

  // ============================================================
  // SUBMIT OBJECTIVE ACTIVITY (GRAMMAR / LISTENING / READING)
  // Grades server-side, logs mistakes, unlocks listening transcript!
  // ============================================================
  routes.post('/activities/:activityId/attempt', async (c) => {
    const activityId = c.req.param('activityId');
    const body = await c.req.json().catch(() => null);
    const parsed = attemptBodySchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors }, 400);
    }

    const actRow = ctx.sqlite
      .prepare(
        `SELECT a.*, u.id AS unit_id, l.code AS level_code, lang.id AS language_id, lang.code AS language_code
         FROM activities a
         JOIN lessons les ON les.id = a.lesson_id
         JOIN units u ON u.id = les.unit_id
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         WHERE a.id = ?`,
      )
      .get(activityId) as Record<string, unknown> | undefined;

    if (!actRow) {
      return c.json({ error: 'ACTIVITY_NOT_FOUND' }, 404);
    }

    const qRows = ctx.sqlite
      .prepare('SELECT * FROM questions WHERE activity_id = ? ORDER BY order_index ASC')
      .all(activityId) as Array<Record<string, unknown>>;

    if (qRows.length === 0) {
      return c.json({ error: 'NO_QUESTIONS_FOR_ACTIVITY' }, 400);
    }

    let correctCount = 0;
    const now = new Date().toISOString();
    const user = c.get('user');

    const results = qRows.map((q) => {
      const qId = String(q.id);
      const expected = String(JSON.parse(String(q.correct_answer_json)));
      const submitted = parsed.data.answers[qId] ?? '';
      const isCorrect = normalizeText(submitted) === normalizeText(expected);
      if (isCorrect) correctCount += 1;

      const explanation = JSON.parse(String(q.explanation_i18n_json));
      const promptObj = JSON.parse(String(q.prompt_json));

      if (user && !isCorrect) {
        ctx.sqlite
          .prepare(
            `INSERT INTO mistakes (
              id, user_id, language_code, level_code, skill_tag, source_type, source_id,
              prompt_snapshot, user_answer, expected_answer, explanation_text, created_at
            ) VALUES (?, ?, ?, ?, ?, 'ACTIVITY', ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            `mst_${crypto.randomUUID().slice(0, 12)}`,
            user.id,
            String(actRow.language_code),
            String(actRow.level_code),
            String(q.skill_tag),
            activityId,
            String(promptObj.text ?? ''),
            submitted || '(Boş)',
            expected,
            String(explanation.tr ?? explanation.en ?? ''),
            now,
          );
      }

      return {
        questionId: qId,
        submitted,
        expected,
        isCorrect,
        explanation,
      };
    });

    const maxScore = qRows.length;
    const scorePercent = Math.round((correctCount / maxScore) * 100);
    const isListening = actRow.module_type === 'LISTENING';

    if (user) {
      ctx.sqlite
        .prepare(
          `INSERT INTO activity_attempts (
            id, user_id, activity_id, submitted_answers_json, score, max_score, transcript_unlocked, feedback_json, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          `att_${crypto.randomUUID().slice(0, 12)}`,
          user.id,
          activityId,
          JSON.stringify(parsed.data.answers),
          correctCount,
          maxScore,
          isListening ? 1 : 0,
          JSON.stringify({ scorePercent }),
          now,
        );

      ctx.sqlite
        .prepare(
          `INSERT INTO user_progress (id, user_id, language_id, level_code, unit_id, activity_id, status, best_score, attempts_count, completed_at)
           VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', ?, 1, ?)
           ON CONFLICT(user_id, activity_id)
           DO UPDATE SET best_score = MAX(best_score, excluded.best_score), attempts_count = attempts_count + 1, completed_at = excluded.completed_at`,
        )
        .run(
          `prg_${crypto.randomUUID().slice(0, 12)}`,
          user.id,
          String(actRow.language_id),
          String(actRow.level_code),
          String(actRow.unit_id),
          activityId,
          scorePercent,
          now,
        );
    }

    return c.json({
      activityId,
      correctCount,
      maxScore,
      scorePercent,
      persisted: Boolean(user),
      transcriptUnlocked: isListening,
      transcript: isListening ? String(actRow.transcript_locked_text ?? '') : null,
      results,
    });
  });

  // ============================================================
  // VOCABULARY HUB + SM-2 SPACED REPETITION REVIEW
  // ============================================================
  routes.get('/vocabulary', (c) => {
    const langCode = c.req.query('lang');
    const levelCode = c.req.query('level');
    const topic = c.req.query('topic');
    const q = c.req.query('q')?.trim().toLowerCase() ?? '';
    const user = c.get('user');

    if (levelCode && isForbiddenPreA1(levelCode)) {
      return c.json({ error: 'PRE_A1_FORBIDDEN', message: 'Pre-A1 desteklenmemektedir.' }, 400);
    }
    if (levelCode && !cefrLevelSchema.safeParse(levelCode).success) {
      return c.json({ error: 'INVALID_LEVEL' }, 400);
    }

    const clauses: string[] = [];
    const params: string[] = [];
    if (langCode) {
      clauses.push('lang.code = ?');
      params.push(langCode);
    }
    if (levelCode) {
      clauses.push('v.level_code = ?');
      params.push(levelCode);
    }
    if (topic) {
      clauses.push('v.topic_tag = ?');
      params.push(topic);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = ctx.sqlite
      .prepare(
        `SELECT v.*, lang.code AS language_code, u.slug AS unit_slug
         FROM vocabulary_items v
         JOIN languages lang ON lang.id = v.language_id
         JOIN units u ON u.id = v.unit_id
         ${where}
         ORDER BY lang.code ASC, v.level_code ASC, v.term ASC`,
      )
      .all(...params) as Array<Record<string, unknown>>;

    const reviewMap = new Map<string, Record<string, unknown>>();
    const favSet = new Set<string>();
    if (user) {
      const revs = ctx.sqlite
        .prepare('SELECT * FROM vocabulary_reviews WHERE user_id = ?')
        .all(user.id) as Array<Record<string, unknown>>;
      for (const r of revs) reviewMap.set(String(r.vocabulary_id), r);

      const favs = ctx.sqlite
        .prepare("SELECT entity_id FROM favorites WHERE user_id = ? AND entity_type = 'VOCAB'")
        .all(user.id) as Array<{ entity_id: string }>;
      for (const f of favs) favSet.add(f.entity_id);
    }

    const nowMs = Date.now();
    const items = rows
      .map((v) => {
        const translation = JSON.parse(String(v.translation_i18n_json));
        const rev = reviewMap.get(String(v.id));
        const nextReviewAt = rev ? String(rev.next_review_at) : null;
        return {
          id: String(v.id),
          languageCode: String(v.language_code),
          levelCode: String(v.level_code),
          unitSlug: String(v.unit_slug),
          term: String(v.term),
          article: v.article ? String(v.article) : null,
          plural: v.plural ? String(v.plural) : null,
          phoneticIpa: v.phonetic_ipa ? String(v.phonetic_ipa) : null,
          translation,
          exampleSentence: String(v.example_sentence),
          exampleTranslation: JSON.parse(String(v.example_translation_i18n_json)),
          topicTag: String(v.topic_tag),
          isFavorite: favSet.has(String(v.id)),
          dueForReview: !nextReviewAt || new Date(nextReviewAt).getTime() <= nowMs,
          srs: rev
            ? {
                easeFactor: Number(rev.ease_factor),
                intervalDays: Number(rev.interval_days),
                repetitions: Number(rev.repetitions),
                nextReviewAt,
              }
            : null,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.term.toLowerCase().includes(q) ||
          String(item.translation.tr ?? '').toLowerCase().includes(q) ||
          String(item.translation.en ?? '').toLowerCase().includes(q) ||
          String(item.translation.de ?? '').toLowerCase().includes(q)
        );
      });

    return c.json({ items, total: items.length });
  });

  routes.post('/vocabulary/:vocabId/review', requireAuth, async (c) => {
    const user = c.get('user')!;
    const vocabId = c.req.param('vocabId');
    const body = await c.req.json().catch(() => null);
    const parsed = vocabReviewSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'VALIDATION_ERROR' }, 400);
    }

    const exists = ctx.sqlite
      .prepare('SELECT id FROM vocabulary_items WHERE id = ?')
      .get(vocabId);
    if (!exists) return c.json({ error: 'VOCAB_NOT_FOUND' }, 404);

    const prevRow = ctx.sqlite
      .prepare('SELECT ease_factor, interval_days, repetitions FROM vocabulary_reviews WHERE user_id = ? AND vocabulary_id = ?')
      .get(user.id, vocabId) as
      | { ease_factor: number; interval_days: number; repetitions: number }
      | undefined;

    const prevState = prevRow
      ? {
          easeFactor: prevRow.ease_factor,
          intervalDays: prevRow.interval_days,
          repetitions: prevRow.repetitions,
        }
      : { easeFactor: 2.5, intervalDays: 0, repetitions: 0 };

    const next = calculateSm2Review(prevState, parsed.data.quality);
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO vocabulary_reviews (id, user_id, vocabulary_id, ease_factor, interval_days, repetitions, last_quality, next_review_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, vocabulary_id)
         DO UPDATE SET ease_factor = excluded.ease_factor, interval_days = excluded.interval_days,
                       repetitions = excluded.repetitions, last_quality = excluded.last_quality,
                       next_review_at = excluded.next_review_at, updated_at = excluded.updated_at`,
      )
      .run(
        `vrev_${crypto.randomUUID().slice(0, 12)}`,
        user.id,
        vocabId,
        next.easeFactor,
        next.intervalDays,
        next.repetitions,
        parsed.data.quality,
        next.nextReviewAt,
        now,
      );

    return c.json({ ok: true, vocabularyId: vocabId, srs: next });
  });

  // ============================================================
  // WRITING SUBMISSION (SKILL-BASED ZERO-COST FEEDBACK + TEACHER REVIEWABLE)
  // ============================================================
  routes.post('/writing/submit', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = writingSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors }, 400);
    }

    const actRow = ctx.sqlite
      .prepare(
        `SELECT a.*, u.id AS unit_id, l.code AS level_code, lang.id AS language_id
         FROM activities a
         JOIN lessons les ON les.id = a.lesson_id
         JOIN units u ON u.id = les.unit_id
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         WHERE a.id = ? AND a.module_type = 'WRITING'`,
      )
      .get(parsed.data.activityId) as Record<string, unknown> | undefined;

    if (!actRow) return c.json({ error: 'WRITING_ACTIVITY_NOT_FOUND' }, 404);

    const payload = JSON.parse(String(actRow.payload_json)) as {
      minWords?: number;
      targetKeywords?: string[];
      rubricCriteria?: string[];
    };

    const text = parsed.data.contentText;
    const words = text.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 2);
    const lowerText = text.toLowerCase();
    const targets = payload.targetKeywords ?? [];
    const matchedKeywords = targets.filter((kw) => lowerText.includes(kw.toLowerCase()));
    const minWords = payload.minWords ?? 20;

    const taskScore = wordCount >= minWords ? 100 : Math.min(95, Math.round((wordCount / minWords) * 100));
    const keywordScore =
      targets.length > 0 ? Math.round((matchedKeywords.length / targets.length) * 100) : 100;
    const structureScore = sentences.length >= 2 ? 90 : 65;
    const overallScore = Math.round((taskScore + keywordScore + structureScore) / 3);

    const feedback = {
      wordCount,
      minWords,
      sentenceCount: sentences.length,
      matchedKeywords,
      missingKeywords: targets.filter((kw) => !matchedKeywords.includes(kw)),
      skills: {
        taskCompletion: taskScore,
        targetStructures: keywordScore,
        sentenceStructure: structureScore,
      },
      overallScore,
      suggestions: [
        wordCount < minWords
          ? `Hedef uzunluk en az ${minWords} kelimedir (mevcut: ${wordCount}). Bir-iki destekleyici ayrıntı ekleyebilirsiniz.`
          : `Kelime hedefini (${wordCount}/${minWords}) başarıyla karşıladınız.`,
        matchedKeywords.length < targets.length
          ? `Hedef yapılardan şu ifadeleri de denemeniz önerilir: ${targets.filter((kw) => !matchedKeywords.includes(kw)).join(', ')}.`
          : 'Hedef dil yapılarını metin içinde başarıyla kullandınız.',
        'Bu otomatik geri bildirim eğitim amaçlıdır; öğretmenin ayrıntılı incelemesine açıktır ve resmî CEFR sertifikası değildir.',
      ],
    };

    const id = `wrt_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO writing_submissions (id, user_id, activity_id, content_text, word_count, auto_feedback_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, user.id, parsed.data.activityId, text, wordCount, JSON.stringify(feedback), now, now);

    ctx.sqlite
      .prepare(
        `INSERT INTO user_progress (id, user_id, language_id, level_code, unit_id, activity_id, status, best_score, attempts_count, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', ?, 1, ?)
         ON CONFLICT(user_id, activity_id)
         DO UPDATE SET best_score = MAX(best_score, excluded.best_score), attempts_count = attempts_count + 1, completed_at = excluded.completed_at`,
      )
      .run(
        `prg_${crypto.randomUUID().slice(0, 12)}`,
        user.id,
        String(actRow.language_id),
        String(actRow.level_code),
        String(actRow.unit_id),
        parsed.data.activityId,
        overallScore,
        now,
      );

    return c.json({ id, feedback }, 201);
  });

  // ============================================================
  // SPEAKING SUBMISSION (ENFORCES EXPLICIT MICROPHONE_RECORDING CONSENT)
  // ============================================================
  routes.post('/speaking/submit', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = speakingSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'VALIDATION_ERROR' }, 400);
    }

    const actRow = ctx.sqlite
      .prepare(
        `SELECT a.*, u.id AS unit_id, l.code AS level_code, lang.id AS language_id
         FROM activities a
         JOIN lessons les ON les.id = a.lesson_id
         JOIN units u ON u.id = les.unit_id
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         WHERE a.id = ? AND a.module_type = 'SPEAKING'`,
      )
      .get(parsed.data.activityId) as Record<string, unknown> | undefined;
    if (!actRow) return c.json({ error: 'SPEAKING_ACTIVITY_NOT_FOUND' }, 404);

    const micConsentRow = ctx.sqlite
      .prepare("SELECT granted FROM user_consents WHERE user_id = ? AND consent_type = 'MICROPHONE_RECORDING'")
      .get(user.id) as { granted: number } | undefined;
    const hasMicConsent = Boolean(micConsentRow?.granted);

    if (parsed.data.usedMicrophone && !hasMicConsent) {
      return c.json(
        {
          error: 'MICROPHONE_CONSENT_REQUIRED',
          message: 'Ses kaydı gönderebilmek için Gizlilik ve İzinler bölümünden ayrı mikrofon izni vermeniz gerekir.',
        },
        403,
      );
    }

    const id = `spk_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO speaking_recordings (id, user_id, activity_id, consent_verified, duration_seconds, transcript_self_note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        user.id,
        parsed.data.activityId,
        parsed.data.usedMicrophone ? 1 : 0,
        parsed.data.durationSeconds,
        parsed.data.selfNote || null,
        now,
      );

    ctx.sqlite
      .prepare(
        `INSERT INTO user_progress (id, user_id, language_id, level_code, unit_id, activity_id, status, best_score, attempts_count, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', 100, 1, ?)
         ON CONFLICT(user_id, activity_id)
         DO UPDATE SET attempts_count = attempts_count + 1, completed_at = excluded.completed_at`,
      )
      .run(
        `prg_${crypto.randomUUID().slice(0, 12)}`,
        user.id,
        String(actRow.language_id),
        String(actRow.level_code),
        String(actRow.unit_id),
        parsed.data.activityId,
        now,
      );

    return c.json({
      id,
      consentVerified: parsed.data.usedMicrophone ? hasMicConsent : false,
      mode: parsed.data.usedMicrophone ? 'AUDIO_RECORDED' : 'GUIDED_NO_MIC',
    }, 201);
  });

  // ============================================================
  // INTERACTION & MEDIATION SUBMISSION
  // ============================================================
  routes.post('/mediation/submit', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = mediationSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'VALIDATION_ERROR' }, 400);
    }

    const actRow = ctx.sqlite
      .prepare(
        `SELECT a.*, u.id AS unit_id, l.code AS level_code, lang.id AS language_id
         FROM activities a
         JOIN lessons les ON les.id = a.lesson_id
         JOIN units u ON u.id = les.unit_id
         JOIN cefr_levels l ON l.id = u.level_id
         JOIN languages lang ON lang.id = l.language_id
         WHERE a.id = ? AND a.module_type = 'MEDIATION'`,
      )
      .get(parsed.data.activityId) as Record<string, unknown> | undefined;
    if (!actRow) return c.json({ error: 'MEDIATION_ACTIVITY_NOT_FOUND' }, 404);

    const payload = JSON.parse(String(actRow.payload_json)) as { expectedKeyPoints?: string[] };
    const lower = parsed.data.responseText.toLowerCase();
    const groups = payload.expectedKeyPoints ?? [];
    let covered = 0;
    const checklist = groups.map((g) => {
      const variants = g.split('|').map((v) => v.trim().toLowerCase());
      const hit = variants.some((v) => lower.includes(v));
      if (hit) covered += 1;
      return { keyPoint: variants.join(' / '), covered: hit };
    });

    const scorePercent = groups.length > 0 ? Math.round((covered / groups.length) * 100) : 100;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO activity_attempts (id, user_id, activity_id, submitted_answers_json, score, max_score, transcript_unlocked, feedback_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      )
      .run(
        `att_${crypto.randomUUID().slice(0, 12)}`,
        user.id,
        parsed.data.activityId,
        JSON.stringify({ responseText: parsed.data.responseText }),
        covered,
        groups.length || 1,
        JSON.stringify({ scorePercent, checklist }),
        now,
      );

    ctx.sqlite
      .prepare(
        `INSERT INTO user_progress (id, user_id, language_id, level_code, unit_id, activity_id, status, best_score, attempts_count, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', ?, 1, ?)
         ON CONFLICT(user_id, activity_id)
         DO UPDATE SET best_score = MAX(best_score, excluded.best_score), attempts_count = attempts_count + 1, completed_at = excluded.completed_at`,
      )
      .run(
        `prg_${crypto.randomUUID().slice(0, 12)}`,
        user.id,
        String(actRow.language_id),
        String(actRow.level_code),
        String(actRow.unit_id),
        parsed.data.activityId,
        scorePercent,
        now,
      );

    return c.json({ covered, totalKeyPoints: groups.length, scorePercent, checklist }, 201);
  });

  // ============================================================
  // KARAOKE, SCHARADE & DIJIPEDI + FAVORITES
  // ============================================================
  routes.get('/karaoke', (c) => {
    const lang = c.req.query('lang');
    const level = c.req.query('level');
    if (level && isForbiddenPreA1(level)) {
      return c.json({ error: 'PRE_A1_FORBIDDEN' }, 400);
    }
    const clauses: string[] = ["k.status = 'PUBLISHED'"];
    const params: string[] = [];
    if (lang) {
      clauses.push('lang.code = ?');
      params.push(lang);
    }
    if (level) {
      clauses.push('k.level_code = ?');
      params.push(level);
    }

    const rows = ctx.sqlite
      .prepare(
        `SELECT k.*, lang.code AS language_code
         FROM karaoke_tracks k
         JOIN languages lang ON lang.id = k.language_id
         WHERE ${clauses.join(' AND ')}
         ORDER BY lang.code ASC, k.level_code ASC`,
      )
      .all(...params) as Array<Record<string, unknown>>;

    return c.json({
      tracks: rows.map((r) => ({
        id: r.id,
        languageCode: r.language_code,
        levelCode: r.level_code,
        title: r.title,
        durationSeconds: Number(r.duration_seconds),
        bpm: Number(r.bpm),
        audioAssetUrl: r.audio_asset_url,
        lines: JSON.parse(String(r.synced_lines_json)),
        licenseNote: r.license_note,
      })),
    });
  });

  routes.get('/charades', (c) => {
    const lang = c.req.query('lang');
    const level = c.req.query('level');
    const category = c.req.query('category');
    if (level && isForbiddenPreA1(level)) {
      return c.json({ error: 'PRE_A1_FORBIDDEN' }, 400);
    }

    const clauses: string[] = ["ch.status = 'PUBLISHED'"];
    const params: string[] = [];
    if (lang) {
      clauses.push('lang.code = ?');
      params.push(lang);
    }
    if (level) {
      clauses.push('ch.level_code = ?');
      params.push(level);
    }
    if (category && category !== 'ALL') {
      clauses.push('ch.category = ?');
      params.push(category);
    }

    const rows = ctx.sqlite
      .prepare(
        `SELECT ch.*, lang.code AS language_code
         FROM charades_cards ch
         JOIN languages lang ON lang.id = ch.language_id
         WHERE ${clauses.join(' AND ')}
         ORDER BY lang.code ASC, ch.level_code ASC`,
      )
      .all(...params) as Array<Record<string, unknown>>;

    return c.json({
      cards: rows.map((r) => ({
        id: r.id,
        languageCode: r.language_code,
        levelCode: r.level_code,
        category: r.category,
        targetWord: r.target_word,
        article: r.article,
        hints: JSON.parse(String(r.hints_i18n_json)),
        svgKey: r.svg_key,
      })),
    });
  });

  routes.get('/dijipedi', (c) => {
    const lang = c.req.query('lang');
    const level = c.req.query('level');
    const q = c.req.query('q')?.trim().toLowerCase() ?? '';
    const user = c.get('user');

    if (level && isForbiddenPreA1(level)) {
      return c.json({ error: 'PRE_A1_FORBIDDEN' }, 400);
    }

    const clauses: string[] = ["status = 'PUBLISHED'"];
    const params: string[] = [];
    if (lang && lang !== 'all') {
      clauses.push('(language_code = ? OR language_code = \'all\')');
      params.push(lang);
    }
    if (level) {
      clauses.push('level_code = ?');
      params.push(level);
    }

    const rows = ctx.sqlite
      .prepare(`SELECT * FROM dijipedi_articles WHERE ${clauses.join(' AND ')} ORDER BY level_code ASC, created_at DESC`)
      .all(...params) as Array<Record<string, unknown>>;

    const favSet = new Set<string>();
    if (user) {
      const favs = ctx.sqlite
        .prepare("SELECT entity_id FROM favorites WHERE user_id = ? AND entity_type = 'DIJIPEDI'")
        .all(user.id) as Array<{ entity_id: string }>;
      for (const f of favs) favSet.add(f.entity_id);
    }

    const articles = rows
      .map((r) => ({
        id: String(r.id),
        slug: String(r.slug),
        languageCode: String(r.language_code),
        levelCode: String(r.level_code),
        topic: String(r.topic),
        title: JSON.parse(String(r.title_i18n_json)),
        summary: JSON.parse(String(r.summary_i18n_json)),
        body: JSON.parse(String(r.body_i18n_json)),
        isFavorite: favSet.has(String(r.id)),
      }))
      .filter((a) => {
        if (!q) return true;
        return (
          JSON.stringify(a.title).toLowerCase().includes(q) ||
          JSON.stringify(a.summary).toLowerCase().includes(q) ||
          JSON.stringify(a.body).toLowerCase().includes(q) ||
          a.topic.toLowerCase().includes(q)
        );
      });

    return c.json({ articles });
  });

  routes.get('/favorites', requireAuth, (c) => {
    const user = c.get('user')!;
    const rows = ctx.sqlite
      .prepare('SELECT id, entity_type, entity_id, label_snapshot, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC')
      .all(user.id) as Array<Record<string, unknown>>;

    return c.json({
      favorites: rows.map((r) => ({
        id: r.id,
        entityType: r.entity_type,
        entityId: r.entity_id,
        labelSnapshot: r.label_snapshot,
        createdAt: r.created_at,
      })),
    });
  });

  routes.post('/favorites/toggle', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = favoriteToggleSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'VALIDATION_ERROR' }, 400);
    }

    const existing = ctx.sqlite
      .prepare('SELECT id FROM favorites WHERE user_id = ? AND entity_type = ? AND entity_id = ?')
      .get(user.id, parsed.data.entityType, parsed.data.entityId) as { id: string } | undefined;

    if (existing) {
      ctx.sqlite.prepare('DELETE FROM favorites WHERE id = ?').run(existing.id);
      return c.json({ isFavorite: false });
    }

    ctx.sqlite
      .prepare('INSERT INTO favorites (id, user_id, entity_type, entity_id, label_snapshot, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        `fav_${crypto.randomUUID().slice(0, 12)}`,
        user.id,
        parsed.data.entityType,
        parsed.data.entityId,
        parsed.data.labelSnapshot,
        new Date().toISOString(),
      );

    return c.json({ isFavorite: true }, 201);
  });

  return routes;
}
