import crypto from 'node:crypto';
import {
  CEFR_LEVEL_DESCRIPTORS,
  CEFR_LEVELS,
  CEFR_MODES,
  CONSENT_TYPES,
  LANGUAGE_TRACK_CODES,
  LANGUAGE_TRACKS,
  type CefrLevel,
  type LanguageTrackCode,
  type LocalizedText,
} from '@tk/shared';
import { config } from '../config.js';
import type { DbContext } from './connection.js';
import { hashPassword } from '../security/password.js';
import { seedPhase2Content } from './seedPhase2.js';
import { seedPhase3Exams } from './seedPhase3.js';
import { seedPhase5FfcAndOperations } from './seedPhase5.js';

const STARTER_UNIT_THEMES: Record<
  LanguageTrackCode,
  Record<CefrLevel, { slug: string; title: LocalizedText; theme: LocalizedText }>
> = {
  'en-for-tr': {
    A1: {
      slug: 'en-a1-u1',
      title: { tr: 'Ünite 1: Tanışma ve Günlük Temeller', en: 'Unit 1: Introductions & Daily Essentials', de: 'Einheit 1: Kennenlernen & Alltag' },
      theme: { tr: 'Kendini tanıtma, saatler, günlük ihtiyaçlar', en: 'Personal info, time, concrete everyday needs', de: 'Vorstellung, Uhrzeit, Grundbedürfnisse' },
    },
    A2: {
      slug: 'en-a2-u1',
      title: { tr: 'Ünite 1: Şehir, İş ve Günlük Rutinler', en: 'Unit 1: City Life, Work & Routines', de: 'Einheit 1: Stadt, Beruf & Routinen' },
      theme: { tr: 'Randevu alma, ulaşım ve geçmiş hafta sonu anlatımı', en: 'Appointments, transport, and narrating past weekends', de: 'Termine, Verkehr und vergangene Erlebnisse' },
    },
    B1: {
      slug: 'en-b1-u1',
      title: { tr: 'Ünite 1: Kariyer Deneyimleri ve Planlar', en: 'Unit 1: Career Journeys & Future Plans', de: 'Einheit 1: Berufserfahrungen & Pläne' },
      theme: { tr: 'Present Perfect / Past Simple ayrımı, mülakat ve işbirliği', en: 'Present Perfect vs. Past Simple, interviews, teamwork', de: 'Tempuskontrast, Bewerbungsgespräche & Teamarbeit' },
    },
    B2: {
      slug: 'en-b2-u1',
      title: { tr: 'Ünite 1: Eleştirel Tartışma ve İş İletişimi', en: 'Unit 1: Structured Argument & Workplace Dialogue', de: 'Einheit 1: Argumentation & Berufskommunikation' },
      theme: { tr: 'Görüş savunma, müzakere ve rapor özetleme', en: 'Defending viewpoints, negotiation, and briefing summaries', de: 'Standpunkte vertreten, Verhandlung & Zusammenfassung' },
    },
    C1: {
      slug: 'en-c1-u1',
      title: { tr: 'Ünite 1: Akademik Ton, Örtük Anlam ve Sentez', en: 'Unit 1: Academic Register, Nuance & Synthesis', de: 'Einheit 1: Akademischer Stil, Nuancen & Synthese' },
      theme: { tr: 'Çoklu kaynak sentezi, diplomatik geri bildirim ve üslup', en: 'Multi-source synthesis, diplomatic pushback, cohesion', de: 'Quellensynthese, diplomatisches Feedback & Kohäsion' },
    },
    C2: {
      slug: 'en-c2-u1',
      title: { tr: 'Ünite 1: Retorik Hassasiyet ve Kültürlerarası Arabuluculuk', en: 'Unit 1: Rhetorical Precision & Cross-Cultural Mediation', de: 'Einheit 1: Rhetorische Präzision & Kulturmittlung' },
      theme: { tr: 'İnce anlam ayrımları, edebi/kuramsal metinler ve üst düzey arabuluculuk', en: 'Subtle shades of meaning, literary/policy analysis, high-level mediation', de: 'Feinste Bedeutungsnuancen, Diskursanalyse & Sprachmittlung' },
    },
  },
  'de-for-tr': {
    A1: {
      slug: 'de-a1-u1',
      title: { tr: 'Ünite 1: Hallo! Tanışma, Artikel ve Çevremiz', en: 'Unit 1: Hallo! Greetings, Articles & Surroundings', de: 'Einheit 1: Hallo! Begrüßung, Artikel & Umgebung' },
      theme: { tr: 'der/die/das farkındalığı, "Es gibt" + Akkusativ, kendini tanıtma', en: 'Article awareness, "Es gibt" + accusative, self-introduction', de: 'Artikelbewusstsein, „Es gibt“ + Akkusativ, sich vorstellen' },
    },
    A2: {
      slug: 'de-a2-u1',
      title: { tr: 'Ünite 1: Randevular, Konut ve Günlük Yaşam', en: 'Unit 1: Appointments, Housing & Daily Life', de: 'Einheit 1: Termine, Wohnen & Alltag' },
      theme: { tr: 'Perfekt ile geçmiş anlatımı, Dativ edatları ve pratik diyaloglar', en: 'Perfekt tense, dative prepositions, and practical dialogues', de: 'Perfekt, Dativ-Präpositionen und praktische Dialoge' },
    },
    B1: {
      slug: 'de-b1-u1',
      title: { tr: 'Ünite 1: İş Hayatı, Gerekçelendirme ve Yan Cümleler', en: 'Unit 1: Work Life, Reasoning & Subordinate Clauses', de: 'Einheit 1: Arbeitswelt, Begründungen & Nebensätze' },
      theme: { tr: 'weil/dass/obwohl cümle dizilimi, ekip toplantıları ve özetleme', en: 'weil/dass/obwohl word order, team meetings, and summarising', de: 'Satzbau mit weil/dass/obwohl, Besprechungen und Zusammenfassen' },
    },
    B2: {
      slug: 'de-b2-u1',
      title: { tr: 'Ünite 1: Mesleki Tartışma ve Kültürlerarası İletişim', en: 'Unit 1: Professional Debate & Intercultural Dialogue', de: 'Einheit 1: Fachdiskussion & Interkulturelle Kommunikation' },
      theme: { tr: 'Edilgen yapı, Konjunktiv II ile nezaket ve veri aktarımı', en: 'Passive voice, polite Konjunktiv II, and explaining data', de: 'Passiv, höflicher Konjunktiv II und Daten vermitteln' },
    },
    C1: {
      slug: 'de-c1-u1',
      title: { tr: 'Ünite 1: Bilimsel Dil, Nominalleştirme ve Sentez', en: 'Unit 1: Academic Style, Nominalisation & Synthesis', de: 'Einheit 1: Wissenschaftssprache, Nominalstil & Synthese' },
      theme: { tr: 'Nominalstil, dolaylı anlatım (Konjunktiv I) ve karmaşık metin arabuluculuğu', en: 'Nominal style, Konjunktiv I reporting, and complex mediation', de: 'Nominalstil, Konjunktiv I und komplexe Textmittlung' },
    },
    C2: {
      slug: 'de-c2-u1',
      title: { tr: 'Ünite 1: Üslup Nüansları, Eleştirel Söylem ve Ustalık', en: 'Unit 1: Stylistic Nuance, Critical Discourse & Mastery', de: 'Einheit 1: Stilnuancen, Kritischer Diskurs & Meisterschaft' },
      theme: { tr: 'Modal partiküller, edebi/hukuki ince ayrımlar ve çok kaynaklı arabuluculuk', en: 'Modal particles, literary/institutional nuance, multi-source mediation', de: 'Modalpartikeln, literarische/fachliche Feinheiten & Sprachmittlung' },
    },
  },
  'tr-for-foreigners': {
    A1: {
      slug: 'tr-a1-u1',
      title: { tr: 'Ünite 1: Merhaba! Antalya’da Günlük Yaşam ve Ünlü Uyumu', en: 'Unit 1: Merhaba! Everyday Life in Turkey & Vowel Harmony', de: 'Einheit 1: Merhaba! Alltag in der Türkei & Vokalharmonie' },
      theme: { tr: 'Selamlaşma, Var/Yok + -da/-de/-ta/-te bulunma hâli ve temel ihtiyaçlar', en: 'Greetings, Var/Yok + locative harmony, immediate everyday needs', de: 'Begrüßung, Var/Yok + Lokativ und Grundbedürfnisse' },
    },
    A2: {
      slug: 'tr-a2-u1',
      title: { tr: 'Ünite 1: Alışveriş, Ulaşım ve Yakın Geçmiş', en: 'Unit 1: Shopping, Getting Around & Recent Past', de: 'Einheit 1: Einkaufen, Unterwegs & Vergangenheit' },
      theme: { tr: 'Şimdiki ve belirli geçmiş zaman, pazar/kafe diyalogları ve yön tarifi', en: 'Present continuous & past tense, café/market interaction, directions', de: 'Präsens & Vergangenheit, Alltagssituationen und Wegbeschreibungen' },
    },
    B1: {
      slug: 'tr-b1-u1',
      title: { tr: 'Ünite 1: Deneyimler, -di / -miş Farkı ve İş İletişimi', en: 'Unit 1: Experiences, -di vs. -miş & Workplace Turkish', de: 'Einheit 1: Erfahrungen, -di vs. -miş & Berufsalltag' },
      theme: { tr: 'Görülen ve duyulan geçmiş zaman nüansı, randevu ve bilgi aktarma', en: 'Direct vs. evidential past nuance, appointments, and relaying info', de: 'Direkte vs. indirekte Vergangenheit, Termine und Informationsweitergabe' },
    },
    B2: {
      slug: 'tr-b2-u1',
      title: { tr: 'Ünite 1: Güncel Tartışmalar, Fiilimsiler ve Toplumsal Yaşam', en: 'Unit 1: Contemporary Debates, Participles & Social Life', de: 'Einheit 1: Aktuelle Debatten, Partizipien & Gesellschaft' },
      theme: { tr: 'Sıfat-fiil/zarf-fiil yapıları, gerekçeli tartışma ve metin özetleme', en: 'Relative/adverbial clauses, structured debate, and summarising texts', de: 'Partizipialkonstruktionen, Debatten und Textzusammenfassung' },
    },
    C1: {
      slug: 'tr-c1-u1',
      title: { tr: 'Ünite 1: Resmî Metinler, Deyimler ve Kültürel Bağlam', en: 'Unit 1: Formal Discourse, Idioms & Cultural Context', de: 'Einheit 1: Formelle Texte, Redewendungen & Kulturkontext' },
      theme: { tr: 'Akademik/resmî dil, deyimsel nüanslar ve kültürlerarası arabuluculuk', en: 'Formal/academic register, idiomatic nuance, and intercultural mediation', de: 'Formelles Register, idiomatische Nuancen und interkulturelle Mittlung' },
    },
    C2: {
      slug: 'tr-c2-u1',
      title: { tr: 'Ünite 1: Edebi Üslup, İnce Anlamlar ve Üst Düzey Sentez', en: 'Unit 1: Literary Style, Subtlety & High-Level Synthesis', de: 'Einheit 1: Literarischer Stil, Feinheiten & Synthese' },
      theme: { tr: 'Söylem çözümlemesi, ironi/ima kavrama ve çok dilli kavramsal arabuluculuk', en: 'Discourse analysis, irony/implicature, and multilingual conceptual mediation', de: 'Diskursanalyse, Ironie/Implikatur und mehrsprachige Sprachmittlung' },
    },
  },
};

export interface SeedOptions {
  seedDemoUsers?: boolean;
}

export function seedDatabase(ctx: DbContext, options: SeedOptions = {}): void {
  const { sqlite } = ctx;
  const now = new Date().toISOString();
  const shouldSeedDemoUsers = options.seedDemoUsers ?? config.seedDemoUsers;

  sqlite.exec('BEGIN');
  try {
    // 1. Seed 3 languages
    const insertLang = sqlite.prepare(`
      INSERT OR IGNORE INTO languages (id, code, target_lang, support_lang, name_i18n_json, description_i18n_json, accent_options_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const code of LANGUAGE_TRACK_CODES) {
      const meta = LANGUAGE_TRACKS[code];
      insertLang.run(
        `lang_${code}`,
        code,
        meta.targetLang,
        meta.supportLang,
        JSON.stringify(meta.name),
        JSON.stringify(meta.audience),
        JSON.stringify(meta.accentOptions),
      );
    }

    // 2. Seed 18 CEFR levels (A1..C2 only — NEVER Pre-A1) + 72 Council of Europe descriptors + starter units
    const insertLevel = sqlite.prepare(`
      INSERT OR IGNORE INTO cefr_levels (id, language_id, code, order_index, title_i18n_json, can_do_summary_i18n_json, curriculum_status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertDescriptor = sqlite.prepare(`
      INSERT OR IGNORE INTO cefr_descriptors (id, level_id, mode, scale_name, can_do_i18n_json)
      VALUES (?, ?, ?, ?, ?)
    `);

    const insertUnit = sqlite.prepare(`
      INSERT OR IGNORE INTO units (id, level_id, slug, order_index, title_i18n_json, theme_i18n_json, can_do_focus_i18n_json, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, ?)
    `);

    for (const langCode of LANGUAGE_TRACK_CODES) {
      const langId = `lang_${langCode}`;
      CEFR_LEVELS.forEach((levelCode, idx) => {
        const levelId = `lvl_${langCode}_${levelCode}`;
        const desc = CEFR_LEVEL_DESCRIPTORS[levelCode];
        insertLevel.run(
          levelId,
          langId,
          levelCode,
          idx + 1,
          JSON.stringify(desc.band),
          JSON.stringify(desc.summary),
          'SAMPLE_CORE',
        );

        for (const mode of CEFR_MODES) {
          insertDescriptor.run(
            `desc_${langCode}_${levelCode}_${mode}`,
            levelId,
            mode,
            `CEFR Companion Volume 2020 · ${mode}`,
            JSON.stringify(desc.canDo[mode]),
          );
        }

        const starter = STARTER_UNIT_THEMES[langCode][levelCode];
        insertUnit.run(
          `unit_${starter.slug}`,
          levelId,
          starter.slug,
          1,
          JSON.stringify(starter.title),
          JSON.stringify(starter.theme),
          JSON.stringify(desc.summary),
          now,
          now,
        );
      });
    }

    // 3. Seed approved pricing rules (500 TL 1-to-1 / 60 min, 250 TL per person small group 2-4 / 60 min, untimed First Free Class)
    const insertPricing = sqlite.prepare(`
      INSERT OR IGNORE INTO pricing_rules (id, mode, price_try, duration_minutes, is_untimed, billing_unit, min_students, max_students, notes_i18n_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPricing.run(
      'price_one_to_one',
      'ONE_TO_ONE',
      config.defaultOneToOnePriceTry,
      60,
      0,
      'PER_LESSON',
      1,
      1,
      JSON.stringify({
        tr: 'Kesintisiz 60 dakika aktif birebir ders. Molalar hariç; 40–45 dk akademik saat kesintisi yok.',
        en: 'Uninterrupted 60 minutes of active one-to-one instruction — no 40–45 minute academic hour cuts.',
        de: '60 Minuten durchgehender aktiver Einzelunterricht — keine Verkürzung auf 40–45 Minuten.',
      }),
      now,
    );

    insertPricing.run(
      'price_small_group',
      'SMALL_GROUP',
      config.defaultSmallGroupPriceTry,
      60,
      0,
      'PER_STUDENT_PER_LESSON',
      2,
      4,
      JSON.stringify({
        tr: '2–4 kişilik küçük grup dersi, kişi başı 250 TL / kesintisiz 60 dakika. Grup fiyatı yönetici panelinden güncellenebilir.',
        en: 'Small group of 2–4 learners at 250 TRY per person / uninterrupted 60 minutes (managed independently by admin).',
        de: 'Kleingruppe (2–4 Personen), 250 TRY pro Person / 60 Minuten durchgehend (separat verwaltbar).',
      }),
      now,
    );

    insertPricing.run(
      'price_first_free',
      'FIRST_FREE',
      0,
      null,
      1,
      'FREE_INTRO',
      1,
      1,
      JSON.stringify({
        tr: 'İlk ücretsiz tanışma ve seviye dersi: süre sınırı yok, devam zorunluluğu yok. 9 aşamalı dijital kitapçık dahil.',
        en: 'First Free Class introductory & assessment session: no fixed time limit and no obligation to continue.',
        de: 'Erste kostenlose Unterrichtsstunde: ohne starres Zeitlimit und ohne Verpflichtung zur Fortsetzung.',
      }),
      now,
    );

    // 4. Seed site settings (+90 505 099 07 43 default)
    const insertSetting = sqlite.prepare(`
      INSERT OR IGNORE INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)
    `);
    insertSetting.run('contact_phone', JSON.stringify(config.defaultContactPhone), now);
    insertSetting.run('whatsapp_number', JSON.stringify(config.defaultWhatsappNumber), now);
    insertSetting.run(
      'location_info',
      JSON.stringify({
        tr: 'Kepez & Konyaaltı, Antalya (Yüz Yüze) ve Tüm Türkiye / Yurt Dışı Online (Google Meet / Zoom)',
        en: 'Kepez & Konyaaltı, Antalya (In-Person) & Worldwide Online (Google Meet / Zoom)',
        de: 'Kepez & Konyaaltı, Antalya (Präsenz) & Online weltweit (Google Meet / Zoom)',
      }),
      now,
    );
    insertSetting.run('payments_enabled', JSON.stringify(false), now);

    // 5. Seed real tutoring offerings (separate from mandatory A1-C2 digital scope)
    const insertOffering = sqlite.prepare(`
      INSERT OR IGNORE INTO tutoring_offerings (id, language_code, active_levels_json, online_enabled, in_person_antalya_enabled, small_group_enabled, focus_note_i18n_json, updated_at)
      VALUES (?, ?, ?, 1, 1, 1, ?, ?)
    `);
    insertOffering.run(
      'offer_de',
      'de-for-tr',
      JSON.stringify(['A1', 'A2', 'B1', 'B2']),
      JSON.stringify({
        tr: 'Günlük yaşam, aile birleşimi, eğitim, iş ve sınav hazırlığı odaklı özgün birebir / 2–4 kişilik grup dersleri.',
        en: 'Original one-to-one and 2–4 learner group sessions for daily life, relocation, work, and exam prep.',
        de: 'Eigene Einzel- und Kleingruppenstunden (2–4 Personen) für Alltag, Beruf, Studium und Prüfungsvorbereitung.',
      }),
      now,
    );
    insertOffering.run(
      'offer_en',
      'en-for-tr',
      JSON.stringify(['A1', 'A2', 'B1', 'B2', 'C1']),
      JSON.stringify({
        tr: 'Konuşma akıcılığı, iş İngilizcesi, mülakat, sunum ve okuma-yazma gelişimi.',
        en: 'Speaking fluency, workplace English, interviews, presentations, and balanced four-skill growth.',
        de: 'Sprechflüssigkeit, Berufsenglisch, Vorstellungsgespräche, Präsentationen und ganzheitliche Förderung.',
      }),
      now,
    );
    insertOffering.run(
      'offer_tr',
      'tr-for-foreigners',
      JSON.stringify(['A1', 'A2', 'B1', 'B2']),
      JSON.stringify({
        tr: 'Antalya ve Türkiye’de yaşayan yabancılar için pratik günlük yaşam, konuşma ve kültürel uyum Türkçesi.',
        en: 'Practical everyday Turkish, speaking confidence, and cultural integration for expats in Antalya and online.',
        de: 'Praxisnahes Alltagstürkisch, Sprechsicherheit und kulturelle Orientierung in Antalya und online.',
      }),
      now,
    );

    // 6. Seed clearly-flagged demo/test accounts ONLY when enabled (never in production)
    if (shouldSeedDemoUsers) {
      const demoUsers = [
        {
          id: 'usr_admin_demo',
          email: 'admin@teacherskingdom.local',
          password: 'AdminDemo!2026',
          displayName: 'Sistem Yöneticisi (Demo)',
          role: 'ADMIN',
          isMinor: 0,
        },
        {
          id: 'usr_teacher_kamil',
          email: 'kamil@teacherskingdom.local',
          password: 'TeacherDemo!2026',
          displayName: 'Kamil Teacher',
          role: 'TEACHER',
          isMinor: 0,
        },
        {
          id: 'usr_student_demo',
          email: 'student@teacherskingdom.local',
          password: 'StudentDemo!2026',
          displayName: 'Demo Öğrenci',
          role: 'STUDENT',
          isMinor: 0,
        },
        {
          id: 'usr_minor_demo',
          email: 'minor@teacherskingdom.local',
          password: 'MinorDemo!2026',
          displayName: 'Genç Öğrenci (Demo <18)',
          role: 'STUDENT',
          isMinor: 1,
        },
      ];

      const insertUser = sqlite.prepare(`
        INSERT OR IGNORE INTO users (
          id, email, password_hash, display_name, role, is_minor,
          ui_locale, active_language_code, active_level_code, english_accent,
          theme, status, is_demo_account, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'tr', 'de-for-tr', 'A1', 'British English', 'light', 'ACTIVE', 1, ?, ?)
      `);

      const insertConsent = sqlite.prepare(`
        INSERT OR IGNORE INTO user_consents (id, user_id, consent_type, granted, updated_at)
        VALUES (?, ?, ?, 0, ?)
      `);

      for (const u of demoUsers) {
        const existing = sqlite.prepare('SELECT id FROM users WHERE email = ?').get(u.email);
        if (!existing) {
          insertUser.run(
            u.id,
            u.email,
            hashPassword(u.password),
            u.displayName,
            u.role,
            u.isMinor,
            now,
            now,
          );
          for (const ct of CONSENT_TYPES) {
            insertConsent.run(`cns_${crypto.randomUUID().slice(0, 8)}`, u.id, ct, now);
          }
        }
      }
    }

    sqlite.exec('COMMIT');
  } catch (err) {
    sqlite.exec('ROLLBACK');
    throw err;
  }

  seedPhase2Content(ctx);
  seedPhase3Exams(ctx);
  seedPhase5FfcAndOperations(ctx);
}
