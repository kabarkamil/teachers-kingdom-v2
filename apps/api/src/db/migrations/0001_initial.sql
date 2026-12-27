-- Teachers Kingdom Education Universe v2.0 — Initial Relational Schema
-- Standard SQLite / PostgreSQL-portable relational tables.
-- Strict CEFR constraint: ONLY A1, A2, B1, B2, C1, C2 are allowed (NO Pre-A1).

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('STUDENT', 'TEACHER', 'ADMIN')),
  is_minor INTEGER NOT NULL DEFAULT 0 CHECK (is_minor IN (0, 1)),
  ui_locale TEXT NOT NULL DEFAULT 'tr' CHECK (ui_locale IN ('tr', 'en', 'de')),
  active_language_code TEXT NOT NULL DEFAULT 'de-for-tr' CHECK (active_language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  active_level_code TEXT NOT NULL DEFAULT 'A1' CHECK (active_level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  english_accent TEXT NOT NULL DEFAULT 'British English',
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
  is_demo_account INTEGER NOT NULL DEFAULT 0 CHECK (is_demo_account IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  user_agent TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);

CREATE TABLE IF NOT EXISTS user_consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('MICROPHONE_RECORDING', 'ANALYTICS', 'AI_COACHING', 'MINOR_GUARDIAN')),
  granted INTEGER NOT NULL DEFAULT 0 CHECK (granted IN (0, 1)),
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, consent_type)
);

-- ============================================================
-- CURRICULUM HIERARCHY: language -> level -> unit -> lesson -> activity -> question
-- ============================================================

CREATE TABLE IF NOT EXISTS languages (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  target_lang TEXT NOT NULL CHECK (target_lang IN ('en', 'de', 'tr')),
  support_lang TEXT NOT NULL CHECK (support_lang IN ('tr', 'en')),
  name_i18n_json TEXT NOT NULL,
  description_i18n_json TEXT NOT NULL,
  accent_options_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cefr_levels (
  id TEXT PRIMARY KEY,
  language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  order_index INTEGER NOT NULL CHECK (order_index BETWEEN 1 AND 6),
  title_i18n_json TEXT NOT NULL,
  can_do_summary_i18n_json TEXT NOT NULL,
  curriculum_status TEXT NOT NULL DEFAULT 'SAMPLE_CORE' CHECK (curriculum_status IN ('SAMPLE_CORE', 'EXPANDING', 'FULL')),
  UNIQUE(language_id, code)
);

CREATE TABLE IF NOT EXISTS cefr_descriptors (
  id TEXT PRIMARY KEY,
  level_id TEXT NOT NULL REFERENCES cefr_levels(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('RECEPTION', 'PRODUCTION', 'INTERACTION', 'MEDIATION')),
  scale_name TEXT NOT NULL,
  can_do_i18n_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_descriptors_level ON cefr_descriptors(level_id);

CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  level_id TEXT NOT NULL REFERENCES cefr_levels(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  title_i18n_json TEXT NOT NULL,
  theme_i18n_json TEXT NOT NULL,
  can_do_focus_i18n_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED')),
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(level_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_units_level ON units(level_id);

CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  title_i18n_json TEXT NOT NULL,
  objective_i18n_json TEXT NOT NULL,
  grammar_note_json TEXT,
  status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lessons_unit ON lessons(unit_id);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  module_type TEXT NOT NULL CHECK (module_type IN (
    'VOCABULARY', 'GRAMMAR', 'LISTENING', 'READING', 'WRITING',
    'SPEAKING', 'MEDIATION', 'KARAOKE', 'CHARADES', 'ARENA', 'QUIZ'
  )),
  order_index INTEGER NOT NULL DEFAULT 1,
  title_i18n_json TEXT NOT NULL,
  instructions_i18n_json TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  transcript_locked_text TEXT,
  audio_asset_url TEXT,
  status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activities_lesson ON activities(lesson_id);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 1,
  question_type TEXT NOT NULL CHECK (question_type IN ('MCQ', 'FILL_BLANK', 'MATCH', 'ORDER', 'SHORT_TEXT', 'OPEN_RUBRIC')),
  prompt_json TEXT NOT NULL,
  options_json TEXT,
  correct_answer_json TEXT NOT NULL,
  explanation_i18n_json TEXT NOT NULL,
  skill_tag TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_questions_activity ON questions(activity_id);

CREATE TABLE IF NOT EXISTS vocabulary_items (
  id TEXT PRIMARY KEY,
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  term TEXT NOT NULL,
  article TEXT,
  plural TEXT,
  phonetic_ipa TEXT,
  translation_i18n_json TEXT NOT NULL,
  example_sentence TEXT NOT NULL,
  example_translation_i18n_json TEXT NOT NULL,
  topic_tag TEXT NOT NULL,
  audio_asset_url TEXT
);
CREATE INDEX IF NOT EXISTS idx_vocab_lang_level ON vocabulary_items(language_id, level_code);

CREATE TABLE IF NOT EXISTS vocabulary_reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocabulary_id TEXT NOT NULL REFERENCES vocabulary_items(id) ON DELETE CASCADE,
  ease_factor REAL NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  last_quality INTEGER,
  next_review_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, vocabulary_id)
);

CREATE TABLE IF NOT EXISTS karaoke_tracks (
  id TEXT PRIMARY KEY,
  language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  title TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL,
  bpm INTEGER NOT NULL DEFAULT 96,
  audio_asset_url TEXT NOT NULL,
  synced_lines_json TEXT NOT NULL,
  license_note TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PUBLISHED'
);

CREATE TABLE IF NOT EXISTS charades_cards (
  id TEXT PRIMARY KEY,
  language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  category TEXT NOT NULL,
  target_word TEXT NOT NULL,
  article TEXT,
  hints_i18n_json TEXT NOT NULL,
  svg_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PUBLISHED'
);

CREATE TABLE IF NOT EXISTS dijipedi_articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners', 'all')),
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  topic TEXT NOT NULL,
  title_i18n_json TEXT NOT NULL,
  summary_i18n_json TEXT NOT NULL,
  body_i18n_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED')),
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ============================================================
-- LEARNER PROGRESS, ATTEMPTS, EXAMS, ARENA & PERSONAL TRAINER
-- ============================================================

CREATE TABLE IF NOT EXISTS user_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  unit_id TEXT NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
  best_score REAL NOT NULL DEFAULT 0,
  attempts_count INTEGER NOT NULL DEFAULT 1,
  completed_at TEXT NOT NULL,
  UNIQUE(user_id, activity_id)
);

CREATE TABLE IF NOT EXISTS activity_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  submitted_answers_json TEXT NOT NULL,
  score REAL NOT NULL,
  max_score REAL NOT NULL,
  transcript_unlocked INTEGER NOT NULL DEFAULT 0 CHECK (transcript_unlocked IN (0, 1)),
  feedback_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mistakes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  skill_tag TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  prompt_snapshot TEXT NOT NULL,
  user_answer TEXT NOT NULL,
  expected_answer TEXT NOT NULL,
  explanation_text TEXT NOT NULL,
  resolved_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('VOCAB', 'DIJIPEDI', 'ACTIVITY', 'UNIT')),
  entity_id TEXT NOT NULL,
  label_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, entity_type, entity_id)
);

CREATE TABLE IF NOT EXISTS writing_submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  content_text TEXT NOT NULL,
  word_count INTEGER NOT NULL,
  auto_feedback_json TEXT NOT NULL,
  teacher_feedback TEXT,
  teacher_reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS speaking_recordings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  consent_verified INTEGER NOT NULL CHECK (consent_verified IN (0, 1)),
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  transcript_self_note TEXT,
  audio_file_path TEXT,
  teacher_feedback TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exam_definitions (
  id TEXT PRIMARY KEY,
  language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  exam_type TEXT NOT NULL CHECK (exam_type IN ('PLACEMENT', 'LEVEL_TIMED', 'SKILL_CHECK')),
  title_i18n_json TEXT NOT NULL,
  description_i18n_json TEXT NOT NULL,
  time_limit_seconds INTEGER NOT NULL,
  pass_percent INTEGER NOT NULL DEFAULT 65,
  status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED')),
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exam_questions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exam_definitions(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  skill_tag TEXT NOT NULL,
  level_weight TEXT NOT NULL CHECK (level_weight IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  prompt_text TEXT NOT NULL,
  options_json TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  explanation_i18n_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exam_definitions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  submitted_at TEXT,
  answers_json TEXT,
  score_percent REAL,
  skill_breakdown_json TEXT,
  estimated_level_note TEXT,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED'))
);

CREATE TABLE IF NOT EXISTS arena_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  score INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS trainer_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  goal_text TEXT,
  awaiting_answer INTEGER NOT NULL DEFAULT 0 CHECK (awaiting_answer IN (0, 1)),
  current_question_json TEXT,
  engine_mode TEXT NOT NULL DEFAULT 'LOCAL_PEDAGOGICAL',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS trainer_turns (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES trainer_sessions(id) ON DELETE CASCADE,
  turn_index INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  skill_tag TEXT NOT NULL,
  expected_hint TEXT NOT NULL,
  student_answer TEXT,
  is_correct INTEGER,
  feedback_reason TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS trainer_recommendations (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT REFERENCES trainer_sessions(id) ON DELETE SET NULL,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  recommendation_text TEXT NOT NULL,
  focus_skill TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_TEACHER' CHECK (status IN ('PENDING_TEACHER', 'APPROVED', 'EDITED', 'DISMISSED')),
  teacher_note TEXT,
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ============================================================
-- CLASSES, ASSIGNMENTS, CONTENT MODERATION & BUG REPORTS
-- ============================================================

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  level_code TEXT NOT NULL CHECK (level_code IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  invite_code TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS class_memberships (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL,
  UNIQUE(class_id, student_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL,
  skill_tag TEXT NOT NULL,
  activity_id TEXT REFERENCES activities(id) ON DELETE SET NULL,
  due_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  submission_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('SUBMITTED', 'REVIEWED', 'NEEDS_REVISION')),
  teacher_feedback TEXT,
  skill_score INTEGER,
  submitted_at TEXT NOT NULL,
  reviewed_at TEXT,
  UNIQUE(assignment_id, student_id)
);

CREATE TABLE IF NOT EXISTS content_review_logs (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('SUBMITTED', 'APPROVED', 'REJECTED')),
  actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bug_reports (
  id TEXT PRIMARY KEY,
  reporter_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  contact_email TEXT,
  page_url TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('BUG', 'CONTENT_ERROR', 'ACCESSIBILITY', 'FEATURE_REQUEST')),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
  admin_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ============================================================
-- PRIVATE TUTORING, PRICING, FIRST FREE CLASS & OPERATIONS
-- ============================================================

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pricing_rules (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL UNIQUE CHECK (mode IN ('ONE_TO_ONE', 'SMALL_GROUP', 'FIRST_FREE')),
  price_try INTEGER NOT NULL CHECK (price_try >= 0),
  duration_minutes INTEGER, -- NULL for untimed FIRST_FREE
  is_untimed INTEGER NOT NULL DEFAULT 0 CHECK (is_untimed IN (0, 1)),
  billing_unit TEXT NOT NULL CHECK (billing_unit IN ('PER_LESSON', 'PER_STUDENT_PER_LESSON', 'FREE_INTRO')),
  min_students INTEGER NOT NULL DEFAULT 1,
  max_students INTEGER NOT NULL DEFAULT 1,
  notes_i18n_json TEXT NOT NULL,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tutoring_offerings (
  id TEXT PRIMARY KEY,
  language_code TEXT NOT NULL UNIQUE CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  active_levels_json TEXT NOT NULL, -- Teacher-configured real tutoring levels, independent of mandatory digital A1-C2
  online_enabled INTEGER NOT NULL DEFAULT 1 CHECK (online_enabled IN (0, 1)),
  in_person_antalya_enabled INTEGER NOT NULL DEFAULT 1 CHECK (in_person_antalya_enabled IN (0, 1)),
  small_group_enabled INTEGER NOT NULL DEFAULT 1 CHECK (small_group_enabled IN (0, 1)),
  focus_note_i18n_json TEXT NOT NULL,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tutoring_applications (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  contact_info TEXT NOT NULL,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  current_level_estimate TEXT CHECK (current_level_estimate IS NULL OR current_level_estimate IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  preferred_format TEXT NOT NULL CHECK (preferred_format IN ('ONLINE', 'IN_PERSON_ANTALYA')),
  lesson_mode TEXT NOT NULL CHECK (lesson_mode IN ('ONE_TO_ONE', 'SMALL_GROUP')),
  requested_first_free_class INTEGER NOT NULL DEFAULT 1 CHECK (requested_first_free_class IN (0, 1)),
  goal_note TEXT,
  preferred_schedule TEXT,
  referred_by_code TEXT,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'CONTACTED', 'FFC_SCHEDULED', 'ENROLLED', 'CLOSED')),
  admin_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ffc_books (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  level_band TEXT NOT NULL CHECK (level_band IN ('A1-A2', 'B1+')),
  edition_locale TEXT NOT NULL CHECK (edition_locale IN ('tr', 'en', 'de')),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  sample_topic TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT 'v1.0'
);

CREATE TABLE IF NOT EXISTS ffc_sections (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES ffc_books(id) ON DELETE CASCADE,
  stage_number INTEGER NOT NULL CHECK (stage_number BETWEEN 1 AND 9),
  section_code TEXT NOT NULL, -- 1.1 .. 9.5 (60 sections per book)
  order_index INTEGER NOT NULL,
  stage_title TEXT NOT NULL,
  section_title TEXT NOT NULL,
  body_text TEXT NOT NULL,
  prompt_text TEXT NOT NULL,
  interactive_type TEXT NOT NULL DEFAULT 'TEXT' CHECK (interactive_type IN ('TEXT', 'MCQ', 'READING', 'LISTENING_PROMPT', 'ERROR_CORRECTION')),
  options_json TEXT,
  UNIQUE(book_id, section_code)
);

CREATE TABLE IF NOT EXISTS ffc_answer_keys (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL UNIQUE REFERENCES ffc_books(id) ON DELETE CASCADE,
  listening_script_3_5 TEXT NOT NULL,
  answers_json TEXT NOT NULL,
  evaluation_guide TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ffc_sessions (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES ffc_books(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  guest_token TEXT,
  responses_json TEXT NOT NULL,
  exercises_submitted_at TEXT,
  answer_key_unlocked INTEGER NOT NULL DEFAULT 0 CHECK (answer_key_unlocked IN (0, 1)),
  teacher_approved_unlock INTEGER NOT NULL DEFAULT 0 CHECK (teacher_approved_unlock IN (0, 1)),
  teacher_notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_tutoring_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  current_level TEXT NOT NULL CHECK (current_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  preferred_format TEXT NOT NULL CHECK (preferred_format IN ('ONLINE', 'IN_PERSON_ANTALYA')),
  lesson_mode TEXT NOT NULL CHECK (lesson_mode IN ('ONE_TO_ONE', 'SMALL_GROUP')),
  purchased_credits INTEGER NOT NULL DEFAULT 0,
  completed_paid_count INTEGER NOT NULL DEFAULT 0,
  remaining_credits INTEGER NOT NULL DEFAULT 0,
  referral_code TEXT NOT NULL UNIQUE,
  referred_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  referral_reward_granted INTEGER NOT NULL DEFAULT 0 CHECK (referral_reward_granted IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'COMPLETED')),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_bookings (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language_code TEXT NOT NULL CHECK (language_code IN ('en-for-tr', 'de-for-tr', 'tr-for-foreigners')),
  format TEXT NOT NULL CHECK (format IN ('ONLINE', 'IN_PERSON_ANTALYA')),
  lesson_mode TEXT NOT NULL CHECK (lesson_mode IN ('ONE_TO_ONE', 'SMALL_GROUP')),
  lesson_type TEXT NOT NULL CHECK (lesson_type IN ('PAID_60', 'FIRST_FREE', 'SUPPORT_FREE', 'LOYALTY_FREE', 'REFERRAL_FREE')),
  scheduled_start_at TEXT NOT NULL,
  duration_minutes INTEGER, -- NULL for untimed FIRST_FREE
  is_untimed INTEGER NOT NULL DEFAULT 0 CHECK (is_untimed IN (0, 1)),
  unit_price_try INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED_FREE_24H', 'CANCELLED_LATE_CHARGED', 'NO_SHOW_CHARGED')),
  credit_delta INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS free_class_ledger (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('FIRST', 'SUPPORT', 'LOYALTY', 'REFERRAL')),
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  approved_by_teacher_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  source_booking_id TEXT REFERENCES lesson_bookings(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_records (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_try INTEGER NOT NULL CHECK (amount_try >= 0),
  credits_granted INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'RECORDED_MANUAL', 'WAIVED_FREE')),
  payment_note TEXT,
  recorded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
