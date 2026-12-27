import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull(), // STUDENT | TEACHER | ADMIN
  isMinor: integer('is_minor').notNull().default(0),
  uiLocale: text('ui_locale').notNull().default('tr'),
  activeLanguageCode: text('active_language_code').notNull().default('de-for-tr'),
  activeLevelCode: text('active_level_code').notNull().default('A1'),
  englishAccent: text('english_accent').notNull().default('British English'),
  theme: text('theme').notNull().default('light'),
  status: text('status').notNull().default('ACTIVE'),
  isDemoAccount: integer('is_demo_account').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: text('expires_at').notNull(),
  userAgent: text('user_agent'),
  createdAt: text('created_at').notNull(),
});

export const userConsents = sqliteTable('user_consents', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  consentType: text('consent_type').notNull(),
  granted: integer('granted').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

export const languages = sqliteTable('languages', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  targetLang: text('target_lang').notNull(),
  supportLang: text('support_lang').notNull(),
  nameI18nJson: text('name_i18n_json').notNull(),
  descriptionI18nJson: text('description_i18n_json').notNull(),
  accentOptionsJson: text('accent_options_json').notNull(),
});

export const cefrLevels = sqliteTable('cefr_levels', {
  id: text('id').primaryKey(),
  languageId: text('language_id').notNull(),
  code: text('code').notNull(),
  orderIndex: integer('order_index').notNull(),
  titleI18nJson: text('title_i18n_json').notNull(),
  canDoSummaryI18nJson: text('can_do_summary_i18n_json').notNull(),
  curriculumStatus: text('curriculum_status').notNull().default('SAMPLE_CORE'),
});

export const cefrDescriptors = sqliteTable('cefr_descriptors', {
  id: text('id').primaryKey(),
  levelId: text('level_id').notNull(),
  mode: text('mode').notNull(),
  scaleName: text('scale_name').notNull(),
  canDoI18nJson: text('can_do_i18n_json').notNull(),
});

export const units = sqliteTable('units', {
  id: text('id').primaryKey(),
  levelId: text('level_id').notNull(),
  slug: text('slug').notNull(),
  orderIndex: integer('order_index').notNull(),
  titleI18nJson: text('title_i18n_json').notNull(),
  themeI18nJson: text('theme_i18n_json').notNull(),
  canDoFocusI18nJson: text('can_do_focus_i18n_json').notNull(),
  status: text('status').notNull().default('PUBLISHED'),
  authorId: text('author_id'),
  approvedBy: text('approved_by'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const lessons = sqliteTable('lessons', {
  id: text('id').primaryKey(),
  unitId: text('unit_id').notNull(),
  orderIndex: integer('order_index').notNull(),
  titleI18nJson: text('title_i18n_json').notNull(),
  objectiveI18nJson: text('objective_i18n_json').notNull(),
  grammarNoteJson: text('grammar_note_json'),
  status: text('status').notNull().default('PUBLISHED'),
  createdAt: text('created_at').notNull(),
});

export const activities = sqliteTable('activities', {
  id: text('id').primaryKey(),
  lessonId: text('lesson_id').notNull(),
  moduleType: text('module_type').notNull(),
  orderIndex: integer('order_index').notNull().default(1),
  titleI18nJson: text('title_i18n_json').notNull(),
  instructionsI18nJson: text('instructions_i18n_json').notNull(),
  payloadJson: text('payload_json').notNull(),
  transcriptLockedText: text('transcript_locked_text'),
  audioAssetUrl: text('audio_asset_url'),
  status: text('status').notNull().default('PUBLISHED'),
  createdAt: text('created_at').notNull(),
});

export const questions = sqliteTable('questions', {
  id: text('id').primaryKey(),
  activityId: text('activity_id').notNull(),
  orderIndex: integer('order_index').notNull().default(1),
  questionType: text('question_type').notNull(),
  promptJson: text('prompt_json').notNull(),
  optionsJson: text('options_json'),
  correctAnswerJson: text('correct_answer_json').notNull(),
  explanationI18nJson: text('explanation_i18n_json').notNull(),
  skillTag: text('skill_tag').notNull(),
});

export const vocabularyItems = sqliteTable('vocabulary_items', {
  id: text('id').primaryKey(),
  unitId: text('unit_id').notNull(),
  languageId: text('language_id').notNull(),
  levelCode: text('level_code').notNull(),
  term: text('term').notNull(),
  article: text('article'),
  plural: text('plural'),
  phoneticIpa: text('phonetic_ipa'),
  translationI18nJson: text('translation_i18n_json').notNull(),
  exampleSentence: text('example_sentence').notNull(),
  exampleTranslationI18nJson: text('example_translation_i18n_json').notNull(),
  topicTag: text('topic_tag').notNull(),
  audioAssetUrl: text('audio_asset_url'),
});

export const vocabularyReviews = sqliteTable('vocabulary_reviews', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  vocabularyId: text('vocabulary_id').notNull(),
  easeFactor: real('ease_factor').notNull().default(2.5),
  intervalDays: integer('interval_days').notNull().default(0),
  repetitions: integer('repetitions').notNull().default(0),
  lastQuality: integer('last_quality'),
  nextReviewAt: text('next_review_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const siteSettings = sqliteTable('site_settings', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedBy: text('updated_by'),
  updatedAt: text('updated_at').notNull(),
});

export const pricingRules = sqliteTable('pricing_rules', {
  id: text('id').primaryKey(),
  mode: text('mode').notNull().unique(),
  priceTry: integer('price_try').notNull(),
  durationMinutes: integer('duration_minutes'),
  isUntimed: integer('is_untimed').notNull().default(0),
  billingUnit: text('billing_unit').notNull(),
  minStudents: integer('min_students').notNull().default(1),
  maxStudents: integer('max_students').notNull().default(1),
  notesI18nJson: text('notes_i18n_json').notNull(),
  updatedBy: text('updated_by'),
  updatedAt: text('updated_at').notNull(),
});

export const tutoringOfferings = sqliteTable('tutoring_offerings', {
  id: text('id').primaryKey(),
  languageCode: text('language_code').notNull().unique(),
  activeLevelsJson: text('active_levels_json').notNull(),
  onlineEnabled: integer('online_enabled').notNull().default(1),
  inPersonAntalyaEnabled: integer('in_person_antalya_enabled').notNull().default(1),
  smallGroupEnabled: integer('small_group_enabled').notNull().default(1),
  focusNoteI18nJson: text('focus_note_i18n_json').notNull(),
  updatedBy: text('updated_by'),
  updatedAt: text('updated_at').notNull(),
});

export const tutoringApplications = sqliteTable('tutoring_applications', {
  id: text('id').primaryKey(),
  fullName: text('full_name').notNull(),
  contactInfo: text('contact_info').notNull(),
  languageCode: text('language_code').notNull(),
  currentLevelEstimate: text('current_level_estimate'),
  preferredFormat: text('preferred_format').notNull(),
  lessonMode: text('lesson_mode').notNull(),
  requestedFirstFreeClass: integer('requested_first_free_class').notNull().default(1),
  goalNote: text('goal_note'),
  preferredSchedule: text('preferred_schedule'),
  referredByCode: text('referred_by_code'),
  status: text('status').notNull().default('NEW'),
  adminNote: text('admin_note'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const bugReports = sqliteTable('bug_reports', {
  id: text('id').primaryKey(),
  reporterUserId: text('reporter_user_id'),
  contactEmail: text('contact_email'),
  pageUrl: text('page_url').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('OPEN'),
  adminNote: text('admin_note'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
