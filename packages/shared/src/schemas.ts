import { z } from 'zod';
import {
  CEFR_LEVELS,
  CONSENT_TYPES,
  isForbiddenPreA1,
  LANGUAGE_TRACK_CODES,
  UI_LOCALES,
  USER_ROLES,
} from './cefr.js';

export const cefrLevelSchema = z
  .string()
  .refine((val) => !isForbiddenPreA1(val), {
    message: 'Pre-A1 seviyesi desteklenmemektedir. Yalnızca A1–C2 seviyeleri geçerlidir.',
  })
  .pipe(z.enum(CEFR_LEVELS));

export const languageTrackSchema = z.enum(LANGUAGE_TRACK_CODES);
export const uiLocaleSchema = z.enum(UI_LOCALES);
export const userRoleSchema = z.enum(USER_ROLES);
export const consentTypeSchema = z.enum(CONSENT_TYPES);

export const registerSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(2).max(80),
  uiLocale: uiLocaleSchema.optional().default('tr'),
  activeLanguageCode: languageTrackSchema.optional().default('de-for-tr'),
  activeLevelCode: cefrLevelSchema.optional().default('A1'),
  isMinor: z.boolean().optional().default(false),
  guardianApproved: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

export const updatePreferencesSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  uiLocale: uiLocaleSchema.optional(),
  activeLanguageCode: languageTrackSchema.optional(),
  activeLevelCode: cefrLevelSchema.optional(),
  theme: z.enum(['light', 'dark']).optional(),
  englishAccent: z.enum(['British English', 'American English']).optional(),
});

export const updateConsentSchema = z.object({
  consentType: consentTypeSchema,
  granted: z.boolean(),
});

export const tutoringApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  contactInfo: z.string().trim().min(5).max(160),
  languageCode: languageTrackSchema,
  currentLevelEstimate: cefrLevelSchema.optional(),
  preferredFormat: z.enum(['ONLINE', 'IN_PERSON_ANTALYA']),
  lessonMode: z.enum(['ONE_TO_ONE', 'SMALL_GROUP']),
  requestedFirstFreeClass: z.boolean().optional().default(true),
  goalNote: z.string().trim().max(1000).optional().default(''),
  preferredSchedule: z.string().trim().max(300).optional().default(''),
  referredByCode: z.string().trim().max(40).optional().default(''),
});

export const bugReportSchema = z.object({
  pageUrl: z.string().trim().min(1).max(300),
  category: z.enum(['BUG', 'CONTENT_ERROR', 'ACCESSIBILITY', 'FEATURE_REQUEST']),
  description: z.string().trim().min(10).max(2000),
  contactEmail: z.string().trim().email().max(160).optional().or(z.literal('')),
});

export const updatePricingSchema = z.object({
  oneToOnePriceTry: z.number().int().min(100).max(20000),
  smallGroupPriceTry: z.number().int().min(50).max(10000),
  smallGroupMinStudents: z.number().int().min(2).max(4).optional().default(2),
  smallGroupMaxStudents: z.number().int().min(2).max(6).optional().default(4),
});
