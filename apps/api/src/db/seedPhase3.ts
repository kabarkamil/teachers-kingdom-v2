import type { DbContext } from './connection.js';

function l(tr: string, en: string, de: string) {
  return JSON.stringify({ tr, en, de });
}

export function seedPhase3Exams(ctx: DbContext): void {
  const { sqlite } = ctx;
  const now = new Date().toISOString();

  sqlite.exec('BEGIN');
  try {
    const hasTeacherUser = Boolean(
      sqlite.prepare("SELECT 1 FROM users WHERE id = 'usr_teacher_kamil'").get(),
    );
    const seedAuthorId = hasTeacherUser ? 'usr_teacher_kamil' : null;

    const insertExam = sqlite.prepare(`
      INSERT OR IGNORE INTO exam_definitions (
        id, language_id, level_code, exam_type, title_i18n_json, description_i18n_json,
        time_limit_seconds, pass_percent, status, author_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, ?)
    `);

    const insertQ = sqlite.prepare(`
      INSERT OR IGNORE INTO exam_questions (
        id, exam_id, order_index, skill_tag, level_weight, prompt_text, options_json,
        correct_answer, explanation_i18n_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const exams = [
      {
        id: 'exam_de_placement',
        langId: 'lang_de-for-tr',
        level: 'A1',
        type: 'PLACEMENT',
        title: l('Almanca Seviye Belirleme Sınavı (A1–C2)', 'German Placement Test (A1–C2)', 'Deutsch Einstufungstest (A1–C2)'),
        desc: l('A1’den C2’ye beceri kırılımlı eğitim amaçlı seviye tespiti. Cevap anahtarı sunucuda saklanır; resmî sertifika değildir.', 'Diagnostic placement spanning A1–C2 with server-side answer key (not an official certificate).', 'Diagnostischer Einstufungstest A1–C2 mit geschütztem Lösungsschlüssel.'),
        timeLimit: 600,
        passPercent: 60,
        questions: [
          { skill: 'GRAMMAR', weight: 'A1', prompt: 'Im Zimmer gibt es ___ Tisch. (der Tisch)', options: ['ein', 'einen', 'eine'], correct: 'einen', exp: l('„Es gibt“ + Akkusativ maskulin → einen.', '"Es gibt" requires accusative masculine "einen".', 'Akkusativ maskulin verlangt „einen“.') },
          { skill: 'VOCABULARY', weight: 'A2', prompt: 'Ich möchte einen Termin beim Arzt ___.', options: ['vereinbaren', 'kochen', 'fahren'], correct: 'vereinbaren', exp: l('Randevu almak: „einen Termin vereinbaren“.', 'Appointments use "vereinbaren".', 'Termine werden vereinbart.') },
          { skill: 'GRAMMAR', weight: 'B1', prompt: 'Er kommt zur Stunde, obwohl er sehr müde ___.', options: ['ist', 'bin', 'ist er'], correct: 'ist', exp: l('„obwohl“ yan cümlesinde çekimli fiil (ist) en sonda yer alır.', 'Verb moves to the end after "obwohl".', 'Verbendstellung nach „obwohl“.') },
          { skill: 'READING', weight: 'B2', prompt: 'Die Lösungen ___ erst nach der Abgabe freigeschaltet.', options: ['werden', 'haben', 'seien haben'], correct: 'werden', exp: l('Süreç edilgeni (Vorgangspassiv): werden + Partizip II.', 'Process passive uses "werden".', 'Vorgangspassiv mit „werden“.') },
          { skill: 'GRAMMAR', weight: 'C1', prompt: '___ der hohen Nachfrage werden zwei neue Kleingruppen eröffnet.', options: ['Aufgrund', 'Weil', 'Obwohl'], correct: 'Aufgrund', exp: l('Genitiv isim öbeği önünde „Aufgrund“ kullanılır.', 'Preposition "Aufgrund" takes genitive.', 'Präposition mit Genitiv.') },
          { skill: 'MEDIATION', weight: 'C2', prompt: 'Das ___ wohl die tragfähigste Lösung für beide Seiten sein.', options: ['dürfte', 'darfst', 'mussest'], correct: 'dürfte', exp: l('Zarif olasılık ve tonlama için „dürfte wohl“ kullanılır.', '"dürfte wohl" conveys nuanced probability.', 'Nuancierte Vermutung mit „dürfte wohl“.') },
        ],
      },
      {
        id: 'exam_en_placement',
        langId: 'lang_en-for-tr',
        level: 'A1',
        type: 'PLACEMENT',
        title: l('İngilizce Seviye Belirleme Sınavı (A1–C2)', 'English Placement Test (A1–C2)', 'Englisch Einstufungstest (A1–C2)'),
        desc: l('A1–C2 aralığında dilbilgisi, kelime, okuma ve arabuluculuk kırılımı sunan süreli yerleştirme sınavı.', 'Timed A1–C2 placement exam with server-side grading and skill breakdown.', 'Zeitgesteuerter Einstufungstest A1–C2.'),
        timeLimit: 600,
        passPercent: 60,
        questions: [
          { skill: 'GRAMMAR', weight: 'A1', prompt: 'There ___ two windows in the classroom.', options: ['is', 'are', 'am'], correct: 'are', exp: l('Çoğul isim için "There are" kullanılır.', 'Plural takes "are".', 'Plural verlangt „are“.') },
          { skill: 'GRAMMAR', weight: 'A2', prompt: 'Did she ___ the updated schedule yesterday?', options: ['receive', 'received', 'receiving'], correct: 'receive', exp: l('"Did" sonrası yalın fiil kullanılır.', 'Base verb follows "did".', 'Nach „did“ folgt der Infinitiv.') },
          { skill: 'GRAMMAR', weight: 'B1', prompt: 'I ___ in Antalya since 2022.', options: ['lived', 'have lived', 'am live'], correct: 'have lived', exp: l('"since 2022" bugüne uzandığı için Present Perfect gerekir.', '"since" takes Present Perfect.', '„since“ verlangt Present Perfect.') },
          { skill: 'VOCABULARY', weight: 'B2', prompt: '___ the tight deadline, the team completed every test.', options: ['Although', 'Despite', 'Whereas'], correct: 'Despite', exp: l('İsim öbeği önünde "Despite" kullanılır.', '"Despite" precedes noun phrases.', 'Vor Nomen steht „Despite“.') },
          { skill: 'GRAMMAR', weight: 'C1', prompt: 'Not only ___ feedback reduce errors, it also builds autonomy.', options: ['does', 'is', 'have'], correct: 'does', exp: l('Devrik yapı: Not only + does + subject + verb.', 'Negative inversion uses auxiliary "does".', 'Inversion mit „does“.') },
          { skill: 'MEDIATION', weight: 'C2', prompt: 'What sets lasting fluency apart ___ sensitivity to register and nuance.', options: ['is', 'are', 'were'], correct: 'is', exp: l('Tekil wh-cleft öznesi "is" alır.', 'Singular cleft takes "is".', 'Singulärer Spaltsatz verlangt „is“.') },
        ],
      },
      {
        id: 'exam_tr_placement',
        langId: 'lang_tr-for-foreigners',
        level: 'A1',
        type: 'PLACEMENT',
        title: l('Yabancılara Türkçe Seviye Belirleme Sınavı (A1–C2)', 'Turkish for Foreigners Placement Test (A1–C2)', 'Türkisch Einstufungstest (A1–C2)'),
        desc: l('Ünlü uyumu, zaman kipleri, fiilimsiler ve kültürel anlam inceliklerini ölçen süreli sınav.', 'Timed diagnostic test covering harmony, -di/-miş, participles, and nuance.', 'Zeitgesteuerter Einstufungstest Türkisch A1–C2.'),
        timeLimit: 600,
        passPercent: 60,
        questions: [
          { skill: 'GRAMMAR', weight: 'A1', prompt: 'Mutfak___ taze çay var mı?', options: ['mutfakda', 'mutfakta', 'mutfakte'], correct: 'mutfakta', exp: l('Kalın ünlü + sert ünsüz "k" → mutfakta.', 'Back vowel + hard k → -ta.', 'Vokal „a“ + „k“ → -ta.') },
          { skill: 'GRAMMAR', weight: 'A2', prompt: 'Dün akşam eve geç git___. (ben)', options: ['dim', 'tim', 'dım'], correct: 'tim', exp: l('"i" ince ünlü + sert ünsüz "t" → gittim.', 'Front vowel + hard t → -tim.', 'Nach „t“ wird -di zu -ti.') },
          { skill: 'GRAMMAR', weight: 'B1', prompt: 'Sabah pencereden baktım, gece kar ___.', options: ['yağdı', 'yağmış', 'yağar'], correct: 'yağmış', exp: l('Sonradan fark edilen olay için "-miş" kullanılır.', 'Realised afterwards → -miş.', 'Nachträglich bemerkt → -miş.') },
          { skill: 'READING', weight: 'B2', prompt: 'Öğretmenimizin dün öner___ makale çok açıklayıcıydı.', options: ['en', 'diği', 'acak'], correct: 'diği', exp: l('Nesne sıfat-fiili + iyelik: önerdiği.', 'Object participle with possessive: önerdiği.', 'Objektpartizip: „önerdiği“.') },
          { skill: 'VOCABULARY', weight: 'C1', prompt: 'Ölçülebilir hedef belirleme___ ilerlemeyi izlemek güçleşir.', options: ['dikçe', 'yip', 'dan'], correct: 'dikçe', exp: l('"-medikçe" (olmadığı sürece) kesin akademik şart anlatır.', '"-medikçe" means "unless".', '„-medikçe“ bedeutet „sofern nicht“.') },
          { skill: 'MEDIATION', weight: 'C2', prompt: 'Standart Türkçede cümlenin en güçlü doğal vurgusu genellikle nerededir?', options: ['Yüklemin hemen önünde', 'Cümlenin ilk bağlacında', 'Yalnızca soru ekinde'], correct: 'Yüklemin hemen önünde', exp: l('Türkçede odak (fokus) konumu yüklemin hemen öncesidir.', 'Natural focus precedes the predicate.', 'Fokus steht unmittelbar vor dem Prädikat.') },
        ],
      },
      {
        id: 'exam_de_a1_timed',
        langId: 'lang_de-for-tr',
        level: 'A1',
        type: 'LEVEL_TIMED',
        title: l('Almanca A1 Süreli Seviye Kontrol Sınavı', 'German A1 Timed Level Exam', 'Deutsch A1 Zeitprüfung'),
        desc: l('A1 artikel, fiil çekimi, günlük ifadeler ve kısa okuma anlama sınavı (5 dakika).', '5-minute timed A1 check covering articles, verbs, and everyday comprehension.', '5-Minuten-Prüfung für Niveau A1.'),
        timeLimit: 300,
        passPercent: 70,
        questions: [
          { skill: 'VOCABULARY', weight: 'A1', prompt: 'Welcher Artikel passt zu „Buch“?', options: ['der', 'die', 'das'], correct: 'das', exp: l('das Buch — die Bücher.', 'das Buch (neuter).', 'das Buch.') },
          { skill: 'GRAMMAR', weight: 'A1', prompt: 'Anna ___ jeden Tag in einem Hotel.', options: ['arbeite', 'arbeitet', 'arbeiten'], correct: 'arbeitet', exp: l('sie arbeitet.', '3rd person singular: arbeitet.', '3. Person Singular.') },
          { skill: 'VOCABULARY', weight: 'A1', prompt: 'Ich trinke jeden Morgen ___.', options: ['Wasser', 'Stuhl', 'Fenster'], correct: 'Wasser', exp: l('Wasser (su) içilir.', 'Water is drunk.', 'Wasser trinkt man.') },
          { skill: 'GRAMMAR', weight: 'A1', prompt: '___ es zwei Fenster im Zimmer?', options: ['Gibt', 'Hat', 'Seid'], correct: 'Gibt', exp: l('Gibt es ...?', 'Question form: Gibt es...?', 'Frageform: Gibt es...?') },
        ],
      },
    ];

    for (const ex of exams) {
      insertExam.run(
        ex.id,
        ex.langId,
        ex.level,
        ex.type,
        ex.title,
        ex.desc,
        ex.timeLimit,
        ex.passPercent,
        seedAuthorId,
        now,
      );
      ex.questions.forEach((q, idx) => {
        insertQ.run(
          `eq_${ex.id}_${idx + 1}`,
          ex.id,
          idx + 1,
          q.skill,
          q.weight,
          q.prompt,
          JSON.stringify(q.options),
          q.correct,
          q.exp,
        );
      });
    }

    sqlite.exec('COMMIT');
  } catch (err) {
    sqlite.exec('ROLLBACK');
    throw err;
  }
}
