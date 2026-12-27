import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  sessionSecret:
    process.env.SESSION_SECRET ??
    'dev-only-teachers-kingdom-session-secret-change-in-prod',
  sessionCookieName: process.env.SESSION_COOKIE_NAME ?? 'tk_session',
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS ?? 14),
  databaseUrl:
    process.env.DATABASE_URL ??
    path.resolve(__dirname, '../../../data/teachers-kingdom.db'),
  defaultContactPhone: process.env.DEFAULT_CONTACT_PHONE ?? '+90 505 099 07 43',
  defaultWhatsappNumber: process.env.DEFAULT_WHATSAPP_NUMBER ?? '905050990743',
  defaultOneToOnePriceTry: Number(process.env.DEFAULT_ONE_TO_ONE_PRICE_TRY ?? 500),
  defaultSmallGroupPriceTry: Number(process.env.DEFAULT_SMALL_GROUP_PRICE_TRY ?? 250),
  paymentsEnabled: false, // Hard-disabled until explicit owner approval
  aiProvider: process.env.AI_PROVIDER ?? 'local',
  aiApiKey: process.env.AI_API_KEY ?? '',
  aiModel: process.env.AI_MODEL ?? '',
  gaMeasurementId: process.env.GA_MEASUREMENT_ID ?? '',
};
