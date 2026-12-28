import crypto from 'node:crypto';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import {
  bugReportSchema,
  cefrLevelSchema,
  CONSENT_TYPES,
  isForbiddenPreA1,
  LANGUAGE_TRACK_CODES,
  loginSchema,
  registerSchema,
  tutoringApplicationSchema,
  updateConsentSchema,
  updatePreferencesSchema,
  updatePricingSchema,
} from '@tk/shared';
import { config, parseAllowedOrigins } from './config.js';
import type { DbContext } from './db/connection.js';
import {
  attachAuthMiddleware,
  createSession,
  destroyAllUserSessions,
  destroySession,
  requireAuth,
  requireRole,
  type AppVariables,
} from './security/auth.js';
import { hashPassword, verifyPassword } from './security/password.js';
import { createRateLimiter } from './security/rateLimit.js';
import { createLearningRoutes } from './routes/learning.js';
import { createAssessmentRoutes } from './routes/assessment.js';
import { createStudioAdminRoutes } from './routes/studioAdmin.js';
import { createOperationsRoutes } from './routes/operations.js';
import { registerStaticWebRoutes } from './staticWeb.js';

export interface CreateAppOptions {
  disableRateLimit?: boolean;
  isProduction?: boolean;
  webOrigin?: string;
  demoAccountsEnabled?: boolean;
  trustProxy?: boolean;
  serveStaticWeb?: boolean;
  webDistDir?: string;
  noindexSite?: boolean;
  stagingAccessUser?: string;
  stagingAccessPassword?: string;
}

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getUserConsents(ctx: DbContext, userId: string): Record<string, boolean> {
  const rows = ctx.sqlite
    .prepare('SELECT consent_type, granted FROM user_consents WHERE user_id = ?')
    .all(userId) as Array<{ consent_type: string; granted: number }>;

  const result: Record<string, boolean> = {};
  for (const ct of CONSENT_TYPES) {
    result[ct] = false;
  }
  for (const row of rows) {
    result[row.consent_type] = Boolean(row.granted);
  }
  return result;
}

export function createApp(ctx: DbContext, options: CreateAppOptions = {}) {
  const app = new Hono<{ Variables: AppVariables }>();
  const isProd = options.isProduction ?? config.isProduction;
  const effectiveWebOrigin = options.webOrigin ?? config.webOrigin;
  const effectiveDemoAccountsEnabled =
    options.demoAccountsEnabled ?? (isProd ? false : config.seedDemoUsers);
  const effectiveTrustProxy = options.trustProxy ?? config.trustProxy;
  const effectiveNoindex = options.noindexSite ?? config.noindexSite;
  const effectiveGateUser = options.stagingAccessUser ?? config.stagingAccessUser;
  const effectiveGatePass = options.stagingAccessPassword ?? config.stagingAccessPassword;
  const stagingGateActive = Boolean(effectiveGateUser && effectiveGatePass);
  const allowedOrigins = parseAllowedOrigins(effectiveWebOrigin, isProd);
  const primaryOrigin = effectiveWebOrigin.split(',')[0]?.trim() || 'http://localhost:5173';

  // Defensive HTTP security headers
  app.use('*', async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('X-XSS-Protection', '0');
    c.header('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self), payment=()');
    c.header(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' https://fonts.gstatic.com data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    );
    if (effectiveNoindex) {
      c.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    if (isProd) {
      c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
  });

  if (effectiveNoindex) {
    app.get('/robots.txt', (c) =>
      c.text('User-agent: *\nDisallow: /\n', 200, { 'Content-Type': 'text/plain; charset=utf-8' }),
    );
  }

  // Optional HTTP Basic Auth staging access gate (protects temporary test URLs; keeps /api/health open for platform healthcheck)
  if (stagingGateActive) {
    app.use('*', async (c, next) => {
      if (c.req.path === '/api/health' || c.req.path === '/robots.txt') {
        return next();
      }
      const authHeader = c.req.header('authorization') ?? '';
      if (authHeader.startsWith('Basic ')) {
        try {
          const decoded = Buffer.from(authHeader.slice(6).trim(), 'base64').toString('utf8');
          const sep = decoded.indexOf(':');
          if (sep > 0) {
            const u = decoded.slice(0, sep);
            const p = decoded.slice(sep + 1);
            if (safeStringEqual(u, effectiveGateUser) && safeStringEqual(p, effectiveGatePass)) {
              return next();
            }
          }
        } catch {
          // fall through to 401
        }
      }
      c.header('WWW-Authenticate', 'Basic realm="Teachers Kingdom Test Environment", charset="UTF-8"');
      return c.text('Bu test ortamı erişim kontrollüdür. Devam etmek için yetkili kullanıcı adı ve şifre gereklidir.', 401);
    });
  }

  // Strict CORS (dev localhost origins NEVER allowed in production)
  app.use(
    '/api/*',
    cors({
      origin: (origin) => {
        if (origin && allowedOrigins.has(origin)) return origin;
        return primaryOrigin;
      },
      credentials: true,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'X-Requested-With'],
    }),
  );

  // CSRF defense-in-depth on state-changing requests (Origin + Sec-Fetch-Site validation)
  app.use('/api/*', async (c, next) => {
    const method = c.req.method.toUpperCase();
    if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
      const origin = c.req.header('origin');
      if (origin && !allowedOrigins.has(origin)) {
        return c.json(
          {
            error: 'CSRF_ORIGIN_MISMATCH',
            message: 'İstek kaynağı doğrulanamadı.',
          },
          403,
        );
      }
      const secFetchSite = c.req.header('sec-fetch-site');
      if (!origin && secFetchSite === 'cross-site') {
        return c.json(
          {
            error: 'CSRF_CROSS_SITE_BLOCKED',
            message: 'Çapraz kaynaklı yazma isteği güvenlik nedeniyle engellendi.',
          },
          403,
        );
      }
    }
    await next();
  });

  // Attach authenticated user from HttpOnly session cookie
  app.use('/api/*', attachAuthMiddleware(ctx, { isProduction: isProd }));

  // Rate limiters
  const authLimiter = options.disableRateLimit
    ? async (_c: unknown, next: () => Promise<void>) => next()
    : createRateLimiter({
        windowMs: 60_000,
        maxRequests: 25,
        keyPrefix: 'auth',
        trustProxy: effectiveTrustProxy,
        isProduction: isProd,
      });

  const formLimiter = options.disableRateLimit
    ? async (_c: unknown, next: () => Promise<void>) => next()
    : createRateLimiter({
        windowMs: 60_000,
        maxRequests: 15,
        keyPrefix: 'form',
        trustProxy: effectiveTrustProxy,
        isProduction: isProd,
      });

  // ============================================================
  // HEALTH
  // ============================================================
  app.get('/api/health', (c) => {
    const levelCount = (
      ctx.sqlite.prepare('SELECT COUNT(*) AS cnt FROM cefr_levels').get() as { cnt: number }
    ).cnt;
    return c.json({
      status: 'ok',
      version: '2.0.0',
      learningPathsCount: levelCount,
      paymentsEnabled: false,
      demoAccountsEnabled: effectiveDemoAccountsEnabled,
      accessGateEnabled: stagingGateActive,
      aiMode: config.aiApiKey ? config.aiProvider : 'local-zero-cost',
    });
  });

  // ============================================================
  // AUTH & ACCOUNT
  // ============================================================
  app.post('/api/auth/register', authLimiter, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors },
        400,
      );
    }

    const data = parsed.data;
    const normalizedEmail = data.email.toLowerCase();
    const existing = ctx.sqlite
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(normalizedEmail);
    if (existing) {
      return c.json(
        { error: 'EMAIL_EXISTS', message: 'Bu e-posta adresi ile kayıtlı bir hesap zaten var.' },
        409,
      );
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO users (
          id, email, password_hash, display_name, role, is_minor,
          ui_locale, active_language_code, active_level_code, english_accent,
          theme, status, is_demo_account, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'STUDENT', ?, ?, ?, ?, 'British English', 'light', 'ACTIVE', 0, ?, ?)`,
      )
      .run(
        userId,
        normalizedEmail,
        hashPassword(data.password),
        data.displayName,
        data.isMinor ? 1 : 0,
        data.uiLocale,
        data.activeLanguageCode,
        data.activeLevelCode,
        now,
        now,
      );

    // Initialize all optional consents to FALSE by default (explicit opt-in)
    const insertConsent = ctx.sqlite.prepare(
      'INSERT INTO user_consents (id, user_id, consent_type, granted, updated_at) VALUES (?, ?, ?, ?, ?)',
    );
    for (const ct of CONSENT_TYPES) {
      const initialGranted =
        ct === 'MINOR_GUARDIAN' && data.isMinor && data.guardianApproved ? 1 : 0;
      insertConsent.run(`cns_${crypto.randomUUID().slice(0, 12)}`, userId, ct, initialGranted, now);
    }

    createSession(ctx, c, userId, { isProduction: isProd });
    const consents = getUserConsents(ctx, userId);

    return c.json(
      {
        user: {
          id: userId,
          email: normalizedEmail,
          displayName: data.displayName,
          role: 'STUDENT',
          isMinor: data.isMinor,
          uiLocale: data.uiLocale,
          activeLanguageCode: data.activeLanguageCode,
          activeLevelCode: data.activeLevelCode,
          englishAccent: 'British English',
          theme: 'light',
          isDemoAccount: false,
        },
        consents,
      },
      201,
    );
  });

  app.post('/api/auth/login', authLimiter, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors },
        400,
      );
    }

    const row = ctx.sqlite
      .prepare(
        `SELECT id, email, password_hash, display_name, role, is_minor, ui_locale,
                active_language_code, active_level_code, english_accent, theme, status, is_demo_account
         FROM users WHERE email = ?`,
      )
      .get(parsed.data.email.toLowerCase()) as Record<string, unknown> | undefined;

    if (!row || !verifyPassword(parsed.data.password, String(row.password_hash))) {
      return c.json(
        { error: 'INVALID_CREDENTIALS', message: 'E-posta veya şifre hatalı.' },
        401,
      );
    }

    if (isProd && Boolean(row.is_demo_account)) {
      return c.json(
        {
          error: 'DEMO_DISABLED_IN_PRODUCTION',
          message: 'Demo hesapları üretim ortamında devre dışıdır.',
        },
        403,
      );
    }

    if (row.status !== 'ACTIVE') {
      return c.json(
        { error: 'ACCOUNT_SUSPENDED', message: 'Hesabınız şu anda aktif değildir.' },
        403,
      );
    }

    const userId = String(row.id);
    createSession(ctx, c, userId, { isProduction: isProd });
    const consents = getUserConsents(ctx, userId);

    return c.json({
      user: {
        id: userId,
        email: String(row.email),
        displayName: String(row.display_name),
        role: String(row.role),
        isMinor: Boolean(row.is_minor),
        uiLocale: String(row.ui_locale),
        activeLanguageCode: String(row.active_language_code),
        activeLevelCode: String(row.active_level_code),
        englishAccent: String(row.english_accent),
        theme: String(row.theme),
        isDemoAccount: Boolean(row.is_demo_account),
      },
      consents,
    });
  });

  app.post('/api/auth/logout', (c) => {
    destroySession(ctx, c);
    return c.json({ ok: true });
  });

  app.post('/api/auth/logout-all', requireAuth, (c) => {
    const user = c.get('user')!;
    const revokedSessions = destroyAllUserSessions(ctx, user.id, c);
    return c.json({ ok: true, revokedSessions });
  });

  app.get('/api/auth/me', (c) => {
    const user = c.get('user');
    if (!user) {
      return c.json({ user: null, consents: null });
    }
    return c.json({
      user,
      consents: getUserConsents(ctx, user.id),
    });
  });

  app.patch('/api/me/preferences', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = updatePreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors },
        400,
      );
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    ctx.sqlite
      .prepare(
        `UPDATE users SET
          display_name = COALESCE(?, display_name),
          ui_locale = COALESCE(?, ui_locale),
          active_language_code = COALESCE(?, active_language_code),
          active_level_code = COALESCE(?, active_level_code),
          theme = COALESCE(?, theme),
          english_accent = COALESCE(?, english_accent),
          updated_at = ?
         WHERE id = ?`,
      )
      .run(
        d.displayName ?? null,
        d.uiLocale ?? null,
        d.activeLanguageCode ?? null,
        d.activeLevelCode ?? null,
        d.theme ?? null,
        d.englishAccent ?? null,
        now,
        user.id,
      );

    return c.json({
      ok: true,
      preferences: {
        displayName: d.displayName ?? user.displayName,
        uiLocale: d.uiLocale ?? user.uiLocale,
        activeLanguageCode: d.activeLanguageCode ?? user.activeLanguageCode,
        activeLevelCode: d.activeLevelCode ?? user.activeLevelCode,
        theme: d.theme ?? user.theme,
        englishAccent: d.englishAccent ?? user.englishAccent,
      },
    });
  });

  app.put('/api/me/consents', requireAuth, async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = updateConsentSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors },
        400,
      );
    }

    // Strict child protection rule: minors cannot enable third-party analytics
    if (user.isMinor && parsed.data.consentType === 'ANALYTICS' && parsed.data.granted) {
      return c.json(
        {
          error: 'MINOR_PRIVACY_LOCK',
          message:
            '18 yaş altı öğrenci hesaplarında üçüncü taraf analitik takibi gizlilik koruması gereği kapalı tutulur.',
        },
        403,
      );
    }

    const now = new Date().toISOString();
    ctx.sqlite
      .prepare(
        `INSERT INTO user_consents (id, user_id, consent_type, granted, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, consent_type)
         DO UPDATE SET granted = excluded.granted, updated_at = excluded.updated_at`,
      )
      .run(
        `cns_${crypto.randomUUID().slice(0, 12)}`,
        user.id,
        parsed.data.consentType,
        parsed.data.granted ? 1 : 0,
        now,
      );

    return c.json({
      ok: true,
      consents: getUserConsents(ctx, user.id),
    });
  });

  // ============================================================
  // CURRICULUM — 3 LANGUAGES x 6 CEFR LEVELS = 18 LEARNING PATHS (NO Pre-A1)
  // ============================================================
  app.get('/api/curriculum/paths', (c) => {
    const langRows = ctx.sqlite
      .prepare('SELECT * FROM languages ORDER BY code ASC')
      .all() as Array<Record<string, unknown>>;

    const levelRows = ctx.sqlite
      .prepare(
        `SELECT l.id, l.language_id, lang.code AS language_code, l.code AS level_code,
                l.order_index, l.title_i18n_json, l.can_do_summary_i18n_json, l.curriculum_status,
                (SELECT COUNT(*) FROM units u WHERE u.level_id = l.id AND u.status = 'PUBLISHED') AS published_units_count
         FROM cefr_levels l
         JOIN languages lang ON lang.id = l.language_id
         ORDER BY lang.code ASC, l.order_index ASC`,
      )
      .all() as Array<Record<string, unknown>>;

    const descRows = ctx.sqlite
      .prepare('SELECT level_id, mode, scale_name, can_do_i18n_json FROM cefr_descriptors')
      .all() as Array<Record<string, unknown>>;

    const descByLevel = new Map<string, Array<Record<string, unknown>>>();
    for (const d of descRows) {
      const lid = String(d.level_id);
      if (!descByLevel.has(lid)) descByLevel.set(lid, []);
      descByLevel.get(lid)!.push({
        mode: d.mode,
        scaleName: d.scale_name,
        canDo: JSON.parse(String(d.can_do_i18n_json)),
      });
    }

    return c.json({
      languages: langRows.map((r) => ({
        id: r.id,
        code: r.code,
        targetLang: r.target_lang,
        supportLang: r.support_lang,
        name: JSON.parse(String(r.name_i18n_json)),
        description: JSON.parse(String(r.description_i18n_json)),
        accentOptions: JSON.parse(String(r.accent_options_json)),
      })),
      paths: levelRows.map((r) => ({
        id: r.id,
        languageCode: r.language_code,
        levelCode: r.level_code,
        orderIndex: r.order_index,
        title: JSON.parse(String(r.title_i18n_json)),
        canDoSummary: JSON.parse(String(r.can_do_summary_i18n_json)),
        curriculumStatus: r.curriculum_status,
        publishedUnitsCount: Number(r.published_units_count),
        descriptors: descByLevel.get(String(r.id)) ?? [],
      })),
    });
  });

  app.get('/api/curriculum/paths/:langCode/:levelCode', (c) => {
    const langCode = c.req.param('langCode');
    const levelCode = c.req.param('levelCode');

    if (isForbiddenPreA1(levelCode)) {
      return c.json(
        {
          error: 'PRE_A1_FORBIDDEN',
          message: 'Pre-A1 seviyesi Teachers Kingdom sisteminde yer almaz. Lütfen A1–C2 arasında bir seviye seçin.',
        },
        400,
      );
    }

    if (
      !(LANGUAGE_TRACK_CODES as readonly string[]).includes(langCode) ||
      !cefrLevelSchema.safeParse(levelCode).success
    ) {
      return c.json(
        { error: 'INVALID_PATH', message: 'Geçersiz dil kolu veya CEFR seviyesi.' },
        400,
      );
    }

    const levelRow = ctx.sqlite
      .prepare(
        `SELECT l.*, lang.code AS language_code, lang.name_i18n_json AS language_name_json
         FROM cefr_levels l
         JOIN languages lang ON lang.id = l.language_id
         WHERE lang.code = ? AND l.code = ?`,
      )
      .get(langCode, levelCode) as Record<string, unknown> | undefined;

    if (!levelRow) {
      return c.json({ error: 'NOT_FOUND', message: 'Öğrenme yolu bulunamadı.' }, 404);
    }

    const descriptors = (
      ctx.sqlite
        .prepare('SELECT mode, scale_name, can_do_i18n_json FROM cefr_descriptors WHERE level_id = ?')
        .all(String(levelRow.id)) as Array<Record<string, unknown>>
    ).map((d) => ({
      mode: d.mode,
      scaleName: d.scale_name,
      canDo: JSON.parse(String(d.can_do_i18n_json)),
    }));

    const unitRows = (
      ctx.sqlite
        .prepare(
          `SELECT id, slug, order_index, title_i18n_json, theme_i18n_json, can_do_focus_i18n_json, status
           FROM units WHERE level_id = ? AND status = 'PUBLISHED' ORDER BY order_index ASC`,
        )
        .all(String(levelRow.id)) as Array<Record<string, unknown>>
    ).map((u) => ({
      id: u.id,
      slug: u.slug,
      orderIndex: u.order_index,
      title: JSON.parse(String(u.title_i18n_json)),
      theme: JSON.parse(String(u.theme_i18n_json)),
      canDoFocus: JSON.parse(String(u.can_do_focus_i18n_json)),
      status: u.status,
    }));

    return c.json({
      path: {
        id: levelRow.id,
        languageCode: levelRow.language_code,
        languageName: JSON.parse(String(levelRow.language_name_json)),
        levelCode: levelRow.code,
        title: JSON.parse(String(levelRow.title_i18n_json)),
        canDoSummary: JSON.parse(String(levelRow.can_do_summary_i18n_json)),
        curriculumStatus: levelRow.curriculum_status,
        descriptors,
        units: unitRows,
      },
    });
  });

  // ============================================================
  // PRIVATE TUTORING PUBLIC INFO, PRICING & WORKING APPLICATION FORM (PHASE 1)
  // ============================================================
  app.get('/api/tutoring/public', (c) => {
    const settingsRows = ctx.sqlite
      .prepare('SELECT key, value_json FROM site_settings')
      .all() as Array<{ key: string; value_json: string }>;
    const settings: Record<string, unknown> = {};
    for (const s of settingsRows) {
      settings[s.key] = JSON.parse(s.value_json);
    }

    const pricingRows = (
      ctx.sqlite.prepare('SELECT * FROM pricing_rules').all() as Array<Record<string, unknown>>
    ).map((p) => ({
      id: p.id,
      mode: p.mode,
      priceTry: Number(p.price_try),
      durationMinutes: p.duration_minutes === null ? null : Number(p.duration_minutes),
      isUntimed: Boolean(p.is_untimed),
      billingUnit: p.billing_unit,
      minStudents: Number(p.min_students),
      maxStudents: Number(p.max_students),
      notes: JSON.parse(String(p.notes_i18n_json)),
    }));

    const offerings = (
      ctx.sqlite
        .prepare('SELECT * FROM tutoring_offerings ORDER BY language_code ASC')
        .all() as Array<Record<string, unknown>>
    ).map((o) => ({
      id: o.id,
      languageCode: o.language_code,
      activeLevels: JSON.parse(String(o.active_levels_json)) as string[],
      onlineEnabled: Boolean(o.online_enabled),
      inPersonAntalyaEnabled: Boolean(o.in_person_antalya_enabled),
      smallGroupEnabled: Boolean(o.small_group_enabled),
      focusNote: JSON.parse(String(o.focus_note_i18n_json)),
    }));

    return c.json({
      contact: {
        phone: String(settings.contact_phone ?? config.defaultContactPhone),
        whatsappNumber: String(settings.whatsapp_number ?? config.defaultWhatsappNumber),
        location: settings.location_info,
      },
      paymentsEnabled: false,
      pricing: pricingRows,
      offerings,
    });
  });

  app.post('/api/tutoring/applications', formLimiter, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = tutoringApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors },
        400,
      );
    }

    const d = parsed.data;
    const id = `app_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO tutoring_applications (
          id, full_name, contact_info, language_code, current_level_estimate,
          preferred_format, lesson_mode, requested_first_free_class,
          goal_note, preferred_schedule, referred_by_code, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?)`,
      )
      .run(
        id,
        d.fullName,
        d.contactInfo,
        d.languageCode,
        d.currentLevelEstimate ?? null,
        d.preferredFormat,
        d.lessonMode,
        d.requestedFirstFreeClass ? 1 : 0,
        d.goalNote || null,
        d.preferredSchedule || null,
        d.referredByCode || null,
        now,
        now,
      );

    const waSetting = ctx.sqlite
      .prepare("SELECT value_json FROM site_settings WHERE key = 'whatsapp_number'")
      .get() as { value_json: string } | undefined;
    const waNum = waSetting ? JSON.parse(waSetting.value_json) : config.defaultWhatsappNumber;

    const modeLabel = d.lessonMode === 'ONE_TO_ONE' ? 'Birebir (500 TL / 60 dk)' : 'Küçük Grup 2–4 Kişi (250 TL/kişi / 60 dk)';
    const formatLabel = d.preferredFormat === 'ONLINE' ? 'Online (Meet / Zoom)' : 'Antalya Yüz Yüze';
    const waText = encodeURIComponent(
      `Merhaba Kamil Teacher, Teachers Kingdom üzerinden başvuru oluşturdum (Kod: ${id}).\n• Ad Soyad: ${d.fullName}\n• Dil: ${d.languageCode}\n• Format: ${formatLabel}\n• Yapı: ${modeLabel}`,
    );

    return c.json(
      {
        application: {
          id,
          status: 'NEW',
          createdAt: now,
          whatsappUrl: `https://wa.me/${waNum}?text=${waText}`,
        },
      },
      201,
    );
  });

  app.get('/api/tutoring/applications', requireRole('TEACHER', 'ADMIN'), (c) => {
    const rows = ctx.sqlite
      .prepare('SELECT * FROM tutoring_applications ORDER BY created_at DESC LIMIT 200')
      .all() as Array<Record<string, unknown>>;

    return c.json({
      applications: rows.map((r) => ({
        id: r.id,
        fullName: r.full_name,
        contactInfo: r.contact_info,
        languageCode: r.language_code,
        currentLevelEstimate: r.current_level_estimate,
        preferredFormat: r.preferred_format,
        lessonMode: r.lesson_mode,
        requestedFirstFreeClass: Boolean(r.requested_first_free_class),
        goalNote: r.goal_note,
        preferredSchedule: r.preferred_schedule,
        referredByCode: r.referred_by_code,
        status: r.status,
        adminNote: r.admin_note,
        createdAt: r.created_at,
      })),
    });
  });

  app.patch('/api/tutoring/pricing', requireRole('ADMIN'), async (c) => {
    const user = c.get('user')!;
    const body = await c.req.json().catch(() => null);
    const parsed = updatePricingSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors },
        400,
      );
    }

    const now = new Date().toISOString();
    ctx.sqlite
      .prepare(
        "UPDATE pricing_rules SET price_try = ?, updated_by = ?, updated_at = ? WHERE mode = 'ONE_TO_ONE'",
      )
      .run(parsed.data.oneToOnePriceTry, user.id, now);
    ctx.sqlite
      .prepare(
        "UPDATE pricing_rules SET price_try = ?, min_students = ?, max_students = ?, updated_by = ?, updated_at = ? WHERE mode = 'SMALL_GROUP'",
      )
      .run(
        parsed.data.smallGroupPriceTry,
        parsed.data.smallGroupMinStudents,
        parsed.data.smallGroupMaxStudents,
        user.id,
        now,
      );

    return c.json({ ok: true, pricing: parsed.data });
  });

  // ============================================================
  // ADMIN USERS (RBAC PROOF + PHASE 1 FOUNDATION)
  // ============================================================
  app.get('/api/admin/users', requireRole('ADMIN'), (c) => {
    const rows = ctx.sqlite
      .prepare(
        `SELECT id, email, display_name, role, is_minor, ui_locale, active_language_code,
                active_level_code, status, is_demo_account, created_at
         FROM users ORDER BY created_at DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    return c.json({
      users: rows.map((r) => ({
        id: r.id,
        email: r.email,
        displayName: r.display_name,
        role: r.role,
        isMinor: Boolean(r.is_minor),
        uiLocale: r.ui_locale,
        activeLanguageCode: r.active_language_code,
        activeLevelCode: r.active_level_code,
        status: r.status,
        isDemoAccount: Boolean(r.is_demo_account),
        createdAt: r.created_at,
      })),
    });
  });

  // ============================================================
  // BUG REPORTS
  // ============================================================
  app.post('/api/bug-reports', formLimiter, async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = bugReportSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors },
        400,
      );
    }

    const user = c.get('user');
    const id = `bug_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    ctx.sqlite
      .prepare(
        `INSERT INTO bug_reports (id, reporter_user_id, contact_email, page_url, category, description, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?, ?)`,
      )
      .run(
        id,
        user?.id ?? null,
        parsed.data.contactEmail || user?.email || null,
        parsed.data.pageUrl,
        parsed.data.category,
        parsed.data.description,
        now,
        now,
      );

    return c.json({ id, status: 'OPEN', createdAt: now }, 201);
  });

  // Mount Phase 2, Phase 3, Phase 4 & Phase 5 APIs
  app.route('/api', createLearningRoutes(ctx));
  app.route('/api', createAssessmentRoutes(ctx));
  app.route('/api', createStudioAdminRoutes(ctx));
  app.route('/api', createOperationsRoutes(ctx));

  // Optionally serve the pre-built SPA from the same single-process Node server (ideal for Railway Free 0.5 GB RAM)
  const shouldServeStatic = options.serveStaticWeb ?? config.serveStaticWeb;
  if (shouldServeStatic) {
    registerStaticWebRoutes(app, options.webDistDir ?? config.webDistDir);
  }

  app.onError((err, c) => {
    console.error('[API Error]', err);
    return c.json(
      { error: 'INTERNAL_ERROR', message: 'Beklenmeyen bir sunucu hatası oluştu.' },
      500,
    );
  });

  return app;
}
