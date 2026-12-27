import crypto from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  calculateLoyaltyEntitlement,
  cefrLevelSchema,
  evaluateCancellationRule,
  languageTrackSchema,
  type LessonBookingType,
} from '@tk/shared';
import type { DbContext } from '../db/connection.js';
import { requireAuth, requireRole, type AppVariables } from '../security/auth.js';

const ffcSessionSaveSchema = z.object({
  responses: z.record(z.string(), z.string()),
});

const createBookingSchema = z.object({
  studentId: z.string().min(1),
  languageCode: languageTrackSchema,
  format: z.enum(['ONLINE', 'IN_PERSON_ANTALYA']),
  lessonMode: z.enum(['ONE_TO_ONE', 'SMALL_GROUP']),
  lessonType: z.enum(['PAID_60', 'FIRST_FREE', 'SUPPORT_FREE', 'LOYALTY_FREE', 'REFERRAL_FREE']),
  scheduledStartAt: z.string().datetime(),
  notes: z.string().trim().max(500).optional().default(''),
});

const grantCreditsSchema = z.object({
  studentId: z.string().min(1),
  credits: z.number().int().min(1).max(100),
  lessonMode: z.enum(['ONE_TO_ONE', 'SMALL_GROUP']),
  paymentStatus: z.enum(['PENDING', 'RECORDED_MANUAL', 'WAIVED_FREE']).default('RECORDED_MANUAL'),
  paymentNote: z.string().trim().max(300).optional().default(''),
});

const supportFreeGrantSchema = z.object({
  studentId: z.string().min(1),
  reason: z.string().trim().min(5).max(400),
});

const upsertProfileSchema = z.object({
  userId: z.string().min(1),
  languageCode: languageTrackSchema,
  currentLevel: cefrLevelSchema,
  preferredFormat: z.enum(['ONLINE', 'IN_PERSON_ANTALYA']),
  lessonMode: z.enum(['ONE_TO_ONE', 'SMALL_GROUP']),
  referredByCode: z.string().trim().max(40).optional().default(''),
});

function getFreeClassBalances(ctx: DbContext, studentId: string): Record<string, number> {
  const rows = ctx.sqlite
    .prepare('SELECT kind, SUM(delta) AS bal FROM free_class_ledger WHERE student_id = ? GROUP BY kind')
    .all(studentId) as Array<{ kind: string; bal: number }>;
  const map: Record<string, number> = { FIRST: 0, SUPPORT: 0, LOYALTY: 0, REFERRAL: 0 };
  for (const r of rows) map[r.kind] = Number(r.bal ?? 0);
  return map;
}

export function createOperationsRoutes(ctx: DbContext) {
  const routes = new Hono<{ Variables: AppVariables }>();

  // ============================================================
  // FIRST FREE CLASS (6 BOOKS, 9 STAGES, 60 SECTIONS, SEPARATE LOCKED ANSWER KEYS)
  // ============================================================
  routes.get('/ffc/books', (c) => {
    const books = ctx.sqlite
      .prepare(
        `SELECT b.*, (SELECT COUNT(*) FROM ffc_sections s WHERE s.book_id = b.id) AS sections_count
         FROM ffc_books b ORDER BY b.language_code ASC, b.level_band ASC`,
      )
      .all() as Array<Record<string, unknown>>;

    return c.json({
      untimedPolicy:
        'First Free Class için sabit 60 dakika zorunluluğu yoktur; ücretsiz, süre sınırı ve devam zorunluluğu yoktur.',
      books: books.map((b) => ({
        id: b.id,
        slug: b.slug,
        languageCode: b.language_code,
        levelBand: b.level_band,
        editionLocale: b.edition_locale,
        title: b.title,
        subtitle: b.subtitle,
        sampleTopic: b.sample_topic,
        version: b.version,
        stagesCount: 9,
        sectionsCount: Number(b.sections_count),
      })),
    });
  });

  // STRICT SECURITY: NEVER returns ffc_answer_keys or 3.5 listening script here!
  routes.get('/ffc/books/:slug', (c) => {
    const slug = c.req.param('slug');
    const book = ctx.sqlite
      .prepare('SELECT * FROM ffc_books WHERE slug = ?')
      .get(slug) as Record<string, unknown> | undefined;
    if (!book) return c.json({ error: 'BOOK_NOT_FOUND' }, 404);

    const sections = (
      ctx.sqlite
        .prepare('SELECT * FROM ffc_sections WHERE book_id = ? ORDER BY order_index ASC')
        .all(String(book.id)) as Array<Record<string, unknown>>
    ).map((s) => ({
      id: s.id,
      stageNumber: Number(s.stage_number),
      sectionCode: String(s.section_code),
      stageTitle: String(s.stage_title),
      sectionTitle: String(s.section_title),
      bodyText: String(s.body_text),
      promptText: String(s.prompt_text),
      interactiveType: String(s.interactive_type),
      options: s.options_json ? (JSON.parse(String(s.options_json)) as string[]) : [],
    }));

    return c.json({
      book: {
        id: book.id,
        slug: book.slug,
        languageCode: book.language_code,
        levelBand: book.level_band,
        editionLocale: book.edition_locale,
        title: book.title,
        subtitle: book.subtitle,
        sampleTopic: book.sample_topic,
        answerKeySeparateNotice:
          'Cevap anahtarı ve 3.5 dinleme metni ayrı dosyadadır; Aşama 3 ve Aşama 5 görevlerini teslim ettikten sonra (veya öğretmen onayıyla) açılır.',
      },
      sections,
    });
  });

  routes.post('/ffc/sessions', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = z.object({ bookSlug: z.string().min(1) }).safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const book = ctx.sqlite
      .prepare('SELECT id FROM ffc_books WHERE slug = ?')
      .get(parsed.data.bookSlug) as { id: string } | undefined;
    if (!book) return c.json({ error: 'BOOK_NOT_FOUND' }, 404);

    const user = c.get('user');
    if (user) {
      const existing = ctx.sqlite
        .prepare('SELECT * FROM ffc_sessions WHERE book_id = ? AND user_id = ? ORDER BY updated_at DESC LIMIT 1')
        .get(book.id, user.id) as Record<string, unknown> | undefined;
      if (existing) {
        return c.json({
          session: {
            id: existing.id,
            bookId: existing.book_id,
            responses: JSON.parse(String(existing.responses_json)),
            exercisesSubmittedAt: existing.exercises_submitted_at,
            answerKeyUnlocked: Boolean(existing.answer_key_unlocked || existing.teacher_approved_unlock),
          },
        });
      }
    }

    const id = `ffcs_${crypto.randomUUID().slice(0, 12)}`;
    const guestToken = user ? null : crypto.randomBytes(12).toString('hex');
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO ffc_sessions (id, book_id, user_id, guest_token, responses_json, answer_key_unlocked, teacher_approved_unlock, created_at, updated_at)
         VALUES (?, ?, ?, ?, '{}', 0, 0, ?, ?)`,
      )
      .run(id, book.id, user?.id ?? null, guestToken, now, now);

    return c.json(
      {
        session: {
          id,
          bookId: book.id,
          guestToken,
          responses: {},
          exercisesSubmittedAt: null,
          answerKeyUnlocked: false,
        },
      },
      201,
    );
  });

  routes.put('/ffc/sessions/:sessionId', async (c) => {
    const sessionId = c.req.param('sessionId');
    const body = await c.req.json().catch(() => null);
    const parsed = ffcSessionSaveSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const res = ctx.sqlite
      .prepare('UPDATE ffc_sessions SET responses_json = ?, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(parsed.data.responses), new Date().toISOString(), sessionId);
    if (res.changes === 0) return c.json({ error: 'SESSION_NOT_FOUND' }, 404);
    return c.json({ ok: true });
  });

  // Unlock separate answer key ONLY after student attempts Stage 3 & Stage 5 exercises!
  routes.post('/ffc/sessions/:sessionId/submit-exercises', async (c) => {
    const sessionId = c.req.param('sessionId');
    const body = await c.req.json().catch(() => null);
    const parsed = ffcSessionSaveSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const session = ctx.sqlite
      .prepare('SELECT * FROM ffc_sessions WHERE id = ?')
      .get(sessionId) as Record<string, unknown> | undefined;
    if (!session) return c.json({ error: 'SESSION_NOT_FOUND' }, 404);

    const resp = parsed.data.responses;
    const requiredKeys = ['3.2', '3.3', '5.5', '5.6'];
    const completed = requiredKeys.filter((k) => Boolean((resp[k] ?? '').trim()));
    if (completed.length < 2) {
      return c.json(
        {
          error: 'INCOMPLETE_EXERCISES',
          message:
            'Ayrı Cevap Anahtarı kuralı: Önce Aşama 3 (3.2, 3.3) ve Aşama 5 (5.5, 5.6) görevlerinden en az ikisini kendi başınıza yanıtlayın.',
        },
        400,
      );
    }

    const now = new Date().toISOString();
    ctx.sqlite
      .prepare(
        `UPDATE ffc_sessions
         SET responses_json = ?, exercises_submitted_at = ?, answer_key_unlocked = 1, updated_at = ?
         WHERE id = ?`,
      )
      .run(JSON.stringify(resp), now, now, sessionId);

    return c.json({ ok: true, answerKeyUnlocked: true, submittedAt: now });
  });

  routes.post(
    '/ffc/sessions/:sessionId/teacher-unlock',
    requireRole('TEACHER', 'ADMIN'),
    (c) => {
      const sessionId = c.req.param('sessionId');
      const res = ctx.sqlite
        .prepare('UPDATE ffc_sessions SET teacher_approved_unlock = 1, updated_at = ? WHERE id = ?')
        .run(new Date().toISOString(), sessionId);
      if (res.changes === 0) return c.json({ error: 'SESSION_NOT_FOUND' }, 404);
      return c.json({ ok: true, teacherApprovedUnlock: true });
    },
  );

  // Separate Answer Key + 3.5 Listening Script endpoint — LOCKED (403) until exercises submitted or teacher approved!
  routes.get('/ffc/sessions/:sessionId/answer-key', (c) => {
    const sessionId = c.req.param('sessionId');
    const user = c.get('user');

    const session = ctx.sqlite
      .prepare('SELECT * FROM ffc_sessions WHERE id = ?')
      .get(sessionId) as Record<string, unknown> | undefined;
    if (!session) return c.json({ error: 'SESSION_NOT_FOUND' }, 404);

    const isStaff = user?.role === 'TEACHER' || user?.role === 'ADMIN';
    const unlocked = Boolean(session.answer_key_unlocked || session.teacher_approved_unlock);

    if (!unlocked && !isStaff) {
      return c.json(
        {
          error: 'ANSWER_KEY_LOCKED',
          message:
            'Cevap anahtarı ve 3.5 dinleme metni kilitlidir. Aşama 3 ve Aşama 5 alıştırmalarını teslim ettikten sonra açılır.',
        },
        403,
      );
    }

    const keyRow = ctx.sqlite
      .prepare('SELECT * FROM ffc_answer_keys WHERE book_id = ?')
      .get(String(session.book_id)) as Record<string, unknown> | undefined;
    if (!keyRow) return c.json({ error: 'KEY_NOT_FOUND' }, 404);

    return c.json({
      answerKey: {
        listeningScript35: String(keyRow.listening_script_3_5),
        answers: JSON.parse(String(keyRow.answers_json)),
        evaluationGuide: String(keyRow.evaluation_guide),
      },
    });
  });

  // ============================================================
  // TUTORING OPERATIONS: BOOKINGS, 24H RULE, FREE CLASS FAMILY & REVENUE TRACKER
  // ============================================================
  routes.get('/operations/my-summary', requireAuth, (c) => {
    const user = c.get('user')!;
    const profile = ctx.sqlite
      .prepare('SELECT * FROM student_tutoring_profiles WHERE user_id = ?')
      .get(user.id) as Record<string, unknown> | undefined;

    const bookings = ctx.sqlite
      .prepare('SELECT * FROM lesson_bookings WHERE student_id = ? ORDER BY scheduled_start_at DESC LIMIT 30')
      .all(user.id);

    const ledger = ctx.sqlite
      .prepare('SELECT * FROM free_class_ledger WHERE student_id = ? ORDER BY created_at DESC LIMIT 30')
      .all(user.id);

    return c.json({
      profile: profile ?? null,
      freeClassBalances: getFreeClassBalances(ctx, user.id),
      bookings,
      ledger,
      paymentsEnabled: false,
    });
  });

  routes.get('/operations/summary', requireRole('TEACHER', 'ADMIN'), (c) => {
    const students: Array<Record<string, unknown>> = (
      ctx.sqlite
        .prepare(
          `SELECT p.*, u.display_name, u.email
           FROM student_tutoring_profiles p
           JOIN users u ON u.id = p.user_id
           ORDER BY p.updated_at DESC`,
        )
        .all() as Array<Record<string, unknown>>
    ).map((s) => ({
      ...s,
      freeClassBalances: getFreeClassBalances(ctx, String(s.user_id)),
    }));

    const bookings = ctx.sqlite
      .prepare(
        `SELECT b.*, u.display_name AS student_name
         FROM lesson_bookings b
         JOIN users u ON u.id = b.student_id
         ORDER BY b.scheduled_start_at DESC LIMIT 100`,
      )
      .all() as Array<Record<string, unknown>>;

    const payments = ctx.sqlite
      .prepare(
        `SELECT pr.*, u.display_name AS student_name
         FROM payment_records pr
         JOIN users u ON u.id = pr.student_id
         ORDER BY pr.created_at DESC LIMIT 100`,
      )
      .all() as Array<Record<string, unknown>>;

    const recordedRevenueTry = payments
      .filter((p) => p.payment_status === 'RECORDED_MANUAL')
      .reduce((acc, p) => acc + Number(p.amount_try), 0);
    const pendingRevenueTry = payments
      .filter((p) => p.payment_status === 'PENDING')
      .reduce((acc, p) => acc + Number(p.amount_try), 0);
    const completedPaidLessons = bookings.filter(
      (b) => b.lesson_type === 'PAID_60' && b.status === 'COMPLETED',
    ).length;

    const freeClassCounts = ctx.sqlite
      .prepare('SELECT kind, COUNT(*) AS entries, SUM(CASE WHEN delta > 0 THEN delta ELSE 0 END) AS granted, SUM(CASE WHEN delta < 0 THEN -delta ELSE 0 END) AS used FROM free_class_ledger GROUP BY kind')
      .all();

    return c.json({
      paymentsEnabled: false,
      kpis: {
        activeStudents: students.filter((s) => s.status === 'ACTIVE').length,
        completedPaidLessons,
        recordedRevenueTry,
        pendingRevenueTry,
      },
      freeClassCounts,
      students,
      bookings,
      payments,
    });
  });

  routes.post('/operations/profiles', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = upsertProfileSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    let referrerId: string | null = null;
    if (parsed.data.referredByCode) {
      const refRow = ctx.sqlite
        .prepare('SELECT user_id FROM student_tutoring_profiles WHERE UPPER(referral_code) = UPPER(?)')
        .get(parsed.data.referredByCode) as { user_id: string } | undefined;
      if (refRow && refRow.user_id !== parsed.data.userId) {
        referrerId = refRow.user_id;
      }
    }

    const now = new Date().toISOString();
    const referralCode = `REF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    ctx.sqlite
      .prepare(
        `INSERT INTO student_tutoring_profiles (
          id, user_id, language_code, current_level, preferred_format, lesson_mode,
          purchased_credits, completed_paid_count, remaining_credits, referral_code,
          referred_by_user_id, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, 'ACTIVE', ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          language_code = excluded.language_code,
          current_level = excluded.current_level,
          preferred_format = excluded.preferred_format,
          lesson_mode = excluded.lesson_mode,
          referred_by_user_id = COALESCE(student_tutoring_profiles.referred_by_user_id, excluded.referred_by_user_id),
          updated_at = excluded.updated_at`,
      )
      .run(
        `stp_${crypto.randomUUID().slice(0, 10)}`,
        parsed.data.userId,
        parsed.data.languageCode,
        parsed.data.currentLevel,
        parsed.data.preferredFormat,
        parsed.data.lessonMode,
        referralCode,
        referrerId,
        now,
        now,
      );

    return c.json({ ok: true, referrerLinked: Boolean(referrerId) }, 201);
  });

  // Record manual lesson credits + manual payment tracking (real online checkout disabled)
  routes.post('/operations/credits', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const actor = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = grantCreditsSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const priceRow = ctx.sqlite
      .prepare('SELECT price_try FROM pricing_rules WHERE mode = ?')
      .get(parsed.data.lessonMode) as { price_try: number } | undefined;
    const unitPrice = priceRow?.price_try ?? (parsed.data.lessonMode === 'ONE_TO_ONE' ? 500 : 250);
    const amountTry = parsed.data.credits * unitPrice;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `UPDATE student_tutoring_profiles
         SET purchased_credits = purchased_credits + ?, remaining_credits = remaining_credits + ?, updated_at = ?
         WHERE user_id = ?`,
      )
      .run(parsed.data.credits, parsed.data.credits, now, parsed.data.studentId);

    const payId = `pay_${crypto.randomUUID().slice(0, 12)}`;
    ctx.sqlite
      .prepare(
        `INSERT INTO payment_records (id, student_id, amount_try, credits_granted, payment_status, payment_note, recorded_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        payId,
        parsed.data.studentId,
        amountTry,
        parsed.data.credits,
        parsed.data.paymentStatus,
        parsed.data.paymentNote || `${parsed.data.credits} ders (${parsed.data.lessonMode} · ${unitPrice} TL/ders)`,
        actor.id,
        now,
        now,
      );

    return c.json({ id: payId, amountTry, creditsGranted: parsed.data.credits }, 201);
  });

  // Teacher-approved Support Free Class grant
  routes.post('/operations/support-free-grant', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const teacher = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = supportFreeGrantSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const id = `fcl_${crypto.randomUUID().slice(0, 12)}`;
    ctx.sqlite
      .prepare(
        `INSERT INTO free_class_ledger (id, student_id, kind, delta, reason, approved_by_teacher_id, created_at)
         VALUES (?, ?, 'SUPPORT', 1, ?, ?, ?)`,
      )
      .run(id, parsed.data.studentId, parsed.data.reason, teacher.id, new Date().toISOString());

    return c.json({ id, kind: 'SUPPORT', delta: 1 }, 201);
  });

  // Schedule a lesson booking (First Free Class has durationMinutes = null, isUntimed = true!)
  routes.post('/operations/bookings', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const teacher = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: 'VALIDATION_ERROR' }, 400);

    const d = parsed.data;
    const isFirstFree = d.lessonType === 'FIRST_FREE';
    const isPaid = d.lessonType === 'PAID_60';

    const priceRow = ctx.sqlite
      .prepare('SELECT price_try FROM pricing_rules WHERE mode = ?')
      .get(d.lessonMode) as { price_try: number } | undefined;
    const unitPriceTry = isPaid
      ? (priceRow?.price_try ?? (d.lessonMode === 'ONE_TO_ONE' ? 500 : 250))
      : 0;

    // Validate Free Class balance for SUPPORT / LOYALTY / REFERRAL
    if (d.lessonType === 'SUPPORT_FREE' || d.lessonType === 'LOYALTY_FREE' || d.lessonType === 'REFERRAL_FREE') {
      const kind = d.lessonType.replace('_FREE', '');
      const balances = getFreeClassBalances(ctx, d.studentId);
      if ((balances[kind] ?? 0) < 1) {
        return c.json(
          { error: 'INSUFFICIENT_FREE_CLASS', message: `Öğrencinin kullanılabilir ${kind} Free Class hakkı yok.` },
          400,
        );
      }
    }

    const id = `bkg_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO lesson_bookings (
          id, student_id, teacher_id, language_code, format, lesson_mode, lesson_type,
          scheduled_start_at, duration_minutes, is_untimed, unit_price_try, status, credit_delta, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCHEDULED', 0, ?, ?, ?)`,
      )
      .run(
        id,
        d.studentId,
        teacher.id,
        d.languageCode,
        d.format,
        d.lessonMode,
        d.lessonType,
        d.scheduledStartAt,
        isFirstFree ? null : 60, // First Free Class has NO fixed 60-minute constraint!
        isFirstFree ? 1 : 0,
        unitPriceTry,
        d.notes || null,
        now,
        now,
      );

    return c.json(
      {
        id,
        lessonType: d.lessonType,
        durationMinutes: isFirstFree ? null : 60,
        isUntimed: isFirstFree,
        unitPriceTry,
        status: 'SCHEDULED',
      },
      201,
    );
  });

  // Complete a booking -> triggers Loyalty 10+1 and Referral +1 automatically!
  routes.post('/operations/bookings/:bookingId/complete', requireRole('TEACHER', 'ADMIN'), (c) => {
    const bookingId = c.req.param('bookingId');
    const booking = ctx.sqlite
      .prepare('SELECT * FROM lesson_bookings WHERE id = ?')
      .get(bookingId) as Record<string, unknown> | undefined;
    if (!booking) return c.json({ error: 'BOOKING_NOT_FOUND' }, 404);
    if (booking.status !== 'SCHEDULED') {
      return c.json({ error: 'INVALID_STATUS', message: 'Yalnızca SCHEDULED durumundaki ders tamamlanabilir.' }, 409);
    }

    const now = new Date().toISOString();
    const studentId = String(booking.student_id);
    const lessonType = String(booking.lesson_type);
    let loyaltyGranted = 0;
    let referralGrantedTo: string | null = null;

    sqliteExecTx(ctx, () => {
      if (lessonType === 'PAID_60') {
        ctx.sqlite
          .prepare("UPDATE lesson_bookings SET status = 'COMPLETED', credit_delta = -1, updated_at = ? WHERE id = ?")
          .run(now, bookingId);

        ctx.sqlite
          .prepare(
            `UPDATE student_tutoring_profiles
             SET completed_paid_count = completed_paid_count + 1,
                 remaining_credits = remaining_credits - 1,
                 updated_at = ?
             WHERE user_id = ?`,
          )
          .run(now, studentId);

        const prof = ctx.sqlite
          .prepare('SELECT completed_paid_count, referred_by_user_id, referral_reward_granted FROM student_tutoring_profiles WHERE user_id = ?')
          .get(studentId) as
          | { completed_paid_count: number; referred_by_user_id: string | null; referral_reward_granted: number }
          | undefined;

        if (prof) {
          // 1. Automatic Loyalty +1 per 10 completed paid lessons
          const grantedLoyaltyRow = ctx.sqlite
            .prepare("SELECT COALESCE(SUM(delta), 0) AS cnt FROM free_class_ledger WHERE student_id = ? AND kind = 'LOYALTY' AND delta > 0")
            .get(studentId) as { cnt: number };
          const loyalty = calculateLoyaltyEntitlement(prof.completed_paid_count, Number(grantedLoyaltyRow.cnt));
          if (loyalty.newlyEarned > 0) {
            loyaltyGranted = loyalty.newlyEarned;
            ctx.sqlite
              .prepare(
                `INSERT INTO free_class_ledger (id, student_id, kind, delta, reason, source_booking_id, created_at)
                 VALUES (?, ?, 'LOYALTY', ?, ?, ?, ?)`,
              )
              .run(
                `fcl_${crypto.randomUUID().slice(0, 12)}`,
                studentId,
                loyalty.newlyEarned,
                `10 tamamlanmış ücretli ders sonrası otomatik Loyalty Free Class (+${loyalty.newlyEarned})`,
                bookingId,
                now,
              );
          }

          // 2. Automatic Referral +1 when referred friend completes their FIRST paid lesson
          if (
            prof.completed_paid_count >= 1 &&
            prof.referred_by_user_id &&
            prof.referral_reward_granted === 0
          ) {
            referralGrantedTo = prof.referred_by_user_id;
            ctx.sqlite
              .prepare('UPDATE student_tutoring_profiles SET referral_reward_granted = 1, updated_at = ? WHERE user_id = ?')
              .run(now, studentId);
            ctx.sqlite
              .prepare(
                `INSERT INTO free_class_ledger (id, student_id, kind, delta, reason, source_booking_id, created_at)
                 VALUES (?, ?, 'REFERRAL', 1, 'Yönlendirilen arkadaş ilk ücretli dersini tamamladı (+1 Referral Free Class)', ?, ?)`,
              )
              .run(`fcl_${crypto.randomUUID().slice(0, 12)}`, referralGrantedTo, bookingId, now);
          }
        }
      } else {
        // Free Class consumption
        ctx.sqlite
          .prepare("UPDATE lesson_bookings SET status = 'COMPLETED', credit_delta = 0, updated_at = ? WHERE id = ?")
          .run(now, bookingId);
        const kind = lessonType.replace('_FREE', '');
        ctx.sqlite
          .prepare(
            `INSERT INTO free_class_ledger (id, student_id, kind, delta, reason, source_booking_id, created_at)
             VALUES (?, ?, ?, -1, ?, ?, ?)`,
          )
          .run(
            `fcl_${crypto.randomUUID().slice(0, 12)}`,
            studentId,
            kind,
            `${lessonType} kullanıldı`,
            bookingId,
            now,
          );
      }
    });

    return c.json({
      ok: true,
      status: 'COMPLETED',
      loyaltyGranted,
      referralGrantedTo,
    });
  });

  // Cancel a booking applying strict 24-hour rule
  routes.post('/operations/bookings/:bookingId/cancel', requireRole('TEACHER', 'ADMIN'), async (c) => {
    const bookingId = c.req.param('bookingId');
    const body = await c.req.json().catch(() => ({}));
    const cancelledAt = body?.cancelledAt ? new Date(String(body.cancelledAt)) : new Date();

    const booking = ctx.sqlite
      .prepare('SELECT * FROM lesson_bookings WHERE id = ?')
      .get(bookingId) as Record<string, unknown> | undefined;
    if (!booking) return c.json({ error: 'BOOKING_NOT_FOUND' }, 404);
    if (booking.status !== 'SCHEDULED') {
      return c.json({ error: 'INVALID_STATUS' }, 409);
    }

    const evaluation = evaluateCancellationRule({
      scheduledStartAt: new Date(String(booking.scheduled_start_at)),
      cancelledAt,
      lessonType: booking.lesson_type as LessonBookingType,
    });

    const now = new Date().toISOString();
    sqliteExecTx(ctx, () => {
      ctx.sqlite
        .prepare('UPDATE lesson_bookings SET status = ?, credit_delta = ?, updated_at = ? WHERE id = ?')
        .run(evaluation.status, evaluation.creditCharged ? -1 : 0, now, bookingId);

      if (evaluation.creditCharged === 1 && booking.lesson_type === 'PAID_60') {
        ctx.sqlite
          .prepare('UPDATE student_tutoring_profiles SET remaining_credits = remaining_credits - 1, updated_at = ? WHERE user_id = ?')
          .run(now, String(booking.student_id));
      }
    });

    return c.json({ ok: true, evaluation });
  });

  return routes;
}

function sqliteExecTx(ctx: DbContext, fn: () => void): void {
  ctx.sqlite.exec('BEGIN');
  try {
    fn();
    ctx.sqlite.exec('COMMIT');
  } catch (err) {
    ctx.sqlite.exec('ROLLBACK');
    throw err;
  }
}
