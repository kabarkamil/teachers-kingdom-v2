import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const isProduction = process.env.NODE_ENV === 'production';

export interface AppConfig {
  nodeEnv: string;
  isProduction: boolean;
  port: number;
  webOrigin: string;
  sessionSecret: string;
  sessionCookieName: string;
  sessionTtlDays: number;
  cookieDomain: string | undefined;
  trustProxy: boolean;
  allowInsecureHttp: boolean;
  seedDemoUsers: boolean;
  dataDir: string | undefined;
  databaseUrl: string;
  serveStaticWeb: boolean;
  webDistDir: string;
  noindexSite: boolean;
  stagingAccessUser: string;
  stagingAccessPassword: string;
  bootstrapAdminEmail: string;
  bootstrapAdminPassword: string;
  bootstrapAdminName: string;
  defaultContactPhone: string;
  defaultWhatsappNumber: string;
  defaultOneToOnePriceTry: number;
  defaultSmallGroupPriceTry: number;
  paymentsEnabled: false;
  paymentsEnabledEnv: string;
  aiProvider: string;
  aiApiKey: string;
  aiModel: string;
  gaMeasurementId: string;
}

const configuredDataDir = process.env.DATA_DIR?.trim() || undefined;

export const config: AppConfig = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction,
  port: Number(process.env.PORT ?? 4000),
  webOrigin: (process.env.WEB_ORIGIN ?? 'http://localhost:5173').trim(),
  sessionSecret:
    process.env.SESSION_SECRET ??
    'dev-only-teachers-kingdom-session-secret-change-in-prod',
  sessionCookieName: process.env.SESSION_COOKIE_NAME ?? 'tk_session',
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS ?? 14),
  cookieDomain: process.env.COOKIE_DOMAIN?.trim() || undefined,
  trustProxy: process.env.TRUST_PROXY === 'true',
  allowInsecureHttp: process.env.ALLOW_INSECURE_HTTP === 'true',
  // Demo accounts default to OFF in production, ON only in non-production unless overridden
  seedDemoUsers:
    process.env.SEED_DEMO_USERS !== undefined
      ? process.env.SEED_DEMO_USERS === 'true'
      : !isProduction,
  dataDir: configuredDataDir,
  databaseUrl:
    process.env.DATABASE_URL?.trim() ||
    (configuredDataDir
      ? path.join(configuredDataDir, 'teachers-kingdom.db')
      : path.resolve(__dirname, '../../../data/teachers-kingdom.db')),
  serveStaticWeb:
    process.env.SERVE_STATIC_WEB !== undefined
      ? process.env.SERVE_STATIC_WEB === 'true'
      : isProduction,
  webDistDir:
    process.env.WEB_DIST_DIR?.trim() || path.resolve(__dirname, '../../web/dist'),
  noindexSite: process.env.NOINDEX_SITE === 'true',
  stagingAccessUser: process.env.STAGING_ACCESS_USER?.trim() ?? '',
  stagingAccessPassword: process.env.STAGING_ACCESS_PASSWORD ?? '',
  bootstrapAdminEmail: process.env.BOOTSTRAP_ADMIN_EMAIL?.trim() ?? '',
  bootstrapAdminPassword: process.env.BOOTSTRAP_ADMIN_PASSWORD ?? '',
  bootstrapAdminName: process.env.BOOTSTRAP_ADMIN_NAME?.trim() ?? '',
  defaultContactPhone: process.env.DEFAULT_CONTACT_PHONE ?? '+90 505 099 07 43',
  defaultWhatsappNumber: process.env.DEFAULT_WHATSAPP_NUMBER ?? '905050990743',
  defaultOneToOnePriceTry: Number(process.env.DEFAULT_ONE_TO_ONE_PRICE_TRY ?? 500),
  defaultSmallGroupPriceTry: Number(process.env.DEFAULT_SMALL_GROUP_PRICE_TRY ?? 250),
  paymentsEnabled: false, // Hard-disabled until explicit owner approval
  paymentsEnabledEnv: (process.env.PAYMENTS_ENABLED ?? 'false').trim().toLowerCase(),
  aiProvider: process.env.AI_PROVIDER ?? 'local',
  aiApiKey: process.env.AI_API_KEY ?? '',
  aiModel: process.env.AI_MODEL ?? '',
  gaMeasurementId: process.env.GA_MEASUREMENT_ID ?? '',
};

const FORBIDDEN_SECRET_SUBSTRINGS = [
  'dev-only',
  'replace-with',
  'changeme',
  'secret-in-production',
];

export function parseAllowedOrigins(webOrigin: string, isProd: boolean): Set<string> {
  const allowed = new Set<string>();
  for (const part of webOrigin.split(',')) {
    const trimmed = part.trim().replace(/\/+$/, '');
    if (trimmed) allowed.add(trimmed);
  }
  if (!isProd) {
    allowed.add('http://localhost:5173');
    allowed.add('http://127.0.0.1:5173');
    allowed.add('http://localhost:4173');
  }
  return allowed;
}

export function validateProductionConfig(cfg: AppConfig = config): { ok: true } {
  const errors: string[] = [];

  if (cfg.paymentsEnabledEnv === 'true') {
    errors.push(
      'PAYMENTS_ENABLED must remain false until explicit owner approval and payment gateway integration.',
    );
  }

  if (Number.isNaN(cfg.port) || cfg.port <= 0 || cfg.port > 65535) {
    errors.push('PORT must be a valid TCP port between 1 and 65535.');
  }

  if (Number.isNaN(cfg.sessionTtlDays) || cfg.sessionTtlDays < 1 || cfg.sessionTtlDays > 90) {
    errors.push('SESSION_TTL_DAYS must be between 1 and 90 days.');
  }

  if (cfg.isProduction) {
    const secret = cfg.sessionSecret.trim();
    const lowerSecret = secret.toLowerCase();
    if (
      secret.length < 32 ||
      FORBIDDEN_SECRET_SUBSTRINGS.some((s) => lowerSecret.includes(s))
    ) {
      errors.push(
        'SESSION_SECRET must be at least 32 random characters and cannot use development/placeholder values in production.',
      );
    }

    const origins = cfg.webOrigin
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (origins.length === 0) {
      errors.push('WEB_ORIGIN must be explicitly set in production.');
    } else if (!cfg.allowInsecureHttp && origins.some((o) => !o.startsWith('https://'))) {
      errors.push(
        'WEB_ORIGIN must use https:// in production (unless ALLOW_INSECURE_HTTP=true is explicitly set for local preview testing).',
      );
    }

    if (cfg.seedDemoUsers) {
      errors.push(
        'SEED_DEMO_USERS=true is forbidden in production. Create real accounts via `npm run create-admin`.',
      );
    }
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n- ${errors.join('\n- ')}`);
  }

  return { ok: true };
}
