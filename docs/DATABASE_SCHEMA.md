# Teachers Kingdom Education Universe v2.0 — Veritabanı Şeması

Şema kaynağı: `apps/api/src/db/migrations/0001_initial.sql` ve `apps/api/src/db/schema.ts` (Drizzle ORM).

## Temel Veri Bütünlüğü Kuralları
- **Pre-A1 Yasağı:** `cefr_levels.code`, `users.active_level_code`, `vocabulary_items.level_code`, `exam_definitions.level_code`, `classes.level_code` ve tüm seviye sütunları veritabanı düzeyinde `CHECK (code IN ('A1','A2','B1','B2','C1','C2'))` kısıtına sahiptir.
- **Yabancı Anahtar Zorlaması:** Her SQLite bağlantısında `PRAGMA foreign_keys = ON;` ve dosya tabanlı kurulumda `PRAGMA journal_mode = WAL;` etkinleştirilir.
- **Süre Sınırsız First Free Class:** `pricing_rules` ve `lesson_bookings` tablolarında `duration_minutes` `NULL` olabilir ve `is_untimed = 1` bayrağı First Free Class'ta sabit 60 dk kısıtı olmadığını garanti eder.
- **Ayrı Cevap Anahtarları:** `ffc_answer_keys` (6 ayrı cevap anahtarı + 3.5 dinleme metni), `activities.transcript_locked_text` ve `exam_questions.correct_answer` istemciye teslim öncesi gönderilmez.

## Tablo Grupları (35+ İlişkisel Tablo)

### 1. Kimlik, Oturum ve Gizlilik
- `users`: Rol (`STUDENT`, `TEACHER`, `ADMIN`), `is_minor`, bağımsız `ui_locale` (`tr`/`en`/`de`), `active_language_code`, `active_level_code`, `theme`, `status`.
- `sessions`: SHA-256 hashlenmiş oturum belirteçleri, son kullanma tarihi (`HttpOnly` çerezle eşleşir).
- `user_consents`: Ayrı izin kayıtları (`MICROPHONE_RECORDING`, `ANALYTICS`, `AI_COACHING`, `MINOR_GUARDIAN`).

### 2. İçerik Hiyerarşisi (`language → level → unit → lesson → activity → question`)
- `languages` (3 dil kolu) → `cefr_levels` (18 öğrenme yolu, `A1..C2`) → `cefr_descriptors` (72 Avrupa Konseyi can-do tanımlayıcısı: Reception/Production/Interaction/Mediation).
- `units` → `lessons` → `activities` (`VOCABULARY`, `GRAMMAR`, `LISTENING`, `READING`, `WRITING`, `SPEAKING`, `MEDIATION`, vb.) → `questions`.
- `vocabulary_items` & `vocabulary_reviews` (SM-2 aralıklı tekrar: `ease_factor`, `interval_days`, `repetitions`, `next_review_at`).
- `karaoke_tracks`, `charades_cards`, `dijipedi_articles`.

### 3. Öğrenci İlerlemesi, Sınavlar ve Persönlicher Trainer
- `user_progress`, `activity_attempts`, `mistakes`, `favorites`, `writing_submissions`, `speaking_recordings`.
- `exam_definitions`, `exam_questions`, `exam_attempts` (sunucu tarafı `started_at`/`expires_at` ve `skill_breakdown_json`).
- `arena_sessions`.
- `trainer_sessions`, `trainer_turns`, `trainer_recommendations` (`PENDING_TEACHER` → `APPROVED`/`EDITED`/`DISMISSED`).

### 4. Sınıflar, Ödevler, İçerik Onayı ve Destek
- `classes` (`invite_code` benzersiz), `class_memberships`, `assignments`, `assignment_submissions`.
- `content_review_logs`, `bug_reports`.

### 5. Özel Ders, First Free Class ve Operasyonlar
- `site_settings` (`+90 505 099 07 43`, `payments_enabled: false`), `pricing_rules` (`ONE_TO_ONE: 500 TL/60dk`, `SMALL_GROUP: 250 TL/kişi/60dk`, `FIRST_FREE: 0 TL/süre sınırı yok`), `tutoring_offerings` (aktif birebir seviyeler).
- `tutoring_applications`.
- `ffc_books` (6), `ffc_sections` (6×60 = 360), `ffc_answer_keys` (6 ayrı kilitli kayıt), `ffc_sessions`.
- `student_tutoring_profiles`, `lesson_bookings` (24 saat iptal kuralı), `free_class_ledger` (`FIRST`/`SUPPORT`/`LOYALTY`/`REFERRAL`), `payment_records` (manuel kayıt).

## PostgreSQL Ölçekleme Notu
Tüm tablolar standart SQL tipleri (`TEXT`, `INTEGER`, `REAL`, `UNIQUE`, `CHECK`, `FOREIGN KEY`) kullandığından büyüme aşamasında Drizzle PostgreSQL sürücüsüne (`drizzle-orm/node-postgres`) veri kaybı olmadan doğrudan taşınabilir.
