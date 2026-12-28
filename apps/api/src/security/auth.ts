import crypto from 'node:crypto';
import type { Context, MiddlewareHandler } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { UserRole, UiLocale, LanguageTrackCode, CefrLevel } from '@tk/shared';
import { config } from '../config.js';
import type { DbContext } from '../db/connection.js';
import { generateOpaqueToken, hashToken } from './password.js';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  isMinor: boolean;
  uiLocale: UiLocale;
  activeLanguageCode: LanguageTrackCode;
  activeLevelCode: CefrLevel;
  englishAccent: string;
  theme: 'light' | 'dark';
  status: string;
  isDemoAccount: boolean;
}

export type AppVariables = {
  user: AuthUser | null;
  sessionId: string | null;
};

function getCookieDeleteOptions() {
  return {
    path: '/',
    ...(config.cookieDomain ? { domain: config.cookieDomain } : {}),
  };
}

export function createSession(
  ctx: DbContext,
  c: Context,
  userId: string,
  options: { isProduction?: boolean } = {},
): { sessionId: string; expiresAt: string } {
  const token = generateOpaqueToken();
  const tokenHash = hashToken(token);
  const sessionId = `ses_${crypto.randomUUID()}`;
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = new Date(
    now.getTime() + config.sessionTtlDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  // Prune already-expired sessions for this account on sign-in
  ctx.sqlite
    .prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?')
    .run(userId, nowIso);

  ctx.sqlite
    .prepare(
      'INSERT INTO sessions (id, user_id, token_hash, expires_at, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(
      sessionId,
      userId,
      tokenHash,
      expiresAt,
      c.req.header('user-agent')?.slice(0, 200) ?? null,
      nowIso,
    );

  const isProd = options.isProduction ?? config.isProduction;
  setCookie(c, config.sessionCookieName, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isProd && !config.allowInsecureHttp,
    path: '/',
    maxAge: config.sessionTtlDays * 24 * 60 * 60,
    ...(config.cookieDomain ? { domain: config.cookieDomain } : {}),
  });

  return { sessionId, expiresAt };
}

export function destroySession(ctx: DbContext, c: Context): void {
  const token = getCookie(c, config.sessionCookieName);
  if (token) {
    ctx.sqlite.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
  }
  deleteCookie(c, config.sessionCookieName, getCookieDeleteOptions());
}

export function destroyAllUserSessions(
  ctx: DbContext,
  userId: string,
  c?: Context,
): number {
  const result = ctx.sqlite.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  if (c) {
    deleteCookie(c, config.sessionCookieName, getCookieDeleteOptions());
  }
  return Number(result.changes ?? 0);
}

export function attachAuthMiddleware(
  ctx: DbContext,
  options: { isProduction?: boolean } = {},
): MiddlewareHandler<{ Variables: AppVariables }> {
  const isProd = options.isProduction ?? config.isProduction;

  return async (c, next) => {
    c.set('user', null);
    c.set('sessionId', null);

    const token = getCookie(c, config.sessionCookieName);
    if (token) {
      const tokenHash = hashToken(token);
      const row = ctx.sqlite
        .prepare(
          `SELECT s.id AS session_id, s.expires_at, u.id, u.email, u.display_name, u.role,
                  u.is_minor, u.ui_locale, u.active_language_code, u.active_level_code,
                  u.english_accent, u.theme, u.status, u.is_demo_account
           FROM sessions s
           JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = ?`,
        )
        .get(tokenHash) as Record<string, unknown> | undefined;

      if (row) {
        const expired = new Date(String(row.expires_at)).getTime() <= Date.now();
        const blockedDemo = isProd && Boolean(row.is_demo_account);
        if (expired || row.status !== 'ACTIVE' || blockedDemo) {
          ctx.sqlite.prepare('DELETE FROM sessions WHERE id = ?').run(String(row.session_id));
          deleteCookie(c, config.sessionCookieName, getCookieDeleteOptions());
        } else {
          c.set('sessionId', String(row.session_id));
          c.set('user', {
            id: String(row.id),
            email: String(row.email),
            displayName: String(row.display_name),
            role: row.role as UserRole,
            isMinor: Boolean(row.is_minor),
            uiLocale: row.ui_locale as UiLocale,
            activeLanguageCode: row.active_language_code as LanguageTrackCode,
            activeLevelCode: row.active_level_code as CefrLevel,
            englishAccent: String(row.english_accent),
            theme: row.theme as 'light' | 'dark',
            status: String(row.status),
            isDemoAccount: Boolean(row.is_demo_account),
          });
        }
      }
    }

    await next();
  };
}

export const requireAuth: MiddlewareHandler<{ Variables: AppVariables }> = async (
  c,
  next,
) => {
  if (!c.get('user')) {
    return c.json(
      { error: 'UNAUTHORIZED', message: 'Bu işlem için giriş yapmanız gerekmektedir.' },
      401,
    );
  }
  await next();
};

export function requireRole(
  ...allowedRoles: UserRole[]
): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const user = c.get('user');
    if (!user) {
      return c.json(
        { error: 'UNAUTHORIZED', message: 'Bu işlem için giriş yapmanız gerekmektedir.' },
        401,
      );
    }
    if (!allowedRoles.includes(user.role)) {
      return c.json(
        {
          error: 'FORBIDDEN',
          message: 'Bu kaynağa erişim yetkiniz bulunmamaktadır.',
        },
        403,
      );
    }
    await next();
  };
}
