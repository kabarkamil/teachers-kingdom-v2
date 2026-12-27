export const UI_LOCALES = ['tr', 'en', 'de'] as const;
export type UiLocale = (typeof UI_LOCALES)[number];

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const LANGUAGE_TRACK_CODES = [
  'en-for-tr',
  'de-for-tr',
  'tr-for-foreigners',
] as const;
export type LanguageTrackCode = (typeof LANGUAGE_TRACK_CODES)[number];

export const USER_ROLES = ['STUDENT', 'TEACHER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const CEFR_MODES = [
  'RECEPTION',
  'PRODUCTION',
  'INTERACTION',
  'MEDIATION',
] as const;
export type CefrMode = (typeof CEFR_MODES)[number];

export const MODULE_TYPES = [
  'VOCABULARY',
  'GRAMMAR',
  'LISTENING',
  'READING',
  'WRITING',
  'SPEAKING',
  'MEDIATION',
  'KARAOKE',
  'CHARADES',
  'ARENA',
  'QUIZ',
  'EXAM',
  'DIJIPEDI',
  'TRAINER',
] as const;
export type ModuleType = (typeof MODULE_TYPES)[number];

export const CONSENT_TYPES = [
  'MICROPHONE_RECORDING',
  'ANALYTICS',
  'AI_COACHING',
  'MINOR_GUARDIAN',
] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

export interface LocalizedText {
  tr: string;
  en: string;
  de: string;
}

export interface LanguageTrackMeta {
  code: LanguageTrackCode;
  targetLang: 'en' | 'de' | 'tr';
  supportLang: 'tr' | 'en';
  flag: string;
  name: LocalizedText;
  audience: LocalizedText;
  pedagogicalFocus: LocalizedText;
  accentOptions: string[];
}

export const LANGUAGE_TRACKS: Record<LanguageTrackCode, LanguageTrackMeta> = {
  'en-for-tr': {
    code: 'en-for-tr',
    targetLang: 'en',
    supportLang: 'tr',
    flag: '🇬🇧',
    name: {
      tr: 'Türklere İngilizce',
      en: 'English for Turkish Speakers',
      de: 'Englisch für Türkischsprachige',
    },
    audience: {
      tr: 'Günlük iletişim, akademik okuma, iş dünyası ve akıcı konuşma hedefleyen öğreniciler',
      en: 'Learners targeting everyday communication, academic reading, workplace fluency, and confident speaking',
      de: 'Lernende mit Fokus auf Alltag, Beruf, Studium und flüssige mündliche Kommunikation',
    },
    pedagogicalFocus: {
      tr: 'Zaman-görünüş farkları, deyimsel fiiller, bağlam ve ton seçimi, sunum ve arabuluculuk',
      en: 'Tense-aspect contrast, phrasal verbs, register and pragmatics, presentations, and mediation',
      de: 'Tempus-Aspekt-Kontraste, Phrasal Verbs, Registerwahl, Präsentationen und Sprachmittlung',
    },
    accentOptions: ['British English', 'American English'],
  },
  'de-for-tr': {
    code: 'de-for-tr',
    targetLang: 'de',
    supportLang: 'tr',
    flag: '🇩🇪',
    name: {
      tr: 'Türklere Almanca',
      en: 'German for Turkish Speakers',
      de: 'Deutsch für Türkischsprachige',
    },
    audience: {
      tr: 'Almanya, Avusturya ve İsviçre odaklı eğitim, kariyer, göç ve günlük yaşam hedefleyenler',
      en: 'Learners preparing for study, work, relocation, and everyday life in DACH countries',
      de: 'Lernende mit Zielen in Studium, Beruf, Alltag und Integration im DACH-Raum',
    },
    pedagogicalFocus: {
      tr: 'Artikel ve çoğul sistematiği, hâl yapısı (Nom/Akk/Dat/Gen), yan cümle dizilimi ve resmî iletişim',
      en: 'Article and plural patterns, German case system, clause word order, and formal interaction',
      de: 'Artikel- und Pluralsystematik, Kasussystem, Satzklammer und formelle Interaktion',
    },
    accentOptions: ['Standarddeutsch (DE)', 'Österreich (AT)', 'Schweiz (CH)'],
  },
  'tr-for-foreigners': {
    code: 'tr-for-foreigners',
    targetLang: 'tr',
    supportLang: 'en',
    flag: '🇹🇷',
    name: {
      tr: 'Yabancılara Türkçe',
      en: 'Turkish for Foreigners',
      de: 'Türkisch als Fremdsprache',
    },
    audience: {
      tr: 'Türkiye’de yaşayan, çalışan veya kültürel/aile bağıyla Türkçe öğrenen yabancı öğreniciler',
      en: 'Expats, professionals, and international learners mastering practical and cultural Turkish',
      de: 'Internationale Lernende und Expats für Alltag, Beruf und kulturelle Teilhabe in der Türkei',
    },
    pedagogicalFocus: {
      tr: 'Ünlü-ünsüz uyumu, eklemeli yapı, görülen/duyulan geçmiş zaman (-di/-miş), günlük ve kültürel etkileşim',
      en: 'Vowel & consonant harmony, agglutinative suffixes, evidential past (-di/-miş), and cultural mediation',
      de: 'Vokal- und Konsonantenharmonie, Agglutination, -di/-miş-Kontrast und Alltagskommunikation',
    },
    accentOptions: ['Standart İstanbul Türkçesi'],
  },
};

export interface CefrLevelDescriptor {
  code: CefrLevel;
  band: LocalizedText;
  summary: LocalizedText;
  canDo: Record<CefrMode, LocalizedText>;
}

/**
 * Council of Europe CEFR Companion Volume (2020) aligned level descriptions.
 * Strictly A1 through C2 — Pre-A1 is explicitly excluded.
 */
export const CEFR_LEVEL_DESCRIPTORS: Record<CefrLevel, CefrLevelDescriptor> = {
  A1: {
    code: 'A1',
    band: { tr: 'Temel Kullanıcı · Başlangıç', en: 'Basic User · Breakthrough', de: 'Elementare Sprachverwendung · A1' },
    summary: {
      tr: 'Somut günlük ihtiyaçlar için sık kullanılan temel ifadeleri anlar ve kendini basitçe tanıtır.',
      en: 'Understands and uses familiar everyday expressions for concrete immediate needs and introductions.',
      de: 'Versteht und verwendet vertraute, alltägliche Ausdrücke für ganz konkrete Bedürfnisse.',
    },
    canDo: {
      RECEPTION: {
        tr: 'Yavaş ve net konuşulduğunda tanıdık sözcükleri, kısa levhaları ve temel bilgileri anlar.',
        en: 'Recognises familiar words, short signs, and basic concrete information spoken slowly and clearly.',
        de: 'Versteht vertraute Wörter, kurze Schilder und langsam, deutlich gesprochene Grundinformationen.',
      },
      PRODUCTION: {
        tr: 'Kendisi, ailesi ve yakın çevresi hakkında yalın cümleler ve kısa notlar üretir.',
        en: 'Produces simple isolated phrases and short notes about self, family, and immediate surroundings.',
        de: 'Formuliert einfache Sätze und kurze Notizen über sich selbst, Familie und direkte Umgebung.',
      },
      INTERACTION: {
        tr: 'Karşı taraf yavaş ve yardımcı konuştuğunda selamlaşır, adres/saat sorar ve temel yanıtlar verir.',
        en: 'Interacts in a simple way when the interlocutor speaks slowly and helps repair meaning.',
        de: 'Verständigt sich einfach, wenn die Gesprächspartner langsam und hilfsbereit sprechen.',
      },
      MEDIATION: {
        tr: 'Kısa duyuru, saat veya fiyat bilgisini başka bir kişiye yalın sözcüklerle aktarır.',
        en: 'Relays simple concrete details such as times, prices, and locations from short notices.',
        de: 'Gibt einfache konkrete Angaben wie Uhrzeiten, Preise und Orte aus kurzen Hinweisen weiter.',
      },
    },
  },
  A2: {
    code: 'A2',
    band: { tr: 'Temel Kullanıcı · Ara Başlangıç', en: 'Basic User · Waystage', de: 'Elementare Sprachverwendung · A2' },
    summary: {
      tr: 'Alışveriş, iş, yakın çevre ve günlük rutinlerle ilgili doğrudan bağlantılı ifadeleri anlar ve iletişim kurar.',
      en: 'Handles routine tasks and communicates directly on immediate personal, shopping, work, and local topics.',
      de: 'Bewältigt alltägliche Routinesituationen zu Arbeit, Einkauf, Wohnort und persönlichem Umfeld.',
    },
    canDo: {
      RECEPTION: {
        tr: 'Kısa e-posta, tarife, ilan ve günlük konuşmaların ana noktasını yakalar.',
        en: 'Grasps the main point in short messages, schedules, ads, and clear everyday conversations.',
        de: 'Erfasst die Hauptpunkte in kurzen Nachrichten, Fahrplänen und klaren Alltagsgesprächen.',
      },
      PRODUCTION: {
        tr: 'Geçmiş deneyimlerini, planlarını ve günlük yaşamını basit bağlaçlarla anlatır.',
        en: 'Describes past experiences, plans, and daily routines using simple connectors.',
        de: 'Beschreibt vergangene Erlebnisse, Pläne und den Alltag mit einfachen Verbindungswörtern.',
      },
      INTERACTION: {
        tr: 'Randevu ayarlar, sipariş verir, kısa telefon/çevrimiçi sohbetlerde bilgi alışverişi yapar.',
        en: 'Arranges appointments, handles service transactions, and exchanges practical info online or face-to-face.',
        de: 'Vereinbart Termine, erledigt Einkäufe und tauscht praktische Infos direkt oder online aus.',
      },
      MEDIATION: {
        tr: 'Kısa bir metnin veya kuralın ana fikrini başka birine anlaşılır biçimde özetler.',
        en: 'Summarises the main point of a short text or practical instruction for another person.',
        de: 'Fasst den Kern eines kurzen Textes oder praktischer Hinweise verständlich zusammen.',
      },
    },
  },
  B1: {
    code: 'B1',
    band: { tr: 'Bağımsız Kullanıcı · Eşik', en: 'Independent User · Threshold', de: 'Selbstständige Sprachverwendung · B1' },
    summary: {
      tr: 'İş, okul, seyahat ve ilgi alanlarında standart dili anlar; deneyimleri, gerekçeleri ve planları bağlantılı aktarır.',
      en: 'Deals with most travel, work, and study situations; produces connected text with reasons and explanations.',
      de: 'Versteht Hauptpunkte zu Arbeit, Schule und Freizeit; äußert sich zusammenhängend mit Begründungen.',
    },
    canDo: {
      RECEPTION: {
        tr: 'Standart konuşulan radyo/podcast bölümlerini ve güncel makalelerin temel argümanlarını anlar.',
        en: 'Follows main points of clear audio programmes and straightforward articles on familiar issues.',
        de: 'Versteht Hauptinhalte klarer Hörbeiträge und übersichtlicher Artikel zu vertrauten Themen.',
      },
      PRODUCTION: {
        tr: 'Bir olayın neden-sonuç ilişkilerini, avantajlarını ve kişisel görüşlerini düzenli paragraflarla ifade eder.',
        en: 'Produces coherent paragraphs explaining causes, experiences, pros/cons, and personal opinions.',
        de: 'Erstellt zusammenhängende Texte zu Erfahrungen, Gründen, Vor- und Nachteilen sowie Meinungen.',
      },
      INTERACTION: {
        tr: 'Hazırlıksız günlük sohbetlere katılır, işbirlikli görevlerde öneri sunar ve kibarca karşı görüş bildirir.',
        en: 'Enters unprepared into conversations, proposes solutions in group tasks, and disagrees politely.',
        de: 'Nimmt unvorbereitet an Gesprächen teil, macht Vorschläge und äußert höflich Einwände.',
      },
      MEDIATION: {
        tr: 'Farklı kaynaklardaki temel bilgileri derleyip bir arkadaşa veya çalışma ekibine açıkça aktarır.',
        en: 'Synthesises key points from short texts or diagrams and explains them clearly to a peer or team.',
        de: 'Bündelt wichtige Punkte aus Texten oder Grafiken und erklärt sie verständlich für andere.',
      },
    },
  },
  B2: {
    code: 'B2',
    band: { tr: 'Bağımsız Kullanıcı · İleri Bağımsız', en: 'Independent User · Vantage', de: 'Selbstständige Sprachverwendung · B2' },
    summary: {
      tr: 'Somut ve soyut karmaşık metinlerin özünü anlar; akıcı, spontane etkileşim ve gerekçeli tartışma yürütür.',
      en: 'Understands complex concrete and abstract texts; interacts fluently and builds structured arguments.',
      de: 'Versteht Hauptinhalte komplexer Texte; kommuniziert flüssig und argumentiert strukturiert.',
    },
    canDo: {
      RECEPTION: {
        tr: 'Uzun konuşmaları, mesleki tartışmaları ve eleştirel yazılardaki bakış açılarını ayrıntısıyla izler.',
        en: 'Follows extended talks, professional debates, and nuanced viewpoints in contemporary articles.',
        de: 'Folgt längeren Vorträgen, Fachdiskussionen und differenzierten Standpunkten in Artikeln.',
      },
      PRODUCTION: {
        tr: 'Güncel ve mesleki konularda kanıtlı raporlar, değerlendirmeler ve ikna edici sunumlar hazırlar.',
        en: 'Delivers clear, detailed reports, critical reviews, and well-structured presentations.',
        de: 'Verfasst detaillierte Berichte, Stellungnahmen und klar strukturierte Präsentationen.',
      },
      INTERACTION: {
        tr: 'Müzakere eder, canlı çevrimiçi toplantılarda söz alır, soruları akıcı biçimde yanıtlayıp netleştirir.',
        en: 'Negotiates, contributes actively in live discussions, and clarifies complex questions spontaneously.',
        de: 'Verhandelt sicher, beteiligt sich aktiv an Diskussionen und klärt Rückfragen spontan.',
      },
      MEDIATION: {
        tr: 'Karmaşık verileri, politika metinlerini veya görüş ayrılıklarını hedef kitleye göre uyarlayıp uzlaştırır.',
        en: 'Adapts complex data or competing viewpoints for specific audiences and helps bridge misunderstandings.',
        de: 'Bereitet komplexe Daten oder Standpunkte zielgruppengerecht auf und vermittelt bei Missverständnissen.',
      },
    },
  },
  C1: {
    code: 'C1',
    band: { tr: 'Yetkin Kullanıcı · İleri Yetkinlik', en: 'Proficient User · Effective Operational Proficiency', de: 'Kompetente Sprachverwendung · C1' },
    summary: {
      tr: 'Uzun, zorlu metinlerdeki örtük anlamları kavrar; akademik ve profesyonel bağlamda akıcı, esnek dil kullanır.',
      en: 'Recognises implicit meaning in demanding texts; uses language flexibly and effectively in academic and professional domains.',
      de: 'Erfasst implizite Bedeutungen anspruchsvoller Texte; nutzt Sprache flexibel in Wissenschaft und Beruf.',
    },
    canDo: {
      RECEPTION: {
        tr: 'Örtük ton, ironi, uzmanlık raporları ve hızlı doğal konuşmalardaki ince ayrıntıları yakalar.',
        en: 'Identifies implicit attitudes, subtle irony, specialist reports, and nuanced natural speech.',
        de: 'Erkennt implizite Haltungen, Feinheiten, Fachberichte und anspruchsvolle spontane Rede.',
      },
      PRODUCTION: {
        tr: 'Karmaşık konularda üslup bütünlüğü, bağdaşıklık ve keskin kavramsal ayrım içeren metinler üretir.',
        en: 'Produces well-structured, stylistically appropriate discourse with cohesive control on complex subjects.',
        de: 'Produziert stilistisch sichere, präzise strukturierte Texte und Vorträge zu komplexen Themen.',
      },
      INTERACTION: {
        tr: 'Stratejik tartışma yönetir, diplomatik düzeltmeler yapar ve yüksek baskılı görüşmelerde akıcılığını korur.',
        en: 'Chairs debates, handles diplomatic pushback, and maintains fluency in high-stakes exchanges.',
        de: 'Leitet komplexe Diskussionen, reagiert diplomatisch und bleibt auch unter Druck sprachlich souverän.',
      },
      MEDIATION: {
        tr: 'Çoklu akademik/mesleki kaynakları eleştirel süzgeçten geçirip yeni bir hedef bağlama ustalıkla sentezler.',
        en: 'Critically synthesises multi-source specialist material into coherent briefings across cultural contexts.',
        de: 'Synthetisiert mehrere Fachquellen kritisch und überträgt sie souverän in neue Zielkontexte.',
      },
    },
  },
  C2: {
    code: 'C2',
    band: { tr: 'Yetkin Kullanıcı · Ustalık', en: 'Proficient User · Mastery', de: 'Kompetente Sprachverwendung · C2' },
    summary: {
      tr: 'Duyduğu ve okuduğu hemen her içeriği zahmetsizce kavrar; ince anlam farklarıyla yüksek hassasiyetle ifade eder.',
      en: 'Understands virtually everything effortlessly; reconstructs arguments with precision and subtle shades of meaning.',
      de: 'Versteht praktisch alles mühelos; differenziert feinste Bedeutungsnuancen spontan und präzise.',
    },
    canDo: {
      RECEPTION: {
        tr: 'Farklı lehçe, tarihsel/kültürel gönderme, edebi metin ve yoğun kuramsal tartışmaları tam kavrar.',
        en: 'Comprehends varied registers, cultural allusions, literary nuance, and dense theoretical argument.',
        de: 'Durchdringt verschiedenste Register, kulturelle Anspielungen, Literatur und dichte Fachtexte.',
      },
      PRODUCTION: {
        tr: 'Hedef kitleye özgü retorik, incelikli vurgu ve yüksek kavramsal kesinlikle özgün eser/rapor üretir.',
        en: 'Crafts authoritative, rhetorically polished writing and speech tailored to demanding audiences.',
        de: 'Verfasst rhetorisch ausgefeilte, begrifflich präzise Texte und Reden auf höchstem Niveau.',
      },
      INTERACTION: {
        tr: 'Kültürlerarası ince nüansları sezerek her düzeydeki söyleşide doğal, esprili ve ikna edici etkileşim kurar.',
        en: 'Navigates subtle cultural pragmatics, nuance, and rapid-fire debate with effortless precision.',
        de: 'Meistert feinste pragmatische Nuancen, Humor und anspruchsvolle Debatten vollkommen souverän.',
      },
      MEDIATION: {
        tr: 'Farklı dillerdeki yoğun sözlü ve yazılı kaynakları nüans kaybı olmadan üst düzeyde yeniden yapılandırır.',
        en: 'Reconstructs complex multilingual spoken and written sources coherently while preserving nuance and tone.',
        de: 'Rekonstruiert komplexe mehrsprachige Quellen kohärent unter Wahrung feinster Ton- und Sinnnuancen.',
      },
    },
  },
};

export function isForbiddenPreA1(level: string): boolean {
  const normalized = level.trim().toLowerCase().replace(/[\s_-]+/g, '');
  return normalized === 'prea1' || normalized === 'a0';
}

export function isValidCefrLevel(level: string): level is CefrLevel {
  return (CEFR_LEVELS as readonly string[]).includes(level);
}

export function getAll18LearningPaths(): Array<{
  pathId: string;
  languageCode: LanguageTrackCode;
  levelCode: CefrLevel;
}> {
  const paths: Array<{
    pathId: string;
    languageCode: LanguageTrackCode;
    levelCode: CefrLevel;
  }> = [];
  for (const languageCode of LANGUAGE_TRACK_CODES) {
    for (const levelCode of CEFR_LEVELS) {
      paths.push({
        pathId: `${languageCode}:${levelCode}`,
        languageCode,
        levelCode,
      });
    }
  }
  return paths;
}
