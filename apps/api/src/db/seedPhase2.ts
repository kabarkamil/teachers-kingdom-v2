import type { CefrLevel, LanguageTrackCode, LocalizedText } from '@tk/shared';
import type { DbContext } from './connection.js';

interface PathCurriculumPack {
  lang: LanguageTrackCode;
  level: CefrLevel;
  unitSlug: string;
  lessonTitle: LocalizedText;
  lessonObjective: LocalizedText;
  grammarNote: {
    title: LocalizedText;
    explanation: LocalizedText;
    examples: Array<{ target: string; translation: string }>;
    commonMistakes: Array<{ wrong: string; right: string; why: LocalizedText }>;
  };
  grammarQuestions: Array<{
    prompt: string;
    options: string[];
    correct: string;
    explanation: LocalizedText;
  }>;
  vocab: Array<{
    term: string;
    article: string | null;
    plural: string | null;
    ipa: string;
    translation: LocalizedText;
    example: string;
    exampleTranslation: LocalizedText;
    topic: string;
  }>;
  listening: {
    title: LocalizedText;
    dialogueScript: string;
    speakerLang: string;
    questions: Array<{
      prompt: string;
      options: string[];
      correct: string;
      explanation: LocalizedText;
    }>;
  };
  reading: {
    title: LocalizedText;
    passage: string;
    questions: Array<{
      prompt: string;
      options: string[];
      correct: string;
      explanation: LocalizedText;
    }>;
  };
  writing: {
    title: LocalizedText;
    prompt: LocalizedText;
    minWords: number;
    targetKeywords: string[];
    rubricCriteria: string[];
  };
  speaking: {
    title: LocalizedText;
    roleplayContext: LocalizedText;
    modelLines: Array<{ speaker: string; text: string; ipaHint?: string }>;
    checklist: string[];
  };
  mediation: {
    title: LocalizedText;
    sourceText: string;
    taskPrompt: LocalizedText;
    expectedKeyPoints: string[];
  };
}

function l(tr: string, en: string, de: string): LocalizedText {
  return { tr, en, de };
}

/**
 * 100% original CEFR Companion Volume (A1-C2) curriculum packs for ALL 18 learning paths
 * (3 languages x 6 CEFR levels, zero Pre-A1, zero copyrighted textbook copying).
 */
const CURRICULUM_PACKS: PathCurriculumPack[] = [
  // ===================== ENGLISH FOR TURKISH SPEAKERS (A1 - C2) =====================
  {
    lang: 'en-for-tr',
    level: 'A1',
    unitSlug: 'en-a1-u1',
    lessonTitle: l('Ders 1: Varlık Bildirme (There is / There are) ve Günlük İhtiyaçlar', 'Lesson 1: Describing Places (There is / There are) & Daily Needs', 'Lektion 1: There is / There are & Alltag'),
    lessonObjective: l('Bulunduğu ortamı yalın cümlelerle tarif eder ve temel ihtiyaçlarını sorar.', 'Describes immediate surroundings and asks for basic needs.', 'Beschreibt die direkte Umgebung mit einfachen Sätzen.'),
    grammarNote: {
      title: l('There is / There are ve Geniş Zaman (-s)', 'There is / There are & Present Simple (-s)', 'There is / There are & Present Simple'),
      explanation: l('Tekil veya sayılamayan isimlerle "There is", çoğul isimlerle "There are" kullanılır. Geniş zamanda he/she/it özneleri fiile -s ekler.', 'Use "There is" for singular/uncountable nouns and "There are" for plurals. Third-person singular adds -s.', '„There is“ steht im Singular, „There are“ im Plural.'),
      examples: [
        { target: 'There is a quiet café near the park.', translation: 'Parkın yakınında sakin bir kafe var.' },
        { target: 'There are two buses to the city centre.', translation: 'Şehir merkezine iki otobüs var.' },
        { target: 'She works in Antalya from Monday to Friday.', translation: 'Pazartesiden cumaya Antalya’da çalışır.' },
      ],
      commonMistakes: [
        { wrong: 'There are a notebook on the table.', right: 'There is a notebook on the table.', why: l('"a notebook" tekil olduğu için "There is" gerekir.', '"a notebook" is singular, so use "There is".', 'Singular verlangt „There is“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'There ___ three English books on my desk.', options: ['is', 'are', 'am'], correct: 'are', explanation: l('"three books" çoğul olduğu için "are" kullanılır.', 'Plural noun phrase takes "are".', 'Plural verlangt „are“.') },
      { prompt: 'My sister ___ coffee every morning.', options: ['drink', 'drinks', 'drinking'], correct: 'drinks', explanation: l('Üçüncü tekil şahıs (My sister / she) ile fiil -s alır.', 'Third-person singular takes -s.', '3. Person Singular erhält -s.') },
      { prompt: '___ there a pharmacy open today?', options: ['Is', 'Are', 'Do'], correct: 'Is', explanation: l('Tekil "a pharmacy" için soru "Is there...?" ile başlar.', 'Singular question starts with "Is there".', 'Singularfrage beginnt mit „Is there“.') },
    ],
    vocab: [
      { term: 'appointment', article: 'an', plural: 'appointments', ipa: '/əˈpɔɪnt.mənt/', translation: l('randevu', 'scheduled meeting', 'Termin'), example: 'My appointment is on Tuesday at ten.', exampleTranslation: l('Randevum salı günü saat onda.', 'My meeting is on Tuesday at 10.', 'Mein Termin ist am Dienstag um zehn.'), topic: 'daily' },
      { term: 'notebook', article: 'a', plural: 'notebooks', ipa: '/ˈnəʊt.bʊk/', translation: l('defter', 'notebook', 'Notizbuch'), example: 'There is a blue notebook in my bag.', exampleTranslation: l('Çantamda mavi bir defter var.', 'There is a blue notebook in my bag.', 'In meiner Tasche ist ein blaues Notizbuch.'), topic: 'study' },
      { term: 'pharmacy', article: 'a', plural: 'pharmacies', ipa: '/ˈfɑː.mə.si/', translation: l('eczane', 'pharmacy', 'Apotheke'), example: 'The pharmacy opens at nine o’clock.', exampleTranslation: l('Eczane saat dokuzda açılır.', 'The pharmacy opens at nine.', 'Die Apotheke öffnet um neun Uhr.'), topic: 'city' },
      { term: 'breakfast', article: 'uncountable', plural: '—', ipa: '/ˈbrek.fəst/', translation: l('kahvaltı', 'breakfast', 'Frühstück'), example: 'We have tea and olives for breakfast.', exampleTranslation: l('Kahvaltıda çay ve zeytin yeriz.', 'We have tea and olives for breakfast.', 'Zum Frühstück gibt es Tee und Oliven.'), topic: 'daily' },
      { term: 'schedule', article: 'a', plural: 'schedules', ipa: '/ˈʃed.juːl/', translation: l('program / çizelge', 'timetable', 'Zeitplan'), example: 'Let us check our weekly study schedule.', exampleTranslation: l('Haftalık çalışma programımızı kontrol edelim.', 'Let us check our weekly schedule.', 'Prüfen wir unseren Wochenplan.'), topic: 'study' },
    ],
    listening: {
      title: l('Dinleme: Kütüphane Saatleri', 'Listening: Library Hours', 'Hören: Öffnungszeiten der Bibliothek'),
      dialogueScript: 'Receptionist: Good morning! Welcome to the city library. Visitor: Hello, what time do you close today? Receptionist: Today is Tuesday, so we close at seven o’clock. On Saturday we close at four.',
      speakerLang: 'en-GB',
      questions: [
        { prompt: 'What time does the library close on Tuesday?', options: ['4:00', '7:00', '9:00'], correct: '7:00', explanation: l('Görevli salı günleri saat yedide kapandıklarını söyledi.', 'The receptionist states it closes at seven on Tuesday.', 'Dienstags schließt sie um sieben Uhr.') },
        { prompt: 'What day does it close at four?', options: ['Monday', 'Tuesday', 'Saturday'], correct: 'Saturday', explanation: l('Cumartesi günleri saat dörtte kapanır.', 'It closes at four on Saturday.', 'Am Samstag um vier Uhr.') },
      ],
    },
    reading: {
      title: l('Okuma: Antalya’da Yeni Bir Gün', 'Reading: A Fresh Morning in Antalya', 'Lesen: Ein Morgen in Antalya'),
      passage: 'Mert lives in Konyaaltı with his sister. Every weekday he walks to the tram stop at eight fifteen. There is a small bakery next to the stop where he buys warm simit. He teaches music at a local school and studies English for twenty minutes every evening.',
      questions: [
        { prompt: 'How does Mert travel to work?', options: ['By tram', 'By ferry', 'By plane'], correct: 'By tram', explanation: l('Metinde 08:15’te tramvay durağına yürüdüğü belirtiliyor.', 'He walks to the tram stop at 8:15.', 'Er geht zur Straßenbahnhaltestelle.') },
        { prompt: 'How long does he study English each evening?', options: ['Ten minutes', 'Twenty minutes', 'Two hours'], correct: 'Twenty minutes', explanation: l('Her akşam yirmi dakika İngilizce çalışır.', 'He studies for twenty minutes every evening.', 'Zwanzig Minuten jeden Abend.') },
      ],
    },
    writing: {
      title: l('Yazma: Çalışma Odanı ve Gününü Tanıt', 'Writing: Describe Your Study Space & Day', 'Schreiben: Beschreibe dein Zimmer'),
      prompt: l('"There is / There are" ve geniş zaman kullanarak odanızda neler olduğunu ve günlük rutininizi 4–6 cümleyle İngilizce yazın.', 'Write 4–6 sentences describing your room with "there is/there are" and your daily routine.', 'Schreibe 4–6 englische Sätze über dein Zimmer und deinen Alltag.'),
      minWords: 20,
      targetKeywords: ['there', 'is', 'every'],
      rubricCriteria: ['There is / There are doğruluğu', 'Temel günlük kelime kullanımı', 'Açık cümle sonlandırma'],
    },
    speaking: {
      title: l('Konuşma: Kafede Sipariş ve Tanışma', 'Speaking: Café Order & Self-Introduction', 'Sprechen: Im Café bestellen'),
      roleplayContext: l('Yeni bir dil kulübü buluşmasında kendinizi tanıtın ve bir içecek sipariş edin.', 'Introduce yourself at a language meet-up and order a drink.', 'Stell dich vor und bestelle ein Getränk.'),
      modelLines: [
        { speaker: 'You', text: 'Hello! My name is Deniz. I live in Antalya and I learn English.', ipaHint: '/həˈləʊ maɪ neɪm ɪz/' },
        { speaker: 'Host', text: 'Welcome, Deniz! Would you like tea or water?', ipaHint: '/wʊd juː laɪk tiː/' },
        { speaker: 'You', text: 'A cup of tea, please. Thank you very much!', ipaHint: '/ə kʌp əv tiː pliːz/' },
      ],
      checklist: ['Adını ve yaşadığın yeri net söyledin', 'Kibar sipariş kalıbı (please / thank you) kullandın', 'Yavaş ve anlaşılır ritimle konuştun'],
    },
    mediation: {
      title: l('Arabuluculuk: Duyuruyu Arkadaşına Aktar', 'Mediation: Relay a Notice to a Friend', 'Mediation: Hinweis weitergeben'),
      sourceText: 'NOTICE: English Speaking Club — Wednesday 18:30 — Kepez Community Library, Room 2. Free entry. Bring a notebook.',
      taskPrompt: l('İngilizce bilmeyen bir arkadaşınıza bu duyurudaki 4 temel bilgiyi (gün, saat, yer ve ücret) Türkçe veya basit İngilizce ile özetleyin.', 'Relay the 4 key facts (day, time, location, fee) from this notice to a friend.', 'Gib die 4 Kerninfos (Tag, Zeit, Ort, Kosten) weiter.'),
      expectedKeyPoints: ['wednesday|çarşamba', '18:30|18.30', 'kepez|library|kütüphane', 'free|ücretsiz'],
    },
  },
  {
    lang: 'en-for-tr',
    level: 'A2',
    unitSlug: 'en-a2-u1',
    lessonTitle: l('Ders 1: Geçmiş Deneyimler (Past Simple) ve Randevu Yönetimi', 'Lesson 1: Past Simple Narratives & Practical Arrangements', 'Lektion 1: Past Simple & Termine'),
    lessonObjective: l('Hafta sonu ve iş rutinlerini Past Simple ile aktarır, saat/yer değişikliği yapar.', 'Narrates past events using Past Simple and handles routine scheduling.', 'Erzählt Vergangenes im Past Simple und vereinbart Termine.'),
    grammarNote: {
      title: l('Past Simple: Düzenli (-ed) ve Düzensiz Fiiller', 'Past Simple: Regular & Irregular Verbs', 'Past Simple: Regelmäßig & Unregelmäßig'),
      explanation: l('Belirli bitmiş geçmiş zamanlarda (yesterday, last week) Past Simple kullanılır. Olumsuz ve sorularda "did + yalın fiil" gelir.', 'Use Past Simple for finished past times; negatives and questions use "did + base verb".', 'Für abgeschlossene Vergangenheit mit „did“ + Infinitiv in Fragen/Verneinung.'),
      examples: [
        { target: 'We visited the old harbour last Saturday.', translation: 'Geçen cumartesi eski limanı ziyaret ettik.' },
        { target: 'Did you book the train ticket yesterday?', translation: 'Dün tren biletini ayırttın mı?' },
      ],
      commonMistakes: [
        { wrong: 'Did she went to the office?', right: 'Did she go to the office?', why: l('"Did" yardımcı fiilinden sonra ana fiil yalın (go) kullanılır.', 'After "did", use the base form "go".', 'Nach „did“ steht der Infinitiv „go“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Yesterday I ___ an email to my course advisor.', options: ['send', 'sent', 'sended'], correct: 'sent', explanation: l('"send" düzensiz fiildir; geçmiş hâli "sent" olur.', 'Irregular past of "send" is "sent".', 'Unregelmäßige Form ist „sent“.') },
      { prompt: 'Did they ___ the appointment to Thursday?', options: ['move', 'moved', 'moving'], correct: 'move', explanation: l('"Did" sonrası yalın fiil ("move") gelir.', 'Use base verb after "did".', 'Infinitiv nach „did“.') },
      { prompt: 'We ___ at home because it rained all afternoon.', options: ['stay', 'stayed', 'staying'], correct: 'stayed', explanation: l('Düzenli fiil geçmiş zamanda -ed alır.', 'Regular past takes -ed.', 'Regelmäßiges Verb + -ed.') },
    ],
    vocab: [
      { term: 'reschedule', article: 'verb', plural: '—', ipa: '/ˌriːˈʃed.juːl/', translation: l('ertelemek / yeniden planlamak', 'change time of event', 'verschieben'), example: 'Can we reschedule our class to Friday?', exampleTranslation: l('Dersimizi cumaya erteleyebilir miyiz?', 'Can we move our class to Friday?', 'Können wir auf Freitag verschieben?'), topic: 'work' },
      { term: 'commute', article: 'a', plural: 'commutes', ipa: '/kəˈmjuːt/', translation: l('işe gidiş geliş yolculuğu', 'daily trip to work', 'Arbeitsweg'), example: 'Her morning commute takes twenty-five minutes.', exampleTranslation: l('Sabah işe gidişi yirmi beş dakika sürer.', 'Her morning trip takes 25 minutes.', 'Ihr Arbeitsweg dauert 25 Minuten.'), topic: 'city' },
      { term: 'receipt', article: 'a', plural: 'receipts', ipa: '/rɪˈsiːt/', translation: l('fiş / makbuz', 'proof of payment', 'Quittung'), example: 'Please keep the receipt for your bus pass.', exampleTranslation: l('Lütfen otobüs kartının makbuzunu sakla.', 'Keep the receipt for your bus pass.', 'Bitte bewahre die Quittung auf.'), topic: 'shopping' },
      { term: 'nearby', article: 'adv/adj', plural: '—', ipa: '/ˌnɪəˈbaɪ/', translation: l('yakında / civarda', 'close by', 'in der Nähe'), example: 'Is there a quiet café nearby?', exampleTranslation: l('Yakınlarda sakin bir kafe var mı?', 'Is there a quiet café close by?', 'Gibt es ein ruhiges Café in der Nähe?'), topic: 'city' },
      { term: 'delay', article: 'a', plural: 'delays', ipa: '/dɪˈleɪ/', translation: l('gecikme', 'lateness', 'Verspätung'), example: 'There was a short delay on the morning train.', exampleTranslation: l('Sabah treninde kısa bir gecikme oldu.', 'There was a brief train delay.', 'Der Morgenzug hatte eine kurze Verspätung.'), topic: 'travel' },
    ],
    listening: {
      title: l('Dinleme: Randevu Değişikliği Mesajı', 'Listening: Rescheduling Voicemail', 'Hören: Terminänderung'),
      dialogueScript: 'Hi Kerem, this is Leyla from the clinic. Your dental check-up on Monday at eleven has moved to Wednesday at three thirty. Please call us if that time does not suit you.',
      speakerLang: 'en-GB',
      questions: [
        { prompt: 'What is the new day for the appointment?', options: ['Monday', 'Wednesday', 'Friday'], correct: 'Wednesday', explanation: l('Randevu çarşamba gününe alınmıştır.', 'It moved to Wednesday.', 'Verschoben auf Mittwoch.') },
        { prompt: 'What is the new time?', options: ['11:00', '13:30', '15:30'], correct: '15:30', explanation: l('"three thirty" öğleden sonra 15:30’dur.', 'Three thirty is 15:30.', '15:30 Uhr.') },
      ],
    },
    reading: {
      title: l('Okuma: Hafta Sonu Bisiklet Rotası', 'Reading: A Weekend Cycling Trip', 'Lesen: Wochenend-Radtour'),
      passage: 'Last Sunday, three colleagues rented bicycles along the coast. They left at nine, stopped for fresh orange juice after ten kilometres, and returned before sunset. Even though the wind was strong on the way back, everyone agreed it was better than sitting indoors.',
      questions: [
        { prompt: 'What did they stop for during the ride?', options: ['Fresh orange juice', 'A cinema ticket', 'A train'], correct: 'Fresh orange juice', explanation: l('10 km sonra taze portakal suyu için durdular.', 'They stopped for fresh orange juice.', 'Sie hielten für frischen Orangensaft.') },
        { prompt: 'What made the return trip harder?', options: ['Heavy snow', 'Strong wind', 'A flat tire'], correct: 'Strong wind', explanation: l('Dönüş yolunda rüzgâr kuvvetliydi.', 'The wind was strong on the way back.', 'Starker Wind auf dem Rückweg.') },
      ],
    },
    writing: {
      title: l('Yazma: Geçen Hafta Sonunu Anlat', 'Writing: Describe Last Weekend', 'Schreiben: Dein letztes Wochenende'),
      prompt: l('Past Simple kullanarak geçen hafta sonu nereye gittiğinizi ve ne yaptığınızı 5–7 cümlelik kısa bir mesajla yazın.', 'Write a 5–7 sentence message about what you did last weekend using Past Simple.', 'Schreibe 5–7 Sätze im Past Simple über dein letztes Wochenende.'),
      minWords: 30,
      targetKeywords: ['last', 'went', 'because'],
      rubricCriteria: ['Geçmiş zaman fiil doğruluğu', 'Zaman bağlaçları (then, after, because)', 'Anlaşılır akış'],
    },
    speaking: {
      title: l('Konuşma: Ders Saatini 24 Saat Önce Erteleme', 'Speaking: Polite Lesson Reschedule', 'Sprechen: Termin höflich verschieben'),
      roleplayContext: l('Öğretmeninizle planlanan dersinizi en az 24 saat önceden arayarak cuma gününe erteleyin.', 'Politely reschedule a lesson at least 24 hours in advance.', 'Verschiebe eine Stunde mindestens 24 Stunden vorher.'),
      modelLines: [
        { speaker: 'You', text: 'Hello! I have a work meeting tomorrow afternoon. Could we reschedule our lesson to Friday at six?', ipaHint: '/kʊd wiː ˌriːˈʃed.juːl/' },
        { speaker: 'Teacher', text: 'Of course, since you let me know more than 24 hours ahead, Friday at six works well.', ipaHint: '/mɔː ðæn twenti fɔː/' },
      ],
      checklist: ['Kibar rica kalıbı (Could we...?) kullandın', 'Yeni gün ve saat önerdin', 'Nedenini kısaca açıkladın'],
    },
    mediation: {
      title: l('Arabuluculuk: İki Mesajı Karşılaştırıp Özetle', 'Mediation: Summarise Schedule Changes', 'Mediation: Änderungen bündeln'),
      sourceText: 'Email 1: Workshop starts at 10:00 on Thursday. Bring headphones. Email 2 (Update): Room changed from B4 to C2. Coffee break is at 11:30.',
      taskPrompt: l('Ekip arkadaşınıza son güncel durumu (gün, başlangıç saati, yeni oda C2, kulaklık gerekliliği) 2–3 net cümlede aktarın.', 'Summarise the final updated workshop details (day, start time, room C2, headphones) for a teammate.', 'Fasse die finalen Workshop-Infos zusammen.'),
      expectedKeyPoints: ['thursday|perşembe', '10:00|10', 'c2', 'headphones|kulaklık'],
    },
  },
  {
    lang: 'en-for-tr',
    level: 'B1',
    unitSlug: 'en-b1-u1',
    lessonTitle: l('Ders 1: Present Perfect vs. Past Simple ve İş İletişimi', 'Lesson 1: Present Perfect vs. Past Simple at Work', 'Lektion 1: Present Perfect vs. Past Simple'),
    lessonObjective: l('Tamamlanmış geçmiş olayları süregelen deneyimlerden ayırır ve iş toplantısında katkı sunar.', 'Contrasts finished past events with ongoing experience in workplace discussions.', 'Unterscheidet abgeschlossene Vergangenheit und andauernde Erfahrung.'),
    grammarNote: {
      title: l('Present Perfect (have/has + V3) vs. Past Simple', 'Present Perfect vs. Past Simple', 'Present Perfect vs. Past Simple'),
      explanation: l('Kesin bitmiş zaman ifadeleriyle (two hours ago, in 2023) Past Simple; bugüne uzanan süre veya deneyimlerle (since, for, yet, already) Present Perfect kullanılır.', 'Use Past Simple with finished time markers; Present Perfect with unfinished time or present relevance.', 'Past Simple bei abgeschlossener Zeit, Present Perfect bei Gegenwartsbezug.'),
      examples: [
        { target: 'I have lived in Antalya since 2022.', translation: '2022’den beri Antalya’da yaşıyorum.' },
        { target: 'She sent the revised proposal two hours ago.', translation: 'Güncellenmiş teklifi iki saat önce gönderdi.' },
      ],
      commonMistakes: [
        { wrong: 'She has sent the email two hours ago.', right: 'She sent the email two hours ago.', why: l('"two hours ago" kesin bitmiş geçmiş zamandır, Past Simple gerektirir.', '"two hours ago" is finished past time.', '„two hours ago“ verlangt Past Simple.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'We ___ with international clients since last autumn.', options: ['worked', 'have worked', 'work'], correct: 'have worked', explanation: l('"since last autumn" bugüne uzandığı için Present Perfect gerekir.', '"since" links past to present.', '„since“ verlangt Present Perfect.') },
      { prompt: '___ you ___ the onboarding checklist yet?', options: ['Did / finish', 'Have / finished', 'Are / finishing'], correct: 'Have / finished', explanation: l('"yet" sorularda Present Perfect ile doğal kullanılır.', '"yet" pairs naturally with Present Perfect.', '„yet“ steht mit Present Perfect.') },
      { prompt: 'Our team ___ a new prototype in March.', options: ['launched', 'has launched', 'launches'], correct: 'launched', explanation: l('"in March" tamamlanmış geçmiş tarih olduğu için Past Simple seçilir.', 'Specific finished month takes Past Simple.', 'Abgeschlossener Zeitpunkt verlangt Past Simple.') },
    ],
    vocab: [
      { term: 'attend', article: 'verb', plural: '—', ipa: '/əˈtend/', translation: l('katılmak (toplantı/ders)', 'be present at an event', 'teilnehmen'), example: 'Could you attend the client call on Thursday?', exampleTranslation: l('Perşembe günkü müşteri görüşmesine katılabilir misin?', 'Can you join the Thursday client call?', 'Kannst du am Donnerstag teilnehmen?'), topic: 'career' },
      { term: 'deadline', article: 'a', plural: 'deadlines', ipa: '/ˈded.laɪn/', translation: l('son teslim tarihi', 'final due date', 'Frist'), example: 'We met the deadline two days early.', exampleTranslation: l('Son teslim tarihini iki gün önceden yakaladık.', 'We finished two days ahead of the due date.', 'Wir haben die Frist früh eingehalten.'), topic: 'career' },
      { term: 'reliable', article: 'adj', plural: '—', ipa: '/rɪˈlaɪ.ə.bəl/', translation: l('güvenilir', 'dependable', 'zuverlässig'), example: 'A reliable study routine beats occasional cramming.', exampleTranslation: l('Güvenilir bir çalışma rutini ara sıra ezberlemekten üstündür.', 'Consistent study beats cramming.', 'Eine verlässliche Routine schlägt Pauken.'), topic: 'work' },
      { term: 'feedback', article: 'uncountable', plural: '—', ipa: '/ˈfiːd.bæk/', translation: l('geri bildirim', 'constructive response', 'Rückmeldung'), example: 'Constructive feedback helped her speak more clearly.', exampleTranslation: l('Yapıcı geri bildirim daha net konuşmasına yardım etti.', 'Constructive feedback improved her clarity.', 'Konstruktives Feedback half ihr sehr.'), topic: 'career' },
      { term: 'collaborate', article: 'verb', plural: '—', ipa: '/kəˈlæb.ə.reɪt/', translation: l('iş birliği yapmak', 'work together', 'zusammenarbeiten'), example: 'Designers and engineers collaborate weekly.', exampleTranslation: l('Tasarımcılar ve mühendisler her hafta iş birliği yapar.', 'Designers and engineers work together weekly.', 'Teams arbeiten wöchentlich zusammen.'), topic: 'career' },
    ],
    listening: {
      title: l('Dinleme: Proje Durum Güncellemesi', 'Listening: Weekly Project Update', 'Hören: Projekt-Update'),
      dialogueScript: 'Team Lead: Hi everyone, quick update. We completed the mobile layout last Friday, and so far we have tested twelve user journeys. Please note that our Tuesday client call has moved to Thursday at two thirty.',
      speakerLang: 'en-US',
      questions: [
        { prompt: 'How many user journeys have they tested so far?', options: ['Two', 'Twelve', 'Twenty'], correct: 'Twelve', explanation: l('Şimdiye kadar on iki kullanıcı akışı test edilmiştir.', 'Twelve journeys have been tested.', 'Zwölf Abläufe wurden getestet.') },
        { prompt: 'When is the rescheduled client call?', options: ['Tuesday 2:30', 'Thursday 2:30', 'Friday 2:30'], correct: 'Thursday 2:30', explanation: l('Salı toplantısı perşembe 14:30’a alınmıştır.', 'Moved to Thursday at 2:30.', 'Donnerstag um 14:30 Uhr.') },
      ],
    },
    reading: {
      title: l('Okuma: Uzaktan Ekiplerde Dil Özgüveni', 'Reading: Building Confidence in Remote Teams', 'Lesen: Sprachsicherheit im Remote-Team'),
      passage: 'Selin joined a design studio in Munich last March. Although she had studied English at university, fast project updates felt overwhelming during her first month. Over the past six months, preparing three brief bullet points before daily stand-ups has made her participation calm and persuasive.',
      questions: [
        { prompt: 'What strategy helped Selin participate calmly?', options: ['Avoiding stand-ups', 'Preparing three brief bullet points beforehand', 'Switching teams'], correct: 'Preparing three brief bullet points beforehand', explanation: l('Günlük toplantılardan önce üç kısa madde hazırlamak özgüvenini artırdı.', 'Preparing three bullet points built her confidence.', 'Drei Stichpunkte vor dem Meeting halfen ihr.') },
        { prompt: 'When did Selin join the studio?', options: ['Last March', 'Six years ago', 'Last week'], correct: 'Last March', explanation: l('Geçen Mart ayında stüdyoya katıldı.', 'She joined last March.', 'Letzten März.') },
      ],
    },
    writing: {
      title: l('Yazma: Geçmiş Başarı ve Güncel Gelişim', 'Writing: Past Milestone vs. Ongoing Progress', 'Schreiben: Erfolg & aktueller Fortschritt'),
      prompt: l('Geçen yıl tamamladığınız bir adımı (Past Simple) ve o zamandan beri geliştirdiğiniz bir beceriyi (Present Perfect) 60+ kelimelik tutarlı bir paragrafta anlatın.', 'Contrast a finished milestone from last year (Past Simple) with an ongoing skill (Present Perfect) in 60+ words.', 'Vergleiche ein vergangenes Ereignis mit aktuellem Fortschritt (60+ Wörter).'),
      minWords: 45,
      targetKeywords: ['have', 'since', 'because'],
      rubricCriteria: ['Past Simple / Present Perfect kontrastı', 'Neden-sonuç bağlaçları', 'İş/eğitim kelime çeşitliliği'],
    },
    speaking: {
      title: l('Konuşma: Çevrimiçi Toplantıda Kibarca Öneri Sunma', 'Speaking: Proposing an Alternative Online', 'Sprechen: Vorschlag im Online-Meeting'),
      roleplayContext: l('Bir proje toplantısında teslim tarihinin sıkışık olduğunu kibarca belirtip alternatif bir plan önerin.', 'Politely flag a tight deadline in a team call and suggest a realistic alternative.', 'Weise höflich auf eine enge Frist hin und schlage eine Alternative vor.'),
      modelLines: [
        { speaker: 'You', text: 'I see your point, however we have not completed usability testing yet. Could we release the core version on Thursday and add analytics next week?' },
      ],
      checklist: ['Karşı tarafın görüşünü kabul ederek başladın', 'Present Perfect kullanarak mevcut durumu belirttin', 'Somut çözüm önerisi sundun'],
    },
    mediation: {
      title: l('Arabuluculuk: Müşteri Geri Bildirimini Geliştirme Ekibine Özetle', 'Mediation: Relay Client Notes to Engineering', 'Mediation: Kundenfeedback weitergeben'),
      sourceText: 'Client Note: "We love the clean dashboard, yet new users struggle to find the export button on phones. Also, loading takes four seconds on slow connections. Can we simplify the mobile bar before Monday?"',
      taskPrompt: l('Bu müşteri notundan 3 somut aksiyon maddesini (mobil dışa aktarma butonu, yükleme hızı, pazartesi hedefi) ekibe açıkça aktarın.', 'Extract the 3 concrete action items (mobile export visibility, load speed, Monday target) clearly for your team.', 'Fasse die 3 Kernaufgaben klar für das Team zusammen.'),
      expectedKeyPoints: ['export|dışa aktar', 'mobile|phone|mobil', '4|four|slow|hız|yavaş', 'monday|pazartesi'],
    },
  },
  {
    lang: 'en-for-tr',
    level: 'B2',
    unitSlug: 'en-b2-u1',
    lessonTitle: l('Ders 1: Yapılandırılmış Argüman, Koşul Kipleri ve Müzakere', 'Lesson 1: Structured Argument, Conditionals & Negotiation', 'Lektion 1: Argumentation & Verhandlung'),
    lessonObjective: l('Karmaşık konularda kanıtlı argüman geliştirir, karşı görüşleri kibarca tartar ve veri yorumlar.', 'Builds evidence-based arguments, weighs counterpoints, and interprets data.', 'Argumentiert strukturiert und wertet Gegenpositionen aus.'),
    grammarNote: {
      title: l('Karışık Koşul Cümleleri ve Karşıtlık Bağlaçları (Whereas / Despite)', 'Mixed Conditionals & Concession Clauses', 'Kontrast- und Bedingungssätze'),
      explanation: l('"Despite / In spite of" isim/V-ing alırken "Although / Even though" tam cümle alır. Müzakerede yumuşatıcı yapılar ("Had we known...", "Provided that...") profesyonel ton sağlar.', '"Despite" takes a noun/-ing phrase, whereas "although" takes a full clause.', '„Despite“ steht mit Nomen/-ing, „although“ mit vollständigem Satz.'),
      examples: [
        { target: 'Despite the initial budget constraint, the hybrid pilot succeeded.', translation: 'Başlangıçtaki bütçe kısıtına rağmen hibrit pilot başarılı oldu.' },
        { target: 'Provided that participants submit drafts early, teachers can give detailed feedback.', translation: 'Katılımcılar taslakları erken teslim ettiği sürece öğretmenler ayrıntılı geri bildirim verebilir.' },
      ],
      commonMistakes: [
        { wrong: 'Despite it rained heavily, attendance remained high.', right: 'Despite the heavy rain, attendance remained high.', why: l('"Despite" doğrudan özne+fiil almaz; isim öbeği veya "the fact that" gerekir.', '"Despite" cannot precede a bare clause.', '„Despite“ verlangt eine Nominalgruppe.') },
      ],
    },
    grammarQuestions: [
      { prompt: '___ the tight timeline, both groups delivered thorough presentations.', options: ['Although', 'Despite', 'Whereas'], correct: 'Despite', explanation: l('"the tight timeline" isim öbeği olduğu için "Despite" doğrudur.', 'Noun phrase requires "Despite".', 'Nominalgruppe verlangt „Despite“.') },
      { prompt: 'We will expand evening classes ___ at least six learners register.', options: ['provided that', 'despite', 'unless not'], correct: 'provided that', explanation: l('Koşul bildiren resmî bağlaç "provided that" uygundur.', '"provided that" introduces a clear condition.', '„provided that“ drückt eine Bedingung aus.') },
      { prompt: 'Online lessons save travel time, ___ face-to-face sessions build local community.', options: ['despite', 'whereas', 'due to'], correct: 'whereas', explanation: l('İki olguyu doğrudan karşılaştırmak için "whereas" kullanılır.', '"whereas" contrasts two clauses.', '„whereas“ kontrastiert zwei Aussagen.') },
    ],
    vocab: [
      { term: 'compromise', article: 'a', plural: 'compromises', ipa: '/ˈkɒm.prə.maɪz/', translation: l('uzlaşma / orta yol', 'mutual agreement', 'Kompromiss'), example: 'Both departments reached a practical compromise.', exampleTranslation: l('İki bölüm de pratik bir uzlaşmaya vardı.', 'Both sides found middle ground.', 'Beide Abteilungen fanden einen Kompromiss.'), topic: 'debate' },
      { term: 'constraint', article: 'a', plural: 'constraints', ipa: '/kənˈstreɪnt/', translation: l('kısıt / sınır', 'limitation', 'Einschränkung'), example: 'Time constraints forced us to prioritise speaking.', exampleTranslation: l('Zaman kısıtları konuşmayı önceliklendirmemizi sağladı.', 'Time limits forced prioritisation.', 'Zeitliche Grenzen erforderten Prioritäten.'), topic: 'work' },
      { term: 'evidence', article: 'uncountable', plural: '—', ipa: '/ˈev.ɪ.dəns/', translation: l('kanıt / bulgu', 'supporting facts', 'Beleg'), example: 'Her argument rested on clear classroom evidence.', exampleTranslation: l('Argümanı net sınıf içi bulgulara dayanıyordu.', 'Her claim relied on real evidence.', 'Ihr Argument stützte sich auf Belege.'), topic: 'academic' },
      { term: 'nuance', article: 'a', plural: 'nuances', ipa: '/ˈnjuː.ɑːns/', translation: l('ince anlam farkı', 'subtle distinction', 'Nuance'), example: 'Tone adds nuance that plain text can miss.', exampleTranslation: l('Ses tonu düz metnin kaçırabileceği nüans katar.', 'Tone adds subtle meaning.', 'Tonfall verleiht feine Nuancen.'), topic: 'communication' },
      { term: 'feasible', article: 'adj', plural: '—', ipa: '/ˈfiː.zə.bəl/', translation: l('uygulanabilir / mümkün', 'workable', 'machbar'), example: 'Two 60-minute sessions a week proved feasible.', exampleTranslation: l('Haftada iki 60 dakikalık oturum uygulanabilir çıktı.', 'Two weekly sessions worked well.', 'Zwei Einheiten pro Woche waren machbar.'), topic: 'planning' },
    ],
    listening: {
      title: l('Dinleme: Hibrit Çalışma Politikası Tartışması', 'Listening: Hybrid Policy Discussion', 'Hören: Diskussion über hybrides Arbeiten'),
      dialogueScript: 'Moderator: Should adult language schools switch entirely online? Speaker A: Online access removes geographic barriers, whereas local workshops foster spontaneous peer interaction. Speaker B: Therefore, a hybrid model offering structured online drills plus optional in-person conversation clubs seems the most feasible path.',
      speakerLang: 'en-GB',
      questions: [
        { prompt: 'What advantage of local workshops does Speaker A highlight?', options: ['Lower electricity bills', 'Spontaneous peer interaction', 'Longer exams'], correct: 'Spontaneous peer interaction', explanation: l('Yerel atölyelerin kendiliğinden akran etkileşimini güçlendirdiği vurgulanıyor.', 'Speaker A cites spontaneous peer interaction.', 'Spontane Interaktion unter Lernenden.') },
        { prompt: 'What solution does Speaker B advocate?', options: ['A hybrid model', 'Cancelling online classes', 'Self-study only'], correct: 'A hybrid model', explanation: l('Çevrimiçi alıştırmalar ve yüz yüze konuşma kulüplerini birleştiren hibrit model öneriliyor.', 'Speaker B advocates a hybrid model.', 'Ein hybrides Modell.') },
      ],
    },
    reading: {
      title: l('Okuma: 45 Dakika vs. Kesintisiz 60 Dakika Öğrenme Derinliği', 'Reading: Uninterrupted 60-Minute Sessions vs. 45-Minute Slots', 'Lesen: 60-Minuten-Standard im Vergleich'),
      passage: 'Many commercial academies advertise hourly tuition while delivering 45-minute academic blocks. Once warm-up greetings and homework checks consume ten minutes, barely half an hour remains for active language production. By contrast, uninterrupted 60-minute sessions create space for review, guided discovery, spontaneous dialogue, and reflective error analysis within a single sitting.',
      questions: [
        { prompt: 'Why do 45-minute blocks often limit active speaking?', options: ['Warm-up and checks take a significant share', 'Students arrive late', 'Textbooks are too short'], correct: 'Warm-up and checks take a significant share', explanation: l('Isınma ve ödev kontrolünden sonra aktif üretime çok az zaman kalır.', 'Opening routines leave little time for production.', 'Aufwärmphase und Kontrolle nehmen viel Zeit ein.') },
        { prompt: 'What extra benefit do 60-minute sessions allow in one sitting?', options: ['Skipping review', 'Reflective error analysis alongside dialogue', 'Shorter semesters'], correct: 'Reflective error analysis alongside dialogue', explanation: l('Tek oturumda tekrar, diyalog ve yansıtıcı hata analizi birlikte yapılabilir.', 'They accommodate review, dialogue, and error analysis.', 'Wiederholung, Dialog und Fehleranalyse in einer Einheit.') },
      ],
    },
    writing: {
      title: l('Yazma: Gerekçeli Görüş Yazısı', 'Writing: Balanced Position Paragraph', 'Schreiben: Strukturierte Stellungnahme'),
      prompt: l('Birebir özel ders ile küçük grup derslerinin avantajlarını "whereas" ve "despite" kullanarak en az 65 kelimelik dengeli bir değerlendirme yazısında karşılaştırın.', 'Compare 1-to-1 and small-group language study in 65+ words using "whereas" and "despite".', 'Vergleiche Einzel- und Kleingruppenunterricht (65+ Wörter).'),
      minWords: 60,
      targetKeywords: ['whereas', 'despite', 'feedback'],
      rubricCriteria: ['Karşılaştırmalı argüman dengesi', 'B2 bağlaç kontrolü', 'Somut gerekçelendirme'],
    },
    speaking: {
      title: l('Konuşma: Görüş Ayrılığını Diplomatik Yönetme', 'Speaking: Diplomatic Counter-Argument', 'Sprechen: Diplomatisch widersprechen'),
      roleplayContext: l('Sadece kelime ezberlemenin yeterli olduğunu savunan bir meslektaşa nazikçe karşı çıkıp etkileşim ve dinlemenin rolünü savunun.', 'Diplomatically counter a colleague who believes memorising word lists alone is enough.', 'Widersprich höflich der Ansicht, reines Vokabelpauken genüge.'),
      modelLines: [
        { speaker: 'You', text: 'I appreciate that vocabulary builds a foundation; nevertheless, without active listening and real interaction, learners rarely retrieve words spontaneously under pressure.' },
      ],
      checklist: ['Karşı tarafı dinlediğini gösteren yumuşak giriş', 'Nevertheless / however gibi B2 geçişleri', 'Somut gerekçe sunumu'],
    },
    mediation: {
      title: l('Arabuluculuk: İki Veri Kaynağını Yönetici Özetine Dönüştür', 'Mediation: Synthesise Survey Findings', 'Mediation: Umfragedaten zusammenfassen'),
      sourceText: 'Learner Survey (n=40): 78% want more speaking time; 65% prefer receiving answer keys only after trying exercises independently; 82% value transparent cancellation rules (24h notice).',
      taskPrompt: l('Bu anket bulgularını yeni bir eğitmen için 3 temel tasarım ilkesine dönüştürün.', 'Distil these survey figures into 3 actionable teaching principles for a new instructor.', 'Übersetze diese Daten in 3 klare Leitprinzipien.'),
      expectedKeyPoints: ['speaking|konuşma', 'answer|cevap|independent|bağımsız', '24|cancel|iptal'],
    },
  },
  {
    lang: 'en-for-tr',
    level: 'C1',
    unitSlug: 'en-c1-u1',
    lessonTitle: l('Ders 1: Akademik Üslup, Devrik Vurgu ve Çoklu Kaynak Sentezi', 'Lesson 1: Academic Register, Inversion & Synthesis', 'Lektion 1: Akademisches Register & Synthese'),
    lessonObjective: l('Örtük tutumları seçer, karmaşık fikirleri bağdaşık ve üslup açısından tutarlı biçimde sentezler.', 'Detects implicit stance and synthesises complex sources with cohesive control.', 'Erkennt implizite Haltungen und synthetisiert Fachquellen.'),
    grammarNote: {
      title: l('Olumsuz Zarf ile Devrik Yapı (Not only... / Seldom...)', 'Negative Adverbial Inversion', 'Inversion zur stilistischen Betonung'),
      explanation: l('Cümle başına "Not only", "Rarely", "Seldom", "Under no circumstances" getirildiğinde yardımcı fiil özneden önce gelir; akademik ve ikna edici üsluba güçlü vurgu katar.', 'Fronting negative adverbials triggers auxiliary-subject inversion for rhetorical emphasis.', 'Vorangestellte Negationsadverbien lösen Inversion aus.'),
      examples: [
        { target: 'Not only does mediation build comprehension, but it also sharpens empathy.', translation: 'Arabuluculuk yalnızca anlamayı geliştirmekle kalmaz, empatiyi de keskinleştirir.' },
        { target: 'Rarely have learners benefited from passive memorisation alone.', translation: 'Öğreniciler pasif ezberden tek başına nadiren fayda görmüştür.' },
      ],
      commonMistakes: [
        { wrong: 'Not only it improves fluency, but also accuracy.', right: 'Not only does it improve fluency, but it also improves accuracy.', why: l('Devrik yapıda yardımcı fiil (does) özneden önce gelmelidir.', 'Auxiliary "does" must precede subject "it".', 'Hilfsverb „does“ muss vor dem Subjekt stehen.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Not only ___ transparent rubrics reduce anxiety, they also clarify expectations.', options: ['do', 'are', 'have'], correct: 'do', explanation: l('Geniş zamanda "reduce" ana fiili için devrik yardımcı fiil "do" kullanılır.', 'Present simple inversion with plural subject uses "do".', 'Inversion im Präsens mit „do“.') },
      { prompt: 'Seldom ___ such a clear link between reflection and retention.', options: ['we observe', 'have we observed', 'we have observed'], correct: 'have we observed', explanation: l('"Seldom" sonrası yardımcı fiil + özne sırası zorunludur.', 'Auxiliary precedes subject after "Seldom".', 'Nach „Seldom“ folgt Hilfsverb vor Subjekt.') },
    ],
    vocab: [
      { term: 'cohesion', article: 'uncountable', plural: '—', ipa: '/kəʊˈhiː.ʒən/', translation: l('metin bağdaşıklığı', 'logical linkage across text', 'Textkohäsion'), example: 'Signposting phrases strengthen essay cohesion.', exampleTranslation: l('Yönlendirici ifadeler deneme bağdaşıklığını güçlendirir.', 'Signposting boosts cohesion.', 'Übergänge stärken die Kohäsion.'), topic: 'academic' },
      { term: 'implicit', article: 'adj', plural: '—', ipa: '/ɪmˈplɪs.ɪt/', translation: l('örtük / dolaylı', 'suggested without stating directly', 'implizit'), example: 'C1 readers catch implicit irony in editorials.', exampleTranslation: l('C1 okurları başyazılardaki örtük ironiyi yakalar.', 'C1 readers spot implicit irony.', 'C1-Lesende erkennen implizite Ironie.'), topic: 'reading' },
      { term: 'mitigate', article: 'verb', plural: '—', ipa: '/ˈmɪt.ɪ.ɡeɪt/', translation: l('hafifletmek / etkisini azaltmak', 'make less severe', 'abmildern'), example: 'Clear onboarding mitigates learner drop-off.', exampleTranslation: l('Net başlangıç süreci öğrenici kopuşunu azaltır.', 'Clear onboarding reduces drop-off.', 'Klares Onboarding mindert Abbrüche.'), topic: 'policy' },
      { term: 'pragmatics', article: 'uncountable', plural: '—', ipa: '/præɡˈmæt.ɪks/', translation: l('edimbilim / bağlamsal kullanım', 'context-driven meaning', 'Pragmatik'), example: 'Pragmatics governs how polite a request sounds.', exampleTranslation: l('Bir ricanın ne kadar kibar tınladığını edimbilim belirler.', 'Pragmatics shapes politeness.', 'Pragmatik steuert Höflichkeit.'), topic: 'linguistics' },
      { term: 'synthesise', article: 'verb', plural: '—', ipa: '/ˈsɪn.θə.saɪz/', translation: l('sentezlemek / birleştirmek', 'combine ideas into a coherent whole', 'synthetisieren'), example: 'Strong mediators synthesise conflicting views objectively.', exampleTranslation: l('Güçlü arabulucular çelişen görüşleri nesnel sentezler.', 'Mediators combine views objectively.', 'Gute Mittler synthetisieren objektiv.'), topic: 'mediation' },
    ],
    listening: {
      title: l('Dinleme: Eğitim Teknolojisinde AI Sınırları Paneli', 'Listening: Panel on AI Boundaries in Assessment', 'Hören: KI-Grenzen in der Bewertung'),
      dialogueScript: 'Chair: Automated tools can accelerate formative feedback, yet treating an algorithmic score as an official CEFR credential misleads learners. Panellist: Precisely — human educators must remain the final arbiters of curriculum adaptation and nuanced oral performance.',
      speakerLang: 'en-GB',
      questions: [
        { prompt: 'What risk does the chair identify?', options: ['Slow servers', 'Presenting algorithmic scores as official CEFR credentials', 'Lack of vocabulary'], correct: 'Presenting algorithmic scores as official CEFR credentials', explanation: l('Algoritmik puanların resmî CEFR sertifikası gibi sunulması öğreniciyi yanıltır.', 'Treating AI scores as official credentials misleads learners.', 'Algorithmische Werte sind kein offizielles Zertifikat.') },
      ],
    },
    reading: {
      title: l('Okuma: Eylem Odaklı Yaklaşımda Sosyal Aktör Olarak Öğrenici', 'Reading: The Learner as a Social Agent', 'Lesen: Lernende als sozial Handelnde'),
      passage: 'Far from reducing proficiency to isolated grammar drills, the CEFR Companion Volume frames every learner as a social agent co-constructing meaning. Under this paradigm, mediating a technical briefing for a non-specialist audience demands not merely lexical breadth, but strategic awareness of register, shared knowledge, and cultural assumptions.',
      questions: [
        { prompt: 'Beyond lexical breadth, what does mediating a briefing require?', options: ['Memorising dictionaries', 'Awareness of register, shared knowledge, and cultural assumptions', 'Speaking rapidly'], correct: 'Awareness of register, shared knowledge, and cultural assumptions', explanation: l('Kayıt/üslup, ortak bilgi ve kültürel varsayım farkındalığı gerekir.', 'Register, shared knowledge, and cultural awareness.', 'Register-, Wissens- und Kulturbewusstsein.') },
      ],
    },
    writing: {
      title: l('Yazma: Eleştirel Sentez Paragrafı', 'Writing: Critical Synthesis Brief', 'Schreiben: Kritische Synthese'),
      prompt: l('Yapay zekâ destekli kişisel eğitmenin neden öğretmen denetimine açık olması gerektiğini en az 1 devrik yapı ("Not only...") kullanarak 80+ kelimede savunun.', 'Argue why AI language coaching should remain open to teacher oversight using at least one inversion ("Not only...") in 80+ words.', 'Begründe die Lehrkraft-Kontrolle über KI-Empfehlungen (80+ Wörter).'),
      minWords: 75,
      targetKeywords: ['not only', 'teacher', 'feedback'],
      rubricCriteria: ['C1 üslup ve bağdaşıklık', 'Devrik yapı doğruluğu', 'Eleştirel derinlik'],
    },
    speaking: {
      title: l('Konuşma: Akademik Seminerde Karşı Görüş Yönetimi', 'Speaking: Chairing a Seminar Q&A', 'Sprechen: Seminar-Diskussion leiten'),
      roleplayContext: l('Bir panelde iki farklı metodolojiyi uzlaştıran kısa bir kapanış konuşması yapın.', 'Deliver a concise closing synthesis reconciling two contrasting viewpoints.', 'Formuliere ein versöhnendes Schlusswort.'),
      modelLines: [
        { speaker: 'You', text: 'While both speakers emphasise rigour from different angles, our common ground is clear: technology should amplify human pedagogy rather than replace it.' },
      ],
      checklist: ['İki bakış açısını tarafsız çerçeveledin', 'Yüksek kayıt/üslup tutarlılığı sağladın', 'Net ortak zemin belirttin'],
    },
    mediation: {
      title: l('Arabuluculuk: Teknik Raporu Veliye Yalınlaştır', 'Mediation: Adapt Policy Text for Parents', 'Mediation: Fachbericht für Eltern aufbereiten'),
      sourceText: 'Privacy Architecture Spec: Minors (<18) have telemetry disabled by server-enforced consent invariants; audio buffers require explicit opt-in consent before persistence.',
      taskPrompt: l('Bu teknik güvenlik metnini teknoloji uzmanı olmayan bir veliye güven verici, anlaşılır 3 cümlede açıklayın.', 'Explain this technical privacy spec in 3 clear, reassuring sentences for a non-technical parent.', 'Erkläre diese Datenschutzregel verständlich für Eltern.'),
      expectedKeyPoints: ['18|child|çocuk|minor', 'analytic|tracking|takip|kapalı|disabled', 'microphone|audio|ses|izin|consent'],
    },
  },
  {
    lang: 'en-for-tr',
    level: 'C2',
    unitSlug: 'en-c2-u1',
    lessonTitle: l('Ders 1: Retorik Hassasiyet, Üslup Katmanları ve Üst Düzey Arabuluculuk', 'Lesson 1: Rhetorical Precision, Subtext & Mastery Mediation', 'Lektion 1: Rhetorische Präzision & Meisterschaft'),
    lessonObjective: l('İnce anlam ayrımlarını ve örtük söylemi zahmetsizce çözümler; yüksek hassasiyetle yeniden yapılandırır.', 'Dissects subtle nuance and reconstructs multi-layered discourse with effortless precision.', 'Durchdringt feinste Bedeutungsnuancen souverän.'),
    grammarNote: {
      title: l('Vurgu Yapıları (Cleft Sentences) ve Hedging / Derecelendirme', 'Cleft Structures & Precision Hedging', 'Spaltsätze & präzises Hedging'),
      explanation: l('C2 düzeyinde anlam keskinliği, "What distinguishes X is..." gibi vurgu yapıları ve iddiayı abartmadan çerçeveleyen derecelendirme zarflarıyla ("arguably", "tentatively", "by and large") kurulur.', 'Mastery combines emphatic clefts with calibrated hedging to avoid overstatement.', 'Meisterschaft verbindet Spaltsätze mit fein dosiertem Hedging.'),
      examples: [
        { target: 'What sets enduring mastery apart is not speed, but precision under ambiguity.', translation: 'Kalıcı ustalığı ayıran şey hız değil, belirsizlik altında keskinliktir.' },
      ],
      commonMistakes: [
        { wrong: 'What makes this framework unique are its clarity.', right: 'What makes this framework unique is its clarity.', why: l('Tekil "what"-cümleciği tekil yüklem ("is") alır.', 'Singular wh-cleft clause takes singular "is".', 'Singulärer Spaltsatz verlangt „is“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'What ultimately underpins intercultural trust ___ willingness to verify assumptions.', options: ['is a', 'are a', 'were'], correct: 'is a', explanation: l('Tekil wh-cleft öznesi tekil "is a" ile tamamlanır.', 'Singular cleft subject takes "is a".', 'Singuläres Subjekt verlangt „is a“.') },
      { prompt: 'The findings are ___ indicative rather than conclusive.', options: ['arguably', 'absolute', 'none'], correct: 'arguably', explanation: l('Akademik derecelendirme (hedging) için zarf "arguably" uygundur.', '"arguably" provides calibrated hedging.', '„arguably“ dosiert die Aussage präzise.') },
    ],
    vocab: [
      { term: 'ambiguity', article: 'uncountable', plural: 'ambiguities', ipa: '/ˌæm.bɪˈɡjuː.ə.ti/', translation: l('çok anlamlılık / belirsizlik', 'openness to multiple interpretations', 'Mehrdeutigkeit'), example: 'Skilled diplomats navigate ambiguity calmly.', exampleTranslation: l('Usta diplomatlar belirsizliği sakinlikle yönetir.', 'Diplomats handle ambiguity calmly.', 'Diplomaten meistern Mehrdeutigkeit souverän.'), topic: 'rhetoric' },
      { term: 'calibrated', article: 'adj', plural: '—', ipa: '/ˈkæl.ɪ.breɪ.tɪd/', translation: l('hassas ayarlanmış / ölçülü', 'finely tuned', 'fein abgestimmt'), example: 'She offered a calibrated critique without alienating the panel.', exampleTranslation: l('Paneli küstürmeden ölçülü bir eleştiri sundu.', 'She gave finely tuned critique.', 'Sie übte fein abgestimmte Kritik.'), topic: 'style' },
      { term: 'subtext', article: 'uncountable', plural: '—', ipa: '/ˈsʌb.tekst/', translation: l('alt metin', 'underlying implicit message', 'Subtext'), example: 'Catching subtext prevents costly misunderstandings.', exampleTranslation: l('Alt metni yakalamak pahalı yanlış anlamaları önler.', 'Reading subtext avoids errors.', 'Subtext zu erfassen verhindert Missverständnisse.'), topic: 'pragmatics' },
      { term: 'corroborate', article: 'verb', plural: '—', ipa: '/kəˈrɒb.ə.reɪt/', translation: l('doğrulamak / desteklemek', 'confirm with evidence', 'untermauern'), example: 'Longitudinal logs corroborate the teacher’s observation.', exampleTranslation: l('Uzunlamasına kayıtlar öğretmenin gözlemini doğruluyor.', 'Logs confirm the observation.', 'Daten untermauern die Beobachtung.'), topic: 'research' },
      { term: 'concise', article: 'adj', plural: '—', ipa: '/kənˈsaɪs/', translation: l('özlü / veciz', 'brief yet comprehensive', 'prägnant'), example: 'True fluency shows in concise, lucid prose.', exampleTranslation: l('Gerçek akıcılık özlü ve berrak anlatımda görünür.', 'Fluency shines in concise prose.', 'Wahre Souveränität zeigt sich in Prägnanz.'), topic: 'style' },
    ],
    listening: {
      title: l('Dinleme: Söylem Nüansı ve Kültürlerarası Ton', 'Listening: Discourse Nuance Across Cultures', 'Hören: Diskursnuancen'),
      dialogueScript: 'Linguist: When a speaker in a British boardroom says "That is an interesting proposal," the uninitiated listener may hear enthusiasm; in context, however, it often signals polite scepticism inviting further substantiation.',
      speakerLang: 'en-GB',
      questions: [
        { prompt: 'What can "That is an interesting proposal" pragmatically signal in this context?', options: ['Immediate approval', 'Polite scepticism requesting stronger evidence', 'A scheduling error'], correct: 'Polite scepticism requesting stronger evidence', explanation: l('Bağlamda kibar bir kuşku ve ek kanıt daveti taşıyabilir.', 'It often signals polite scepticism.', 'Höfliche Skepsis mit Bitte um Belege.') },
      ],
    },
    reading: {
      title: l('Okuma: Çevirinin Ötesinde Kavramsal Arabuluculuk', 'Reading: Conceptual Mediation Beyond Literal Translation', 'Lesen: Konzeptuelle Sprachmittlung'),
      passage: 'Literal word-for-word rendering frequently betrays intent precisely where idioms, institutional norms, or humour intersect. At C2 mastery, the mediator reconstructs not merely propositional content, but the communicative effect—re-anchoring metaphors so that listeners in another cultural frame grasp both the argument and its emotional temperature.',
      questions: [
        { prompt: 'Why does literal translation often fall short at C2?', options: ['It misses communicative effect where idioms and cultural norms meet', 'Dictionaries are outdated', 'Sentences become too short'], correct: 'It misses communicative effect where idioms and cultural norms meet', explanation: l('Deyimler ve kültürel normların kesiştiği noktada iletişimsel etki kaybolabilir.', 'Literal transfer loses communicative effect.', 'Wörtliche Übertragung verliert pragmatische Wirkung.') },
      ],
    },
    writing: {
      title: l('Yazma: Nüanslı Eleştirel Deneme', 'Writing: Nuanced Editorial Commentary', 'Schreiben: Differenzierter Kommentar'),
      prompt: l('"What distinguishes..." vurgu yapısını ve ölçülü derecelendirme (hedging) kullanarak dil ustalığının neden yalnızca kusursuz aksan olmadığını 90+ kelimede tartışın.', 'Discuss why C2 mastery transcends accent perfection using a wh-cleft and calibrated hedging (90+ words).', 'Erörtere, warum C2 mehr als Akzentfreiheit bedeutet (90+ Wörter).'),
      minWords: 85,
      targetKeywords: ['what', 'nuance', 'arguably'],
      rubricCriteria: ['Retorik hassasiyet ve akıcılık', 'Cleft yapı + hedging kontrolü', 'Kavramsal özgünlük'],
    },
    speaking: {
      title: l('Konuşma: Doğaçlama Nüanslı Savunma', 'Speaking: Spontaneous Nuanced Defence', 'Sprechen: Nuanciertes Plädoyer'),
      roleplayContext: l('Kültürlerarası bir toplantıda yanlış anlaşılan kinayeli bir ifadeyi gerilimi düşürerek iki tarafa da açıklayın.', 'Defuse tension after an ironic remark is misread in an international meeting.', 'Entschärfe ein Missverständnis nach einer ironischen Bemerkung.'),
      modelLines: [
        { speaker: 'You', text: 'If I may bridge the gap here: what our colleague meant playfully was simply that the timeline is ambitious, not that the plan lacks merit.' },
      ],
      checklist: ['İki tarafın da itibarını korudun', 'Alt metni gerilimsiz açıkladın', 'Doğal ve ölçülü ton kullandın'],
    },
    mediation: {
      title: l('Arabuluculuk: İki Dilli Çelişkili Görüşleri Uzlaştır', 'Mediation: Reconcile Contrasting Briefs', 'Mediation: Gegensätzliche Positionen vermitteln'),
      sourceText: 'Brief A: Prioritise rapid communicative courage over early grammatical correction. Brief B: Fossilised early errors hinder C1/C2 advancement if left unexamined.',
      taskPrompt: l('Bu iki pedagojik görüşü tek bir üst düzey sentezde uzlaştırarak öğretmen rehberi için 3–4 cümlelik denge politikası yazın.', 'Reconcile both pedagogical positions into a cohesive 3–4 sentence policy balancing fluency and reflective correction.', 'Verbinde beide Ansätze zu einer ausgewogenen Leitlinie.'),
      expectedKeyPoints: ['fluency|courage|akıcılık', 'error|correction|hata|düzeltme', 'balance|denge|stage|aşama'],
    },
  },

  // ===================== GERMAN FOR TURKISH SPEAKERS (A1 - C2) =====================
  {
    lang: 'de-for-tr',
    level: 'A1',
    unitSlug: 'de-a1-u1',
    lessonTitle: l('Ders 1: Artikel Sistemi (der/die/das) ve "Es gibt" + Akkusativ', 'Lesson 1: German Articles & "Es gibt" + Accusative', 'Lektion 1: Artikel & „Es gibt“ + Akkusativ'),
    lessonObjective: l('İsimleri artikeli ve çoğuluyla birlikte öğrenir; çevresindeki nesneleri "Es gibt" ile anlatır.', 'Learns nouns with articles/plurals and describes surroundings with "Es gibt".', 'Lernt Nomen mit Artikel/Plural und beschreibt Räume mit „Es gibt“.'),
    grammarNote: {
      title: l('"Es gibt" + Akkusativ (-i hâli) ve Artikel', '"Es gibt" + Accusative & Articles', '„Es gibt“ + Akkusativ'),
      explanation: l('Almancada her isim artikeliyle (der/die/das) öğrenilir. "Es gibt" yapısından sonra her zaman Akkusativ gelir; yalnızca eril (der) isimlerde "ein → einen", "kein → keinen" değişimi olur.', 'After "Es gibt", always use accusative: masculine "der" changes ein → einen and kein → keinen.', 'Nach „Es gibt“ steht immer der Akkusativ (der → einen / keinen).'),
      examples: [
        { target: 'Im Zimmer gibt es einen Tisch und eine Lampe.', translation: 'Odada bir masa ve bir lamba var.' },
        { target: 'Es gibt keinen Fernseher, aber zwei Bücher.', translation: 'Televizyon yok ama iki kitap var.' },
      ],
      commonMistakes: [
        { wrong: 'Es gibt ein Tisch im Zimmer.', right: 'Es gibt einen Tisch im Zimmer.', why: l('"der Tisch" eril olduğu için "Es gibt" sonrası Akkusativ "einen Tisch" olur.', 'Masculine "der Tisch" takes "einen" in accusative.', 'Maskulinum im Akkusativ verlangt „einen“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Es gibt ___ Stuhl am Fenster. (der Stuhl)', options: ['ein', 'einen', 'eine'], correct: 'einen', explanation: l('"der Stuhl" eril (maskulin) olduğundan Akkusativ "einen" olur.', 'Masculine accusative is "einen".', 'Akkusativ maskulin: „einen“.') },
      { prompt: 'Anna ___ jeden Tag in Antalya.', options: ['arbeite', 'arbeitet', 'arbeiten'], correct: 'arbeitet', explanation: l('3. tekil şahıs (sie / Anna) çekiminde "arbeiten" → "arbeitet" olur.', 'Third-person singular of arbeiten is "arbeitet".', '3. Person Singular: „arbeitet“.') },
      { prompt: '___ es hier eine Apotheke?', options: ['Gibt', 'Sind', 'Hat'], correct: 'Gibt', explanation: l('Var mı? sorusu "Gibt es...?" ile kurulur.', 'Questions use "Gibt es...?".', 'Frageform: „Gibt es...?“') },
    ],
    vocab: [
      { term: 'Tisch', article: 'der', plural: 'die Tische', ipa: '/tɪʃ/', translation: l('masa', 'table', 'Tisch'), example: 'Auf dem Tisch gibt es eine Lampe.', exampleTranslation: l('Masada bir lamba var.', 'There is a lamp on the table.', 'Auf dem Tisch steht eine Lampe.'), topic: 'home' },
      { term: 'Lampe', article: 'die', plural: 'die Lampen', ipa: '/ˈlampə/', translation: l('lamba', 'lamp', 'Lampe'), example: 'Die Lampe ist hell und modern.', exampleTranslation: l('Lamba parlak ve modern.', 'The lamp is bright and modern.', 'Die Lampe leuchtet hell.'), topic: 'home' },
      { term: 'Buch', article: 'das', plural: 'die Bücher', ipa: '/buːx/', translation: l('kitap', 'book', 'Buch'), example: 'Ich lese ein Buch auf Deutsch.', exampleTranslation: l('Almanca bir kitap okuyorum.', 'I am reading a book in German.', 'Ich lese ein deutsches Buch.'), topic: 'study' },
      { term: 'Termin', article: 'der', plural: 'die Termine', ipa: '/tɛʁˈmiːn/', translation: l('randevu', 'appointment', 'Termin'), example: 'Dein Termin ist am Dienstag um zehn Uhr.', exampleTranslation: l('Randevun salı günü saat onda.', 'Your appointment is Tuesday at ten.', 'Der Termin ist am Dienstag um zehn.'), topic: 'daily' },
      { term: 'Wasser', article: 'das', plural: '— (tekil)', ipa: '/ˈvasɐ/', translation: l('su', 'water', 'Wasser'), example: 'Ich trinke jeden Morgen Wasser.', exampleTranslation: l('Her sabah su içerim.', 'I drink water every morning.', 'Jeden Morgen trinke ich Wasser.'), topic: 'food' },
    ],
    listening: {
      title: l('Dinleme: Salı Günü Randevusu', 'Listening: Tuesday Appointment', 'Hören: Termin am Dienstag'),
      dialogueScript: 'Rezeption: Guten Tag! Ihr Termin beim Sprachberater ist am Dienstag um zehn Uhr in Raum vier. Bitte bringen Sie Ihr Notizbuch mit.',
      speakerLang: 'de-DE',
      questions: [
        { prompt: 'An welchem Tag ist der Termin?', options: ['Montag', 'Dienstag', 'Freitag'], correct: 'Dienstag', explanation: l('Randevu salı (Dienstag) günüdür.', 'The appointment is on Tuesday.', 'Am Dienstag.') },
        { prompt: 'Um wie viel Uhr ist der Termin?', options: ['9:00', '10:00', '14:00'], correct: '10:00', explanation: l('"zehn Uhr" saat 10:00 demektir.', 'Ten o’clock.', 'Um zehn Uhr.') },
      ],
    },
    reading: {
      title: l('Okuma: Antalya’da Bir Gün', 'Reading: A Day in Antalya', 'Lesen: Ein Tag in Antalya'),
      passage: 'Ich heiße Ali und wohne in Antalya. Ich arbeite in einem kleinen Hotel am Meer. Ich fange um neun Uhr an zu arbeiten. Am Abend lerne ich dreißig Minuten Deutsch mit Karten.',
      questions: [
        { prompt: 'Wo arbeitet Ali?', options: ['In einem Hotel', 'In einer Bank', 'In einem Zug'], correct: 'In einem Hotel', explanation: l('Ali deniz kenarında küçük bir otelde çalışıyor.', 'Ali works in a hotel.', 'In einem kleinen Hotel.') },
        { prompt: 'Wann fängt er an zu arbeiten?', options: ['Um sieben Uhr', 'Um neun Uhr', 'Um zwölf Uhr'], correct: 'Um neun Uhr', explanation: l('İşe saat dokuzda başlıyor.', 'He starts at nine.', 'Um neun Uhr.') },
      ],
    },
    writing: {
      title: l('Yazma: Odanı Almanca Anlat', 'Writing: Describe Your Room in German', 'Schreiben: Mein Zimmer'),
      prompt: l('"Es gibt" + Akkusativ kullanarak odanızda neler olduğunu (veya olmadığını) 3–5 basit Almanca cümleyle yazın. (ä ö ü ß tuşlarını kullanabilirsiniz.)', 'Write 3–5 German sentences describing your room using "Es gibt".', 'Beschreibe dein Zimmer in 3–5 Sätzen mit „Es gibt“.'),
      minWords: 15,
      targetKeywords: ['es gibt', 'einen', 'eine'],
      rubricCriteria: ['Es gibt + Akkusativ uyumu', 'Artikel farkındalığı', 'İsimlerin büyük harfle yazımı'],
    },
    speaking: {
      title: l('Konuşma: İlk Tanışma Diyaloğu', 'Speaking: First Self-Introduction', 'Sprechen: Sich vorstellen'),
      roleplayContext: l('Almanca konuşan bir öğretmenle ilk kez tanışıp adınızı, şehrinizi ve hobinizi söyleyin.', 'Introduce yourself to a German teacher.', 'Stell dich kurz auf Deutsch vor.'),
      modelLines: [
        { speaker: 'You', text: 'Hallo! Ich heiße Ece. Ich wohne in Antalya und ich lerne Deutsch.', ipaHint: '/ɪç ˈhaɪ̯sə/' },
        { speaker: 'Teacher', text: 'Freut mich, Ece! Was machst du gern?', ipaHint: '/fʁɔɪ̯t mɪç/' },
        { speaker: 'You', text: 'Ich lese gern Bücher und höre Musik.', ipaHint: '/ˈbyːçɐ/' },
      ],
      checklist: ['"Ich heiße / Ich wohne" kalıplarını kullandın', 'ch ve ü seslerine özen gösterdin', 'Rahat ve net hızda konuştun'],
    },
    mediation: {
      title: l('Arabuluculuk: Almanca İlanı Türkçeye Özetle', 'Mediation: Relay a German Notice', 'Mediation: Aushang erklären'),
      sourceText: 'AUSHANG: Deutsch-Treff für Anfänger — Donnerstag, 18:00 Uhr, Stadtbibliothek Raum 3. Kostenlos.',
      taskPrompt: l('Almanca bilmeyen bir arkadaşınıza bu duyurudaki gün, saat, yer ve ücret bilgisini açıkça aktarın.', 'Relay the day, time, place, and cost from this German poster.', 'Gib Tag, Zeit, Ort und Preis weiter.'),
      expectedKeyPoints: ['donnerstag|perşembe', '18:00|18', 'bibliothek|kütüphane', 'kostenlos|ücretsiz|free'],
    },
  },
  {
    lang: 'de-for-tr',
    level: 'A2',
    unitSlug: 'de-a2-u1',
    lessonTitle: l('Ders 1: Perfekt (haben / sein) ve Dativ Yer Edatları', 'Lesson 1: Perfekt Tense & Dative Prepositions', 'Lektion 1: Perfekt & Dativ'),
    lessonObjective: l('Günlük geçmiş olayları Perfekt ile anlatır ve randevu/adres konuşmalarını yürütür.', 'Narrates past events in Perfekt and handles everyday appointments.', 'Berichtet im Perfekt und klärt Alltagstermine.'),
    grammarNote: {
      title: l('Perfekt: haben vs. sein + Partizip II', 'Perfekt Auxiliary Choice', 'Perfekt mit haben oder sein'),
      explanation: l('Konuşma dilinde geçmiş zaman için Perfekt kullanılır. Yer veya durum değişikliği bildiren fiiller (gehen, fahren, fliegen) "sein", diğer çoğu fiil "haben" ile çekimlenir; Partizip II cümlenin sonuna gider.', 'Verbs of motion/change take "sein"; most other verbs take "haben", with Partizip II at the end.', 'Bewegungs-/Zustandsverben nutzen „sein“, Partizip II steht am Satzende.'),
      examples: [
        { target: 'Gestern bin ich mit dem Bus nach Konyaaltı gefahren.', translation: 'Dün otobüsle Konyaaltı’na gittim.' },
        { target: 'Wir haben zusammen eine Übung gemacht.', translation: 'Birlikte bir alıştırma yaptık.' },
      ],
      commonMistakes: [
        { wrong: 'Ich habe nach Berlin geflogen.', right: 'Ich bin nach Berlin geflogen.', why: l('"fliegen" yer değişikliği bildirdiği için "sein" (bin) gerekir.', 'Movement verb "fliegen" takes "sein".', 'Bewegungsverb verlangt „sein“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Am Wochenende ___ wir ans Meer gefahren.', options: ['haben', 'sind', 'seid'], correct: 'sind', explanation: l('"fahren" hareket fiili olduğu için "wir sind ... gefahren" olur.', '"fahren" takes "sein".', '„fahren“ bildet das Perfekt mit „sein“.') },
      { prompt: 'Er hat gestern einen Brief ___.', options: ['schreiben', 'geschrieben', 'schriebt'], correct: 'geschrieben', explanation: l('"schreiben" fiilinin Partizip II hâli "geschrieben"dir.', 'Partizip II of schreiben is "geschrieben".', 'Partizip II: „geschrieben“.') },
    ],
    vocab: [
      { term: 'Wohnung', article: 'die', plural: 'die Wohnungen', ipa: '/ˈvoːnʊŋ/', translation: l('daire / ev', 'apartment', 'Wohnung'), example: 'Die Wohnung liegt in der Nähe vom Park.', exampleTranslation: l('Daire parkın yakınında bulunuyor.', 'The flat is near the park.', 'Die Wohnung liegt parknah.'), topic: 'home' },
      { term: 'Fahrkarte', article: 'die', plural: 'die Fahrkarten', ipa: '/ˈfaːɐ̯ˌkaʁtə/', translation: l('yolculuk bileti', 'transit ticket', 'Fahrkarte'), example: 'Ich habe die Fahrkarte online gekauft.', exampleTranslation: l('Bileti çevrimiçi satın aldım.', 'I bought the ticket online.', 'Ticket online gekauft.'), topic: 'travel' },
      { term: 'Nachbar', article: 'der', plural: 'die Nachbarn', ipa: '/ˈnaxbaːɐ̯/', translation: l('komşu', 'neighbour', 'Nachbar'), example: 'Unser Nachbar hilft uns oft.', exampleTranslation: l('Komşumuz bize sıkça yardım eder.', 'Our neighbour often helps us.', 'Der Nachbar ist hilfsbereit.'), topic: 'daily' },
      { term: 'Erlebnis', article: 'das', plural: 'die Erlebnisse', ipa: '/ɛɐ̯ˈleːpnɪs/', translation: l('deneyim / yaşantı', 'experience', 'Erlebnis'), example: 'Die Reise war ein schönes Erlebnis.', exampleTranslation: l('Yolculuk güzel bir deneyimdi.', 'The trip was a lovely experience.', 'Ein schönes Erlebnis.'), topic: 'life' },
      { term: 'pünktlich', article: 'adj', plural: '—', ipa: '/ˈpʏŋktlɪç/', translation: l('dakik / tam zamanında', 'punctual', 'pünktlich'), example: 'Der Zug ist heute pünktlich angekommen.', exampleTranslation: l('Tren bugün tam zamanında vardı.', 'The train arrived on time.', 'Der Zug kam pünktlich an.'), topic: 'travel' },
    ],
    listening: {
      title: l('Dinleme: Hafta Sonu Planı', 'Listening: Weekend Recap', 'Hören: Rückblick aufs Wochenende'),
      dialogueScript: 'Lukas: Hallo Ayşe! Was hast du am Samstag gemacht? Ayşe: Ich bin morgens auf den Markt gegangen und habe frisches Obst gekauft. Danach bin ich mit Freunden spazieren gegangen.',
      speakerLang: 'de-DE',
      questions: [
        { prompt: 'Was hat Ayşe auf dem Markt gekauft?', options: ['Ein Buch', 'Frisches Obst', 'Eine Jacke'], correct: 'Frisches Obst', explanation: l('Pazardan taze meyve (frisches Obst) aldı.', 'She bought fresh fruit.', 'Sie kaufte frisches Obst.') },
      ],
    },
    reading: {
      title: l('Okuma: Yeni Şehre Taşınmak', 'Reading: Moving to a New City', 'Lesen: Umzug in eine neue Stadt'),
      passage: 'Vor zwei Monaten ist Can wegen seiner Arbeit nach München umgezogen. Am Anfang war die Wohnungssuche schwer, aber eine Kollegin hat ihm geholfen. Jetzt fährt er jeden Tag mit der S-Bahn ins Büro und fühlt sich wohl.',
      questions: [
        { prompt: 'Wer hat Can bei der Wohnungssuche geholfen?', options: ['Eine Kollegin', 'Sein Arzt', 'Ein Tourist'], correct: 'Eine Kollegin', explanation: l('Bir iş arkadaşı (eine Kollegin) ona yardım etti.', 'A colleague helped him.', 'Eine Kollegin half ihm.') },
      ],
    },
    writing: {
      title: l('Yazma: Geçen Hafta Sonun (Perfekt)', 'Writing: Your Last Weekend in Perfekt', 'Schreiben: Dein Wochenende im Perfekt'),
      prompt: l('Hem "haben" hem "sein" kullanarak geçen hafta sonunuzu 4–6 Almanca cümleyle yazın.', 'Write 4–6 German sentences in Perfekt using both "haben" and "sein".', 'Schreibe 4–6 Sätze im Perfekt mit „haben“ und „sein“.'),
      minWords: 25,
      targetKeywords: ['habe', 'bin', 'ge'],
      rubricCriteria: ['haben/sein ayrımı', 'Partizip II cümle sonunda', 'Zaman zarfları (gestern, danach)'],
    },
    speaking: {
      title: l('Konuşma: Doktor veya Kurs Randevusu', 'Speaking: Booking an Appointment', 'Sprechen: Einen Termin absprechen'),
      roleplayContext: l('Almanca bir dil kursunda deneme dersi için uygun gün ve saat sorun.', 'Arrange a trial session day and time in German.', 'Vereinbare eine Probestunde.'),
      modelLines: [
        { speaker: 'You', text: 'Guten Tag! Ich möchte gern einen Termin für eine Probestunde vereinbaren. Passt es am Donnerstag um achtzehn Uhr?' },
      ],
      checklist: ['"möchte gern" nezaket kalıbı', 'Gün (am Donnerstag) ve saat (um ...) doğruluğu', 'Anlaşılır telaffuz'],
    },
    mediation: {
      title: l('Arabuluculuk: Ev Sahibinin Mesajını Özetle', 'Mediation: Relay Landlord Note', 'Mediation: Nachricht vom Vermieter'),
      sourceText: 'Nachricht: Am Freitag zwischen 9:00 und 11:00 kommt der Techniker für die Heizung. Bitte lassen Sie den Schlüssel bei Frau Weber, falls Sie arbeiten.',
      taskPrompt: l('Ev arkadaşınıza teknisyenin ne zaman geleceğini ve evde yoksa anahtarı kime bırakması gerektiğini özetleyin.', 'Relay when the heating technician arrives and where to leave the key.', 'Gib Termin und Schlüsselinfo weiter.'),
      expectedKeyPoints: ['freitag|cuma', '9|11', 'heizung|kalorifer|ısıtma', 'weber|schlüssel|anahtar'],
    },
  },
  {
    lang: 'de-for-tr',
    level: 'B1',
    unitSlug: 'de-b1-u1',
    lessonTitle: l('Ders 1: Yan Cümleler (weil, dass, obwohl) ve Mesleki İletişim', 'Lesson 1: Subordinate Clauses (weil, dass, obwohl)', 'Lektion 1: Nebensätze mit weil, dass, obwohl'),
    lessonObjective: l('Neden, aktarım ve karşıtlık ilişkilerini doğru fiil dizilimiyle (Verbendstellung) kurar.', 'Builds reason, report, and concession clauses with verb-final word order.', 'Bildet Begründungs- und Konzessivsätze mit Verbendstellung.'),
    grammarNote: {
      title: l('Nebensätze: weil, dass, obwohl → Çekimli Fiil Sonda', 'Verb-Final Order in Subordinate Clauses', 'Verbendstellung im Nebensatz'),
      explanation: l('"weil" (çünkü), "dass" (-diğini) ve "obwohl" (-mesine rağmen) bağlaçları yan cümle başlatır; yan cümlede çekimli fiil daima en sona gider ve öncesinde virgül konur.', 'Subordinators weil, dass, and obwohl send the conjugated verb to the very end of the clause.', 'Nach weil, dass und obwohl wandert das konjugierte Verb ans Ende.'),
      examples: [
        { target: 'Ich lerne Deutsch, weil ich in Hamburg arbeiten möchte.', translation: 'Hamburg’da çalışmak istediğim için Almanca öğreniyorum.' },
        { target: 'Er kommt zur Stunde, obwohl er sehr müde ist.', translation: 'Çok yorgun olmasına rağmen derse geliyor.' },
      ],
      commonMistakes: [
        { wrong: 'Er bleibt zu Hause, weil er hat keine Zeit.', right: 'Er bleibt zu Hause, weil er keine Zeit hat.', why: l('"weil" yan cümlesinde çekimli fiil (hat) cümlenin en sonunda olmalıdır.', 'Conjugated verb "hat" must move to the end.', 'Das Verb „hat“ steht am Satzende.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Wir gehen spazieren, ___ es leicht regnet.', options: ['weil', 'obwohl', 'dass'], correct: 'obwohl', explanation: l('Yağmur yağmasına rağmen yürüyüşe çıkmak karşıtlık (obwohl) bildirir.', '"obwohl" expresses contrast ("although").', '„obwohl“ drückt einen Gegensatz aus.') },
      { prompt: 'Sie ist sicher, dass die Prüfung gut ___.', options: ['klappt', 'klappt sie', 'ist klappt'], correct: 'klappt', explanation: l('Yan cümlede çekimli fiil (klappt) en sonda yer alır.', 'Verb stands at the end of the dass-clause.', 'Verbendstellung im dass-Satz.') },
      { prompt: 'Ich möchte einen Termin beim Arzt ___.', options: ['vereinbaren', 'verabreden', 'machen auf'], correct: 'vereinbaren', explanation: l('Resmî randevular için doğru eşleşme "einen Termin vereinbaren"dır.', 'Formal appointments use "vereinbaren".', 'Formelle Termine werden „vereinbart“.') },
    ],
    vocab: [
      { term: 'vereinbaren', article: 'verb', plural: '—', ipa: '/fɛɐ̯ˈʔaɪ̯nbaːʁən/', translation: l('kararlaştırmak / randevu almak', 'arrange formally', 'vereinbaren'), example: 'Wir vereinbaren einen neuen Termin für Donnerstag.', exampleTranslation: l('Perşembe için yeni bir randevu kararlaştırıyoruz.', 'We arrange a new Thursday slot.', 'Neuer Termin für Donnerstag.'), topic: 'work' },
      { term: 'Besprechung', article: 'die', plural: 'die Besprechungen', ipa: '/bəˈʃpʁɛçʊŋ/', translation: l('toplantı / görüşme', 'meeting', 'Besprechung'), example: 'Schnelle Teambesprechungen waren am Anfang anstrengend.', exampleTranslation: l('Hızlı ekip toplantıları başta yorucuydu.', 'Fast team meetings felt tiring at first.', 'Teambesprechungen am Anfang anstrengend.'), topic: 'work' },
      { term: 'Fortschritt', article: 'der', plural: 'die Fortschritte', ipa: '/ˈfɔʁtʃʁɪt/', translation: l('ilerleme / gelişme', 'progress', 'Fortschritt'), example: 'Durch regelmäßiges Sprechen macht man klaren Fortschritt.', exampleTranslation: l('Düzenli konuşarak belirgin ilerleme sağlanır.', 'Regular speaking yields progress.', 'Regelmäßiges Sprechen bringt Fortschritt.'), topic: 'study' },
      { term: 'obwohl', article: 'konj', plural: '—', ipa: '/ɔpˈvoːl/', translation: l('-mesine rağmen', 'although', 'obwohl'), example: 'Obwohl der Text lang war, habe ich ihn verstanden.', exampleTranslation: l('Metin uzun olmasına rağmen anladım.', 'Although long, I understood it.', 'Trotz Länge verstanden.'), topic: 'grammar' },
      { term: 'zuverlässig', article: 'adj', plural: '—', ipa: '/ˈtsuːfɛɐ̯lɛsɪç/', translation: l('güvenilir / istikrarlı', 'reliable', 'zuverlässig'), example: 'Unsere Gruppe arbeitet sehr zuverlässig.', exampleTranslation: l('Grubumuz çok güvenilir çalışır.', 'Our group works reliably.', 'Sehr zuverlässige Arbeit.'), topic: 'work' },
    ],
    listening: {
      title: l('Dinleme: Ekip Toplantısı Değişikliği', 'Listening: Team Meeting Reschedule', 'Hören: Terminänderung im Team'),
      dialogueScript: 'Hallo zusammen, kurze Info: Unser Termin am Dienstag wurde auf Donnerstag um vierzehn Uhr dreißig verschoben, weil zwei Kolleginnen auf Dienstreise sind.',
      speakerLang: 'de-DE',
      questions: [
        { prompt: 'Wann findet der neue Termin statt?', options: ['Dienstag 14:30', 'Donnerstag 14:30', 'Freitag 10:00'], correct: 'Donnerstag 14:30', explanation: l('Randevu perşembe 14:30’a ertelenmiştir.', 'Moved to Thursday 14:30.', 'Donnerstag um 14:30 Uhr.') },
      ],
    },
    reading: {
      title: l('Okuma: Hamburg’da Mühendislik ve Dil', 'Reading: Engineering & Speaking in Hamburg', 'Lesen: Berufseinstieg in Hamburg'),
      passage: 'Deniz arbeitet seit einem Jahr als Ingenieurin in Hamburg. Obwohl sie vor dem Umzug bereits B1 gelernt hatte, fand sie schnelle Teambesprechungen am Anfang anstrengend. Weil sie jeden Tag aktiv mit ihren Kollegen spricht, fühlt sie sich heute viel sicherer.',
      questions: [
        { prompt: 'Warum fühlt sich Deniz heute sicherer?', options: ['Weil sie weniger arbeitet', 'Weil sie jeden Tag aktiv mit Kollegen spricht', 'Weil sie umgezogen ist'], correct: 'Weil sie jeden Tag aktiv mit Kollegen spricht', explanation: l('İş arkadaşlarıyla her gün aktif konuşması özgüvenini artırdı.', 'Speaking daily with colleagues built confidence.', 'Tägliches aktives Sprechen stärkte sie.') },
      ],
    },
    writing: {
      title: l('Yazma: Öğrenme Hedefin (weil & obwohl)', 'Writing: Your Learning Goal with weil & obwohl', 'Schreiben: Dein Lernziel'),
      prompt: l('Neden Almanca öğrendiğinizi ve zorluklara rağmen nasıl devam ettiğinizi "weil", "dass" ve "obwohl" kullanarak 45+ kelimede yazın.', 'Write 45+ words in German explaining your learning motivation using weil, dass, and obwohl.', 'Schreibe 45+ Wörter über dein Lernziel mit weil, dass und obwohl.'),
      minWords: 40,
      targetKeywords: ['weil', 'obwohl', 'dass'],
      rubricCriteria: ['Yan cümlede fiil sonda', 'Virgül kullanımı', 'B1 kelime çeşitliliği'],
    },
    speaking: {
      title: l('Konuşma: Görüş ve Gerekçe Sunma', 'Speaking: Expressing Reasons', 'Sprechen: Meinung begründen'),
      roleplayContext: l('Çevrimiçi veya yüz yüze ders tercihinizi gerekçeleriyle Almanca açıklayın.', 'Explain your preference for online or in-person lessons with reasons.', 'Begründe deine Kurspräferenz.'),
      modelLines: [
        { speaker: 'You', text: 'Ich finde Online-Unterricht praktisch, weil ich keine Zeit im Verkehr verliere, obwohl ich persönliche Gespräche auch sehr schätze.' },
      ],
      checklist: ['weil ve obwohl bağlaçlarında fiili sona koydun', 'Gerekçeni somutlaştırdın', 'Doğal duraklama ve tonlama kullandın'],
    },
    mediation: {
      title: l('Arabuluculuk: Kurs Kurallarını Özetle', 'Mediation: Relay Course Rules', 'Mediation: Kursregeln zusammenfassen'),
      sourceText: 'Kursinfo: Einzelunterricht dauert 60 Minuten ohne Pause (500 TRY). Kleingruppen (2–4 Personen) kosten 250 TRY pro Person. Absagen bis 24 Stunden vorher sind kostenlos.',
      taskPrompt: l('Bu bilgiyi kursa katılmak isteyen bir arkadaşınıza 3 net maddede aktarın.', 'Relay the 1-to-1 rate, small-group per-person rate, and 24-hour rule clearly.', 'Fasse Preise und 24-Stunden-Regel zusammen.'),
      expectedKeyPoints: ['500', '250', '60', '24'],
    },
  },
  {
    lang: 'de-for-tr',
    level: 'B2',
    unitSlug: 'de-b2-u1',
    lessonTitle: l('Ders 1: Edilgen Yapı (Passiv), Konjunktiv II ve Tartışma', 'Lesson 1: Passive Voice, Konjunktiv II & Debate', 'Lektion 1: Passiv, Konjunktiv II & Debatte'),
    lessonObjective: l('Süreçleri nesnel (Passiv) anlatır, diplomatik öneriler (Konjunktiv II) sunar ve veri aktarır.', 'Describes processes objectively in Passive and makes diplomatic suggestions.', 'Stellt Prozesse im Passiv dar und argumentiert diplomatisch.'),
    grammarNote: {
      title: l('Vorgangspassiv (werden + Partizip II) & Konjunktiv II', 'Process Passive & Polite Konjunktiv II', 'Passiv & Konjunktiv II'),
      explanation: l('Eylemin kendisini öne çıkarmak için "werden + Partizip II" kullanılır. Diplomatik önerilerde "könnte / würde / wäre es sinnvoll" yapıları tercih edilir.', 'Use werden + Partizip II to highlight actions; Konjunktiv II softens proposals.', 'Passiv betont den Vorgang; Konjunktiv II macht Vorschläge höflich.'),
      examples: [
        { target: 'Die Antworten werden auf dem Server geprüft.', translation: 'Yanıtlar sunucuda kontrol edilir.' },
        { target: 'Es wäre sinnvoll, die Aufgabe gemeinsam zu besprechen.', translation: 'Görevi birlikte konuşmak anlamlı olurdu.' },
      ],
      commonMistakes: [
        { wrong: 'Der Text wird gestern korrigiert.', right: 'Der Text wurde gestern korrigiert.', why: l('Geçmiş zaman edilgende "wurde" kullanılır.', 'Past passive uses "wurde".', 'Präteritum Passiv verlangt „wurde“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Die Lösungen ___ erst nach der Abgabe freigeschaltet.', options: ['werden', 'haben', 'sind werden'], correct: 'werden', explanation: l('Şimdiki/geniş zaman süreç edilgeni "werden + Partizip II" ile kurulur.', 'Present passive uses "werden".', 'Präsens Passiv: „werden“.') },
      { prompt: '___ es möglich, die Gruppe auf drei Personen zu begrenzen?', options: ['Wäre', 'Bin', 'Wird'], correct: 'Wäre', explanation: l('Nazik öneri için Konjunktiv II "Wäre es möglich...?" kullanılır.', 'Polite Konjunktiv II uses "Wäre".', 'Höflicher Konjunktiv II: „Wäre“.') },
    ],
    vocab: [
      { term: 'Voraussetzung', article: 'die', plural: 'die Voraussetzungen', ipa: '/foˈʁaʊ̯szɛtsʊŋ/', translation: l('ön koşul', 'prerequisite', 'Voraussetzung'), example: 'Klare Ziele sind eine wichtige Voraussetzung.', exampleTranslation: l('Net hedefler önemli bir ön koşuldur.', 'Clear goals are a prerequisite.', 'Klare Ziele als Voraussetzung.'), topic: 'work' },
      { term: 'überzeugend', article: 'adj', plural: '—', ipa: '/yːbɐˈtsɔɪ̯ɡn̩t/', translation: l('ikna edici', 'convincing', 'überzeugend'), example: 'Sie präsentierte ein überzeugendes Konzept.', exampleTranslation: l('İkna edici bir konsept sundu.', 'She presented a convincing plan.', 'Ein überzeugendes Konzept.'), topic: 'debate' },
      { term: 'Auswirkung', article: 'die', plural: 'die Auswirkungen', ipa: '/ˈaʊ̯svɪʁkʊŋ/', translation: l('etki / sonuç', 'impact', 'Auswirkung'), example: 'Tägliches Hören hat positive Auswirkungen.', exampleTranslation: l('Günlük dinlemenin olumlu etkileri vardır.', 'Daily listening has clear impact.', 'Positive Auswirkungen.'), topic: 'academic' },
      { term: 'berücksichtigen', article: 'verb', plural: '—', ipa: '/bəˈʁʏkzɪçtɪɡn̩/', translation: l('göz önünde bulundurmak', 'take into account', 'berücksichtigen'), example: 'Wir berücksichtigen individuelle Lernziele.', exampleTranslation: l('Bireysel öğrenme hedeflerini göz önünde bulunduruyoruz.', 'We account for individual goals.', 'Individuelle Ziele berücksichtigen.'), topic: 'work' },
      { term: 'Kompromiss', article: 'der', plural: 'die Kompromisse', ipa: '/kɔmpʁoˈmɪs/', translation: l('uzlaşma', 'compromise', 'Kompromiss'), example: 'Beide Seiten fanden einen fairen Kompromiss.', exampleTranslation: l('Her iki taraf da adil bir uzlaşma buldu.', 'Both sides reached a fair compromise.', 'Ein fairer Kompromiss.'), topic: 'debate' },
    ],
    listening: {
      title: l('Dinleme: Küçük Grup Öğrenmesinin Etkisi', 'Listening: Small-Group Learning Discussion', 'Hören: Vorteile kleiner Lerngruppen'),
      dialogueScript: 'Expertin: In Gruppen mit zwanzig Personen kommen einzelne Teilnehmende kaum zu Wort. In Kleingruppen von zwei bis vier Lernenden hingegen werden Dialoge aktiv geübt und Rückmeldungen gezielt gegeben.',
      speakerLang: 'de-DE',
      questions: [
        { prompt: 'Welcher Vorteil von Kleingruppen (2–4 Personen) wird genannt?', options: ['Keine Hausaufgaben', 'Aktive Dialogpraxis und gezieltes Feedback', 'Kürzere Unterrichtszeit'], correct: 'Aktive Dialogpraxis und gezieltes Feedback', explanation: l('Aktif diyalog pratiği ve hedefe yönelik geri bildirim vurgulanıyor.', 'Active dialogue and targeted feedback.', 'Aktive Dialoge und gezielte Rückmeldung.') },
      ],
    },
    reading: {
      title: l('Okuma: Hata Kültürü ve Öğrenme Süreci', 'Reading: Constructive Error Culture', 'Lesen: Fehlerkultur beim Sprachenlernen'),
      passage: 'In vielen traditionellen Kursen werden Fehler primär als Punktabzug erlebt. Eine moderne Fehlerkultur betrachtet wiederkehrende Muster jedoch als wertvolle Diagnose: Werden typische Artikel- oder Satzstellungsfehler systematisch gesammelt und nach einigen Tagen erneut geübt, verwandeln sie sich in nachhaltige Sprachkompetenz.',
      questions: [
        { prompt: 'Wie versteht moderne Fehlerkultur wiederkehrende Fehler?', options: ['Als Grund zum Aufhören', 'Als wertvolle Diagnose für gezieltes Üben', 'Als unwichtig'], correct: 'Als wertvolle Diagnose für gezieltes Üben', explanation: l('Tekrarlanan hatalar hedefe yönelik alıştırma için değerli tanı aracıdır.', 'As valuable diagnostic data for targeted review.', 'Als wertvolle Diagnose.') },
      ],
    },
    writing: {
      title: l('Yazma: Gerekçeli Değerlendirme', 'Writing: Structured B2 Evaluation', 'Schreiben: Differenzierte Bewertung'),
      prompt: l('Ödevlerin neden ceza değil geri bildirim aracı olması gerektiğini Passiv ve Konjunktiv II kullanarak 60+ kelimede yazın.', 'Explain why homework works best as feedback using Passive and Konjunktiv II (60+ words).', 'Erkläre die Rolle von Hausaufgaben als Feedback (60+ Wörter).'),
      minWords: 55,
      targetKeywords: ['werden', 'wäre', 'fehler'],
      rubricCriteria: ['Passiv ve Konjunktiv II kullanımı', 'Argüman bütünlüğü', 'B2 bağlaçlar'],
    },
    speaking: {
      title: l('Konuşma: Yapıcı Eleştiri ve Öneri', 'Speaking: Constructive Proposal', 'Sprechen: Konstruktiver Vorschlag'),
      roleplayContext: l('Bir çalışma grubunda konuşma süresinin artırılması için diplomatik bir öneride bulunun.', 'Propose increasing speaking time in a study group diplomatically.', 'Schlage diplomatisch mehr Sprechzeit vor.'),
      modelLines: [
        { speaker: 'You', text: 'Ich schätze unsere Grammatikübungen sehr; es wäre jedoch hilfreich, wenn in jeder Stunde zwanzig Minuten für freie Dialoge reserviert würden.' },
      ],
      checklist: ['Olumlu giriş + Konjunktiv II öneri', 'Net zaman önerisi', 'Doğal vurgu'],
    },
    mediation: {
      title: l('Arabuluculuk: Kurum Politikasını Özetle', 'Mediation: Summarise Privacy Policy', 'Mediation: Datenschutz zusammenfassen'),
      sourceText: 'Richtlinie: Audioaufnahmen im Sprechmodul erfolgen ausschließlich nach aktiver Zustimmung. Bei Minderjährigen unter 18 Jahren bleiben externe Analysetools dauerhaft deaktiviert.',
      taskPrompt: l('Bu kuralı yeni kayıt olan bir öğrenciye 2–3 açık cümlede özetleyin.', 'Summarise these two privacy rules clearly for a new student.', 'Fasse die beiden Regeln verständlich zusammen.'),
      expectedKeyPoints: ['audio|mikrofon|ses|zustimmung|izin', '18|minderjährig|çocuk|analytik|deaktiviert|kapalı'],
    },
  },
  {
    lang: 'de-for-tr',
    level: 'C1',
    unitSlug: 'de-c1-u1',
    lessonTitle: l('Ders 1: Nominalstil, Konjunktiv I ve Bilimsel Dil', 'Lesson 1: Nominal Style, Konjunktiv I & Academic German', 'Lektion 1: Nominalstil & Konjunktiv I'),
    lessonObjective: l('Fiil odaklı ifadeleri akademik nominal yapıya dönüştürür ve kaynak görüşlerini Konjunktiv I ile tarafsız aktarır.', 'Transforms verbal clauses into nominal style and reports views neutrally in Konjunktiv I.', 'Nutzt Nominalstil und Konjunktiv I zur sachlichen Darstellung.'),
    grammarNote: {
      title: l('Nominalisierung ve Konjunktiv I (Dolaylı Anlatım)', 'Nominalisation & Indirect Speech', 'Nominalstil & Konjunktiv I'),
      explanation: l('Akademik Almancada yan cümleler yerine edat + isim ("Aufgrund der hohen Nachfrage...") ve kaynak aktarımı için Konjunktiv I ("Die Studie zeige, dass...") kullanılır.', 'Academic German pairs prepositional nominal groups with Konjunktiv I for neutral attribution.', 'Nominalgruppen und Konjunktiv I prägen Sachtexte.'),
      examples: [
        { target: 'Die Autorin betont, nachhaltiges Lernen erfordere regelmäßige Reflexion.', translation: 'Yazar, kalıcı öğrenmenin düzenli yansıtma gerektirdiğini vurgulamaktadır.' },
      ],
      commonMistakes: [
        { wrong: 'Wegen dem starken Regen fiel der Kurs aus.', right: 'Wegen des starken Regens fiel der Kurs aus.', why: l('Standart/yazılı dilde "wegen" Genitiv alır.', 'Standard written German uses genitive after "wegen".', 'Schriftsprachlich verlangt „wegen“ den Genitiv.') },
      ],
    },
    grammarQuestions: [
      { prompt: '___ der regelmäßigen Wiederholung verbesserte sich das Hörverstehen deutlich.', options: ['Aufgrund', 'Weil', 'Obwohl'], correct: 'Aufgrund', explanation: l('Genitiv isim öbeği önünde "Aufgrund" kullanılır.', '"Aufgrund" governs the genitive noun phrase.', '„Aufgrund“ steht mit Genitiv.') },
      { prompt: 'Der Bericht hebt hervor, das Verfahren ___ transparent und überprüfbar.', options: ['sei', 'bin', 'warst'], correct: 'sei', explanation: l('Dolaylı anlatımda "sein" fiilinin Konjunktiv I çekimi "sei" olur.', 'Konjunktiv I of "sein" is "sei".', 'Konjunktiv I von „sein“: „sei“.') },
    ],
    vocab: [
      { term: 'Nachhaltigkeit', article: 'die', plural: '—', ipa: '/ˈnaːxhaltɪçkaɪ̯t/', translation: l('sürdürülebilirlik', 'sustainability', 'Nachhaltigkeit'), example: 'Die Nachhaltigkeit des Lernplans steht im Mittelpunkt.', exampleTranslation: l('Öğrenme planının sürdürülebilirliği merkezdedir.', 'Plan sustainability is central.', 'Nachhaltigkeit im Fokus.'), topic: 'academic' },
      { term: 'erfordern', article: 'verb', plural: '—', ipa: '/ɛɐ̯ˈfɔʁdɐn/', translation: l('gerektirmek', 'require', 'erfordern'), example: 'Sprachmittlung erfordert kulturelle Sensibilität.', exampleTranslation: l('Arabuluculuk kültürel duyarlılık gerektirir.', 'Mediation requires cultural sensitivity.', 'Erfordert Sensibilität.'), topic: 'academic' },
      { term: 'hervorheben', article: 'verb', plural: '—', ipa: '/hɛɐ̯ˈfoːɐ̯heːbn̩/', translation: l('vurgulamak / öne çıkarmak', 'emphasise', 'hervorheben'), example: 'Die Lehrkraft hob zwei zentrale Stärken hervor.', exampleTranslation: l('Öğretmen iki temel güçlü yönü vurguladı.', 'The teacher highlighted two strengths.', 'Zwei Stärken hervorgehoben.'), topic: 'discourse' },
      { term: 'überprüfbar', article: 'adj', plural: '—', ipa: '/yːbɐˈpʁyːfbaːɐ̯/', translation: l('doğrulanabilir', 'verifiable', 'überprüfbar'), example: 'Fortschritte sollten anhand klarer Kriterien überprüfbar sein.', exampleTranslation: l('İlerleme net ölçütlerle doğrulanabilir olmalıdır.', 'Progress should be verifiable.', 'Überprüfbare Kriterien.'), topic: 'research' },
      { term: 'Ausgangspunkt', article: 'der', plural: 'die Ausgangspunkte', ipa: '/ˈaʊ̯sɡaŋspʊŋkt/', translation: l('başlangıç noktası', 'starting point', 'Ausgangspunkt'), example: 'Die Einschätzung dient als Ausgangspunkt, nicht als Urteil.', exampleTranslation: l('Değerlendirme yargı değil, başlangıç noktasıdır.', 'Assessment is a starting point.', 'Ausgangspunkt statt Urteil.'), topic: 'pedagogy' },
    ],
    listening: {
      title: l('Dinleme: Bilimsel Sunum Özeti', 'Listening: Academic Briefing', 'Hören: Wissenschaftlicher Kurzbeitrag'),
      dialogueScript: 'Referent: Eine Auswertung zweisprachiger Lernplattformen legt nahe, dass die Trennung von Oberflächen- und Zielsprache die kognitive Belastung in frühen Phasen senkt und spätere Immersion gezielt ermöglicht.',
      speakerLang: 'de-DE',
      questions: [
        { prompt: 'Welcher Effekt entsteht durch die unabhängige Wahl von Oberflächen- und Zielsprache?', options: ['Höhere Kosten', 'Geringere kognitive Belastung zu Beginn und spätere Immersion', 'Weniger Vokabeln'], correct: 'Geringere kognitive Belastung zu Beginn und spätere Immersion', explanation: l('Başlangıçta bilişsel yükü azaltır ve ileride tam daldırmaya izin verir.', 'Lowers initial load and enables later immersion.', 'Senkt Anfangsbelastung und ermöglicht Immersion.') },
      ],
    },
    reading: {
      title: l('Okuma: Metin Arabuluculuğunda Tarafsızlık', 'Reading: Neutrality in Text Mediation', 'Lesen: Sachlichkeit in der Sprachmittlung'),
      passage: 'Wer komplexe Fachtexte für ein breiteres Publikum aufbereitet, steht vor einem anspruchsvollen Balanceakt: Einerseits müssen Fachbegriffe verständlich erläutert werden, andererseits darf die Vereinfachung zentrale Bedingungen oder Einschränkungen der Originalquelle nicht verfälschen.',
      questions: [
        { prompt: 'Worin liegt der zentrale Balanceakt bei der Aufbereitung von Fachtexten?', options: ['Verständlichkeit ohne Verfälschung zentraler Einschränkungen', 'Möglichst viele Fremdwörter', 'Texte doppelt so lang schreiben'], correct: 'Verständlichkeit ohne Verfälschung zentraler Einschränkungen', explanation: l('Anlaşılır kılarken özgün kaynağın temel koşullarını çarpıtmamak gerekir.', 'Clarity without distorting key caveats.', 'Verständlichkeit bei Wahrung zentraler Bedingungen.') },
      ],
    },
    writing: {
      title: l('Yazma: Tarafsız Kaynak Sentezi', 'Writing: Neutral C1 Summary', 'Schreiben: Sachliche Zusammenfassung'),
      prompt: l('Dijital tekrar ve canlı öğretmen geri bildiriminin neden birbirini tamamladığını "Aufgrund..." veya Konjunktiv I kullanarak 75+ kelimede yazın.', 'Synthesise why digital drills and live teacher feedback complement each other in 75+ German words.', 'Begründe das Zusammenspiel aus digitalem Üben und Lehrkraft-Feedback (75+ Wörter).'),
      minWords: 70,
      targetKeywords: ['aufgrund', 'feedback', 'lernen'],
      rubricCriteria: ['Nominalstil / C1 bağdaşıklık', 'Nesnel akademik ton', 'Tutarlı yapı'],
    },
    speaking: {
      title: l('Konuşma: Kısa Uzman Görüşü', 'Speaking: Expert Mini-Statement', 'Sprechen: Fachliche Stellungnahme'),
      roleplayContext: l('Bir eğitim sempozyumunda yapay zekâ önerilerinin öğretmen onayına açık olmasının önemini 45 saniyede özetleyin.', 'Summarise why teacher oversight of AI recommendations matters in 45 seconds.', 'Begründe die pädagogische Kontrolle über KI-Empfehlungen.'),
      modelLines: [
        { speaker: 'You', text: 'Automatisierte Vorschläge bieten einen wertvollen Ausgangspunkt; entscheidend sei jedoch, dass Lehrkräfte den individuellen Kontext prüfen und Empfehlungen anpassen können.' },
      ],
      checklist: ['Konjunktiv I / akademik ton', 'Akıcı bağlaçlar', 'Net ana fikir'],
    },
    mediation: {
      title: l('Arabuluculuk: İki Perspektifi Karşılaştır', 'Mediation: Compare Two Methodologies', 'Mediation: Methodenvergleich'),
      sourceText: 'Quelle 1: Wiederholtes Abrufen (Spaced Repetition) verankert Artikel langfristig. Quelle 2: Ohne authentischen Kontext bleiben isolierte Karten träges Wissen.',
      taskPrompt: l('İki kaynağı tek bir bütünleşik öneride birleştirin (hem SM-2 kart tekrarı hem bağlam içinde kullanım).', 'Synthesise both sources into one unified learning recommendation.', 'Führe beide Quellen in einer klaren Empfehlung zusammen.'),
      expectedKeyPoints: ['spaced|wiederholung|tekrar', 'artikel', 'kontext|bağlam'],
    },
  },
  {
    lang: 'de-for-tr',
    level: 'C2',
    unitSlug: 'de-c2-u1',
    lessonTitle: l('Ders 1: Modal Partiküller, Üslup Nüansları ve Kültürlerarası Söylem', 'Lesson 1: Modal Particles, Register Nuance & Mastery', 'Lektion 1: Modalpartikeln & Stilnuancen'),
    lessonObjective: l('Modal partiküllerle (doch, ja, halt, wohl, eben) ince tutum farklarını kavrar ve çok kaynaklı metinleri ustalıkla aktarır.', 'Masters subtle modal particles and high-level discourse mediation.', 'Beherrscht Modalpartikeln und anspruchsvolle Sprachmittlung.'),
    grammarNote: {
      title: l('Modalpartikeln (doch, ja, wohl, eigentlich) — İnce Anlam Katmanları', 'Modal Particles in Nuanced Discourse', 'Modalpartikeln im gehobenen Diskurs'),
      explanation: l('Almancada "doch", "ja", "wohl" gibi vurgusuz modal partiküller cümlenin önermesel içeriğini değil, konuşucunun tutumunu (ortak bilgiye gönderme, tahmin, yumuşatma) ince biçimde taşır.', 'Unstressed modal particles convey speaker stance, shared assumptions, and epistemic nuance.', 'Modalpartikeln steuern Haltung, Vorwissen und Abtönung.'),
      examples: [
        { target: 'Das dürfte wohl kaum überraschen, wenn man die Daten näher betrachtet.', translation: 'Verilere yakından bakıldığında bu pek de şaşırtıcı olmasa gerek.' },
      ],
      commonMistakes: [
        { wrong: 'Modalpartikeln değiştirmeden birebir çevirmek.', right: 'Ton ve bağlamı hedef dilde yeniden kurmak.', why: l('Partiküller sözlük karşılığıyla değil, edimbilimsel işleviyle aktarılır.', 'Render pragmatic stance rather than word-for-word.', 'Pragmatische Funktion statt wörtlicher Übersetzung.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Das ___ wohl die tragfähigste Lösung für beide Gruppen sein.', options: ['dürfte', 'darfsten', 'müsstet'], correct: 'dürfte', explanation: l('Temkinli ve zarif olasılık ifadesi için "dürfte + wohl" C2 düzeyinde tipiktir.', '"dürfte wohl" conveys refined probability.', '„dürfte wohl“ drückt behutsame Vermutung aus.') },
    ],
    vocab: [
      { term: 'tragfähig', article: 'adj', plural: '—', ipa: '/ˈtʁaːkfɛːɪç/', translation: l('dayanıklı / sürdürülebilir temelli', 'viable / solid', 'tragfähig'), example: 'Ein tragfähiges Konzept verbindet Theorie und Praxis.', exampleTranslation: l('Sağlam temelli bir konsept kuram ve pratiği birleştirir.', 'A viable concept unites theory and practice.', 'Theorie und Praxis verbinden.'), topic: 'discourse' },
      { term: 'Abtönung', article: 'die', plural: 'die Abtönungen', ipa: '/ˈaptøːnʊŋ/', translation: l('tonlama / anlam yumuşatma', 'shading of tone', 'Abtönung'), example: 'Modalpartikeln sorgen für feine sprachliche Abtönung.', exampleTranslation: l('Modal partiküller ince dilsel tonlama sağlar.', 'Particles create subtle tonal shading.', 'Feine Abtönung.'), topic: 'linguistics' },
      { term: 'differenziert', article: 'adj', plural: '—', ipa: '/dɪfəʁɛnˈtsiːɐ̯t/', translation: l('incelikli / çok boyutlu', 'nuanced', 'differenziert'), example: 'Sie verfasste eine differenzierte Stellungnahme.', exampleTranslation: l('Çok boyutlu incelikli bir değerlendirme yazdı.', 'She wrote a nuanced statement.', 'Differenzierte Stellungnahme.'), topic: 'style' },
      { term: 'Verständigung', article: 'die', plural: '—', ipa: '/fɛɐ̯ˈʃtɛndɪɡʊŋ/', translation: l('karşılıklı anlayış / uzlaşma', 'mutual understanding', 'Verständigung'), example: 'Echte Verständigung gelingt über reine Korrektheit hinaus.', exampleTranslation: l('Gerçek anlaşma salt doğruluğun ötesinde gerçekleşir.', 'Real understanding transcends grammar.', 'Über Korrektheit hinaus.'), topic: 'culture' },
      { term: 'stichhaltig', article: 'adj', plural: '—', ipa: '/ˈʃtɪçhaltɪç/', translation: l('geçerli / çürütülmesi güç', 'cogent / sound', 'stichhaltig'), example: 'Keines der Gegenargumente erwies sich als stichhaltig.', exampleTranslation: l('Karşı argümanların hiçbiri geçerli çıkmadı.', 'None proved cogent.', 'Stichhaltige Argumente.'), topic: 'debate' },
    ],
    listening: {
      title: l('Dinleme: İnce Üslup ve İma', 'Listening: Subtle Stance in Debate', 'Hören: Feine Zwischentöne'),
      dialogueScript: 'Kommentatorin: Man mag die rasche Digitalisierung durchaus begrüßen; gleichwohl dürfte unstrittig sein, dass sprachliche Reife erst im lebendigen Austausch mit kritischen Gesprächspartnern entsteht.',
      speakerLang: 'de-DE',
      questions: [
        { prompt: 'Welche Einschränkung formuliert die Kommentatorin mit „gleichwohl“?', options: ['Digitalisierung ist sinnlos', 'Sprachliche Reife braucht lebendigen menschlichen Austausch', 'Prüfungen sind überflüssig'], correct: 'Sprachliche Reife braucht lebendigen menschlichen Austausch', explanation: l('Dilsel olgunluğun canlı insan etkileşiminde geliştiği vurgulanır.', 'Language maturity requires live human exchange.', 'Lebendiger Austausch ist unverzichtbar.') },
      ],
    },
    reading: {
      title: l('Okuma: Diller Arası Kavramsal Köprü Kurmak', 'Reading: Conceptual Bridges Across Languages', 'Lesen: Konzeptuelle Brücken zwischen Sprachen'),
      passage: 'Wer auf C2-Niveau zwischen dem Deutschen und dem Türkischen mittelt, übersetzt nicht bloß Sätze, sondern Denkgewohnheiten: Wo das Deutsche mit Modalpartikeln feine Distanz erzeugt, greift das Türkische etwa auf die Evidentialität (-miş) oder adressatengerechte Höflichkeitsregister zurück.',
      questions: [
        { prompt: 'Welches sprachliche Mittel des Türkischen wird als Gegenstück zu deutschen Nuancen genannt?', options: ['Nur Wortstellung', 'Evidentialität (-miş) und Höflichkeitsregister', 'Großschreibung'], correct: 'Evidentialität (-miş) und Höflichkeitsregister', explanation: l('Türkçedeki duyulan geçmiş (-miş) ve nezaket kayıtları örnek veriliyor.', 'Evidential -miş and politeness registers.', 'Evidentialität (-miş) und Höflichkeitsregister.') },
      ],
    },
    writing: {
      title: l('Yazma: C2 Deneme Yorumu', 'Writing: C2 Nuanced Commentary', 'Schreiben: Stilistisch präziser Essay'),
      prompt: l('Dil öğreniminde kültürel bağlamın neden dilbilgisinden ayrılamayacağını incelikli bir üslupla 85+ kelimede yazın.', 'Argue in 85+ German words why cultural nuance is inseparable from linguistic mastery.', 'Erörtere die Untrennbarkeit von Kultur und Sprache (85+ Wörter).'),
      minWords: 80,
      targetKeywords: ['gleichwohl', 'sprache', 'kultur'],
      rubricCriteria: ['Üslup olgunluğu ve incelik', 'Kavramsal derinlik', 'Kusursuz sözdizimi'],
    },
    speaking: {
      title: l('Konuşma: İncelikli Kapanış Konuşması', 'Speaking: Refined Closing Remarks', 'Sprechen: Differenzierte Schlussworte'),
      roleplayContext: l('Çok dilli bir eğitim konferansında kültürel arabuluculuğun değerini ölçülü ve etkileyici biçimde özetleyin.', 'Deliver nuanced closing remarks on multilingual mediation.', 'Formuliere pointierte Schlussworte.'),
      modelLines: [
        { speaker: 'You', text: 'Es dürfte wohl gerade die Fähigkeit zur Perspektivübernahme sein, die aus technischer Sprachbeherrschung echte Verständigung macht.' },
      ],
      checklist: ['Ölçülü modal tonlama', 'Doğal akıcılık ve ritim', 'Etkileyici kavramsal sentez'],
    },
    mediation: {
      title: l('Arabuluculuk: İki Dilli Kültürel Nüans Aktarımı', 'Mediation: Cross-Cultural Pragmatic Bridge', 'Mediation: Pragmatische Brücke'),
      sourceText: 'Beobachtung: Direkte deutsche Rückmeldungen („Das stimmt so nicht“) wirken im türkischen Kontext mitunter schroff, sind jedoch meist rein sachlich gemeint.',
      taskPrompt: l('Bu kültürel iletişim farkını hem Alman hem Türk ekip üyelerine empatik ve tarafsız biçimde açıklayın.', 'Mediate this directness difference neutrally for a mixed German-Turkish team.', 'Erkläre diesen Stilunterschied empathisch für beide Seiten.'),
      expectedKeyPoints: ['sachlich|nesnel|objective', 'direkt|doğrudan', 'kontext|bağlam|kultur|kültür'],
    },
  },

  // ===================== TURKISH FOR FOREIGNERS (A1 - C2) =====================
  {
    lang: 'tr-for-foreigners',
    level: 'A1',
    unitSlug: 'tr-a1-u1',
    lessonTitle: l('Ders 1: Var / Yok ve Bulunma Hâli (-da / -de / -ta / -te)', 'Lesson 1: Var / Yok & Locative Vowel Harmony (-da/-de/-ta/-te)', 'Lektion 1: Var / Yok & Lokativ-Harmonie'),
    lessonObjective: l('Büyük ünlü uyumu ve ünsüz benzeşmesiyle yer bildirir, günlük ihtiyaçlarını söyler.', 'States locations using Turkish vowel/consonant harmony and expresses immediate needs.', 'Nennt Orte mit Vokalharmonie und äußert Grundbedürfnisse.'),
    grammarNote: {
      title: l('Bulunma Hâli (-da / -de / -ta / -te) ve Var / Yok', 'Locative Suffix Harmony & Var / Yok', 'Lokativ (-da/-de/-ta/-te) & Var / Yok'),
      explanation: l('Son ünlü kalın (a, ı, o, u) ise -da; ince (e, i, ö, ü) ise -de gelir. Kelime sert ünsüzle (f, s, t, k, ç, ş, h, p) bitiyorsa d → t olur (-ta / -te).', 'Back vowels (a,ı,o,u) take -da; front vowels (e,i,ö,ü) take -de. After voiceless consonants (f,s,t,k,ç,ş,h,p), d becomes t.', 'Hintere Vokale → -da, vordere → -de; nach harten Konsonanten → -ta/-te.'),
      examples: [
        { target: 'Masada üç kitap var.', translation: 'There are three books on the table.' },
        { target: 'Mutfakta sıcak çay var mı?', translation: 'Is there hot tea in the kitchen?' },
        { target: 'Evde kimse yok.', translation: 'There is nobody at home.' },
      ],
      commonMistakes: [
        { wrong: 'Parkda çok insan var.', right: 'Parkta çok insan var.', why: l('"k" sert ünsüz olduğu için "-da" eki "-ta"ya dönüşür.', 'After hard consonant "k", -da becomes -ta.', 'Nach hartem „k“ wird -da zu -ta.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Mutfak___ taze çay var mı? (mutfak = kitchen)', options: ['mutfakda', 'mutfakta', 'mutfakte'], correct: 'mutfakta', explanation: l('"a" kalın ünlü ve "k" sert ünsüzdür → mutfakta.', 'Back vowel "a" + hard "k" → -ta.', 'Vokal „a“ + hartes „k“ → -ta.') },
      { prompt: 'Ali bugün ev___ çalışıyor. (ev = home)', options: ['evda', 'evde', 'evte'], correct: 'evde', explanation: l('"e" ince ünlü, "v" yumuşak ünsüz → evde.', 'Front vowel "e" takes -de.', 'Vorderer Vokal „e“ → -de.') },
      { prompt: 'Odada televizyon ___. (there is none)', options: ['var', 'yok', 'değil'], correct: 'yok', explanation: l('Bir yerde bir nesnenin bulunmadığını "yok" ile söyleriz.', 'Absence of something is expressed with "yok".', 'Abwesenheit wird mit „yok“ ausgedrückt.') },
    ],
    vocab: [
      { term: 'mutfak', article: '—', plural: 'mutfaklar', ipa: '/mutˈfak/', translation: l('mutfak', 'kitchen', 'Küche'), example: 'Mutfakta soğuk su var.', exampleTranslation: l('Mutfakta soğuk su var.', 'There is cold water in the kitchen.', 'In der Küche gibt es kaltes Wasser.'), topic: 'home' },
      { term: 'randevu', article: '—', plural: 'randevular', ipa: '/ɾandeˈvu/', translation: l('randevu', 'appointment', 'Termin'), example: 'Randevunuz salı günü saat onda.', exampleTranslation: l('Randevunuz salı saat 10’da.', 'Your appointment is Tuesday at ten.', 'Ihr Termin ist Dienstag um zehn.'), topic: 'daily' },
      { term: 'eczane', article: '—', plural: 'eczaneler', ipa: '/edʒzaːˈne/', translation: l('eczane', 'pharmacy', 'Apotheke'), example: 'Caddede açık bir eczane var.', exampleTranslation: l('Caddede açık bir eczane var.', 'There is an open pharmacy on the street.', 'Es gibt eine offene Apotheke.'), topic: 'city' },
      { term: 'kahvaltı', article: '—', plural: 'kahvaltılar', ipa: '/kahvaɫˈtɯ/', translation: l('kahvaltı', 'breakfast', 'Frühstück'), example: 'Antalya’da kahvaltı çok güzel.', exampleTranslation: l('Antalya’da kahvaltı çok güzel.', 'Breakfast in Antalya is lovely.', 'Frühstück in Antalya ist toll.'), topic: 'food' },
      { term: 'hoş geldiniz', article: 'ifade', plural: '—', ipa: '/hoʃ ɟeldiˈniz/', translation: l('hoş geldiniz', 'welcome', 'Willkommen'), example: 'Teachers Kingdom’a hoş geldiniz!', exampleTranslation: l('Teachers Kingdom’a hoş geldiniz!', 'Welcome to Teachers Kingdom!', 'Willkommen bei Teachers Kingdom!'), topic: 'greetings' },
    ],
    listening: {
      title: l('Dinleme: Salı Günü Randevusu', 'Listening: Tuesday Appointment in Turkish', 'Hören: Termin auf Türkisch'),
      dialogueScript: 'Görevli: Merhaba! Hoş geldiniz. Randevunuz salı günü saat onda, ikinci katta. Lütfen kimliğinizi unutmayın.',
      speakerLang: 'tr-TR',
      questions: [
        { prompt: 'Randevu hangi gün ve saat kaçta?', options: ['Pazartesi 09:00', 'Salı 10:00', 'Cuma 14:00'], correct: 'Salı 10:00', explanation: l('Randevu salı günü saat onda (10:00).', 'Tuesday at ten o’clock.', 'Dienstag um zehn Uhr.') },
      ],
    },
    reading: {
      title: l('Okuma: Antalya’da Yeni Bir Komşu', 'Reading: A New Neighbour in Antalya', 'Lesen: Ein neuer Nachbar in Antalya'),
      passage: 'Benim adım Emma. Antalya’da yaşıyorum. Evim Konyaaltı’nda. Sokakta küçük bir fırın ve bir park var. Her sabah fırından taze ekmek alıyorum ve komşularımla Türkçe selamlaşıyorum.',
      questions: [
        { prompt: 'Emma her sabah fırından ne alıyor?', options: ['Taze ekmek', 'Gazete', 'Bilet'], correct: 'Taze ekmek', explanation: l('Fırından taze ekmek alıyor.', 'She buys fresh bread from the bakery.', 'Sie kauft frisches Brot.') },
      ],
    },
    writing: {
      title: l('Yazma: Odanı ve Mahalleni Anlat', 'Writing: Describe Your Room in Turkish', 'Schreiben: Beschreibe dein Zimmer auf Türkisch'),
      prompt: l('"var / yok" ve "-da / -de / -ta / -te" eklerini kullanarak odanız veya mahalleniz hakkında 3–4 basit Türkçe cümle yazın. (ç ğ ı İ ö ş ü tuşlarını kullanabilirsiniz.)', 'Write 3–4 simple Turkish sentences about your room or neighbourhood using var/yok and -da/-de/-ta/-te.', 'Schreibe 3–4 einfache türkische Sätze mit var/yok.'),
      minWords: 12,
      targetKeywords: ['var', 'da'],
      rubricCriteria: ['Ünlü uyumu (-da/-de)', 'Sert ünsüz uyumu (-ta/-te)', 'Var / yok kullanımı'],
    },
    speaking: {
      title: l('Konuşma: Kafede Türkçe Sipariş', 'Speaking: Ordering at a Turkish Café', 'Sprechen: Im Café bestellen'),
      roleplayContext: l('Antalya’da bir kafede kendinizi tanıtıp çay veya kahve sipariş edin.', 'Order tea or coffee politely in a Turkish café.', 'Bestelle höflich Tee oder Kaffee.'),
      modelLines: [
        { speaker: 'You', text: 'Merhaba! Bir çay ve bir su alabilir miyim, lütfen?', ipaHint: '/alabiˈliɾ mijim/' },
        { speaker: 'Waiter', text: 'Tabii, hemen getiriyorum. Başka bir arzunuz var mı?' },
        { speaker: 'You', text: 'Hayır, teşekkür ederim. Kolay gelsin!' },
      ],
      checklist: ['"alabilir miyim" kibar kalıbı', '"teşekkür ederim / kolay gelsin" kültürel ifadeleri', 'Ünlüleri net telaffuz ettin'],
    },
    mediation: {
      title: l('Arabuluculuk: Türkçe Tabelayı İngilizce/Almanca Arkadaşına Aktar', 'Mediation: Explain a Turkish Sign', 'Mediation: Türkisches Schild erklären'),
      sourceText: 'DUYURU: Semt Pazarı — Her Çarşamba 08:00–19:00, Kepez Meydanı. Nakit ve kart geçerlidir.',
      taskPrompt: l('Türkçe bilmeyen bir arkadaşınıza pazarın gününü, saatlerini, yerini ve ödeme seçeneklerini aktarın.', 'Relay the market day, hours, location, and payment options to a non-Turkish speaker.', 'Erkläre Tag, Zeiten, Ort und Zahlungsarten.'),
      expectedKeyPoints: ['çarşamba|wednesday|mittwoch', '08:00|8|19:00|19', 'kepez', 'kart|card|nakit|cash'],
    },
  },
  {
    lang: 'tr-for-foreigners',
    level: 'A2',
    unitSlug: 'tr-a2-u1',
    lessonTitle: l('Ders 1: Belirli Geçmiş Zaman (-di) ve Günlük Alışveriş', 'Lesson 1: Past Tense (-di) & Everyday Transactions', 'Lektion 1: Vergangenheit (-di) & Einkaufen'),
    lessonObjective: l('Günlük geçmiş olayları -di ile anlatır, yön tarifi ve alışveriş diyaloglarını rahatça sürdürür.', 'Narrates past events with -di and manages shopping/directions.', 'Erzählt Vergangenes mit -di und bewältigt Alltagsdialoge.'),
    grammarNote: {
      title: l('Görülen Geçmiş Zaman (-dı / -di / -du / -dü / -tı / -ti / -tu / -tü)', 'Definite Past Tense (-di) 8-Way Harmony', 'Bestimmte Vergangenheit (-di)'),
      explanation: l('Bizzat yaşanan geçmiş olaylar için dörtlü ünlü uyumu ve sert ünsüz benzeşmesine göre -dı/-di/-du/-dü veya -tı/-ti/-tu/-tü eki gelir.', 'Personal witnessed past uses 4-way vowel harmony plus voiceless t-assimilation.', 'Vierfache Vokalharmonie plus Konsonantenangleichung.'),
      examples: [
        { target: 'Dün pazara gittim ve taze portakal aldım.', translation: 'Yesterday I went to the market and bought fresh oranges.' },
      ],
      commonMistakes: [
        { wrong: 'Dün eve gitdim.', right: 'Dün eve gittim.', why: l('"t" sert ünsüz olduğu için "-di" eki "-ti" olur: gittim.', 'After voiceless "t", -di becomes -ti.', 'Nach „t“ wird -di zu -ti.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Dün akşam yeni bir Türkçe film izle___. (ben)', options: ['dim', 'dım', 'tim'], correct: 'dim', explanation: l('"e" ince düz ünlü ve sesliyle biter → izledim.', 'Front unrounded vowel takes -dim.', 'Vokal „e“ → -dim.') },
      { prompt: 'Sabah dokuzda evden çık___. (ben)', options: ['dım', 'tım', 'tim'], correct: 'tım', explanation: l('"ı" kalın düz ünlü + sert ünsüz "k" → çıktım.', 'Back vowel + hard "k" → -tım.', 'Vokal „ı“ + „k“ → -tım.') },
    ],
    vocab: [
      { term: 'indirim', article: '—', plural: 'indirimler', ipa: '/indiˈɾim/', translation: l('indirim', 'discount', 'Rabatt'), example: 'Bu hafta kitaplarda indirim var.', exampleTranslation: l('Kitaplarda indirim var.', 'Books are discounted this week.', 'Diese Woche gibt es Rabatt.'), topic: 'shopping' },
      { term: 'durak', article: '—', plural: 'duraklar', ipa: '/duˈɾak/', translation: l('durak', 'transit stop', 'Haltestelle'), example: 'Tramvay durağı caddenin sonunda.', exampleTranslation: l('Tramvay durağı caddenin sonunda.', 'The tram stop is at the end of the street.', 'Haltestelle am Straßenende.'), topic: 'city' },
      { term: 'komşu', article: '—', plural: 'komşular', ipa: '/komˈʃu/', translation: l('komşu', 'neighbour', 'Nachbar'), example: 'Komşumuz bize sıcak çorba getirdi.', exampleTranslation: l('Komşumuz çorba getirdi.', 'Our neighbour brought warm soup.', 'Nachbar brachte Suppe.'), topic: 'culture' },
      { term: 'alışveriş', article: '—', plural: '—', ipa: '/aɫɯʃveˈɾiʃ/', translation: l('alışveriş', 'shopping', 'Einkauf'), example: 'Cumartesi sabahı alışveriş yaptık.', exampleTranslation: l('Cumartesi alışveriş yaptık.', 'We went shopping Saturday morning.', 'Samstags eingekauft.'), topic: 'shopping' },
      { term: 'hemen', article: 'zarf', plural: '—', ipa: '/heˈmen/', translation: l('hemen / derhal', 'right away', 'sofort'), example: 'Siparişiniz hemen hazırlanıyor.', exampleTranslation: l('Siparişiniz hemen hazırlanıyor.', 'Your order is being prepared right away.', 'Wird sofort zubereitet.'), topic: 'daily' },
    ],
    listening: {
      title: l('Dinleme: Tramvay Yön Tarifi', 'Listening: Asking for Tram Directions', 'Hören: Wegbeschreibung'),
      dialogueScript: 'Yolcu: Affedersiniz, tramvay durağı nerede? Esnaf: Düz ilerleyin, eczaneyi geçince sola dönün. İki dakika sonra durağı göreceksiniz.',
      speakerLang: 'tr-TR',
      questions: [
        { prompt: 'Eczaneyi geçince hangi yöne dönülmeli?', options: ['Sağa', 'Sola', 'Geri'], correct: 'Sola', explanation: l('Eczaneyi geçince sola dönülmesi söyleniyor.', 'Turn left after the pharmacy.', 'Nach der Apotheke links.') },
      ],
    },
    reading: {
      title: l('Okuma: Hafta Sonu Kaleiçi Gezisi', 'Reading: A Weekend Visit to Kaleiçi', 'Lesen: Ausflug nach Kaleiçi'),
      passage: 'Geçen pazar arkadaşlarımla Kaleiçi’ne gittik. Dar sokaklarda yürüdük, eski evlerin fotoğrafını çektik ve limanda çay içtik. Hava güneşli olduğu için akşamüstü eve yürüyerek döndük.',
      questions: [
        { prompt: 'Limanda ne içtiler?', options: ['Ayran', 'Çay', 'Süt'], correct: 'Çay', explanation: l('Limanda çay içtiler.', 'They drank tea at the harbour.', 'Sie tranken Tee am Hafen.') },
      ],
    },
    writing: {
      title: l('Yazma: Dün Ne Yaptın?', 'Writing: What Did You Do Yesterday?', 'Schreiben: Was hast du gestern gemacht?'),
      prompt: l('Belirli geçmiş zaman (-di/-ti) kullanarak dün yaptığınız 4–5 etkinliği Türkçe yazın.', 'Write 4–5 Turkish sentences about yesterday using -di/-ti.', 'Schreibe 4–5 Sätze über gestern auf Türkisch.'),
      minWords: 18,
      targetKeywords: ['dün', 'tim'],
      rubricCriteria: ['8’li geçmiş zaman uyumu', 'Zaman zarfları', 'Doğal söz dizimi (Özne-Nesne-Yüklem)'],
    },
    speaking: {
      title: l('Konuşma: Semt Pazarında Alışveriş', 'Speaking: Shopping at a Turkish Market', 'Sprechen: Auf dem Wochenmarkt'),
      roleplayContext: l('Pazarda meyve fiyatını sorup bir kilo portakal satın alın.', 'Ask the price and buy one kilo of oranges at a local market.', 'Frage nach dem Preis und kaufe Orangen.'),
      modelLines: [
        { speaker: 'You', text: 'Kolay gelsin! Portakalın kilosu ne kadar?' },
        { speaker: 'Vendor', text: 'Hoş geldiniz, kilosu otuz lira. Tatlı ve taze!' },
        { speaker: 'You', text: 'Bir kilo alabilir miyim? Teşekkürler, iyi çalışmalar.' },
      ],
      checklist: ['Doğal selamlama ("Kolay gelsin")', 'Fiyat sorma kalıbı ("ne kadar")', 'Kibar vedalaşma'],
    },
    mediation: {
      title: l('Arabuluculuk: Komşu Notunu Aktar', 'Mediation: Relay a Neighbour’s Note', 'Mediation: Nachbarnotiz weitergeben'),
      sourceText: 'Apartman Duyurusu: Yarın 10:00–13:00 arası su kesintisi olacaktır. Lütfen önceden su depolayın. — Yönetim',
      taskPrompt: l('Apartmandaki yabancı komşunuza su kesintisinin gününü, saat aralığını ve tavsiyeyi açıkça aktarın.', 'Explain the water cut day, time window, and advice to a non-Turkish neighbour.', 'Erkläre Tag, Uhrzeit und Hinweis zur Wasserabschaltung.'),
      expectedKeyPoints: ['yarın|tomorrow|morgen', '10:00|10', '13:00|13', 'su|water|wasser'],
    },
  },
  {
    lang: 'tr-for-foreigners',
    level: 'B1',
    unitSlug: 'tr-b1-u1',
    lessonTitle: l('Ders 1: Görülen (-di) ve Duyulan / Fark Edilen (-miş) Geçmiş Zaman', 'Lesson 1: Direct (-di) vs. Evidential (-miş) Past', 'Lektion 1: -di vs. -miş Vergangenheit'),
    lessonObjective: l('Bizzat tanık olunan olaylarla başkasından duyulan veya sonradan fark edilen olayları doğru kiple ayırır.', 'Distinguishes firsthand events (-di) from hearsay or newly realised facts (-miş).', 'Unterscheidet selbst Erlebtes (-di) von Gehörtem/Bemerktem (-miş).'),
    grammarNote: {
      title: l('-di vs. -miş: Bilgi Kaynağı (Kanıtsallık) Farkı', 'Evidentiality in Turkish: -di vs. -miş', 'Evidentialität: -di vs. -miş'),
      explanation: l('Türkçede bizzat gördüğünüz/yaşadığınız olaylarda "-di"; başkasından duyduğunuz veya sonradan fark ettiğiniz (örn. sabah pencereden bakınca gece kar yağdığını görmek) durumlarda "-miş" kullanılır.', 'Use -di for directly witnessed facts; use -miş for hearsay or sudden realisation.', 'Für selbst Erlebtes „-di“, für Gehörtes oder nachträglich Bemerktes „-miş“.'),
      examples: [
        { target: 'Sabah pencereden baktım, gece kar yağmış!', translation: 'I looked out in the morning — it had snowed overnight!' },
        { target: 'Annem söyledi, kuzenim İzmir’e taşınmış.', translation: 'My mum told me my cousin moved to İzmir.' },
      ],
      commonMistakes: [
        { wrong: 'Merve yeni işe girdi, bana öyle söylediler.', right: 'Merve yeni işe girmiş, bana öyle söylediler.', why: l('Olay başkasından duyulduğu için "-miş" kullanılması doğal ve doğrudur.', 'Reported secondhand info naturally takes -miş.', 'Vom Hörensagen verlangt „-miş“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Sabah uyandım, gece çok yağmur ___. (sonradan fark edildi)', options: ['yağdı', 'yağmış', 'yağıyor'], correct: 'yağmış', explanation: l('Gece uyurken gerçekleşip sabah fark edildiği için "-miş" gerekir.', 'Realised afterwards → -miş.', 'Nachträglich bemerkt → -miş.') },
      { prompt: 'Yarın için doktordan randevu ___. (doğal eşleşme)', options: ['aldım', 'verdim', 'sattım'], correct: 'aldım', explanation: l('Hasta randevu "alır", doktor randevu "verir".', 'Natural collocation is "randevu almak".', 'Natürliche Kollokation: „randevu almak“.') },
    ],
    vocab: [
      { term: 'fark etmek', article: 'fiil', plural: '—', ipa: '/faɾk etˈmec/', translation: l('fark etmek', 'realise / notice', 'bemerken'), example: 'Anahtarımı evde unuttuğumu yolda fark ettim.', exampleTranslation: l('Anahtarımı unuttuğumu yolda fark ettim.', 'I realised on the way I forgot my key.', 'Unterwegs bemerkt.'), topic: 'thinking' },
      { term: 'taşınmak', article: 'fiil', plural: '—', ipa: '/taʃɯnˈmak/', translation: l('taşınmak', 'move house', 'umziehen'), example: 'Lukas iki yıl önce İstanbul’a taşınmış.', exampleTranslation: l('Lukas İstanbul’a taşınmış.', 'Lukas reportedly moved to Istanbul.', 'Lukas ist umgezogen.'), topic: 'life' },
      { term: 'özen göstermek', article: 'ifade', plural: '—', ipa: '/øˈzen ɟøsteɾˈmec/', translation: l('özen göstermek', 'take care / make a point of', 'sorgfältig achten auf'), example: 'Her gün Türkçe konuşmaya özen gösteriyor.', exampleTranslation: l('Her gün konuşmaya özen gösteriyor.', 'He makes a point of speaking Turkish daily.', 'Achtet täglich aufs Sprechen.'), topic: 'study' },
      { term: 'güncelleme', article: '—', plural: 'güncellemeler', ipa: '/ɟyndʒelleˈme/', translation: l('güncelleme', 'update', 'Aktualisierung'), example: 'Toplantı saatiyle ilgili kısa bir güncelleme geldi.', exampleTranslation: l('Saatle ilgili güncelleme geldi.', 'A short update arrived about the time.', 'Kurzes Update zur Zeit.'), topic: 'work' },
      { term: 'rahatça', article: 'zarf', plural: '—', ipa: '/ɾahatˈtʃa/', translation: l('rahatça / kolayca', 'comfortably / freely', 'mühelos'), example: 'Bugün fikirlerini toplantıda rahatça ifade ediyor.', exampleTranslation: l('Fikirlerini rahatça ifade ediyor.', 'He expresses ideas comfortably now.', 'Äußert Ideen heute mühelos.'), topic: 'communication' },
    ],
    listening: {
      title: l('Dinleme: Randevu Güncellemesi (B1)', 'Listening: Schedule Update in Turkish', 'Hören: Termin-Update'),
      dialogueScript: 'Merhaba, küçük bir güncelleme: Salı günkü randevumuz perşembe öğleden sonra saat iki buçuğa alındı. Uygun değilse bize yazabilirsiniz.',
      speakerLang: 'tr-TR',
      questions: [
        { prompt: 'Yeni randevu ne zamana alındı?', options: ['Salı 14:30', 'Perşembe 14:30', 'Cuma 10:30'], correct: 'Perşembe 14:30', explanation: l('Perşembe öğleden sonra saat iki buçuk (14:30).', 'Thursday at 2:30 PM.', 'Donnerstag 14:30 Uhr.') },
      ],
    },
    reading: {
      title: l('Okuma: Günlük Pratikle Akıcılık', 'Reading: Fluency Through Daily Practice', 'Lesen: Flüssigkeit durch Alltagspraxis'),
      passage: 'Lukas iki yıl önce iş nedeniyle Türkiye’ye taşındı. İlk aylarda resmî işlerini halletmekte zorlansa da arkadaşlarıyla her gün Türkçe konuşmaya özen gösterdi. Bugün ekip toplantılarında fikirlerini rahatça ifade edebiliyor.',
      questions: [
        { prompt: 'Lukas’ın bugün rahat konuşabilmesini sağlayan alışkanlık nedir?', options: ['Yalnızca sözlük ezberlemek', 'Arkadaşlarıyla her gün Türkçe konuşmaya özen göstermek', 'Toplantılara girmemek'], correct: 'Arkadaşlarıyla her gün Türkçe konuşmaya özen göstermek', explanation: l('Her gün arkadaşlarıyla pratik yapması akıcılığını geliştirdi.', 'Speaking Turkish daily with friends.', 'Tägliches Sprechen mit Freunden.') },
      ],
    },
    writing: {
      title: l('Yazma: Sonradan Fark Ettiğin Bir Olay (-miş)', 'Writing: A Realisation Story with -miş', 'Schreiben: Eine Geschichte mit -miş'),
      prompt: l('Bizzat yaşadığınız bir olayı (-di) ve başkasından duyduğunuz veya sonradan fark ettiğiniz bir ayrıntıyı (-miş) 35+ kelimelik kısa bir Türkçe metinde anlatın.', 'Contrast firsthand (-di) and reported/realised (-miş) events in 35+ Turkish words.', 'Kontrastiere -di und -miş in 35+ Wörtern.'),
      minWords: 30,
      targetKeywords: ['mış', 'dim'],
      rubricCriteria: ['-di / -miş bilgi kaynağı ayrımı', 'Bağlaç kullanımı', 'Doğal Türkçe ifadeler'],
    },
    speaking: {
      title: l('Konuşma: Bir Haberi Arkadaşına Aktarma', 'Speaking: Relaying News with -miş', 'Sprechen: Neuigkeiten weitergeben'),
      roleplayContext: l('Bir arkadaşınızın yeni bir şehre taşındığını duyduğunuzu başka bir arkadaşınıza "-miş" kullanarak anlatın.', 'Tell a friend about someone else’s move using evidential -miş.', 'Berichte mit „-miş“ vom Umzug eines Bekannten.'),
      modelLines: [
        { speaker: 'You', text: 'Duydun mu? Emre geçen ay Antalya’ya taşınmış ve orada yeni bir işe başlamış!' },
      ],
      checklist: ['Duyulan bilgi için -miş kullandın', 'Doğal şaşkınlık/ilgi tonlaması verdin', 'Akıcı telaffuz'],
    },
    mediation: {
      title: l('Arabuluculuk: İki Mesajdaki Değişikliği Özetle', 'Mediation: Relay Schedule Update', 'Mediation: Änderung zusammenfassen'),
      sourceText: 'Mesaj: Salı günkü grup dersimiz eğitmen semineri nedeniyle perşembe 19:00’a alınmıştır. Ders süresi yine kesintisiz 60 dakikadır.',
      taskPrompt: l('Gruptaki diğer öğrenicilere yeni gün, saat, neden ve süreyi net biçimde aktarın.', 'Relay the new day, time, reason, and 60-minute duration to group members.', 'Gib Tag, Zeit, Grund und Dauer weiter.'),
      expectedKeyPoints: ['perşembe|thursday|donnerstag', '19:00|19', 'seminer|seminar', '60'],
    },
  },
  {
    lang: 'tr-for-foreigners',
    level: 'B2',
    unitSlug: 'tr-b2-u1',
    lessonTitle: l('Ders 1: Fiilimsiler (-an / -dik / -ecek) ve Gerekçeli Tartışma', 'Lesson 1: Turkish Participles (-an / -dik / -ecek) & Debate', 'Lektion 1: Partizipien & Debatte'),
    lessonObjective: l('Uzun ve akıcı Türkçe cümleler kurmak için sıfat-fiilleri kullanır; güncel bir konuyu çok yönlü tartışır.', 'Builds fluent complex clauses with participles and debates current issues.', 'Nutzt Partizipialkonstruktionen in flüssigen Diskussionen.'),
    grammarNote: {
      title: l('Sıfat-Fiiller: Özne (-an/-en) vs. Nesne (-dik/-ecek + İyelik)', 'Subject vs. Object Participles in Turkish', 'Subjekt- vs. Objektpartizipien'),
      explanation: l('Nitelediğimiz isim eylemi yapan özne ise "-an/-en" (Türkçe öğrenen öğrenci); eylemden etkilenen nesne/yer/zaman ise "-dik/-ecek + iyelik" (okuduğum kitap) kullanılır.', 'Use -an/-en when modifying the subject; use -dik/-ecek + possessive for objects/non-subjects.', 'Subjektbezug: -an/-en; Objektbezug: -dik/-ecek + Possessiv.'),
      examples: [
        { target: 'Dün okuduğum makale dil öğrenimine farklı bir bakış sunuyor.', translation: 'The article I read yesterday offers a fresh perspective on language learning.' },
      ],
      commonMistakes: [
        { wrong: 'Dün okuyan kitap çok ilginçti.', right: 'Dün okuduğum kitap çok ilginçti.', why: l('Kitap okuyan değil okunan nesnedir; iyelikli "-duğum" gerekir.', 'The book is the object read, requiring "-duğum".', 'Das Buch ist Objekt → „okuduğum“.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Öğretmenimizin dün öner___ kitap çok yararlıydı.', options: ['en', 'diği', 'ecek'], correct: 'diği', explanation: l('Kitap önerilen nesne olduğu ve "öğretmenimizin" öznesi bulunduğu için "önerdiği" doğrudur.', 'Object relative clause with subject "öğretmenimizin" takes "-diği".', 'Objektpartizip: „önerdiği“.') },
      { prompt: 'Antalya’da yaşay___ yabancılar günlük konuşma pratiğine önem veriyor.', options: ['an', 'dığı', 'acakları'], correct: 'an', explanation: l('"yabancılar" eylemi yapan özne olduğu için "-an" (yaşayan) gelir.', 'Subject participle takes "-an".', 'Subjektpartizip: „yaşayan“.') },
    ],
    vocab: [
      { term: 'bakış açısı', article: 'ifade', plural: 'bakış açıları', ipa: '/baˈkɯʃ atʃɯˈsɯ/', translation: l('bakış açısı', 'perspective', 'Perspektive'), example: 'Küçük grup dersleri farklı bakış açıları kazandırır.', exampleTranslation: l('Farklı bakış açıları kazandırır.', 'Small groups offer diverse perspectives.', 'Verschiedene Perspektiven.'), topic: 'debate' },
      { term: 'sürdürülebilir', article: 'sıfat', plural: '—', ipa: '/syɾdyɾylebiˈliɾ/', translation: l('sürdürülebilir', 'sustainable', 'nachhaltig'), example: 'Haftada iki ders sürdürülebilir bir tempo oluşturur.', exampleTranslation: l('Sürdürülebilir bir tempo oluşturur.', 'Two lessons a week create a sustainable pace.', 'Nachhaltiges Tempo.'), topic: 'planning' },
      { term: 'etkileşim', article: '—', plural: 'etkileşimler', ipa: '/etcileˈʃim/', translation: l('etkileşim', 'interaction', 'Interaktion'), example: 'Anlamlı etkileşim konuşma korkusunu azaltır.', exampleTranslation: l('Etkileşim korkuyu azaltır.', 'Meaningful interaction eases speaking fear.', 'Interaktion baut Angst ab.'), topic: 'communication' },
      { term: 'savunmak', article: 'fiil', plural: '—', ipa: '/savunˈmak/', translation: l('savunmak', 'defend / argue for', 'vertreten'), example: 'Görüşünü somut örneklerle savundu.', exampleTranslation: l('Görüşünü örneklerle savundu.', 'She defended her view with examples.', 'Mit Beispielen vertreten.'), topic: 'debate' },
      { term: 'kapsamlı', article: 'sıfat', plural: '—', ipa: '/kapsamˈɫɯ/', translation: l('kapsamlı', 'comprehensive', 'umfassend'), example: 'Kapsamlı bir geri bildirim motivasyonu artırır.', exampleTranslation: l('Kapsamlı geri bildirim motivasyonu artırır.', 'Thorough feedback boosts motivation.', 'Umfassendes Feedback.'), topic: 'study' },
    ],
    listening: {
      title: l('Dinleme: Büyük Şehirde Yabancı Dil Toplulukları', 'Listening: Urban Language Communities', 'Hören: Sprachgemeinschaften'),
      dialogueScript: 'Konuşmacı: Yeni bir ülkeye taşınan yetişkinlerin çoğu yalnızca market diyaloğuyla sınırlı kalmak istemiyor; yerel kültürü, esprileri ve güncel tartışmaları da anlayabilmek istiyor.',
      speakerLang: 'tr-TR',
      questions: [
        { prompt: 'Konuşmacıya göre yetişkin öğreniciler market diyaloğunun ötesinde ne istiyor?', options: ['Sadece sınav geçmek', 'Yerel kültürü, esprileri ve güncel tartışmaları anlamak', 'Daha az konuşmak'], correct: 'Yerel kültürü, esprileri ve güncel tartışmaları anlamak', explanation: l('Yerel kültür, mizah ve güncel tartışmalara katılım vurgulanıyor.', 'Understanding culture, humour, and current debates.', 'Kultur, Humor und Debatten verstehen.') },
      ],
    },
    reading: {
      title: l('Okuma: Dil Öğreniminde Sabır ve Ritim', 'Reading: Patience & Rhythm in Language Growth', 'Lesen: Geduld und Rhythmus'),
      passage: 'Yetişkin öğrencilerin sık düştüğü yanılgılardan biri, haftada bir kez üç saat kesintisiz ezber yapmanın verimli olacağını sanmaktır. Oysa araştırmalar, her gün on beş dakikalık düzenli tekrarın ve haftada iki kez canlı konuşma pratiğinin kalıcılığı çok daha fazla artırdığını gösteriyor.',
      questions: [
        { prompt: 'Metne göre kalıcılığı en çok artıran düzen hangisidir?', options: ['Ayda bir uzun sınav', 'Günlük kısa tekrar + haftalık canlı konuşma pratiği', 'Sadece gramer kitabı okumak'], correct: 'Günlük kısa tekrar + haftalık canlı konuşma pratiği', explanation: l('Her gün 15 dk tekrar ve haftada iki canlı konuşma pratiği öneriliyor.', 'Short daily review plus twice-weekly live speaking.', 'Tägliche Wiederholung plus Live-Sprechen.') },
      ],
    },
    writing: {
      title: l('Yazma: Gerekçeli Türkçe Görüş', 'Writing: Structured B2 Turkish Opinion', 'Schreiben: Türkische Stellungnahme'),
      prompt: l('"-an/-en" ve "-dik/-ecek" sıfat-fiillerini kullanarak çevrimiçi ve yüz yüze eğitimin güçlü yönlerini 50+ kelimede karşılaştırın.', 'Compare online and in-person learning in 50+ Turkish words using -an and -dik participles.', 'Vergleiche Online- und Präsenzunterricht auf Türkisch (50+ Wörter).'),
      minWords: 45,
      targetKeywords: ['için', 'ancak', 'etkileşim'],
      rubricCriteria: ['Sıfat-fiil doğruluğu', 'B2 karşılaştırma bağlaçları', 'Anlam akıcılığı'],
    },
    speaking: {
      title: l('Konuşma: Kibarca Farklı Görüş Belirtme', 'Speaking: Polite Disagreement in Turkish', 'Sprechen: Höflich widersprechen'),
      roleplayContext: l('Bir tartışmada karşınızdaki kişiye hak verdiğiniz noktayı belirtip ardından kendi bakış açınızı ekleyin.', 'Acknowledge another viewpoint politely before introducing your own.', 'Zeige Verständnis und bringe dann deinen Standpunkt ein.'),
      modelLines: [
        { speaker: 'You', text: 'Söylediğiniz noktaya katılıyorum; ancak düzenli dinleme pratiği olmadan konuşmada doğal ritim yakalamak zorlaşıyor.' },
      ],
      checklist: ['Yumuşak kabul + "ancak/öte yandan" geçişi', 'Doğal Türkçe vurgu', 'Somut gerekçe'],
    },
    mediation: {
      title: l('Arabuluculuk: İki Dilli Toplantı Özeti', 'Mediation: Relay Meeting Summary', 'Mediation: Besprechungsnotiz'),
      sourceText: 'Toplantı Notu: Yeni dönem grup dersleri 2–4 kişi ile sınırlı tutulacak, telafi gereken katılımcılara ders özeti ve kısa ek görev paylaşılacaktır.',
      taskPrompt: l('Bu kararı toplantıya katılamayan bir öğrenciye anlaşılır 2–3 cümlede aktarın.', 'Summarise the group size cap and absence summary policy clearly.', 'Fasse Gruppengröße und Nachholregel zusammen.'),
      expectedKeyPoints: ['2|4', 'özet|summary|zusammenfassung', 'görev|task|aufgabe'],
    },
  },
  {
    lang: 'tr-for-foreigners',
    level: 'C1',
    unitSlug: 'tr-c1-u1',
    lessonTitle: l('Ders 1: Resmî Dil, Deyimsel Anlam ve Kültürel Bağlam', 'Lesson 1: Formal Register, Idioms & Cultural Context', 'Lektion 1: Formelles Register & Redewendungen'),
    lessonObjective: l('Resmî/akademik metinlerle günlük deyimsel anlatım arasındaki üslup geçişlerini ustalıkla yönetir.', 'Controls transitions between formal Turkish register and idiomatic cultural nuance.', 'Meistert Wechsel zwischen formellem Stil und Redewendungen.'),
    grammarNote: {
      title: l('Zarf-Fiiller (-maksızın / -dıkça / -mesine rağmen) ve Resmî Üslup', 'Advanced Adverbials & Formal Style', 'Gehobene Konverbien & Sachstil'),
      explanation: l('C1 düzeyinde akıcı ve yoğun anlatım için "-maksızın" (-madan), "-dıkça" (sürecek biçimde) ve "-mesine karşın" gibi zarf-fiiller ile edilgen/resmî yapılar kullanılır.', 'Formal C1 Turkish condenses clauses via -maksızın, -dıkça, and -mesine karşın.', 'Gehobenes Türkisch verdichtet Aussagen mit -maksızın und -dıkça.'),
      examples: [
        { target: 'Süre baskısı olmaksızın yapılan tanışma dersi öğrenciye güven verir.', translation: 'An introductory lesson held without time pressure inspires confidence.' },
      ],
      commonMistakes: [
        { wrong: 'Resmî yazıda argo ve konuşma kısaltmaları karıştırmak.', right: 'Üslup bütünlüğünü (kayıt tutarlılığını) korumak.', why: l('C1 yetkinliği hedef kitleye uygun kayıt (register) seçimi gerektirir.', 'C1 requires consistent register control.', 'C1 verlangt konsequente Registerwahl.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Öğrenci alıştırmaları kendi başına tamamlama___ cevap anahtarı açılmaz.', options: ['dıkça', 'yınca', 'dan'], correct: 'dıkça', explanation: l('Olumsuz şart sürekliliği için "-madıkça" (tamamlamadıkça) en kesin akademik yapıdır.', '"-madıkça" expresses "unless / until".', '„-madıkça“ bedeutet „sofern nicht“.') },
    ],
    vocab: [
      { term: 'üslup', article: '—', plural: 'üsluplar', ipa: '/ysˈlup/', translation: l('üslup / anlatım biçimi', 'style / register', 'Stil / Register'), example: 'Resmî dilekçelerde nesnel bir üslup benimsenir.', exampleTranslation: l('Nesnel bir üslup benimsenir.', 'Formal letters adopt an objective style.', 'Sachlicher Stil in Anträgen.'), topic: 'style' },
      { term: 'göz ardı etmek', article: 'deyim', plural: '—', ipa: '/ɟøz aɾˈdɯ etˈmec/', translation: l('göz ardı etmek / ihmal etmek', 'overlook / disregard', 'außer Acht lassen'), example: 'Kültürel bağlamı göz ardı etmek anlam kaybına yol açar.', exampleTranslation: l('Kültürel bağlam ihmal edilmemelidir.', 'Ignoring context causes loss of meaning.', 'Kontext nicht ignorieren.'), topic: 'idioms' },
      { term: 'bağdaşıklık', article: '—', plural: '—', ipa: '/baːdaʃɯkˈɫɯk/', translation: l('metin bağdaşıklığı', 'textual cohesion', 'Kohäsion'), example: 'Paragraflar arasındaki bağdaşıklık metni güçlendirir.', exampleTranslation: l('Bağdaşıklık metni güçlendirir.', 'Cohesion strengthens the text.', 'Kohäsion stärkt den Text.'), topic: 'academic' },
      { term: 'nesnel', article: 'sıfat', plural: '—', ipa: '/nesˈnel/', translation: l('nesnel / objektif', 'objective', 'sachlich / objektiv'), example: 'Ölçme sürecinde nesnel ölçütler esastır.', exampleTranslation: l('Nesnel ölçütler esastır.', 'Objective criteria are essential.', 'Objektive Kriterien.'), topic: 'academic' },
      { term: 'katkı sunmak', article: 'ifade', plural: '—', ipa: '/katˈkɯ sunˈmak/', translation: l('katkı sunmak', 'contribute meaningfully', 'einen Beitrag leisten'), example: 'Geri bildirimleriniz sistemin gelişimine katkı sunar.', exampleTranslation: l('Geri bildirimler gelişime katkı sunar.', 'Feedback contributes to improvement.', 'Trägt zur Entwicklung bei.'), topic: 'work' },
    ],
    listening: {
      title: l('Dinleme: Eğitimde Ölçme ve Şeffaflık', 'Listening: Transparency in Assessment', 'Hören: Transparenz in der Bewertung'),
      dialogueScript: 'Uzman: Bir değerlendirme aracı yalnızca doğru-yanlış sayısı üretmekle yetinmemeli; öğrenicinin hangi beceride güçlendiğini ve hangi hata örüntüsünü tekrarladığını şeffafça ortaya koymalıdır.',
      speakerLang: 'tr-TR',
      questions: [
        { prompt: 'Uzmana göre iyi bir değerlendirme aracı neyi ortaya koymalıdır?', options: ['Sadece toplam puanı', 'Güçlenen becerileri ve tekrarlanan hata örüntülerini', 'Diğer öğrencilerin adını'], correct: 'Güçlenen becerileri ve tekrarlanan hata örüntülerini', explanation: l('Beceri gelişimi ve tekrarlanan hata örüntüleri vurgulanmaktadır.', 'Growing skills and recurring error patterns.', 'Stärken und wiederkehrende Fehlermuster.') },
      ],
    },
    reading: {
      title: l('Okuma: Türkçede Nezaket ve Dolaylı Anlatım', 'Reading: Politeness & Indirectness in Turkish', 'Lesen: Höflichkeit im Türkischen'),
      passage: 'Türkçede gündelik nezaket yalnızca "lütfen" sözcüğüne dayanmaz; "elinize sağlık", "kolay gelsin", "zahmet olmazsa" gibi toplumsal dayanışmayı görünür kılan kalıplar iletişimin sıcaklığını ve saygı çerçevesini kurar. C1 düzeyindeki bir kullanıcı bu ifadeleri bağlamına göre kendiliğinden seçer.',
      questions: [
        { prompt: 'Metne göre Türkçede nezaket kalıplarının temel işlevi nedir?', options: ['Cümleyi uzatmak', 'Toplumsal dayanışmayı, sıcaklığı ve saygı çerçevesini kurmak', 'Resmî sözleşmeleri değiştirmek'], correct: 'Toplumsal dayanışmayı, sıcaklığı ve saygı çerçevesini kurmak', explanation: l('Toplumsal dayanışma ve saygı çerçevesi vurgulanıyor.', 'Building social solidarity and respect.', 'Soziale Wertschätzung und Respekt.') },
      ],
    },
    writing: {
      title: l('Yazma: Akademik/Resmî Değerlendirme', 'Writing: Formal C1 Turkish Brief', 'Schreiben: Formelle Stellungnahme'),
      prompt: l('"-maksızın" veya "-dıkça" kullanarak dil eğitiminde kültürel bağlamın önemini 60+ kelimelik nesnel bir metinle açıklayın.', 'Write 60+ formal Turkish words explaining cultural context using -maksızın or -dıkça.', 'Erkläre die Bedeutung kulturellen Kontexts auf Türkisch (60+ Wörter).'),
      minWords: 55,
      targetKeywords: ['kültürel', 'bağlam', 'nesnel'],
      rubricCriteria: ['C1 zarf-fiil ve kayıt tutarlılığı', 'Deyimsel/akademik zenginlik', 'Bağdaşık akış'],
    },
    speaking: {
      title: l('Konuşma: Resmî Kurum / Sunum Dili', 'Speaking: Formal Presentation Segment', 'Sprechen: Formeller Vortragsteil'),
      roleplayContext: l('Bir toplantıda projenin neden açık ve ölçülebilir hedeflere dayanması gerektiğini C1 üslubuyla özetleyin.', 'Present why measurable goals matter in formal C1 Turkish.', 'Präsentiere die Bedeutung messbarer Ziele formell.'),
      modelLines: [
        { speaker: 'You', text: 'Göz ardı edilmemesi gereken temel nokta şudur: ölçülebilir ara hedefler belirlenmedikçe uzun vadeli motivasyonu korumak güçleşir.' },
      ],
      checklist: ['Resmî üslup bütünlüğü', 'Akıcı bağlaç ve zarf-fiil kullanımı', 'Etkili vurgu'],
    },
    mediation: {
      title: l('Arabuluculuk: Kültürel İfadeyi Yabancı Ziyaretçiye Açıkla', 'Mediation: Explain Cultural Politeness', 'Mediation: Höflichkeitsformeln erklären'),
      sourceText: 'Kültür Notu: "Kolay gelsin" çalışan birine destek ve iyi dilek sunar; "Elinize sağlık" ise yemek veya el emeği hazırlayan kişiye teşekkürün en zarif biçimidir.',
      taskPrompt: l('Bu iki Türkçe ifadenin ne zaman ve hangi duygusal tonda kullanıldığını yeni gelen bir yabancıya kendi sözlerinizle açıklayın.', 'Explain when and why to use "Kolay gelsin" and "Elinize sağlık" to a newcomer.', 'Erkläre Einsatz und Bedeutung beider Ausdrücke.'),
      expectedKeyPoints: ['kolay gelsin', 'elinize sağlık', 'çalışan|work|arbeit', 'yemek|emeğ|meal|koch'],
    },
  },
  {
    lang: 'tr-for-foreigners',
    level: 'C2',
    unitSlug: 'tr-c2-u1',
    lessonTitle: l('Ders 1: Edebi Üslup, İnce İma ve Kültürlerarası Sentez', 'Lesson 1: Literary Style, Subtle Implicature & C2 Synthesis', 'Lektion 1: Literarischer Stil & C2-Synthese'),
    lessonObjective: l('Edebi metinler, ironi ve çok katmanlı söylemlerdeki en ince anlam farklarını kavrar ve özgün metin üretir.', 'Grasps literary nuance, irony, and multi-layered discourse with near-native precision.', 'Durchdringt literarische Nuancen und Ironie souverän.'),
    grammarNote: {
      title: l('Devrik Cümle Vurgusu, İnce Kiplik ve Söylem Katmanları', 'Inverted Emphasis & Stylistic Precision in Turkish', 'Inversion & stilistische Präzision im Türkischen'),
      explanation: l('Türkçede yüklem genellikle sonda olsa da edebi ve hitabet dilinde vurgulanmak istenen öge yüklemin hemen önüne çekilir veya devrik yapı ile ritim ve duygu yoğunluğu oluşturulur.', 'Turkish word order shifts focus immediately before the predicate; literary inversion elevates cadence and emotional resonance.', 'Die Fokussierung vor dem Prädikat und gezielte Inversion steuern Ausdruckskraft.'),
      examples: [
        { target: 'Dili yalnızca kurallar bütünü sananlar, sözcüklerin ardındaki insan sesini kaçırır.', translation: 'Those who mistake language for bare rules miss the human voice behind the words.' },
      ],
      commonMistakes: [
        { wrong: 'Bağlamsız aşırı süslü sözcük yığmak.', right: 'Az sözcükle yüksek anlam yoğunluğu (yalın ustalık) kurmak.', why: l('C2 ustalığı karmaşıklık değil, hedefe tam oturan berraklıktır.', 'C2 mastery values exact lucidity over ornament.', 'Meisterschaft zeigt sich in präziser Klarheit.') },
      ],
    },
    grammarQuestions: [
      { prompt: 'Türkçede bir cümlede en güçlü doğal vurgu genellikle hangi konumda bulunur?', options: ['Yüklemin hemen önünde', 'Her zaman ilk kelimede', 'Sadece bağlaçta'], correct: 'Yüklemin hemen önünde', explanation: l('Standart Türkçede odak (fokus) konumu yüklemin hemen öncesidir.', 'Default focus sits immediately before the predicate.', 'Der Fokus liegt direkt vor dem Prädikat.') },
    ],
    vocab: [
      { term: 'ima', article: '—', plural: 'imalar', ipa: '/iːˈmaː/', translation: l('örtük gönderme / ima', 'implication / hint', 'Andeutung'), example: 'Satır aralarındaki ince imayı hemen sezdi.', exampleTranslation: l('Satır arasındaki imayı sezdi.', 'She immediately sensed the subtle hint.', 'Erkannte die feine Andeutung.'), topic: 'rhetoric' },
      { term: 'berraklık', article: '—', plural: '—', ipa: '/berraːkˈɫɯk/', translation: l('düşünce/anlatım berraklığı', 'lucidity / clarity', 'Klarheit'), example: 'Usta yazarın en belirgin özelliği anlatım berraklığıdır.', exampleTranslation: l('Anlatım berraklığı öne çıkar.', 'Lucidity marks a master writer.', 'Sprachliche Klarheit.'), topic: 'style' },
      { term: 'sezgi', article: '—', plural: 'sezgiler', ipa: '/sezˈɟi/', translation: l('dil sezgisi / içgörü', 'intuition', 'Sprachgefühl'), example: 'Dilsel sezgi geniş okuma ve canlı etkileşimle olgunlaşır.', exampleTranslation: l('Dil sezgisi etkileşimle olgunlaşır.', 'Linguistic intuition matures through reading and dialogue.', 'Sprachgefühl reift im Austausch.'), topic: 'linguistics' },
      { term: 'sentez', article: '—', plural: 'sentezler', ipa: '/senˈtez/', translation: l('sentez / bireşim', 'synthesis', 'Synthese'), example: 'Çok dilli düşünme zengin bir kavramsal sentez üretir.', exampleTranslation: l('Zengin bir sentez üretir.', 'Multilingualism creates rich synthesis.', 'Konzeptuelle Synthese.'), topic: 'academic' },
      { term: 'incelik', article: '—', plural: 'incelikler', ipa: '/indʒeˈlic/', translation: l('anlam inceliği / zarafet', 'subtlety / finesse', 'Feinheit'), example: 'İki dil arasındaki incelikleri aktarmak gerçek bir sanattır.', exampleTranslation: l('İncelikleri aktarmak sanattır.', 'Conveying subtleties is an art.', 'Feinheiten zu vermitteln ist eine Kunst.'), topic: 'culture' },
    ],
    listening: {
      title: l('Dinleme: Çok Dillilik ve Düşünce Esnekliği', 'Listening: Multilingual Cognitive Flexibility', 'Hören: Mehrsprachigkeit und Denken'),
      dialogueScript: 'Yazar: Yeni bir dilde ustalaşmak yalnızca eski düşüncelerimize yeni etiketler yapıştırmak değildir; dünyayı başka bir ritim, başka bir nezaket ve başka bir hafızayla yeniden duyumsamaktır.',
      speakerLang: 'tr-TR',
      questions: [
        { prompt: 'Yazar yeni bir dilde ustalaşmayı ne olarak tanımlıyor?', options: ['Sözcük listesi ezberlemek', 'Dünyayı başka bir ritim, nezaket ve hafızayla yeniden duyumsamak', 'Hızlı çeviri yapmak'], correct: 'Dünyayı başka bir ritim, nezaket ve hafızayla yeniden duyumsamak', explanation: l('Dil ustalığı yeni bir ritim ve kültürel duyumsama biçimi olarak tanımlanır.', 'Re-experiencing the world with a new rhythm and cultural memory.', 'Die Welt in neuem Rhythmus erfahren.') },
      ],
    },
    reading: {
      title: l('Okuma: Çevrilemezlik ve Arabuluculuk Sanatı', 'Reading: Untranslatability & the Art of Mediation', 'Lesen: Unübersetzbarkeit & Sprachmittlung'),
      passage: 'Kimi kültürel sözcüklerin başka bir dilde birebir karşılığı bulunmaz; ancak bu durum iletişimin tıkandığı değil, arabuluculuğun başladığı yerdir. C2 düzeyindeki bir konuşucu, sözcüğün duygusal atmosferini ve toplumsal bağlamını kısa bir benzetmeyle kurarak dinleyiciye anlamın bütün sıcaklığını taşır.',
      questions: [
        { prompt: 'Metne göre birebir karşılığı olmayan sözcükler neye kapı açar?', options: ['İletişimin bitmesine', 'Duygusal atmosferi ve bağlamı aktaran yaratıcı arabuluculuğa', 'Sözcüğü silmeye'], correct: 'Duygusal atmosferi ve bağlamı aktaran yaratıcı arabuluculuğa', explanation: l('Arabuluculuğun başladığı yaratıcı alan olarak görülür.', 'Creative mediation conveying emotional atmosphere and context.', 'Ausgangspunkt kreativer Sprachmittlung.') },
      ],
    },
    writing: {
      title: l('Yazma: C2 Özgün Deneme Paragrafı', 'Writing: Original C2 Turkish Essay', 'Schreiben: C2-Essay auf Türkisch'),
      prompt: l('Birden fazla dil bilmenin düşünce berraklığını ve kültürlerarası empatiyi nasıl dönüştürdüğünü özgün ve incelikli bir Türkçe ile 70+ kelimede yazın.', 'Write 70+ nuanced C2 Turkish words on how multilingualism reshapes clarity and empathy.', 'Schreibe einen differenzierten C2-Text auf Türkisch (70+ Wörter).'),
      minWords: 65,
      targetKeywords: ['dil', 'anlam', 'kültür'],
      rubricCriteria: ['Edebi berraklık ve özgünlük', 'Doğal odak/vurgu kullanımı', 'Yüksek kavramsal olgunluk'],
    },
    speaking: {
      title: l('Konuşma: Üst Düzey Doğaçlama Yorum', 'Speaking: Spontaneous C2 Reflection', 'Sprechen: Spontane C2-Reflexion'),
      roleplayContext: l('Bir kültür panelinde "bir dili gerçekten bilmek ne demektir?" sorusuna 1 dakikalık incelikli bir yanıt verin.', 'Respond thoughtfully to "What does it mean to truly know a language?" in C2 Turkish.', 'Antworte differenziert auf Türkisch.'),
      modelLines: [
        { speaker: 'You', text: 'Bir dili gerçekten bilmek, yalnızca kusursuz cümle kurmak değil; söylenmeyeni sezmek ve karşındakinin dünyasına incitmeden dokunabilmektir.' },
      ],
      checklist: ['İncelikli ve özgün ifade', 'Kusursuz tonlama ve duraklama', 'Yüksek anlatım gücü'],
    },
    mediation: {
      title: l('Arabuluculuk: Çok Dilli Kavramsal Köprü', 'Mediation: Multilingual Conceptual Bridge', 'Mediation: Mehrsprachige Begriffsbrücke'),
      sourceText: 'Kavram Notu: Türkçede "gönül", İngilizcedeki "heart" veya Almancadaki "Herz" sözcüklerinden daha geniş bir duygusal incelik, rıza ve içtenlik alanı taşır.',
      taskPrompt: l('"Gönül" kavramını İngilizce veya Almanca konuşan bir edebiyat okuruna anlam derinliğini koruyarak 3 cümlede açıklayın.', 'Mediate the Turkish concept of "gönül" to an international reader without losing its warmth and depth.', 'Vermittle das Konzept „gönül“ mit all seiner Tiefe.'),
      expectedKeyPoints: ['heart|herz|kalp', 'sincer|içten|warm|sıcak|duygu', 'rız|willing|consent|freiw'],
    },
  },
];

export function seedPhase2Content(ctx: DbContext): void {
  const { sqlite } = ctx;
  const now = new Date().toISOString();

  sqlite.exec('BEGIN');
  try {
    const insertLesson = sqlite.prepare(`
      INSERT OR IGNORE INTO lessons (id, unit_id, order_index, title_i18n_json, objective_i18n_json, grammar_note_json, status, created_at)
      VALUES (?, ?, 1, ?, ?, ?, 'PUBLISHED', ?)
    `);

    const insertActivity = sqlite.prepare(`
      INSERT OR IGNORE INTO activities (
        id, lesson_id, module_type, order_index, title_i18n_json, instructions_i18n_json,
        payload_json, transcript_locked_text, audio_asset_url, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?)
    `);

    const insertQuestion = sqlite.prepare(`
      INSERT OR IGNORE INTO questions (
        id, activity_id, order_index, question_type, prompt_json, options_json,
        correct_answer_json, explanation_i18n_json, skill_tag
      ) VALUES (?, ?, ?, 'MCQ', ?, ?, ?, ?, ?)
    `);

    const insertVocab = sqlite.prepare(`
      INSERT OR IGNORE INTO vocabulary_items (
        id, unit_id, language_id, level_code, term, article, plural, phonetic_ipa,
        translation_i18n_json, example_sentence, example_translation_i18n_json, topic_tag, audio_asset_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const pack of CURRICULUM_PACKS) {
      const unitId = `unit_${pack.unitSlug}`;
      const langId = `lang_${pack.lang}`;
      const lessonId = `les_${pack.unitSlug}_1`;

      insertLesson.run(
        lessonId,
        unitId,
        JSON.stringify(pack.lessonTitle),
        JSON.stringify(pack.lessonObjective),
        JSON.stringify(pack.grammarNote),
        now,
      );

      // 1. Vocabulary items & activity
      pack.vocab.forEach((v, idx) => {
        const vocabId = `voc_${pack.unitSlug}_${idx + 1}`;
        insertVocab.run(
          vocabId,
          unitId,
          langId,
          pack.level,
          v.term,
          v.article,
          v.plural,
          v.ipa,
          JSON.stringify(v.translation),
          v.example,
          JSON.stringify(v.exampleTranslation),
          v.topic,
          `/api/media/audio/listening/${vocabId}`,
        );
      });

      insertActivity.run(
        `act_${pack.unitSlug}_vocab`,
        lessonId,
        'VOCABULARY',
        1,
        JSON.stringify(l('Tematik Kelime Kartları & Aralıklı Tekrar', 'Thematic Flashcards & Spaced Repetition', 'Wortschatz & Intervalllernen')),
        JSON.stringify(l('Kartları çevirin, telaffuzu dinleyin ve hatırlama kalitenizi SM-2 ile işaretleyin.', 'Flip cards, listen, and rate your recall with SM-2.', 'Karten wenden, hören und mit SM-2 bewerten.')),
        JSON.stringify({ unitId, languageCode: pack.lang, levelCode: pack.level }),
        null,
        null,
        now,
      );

      // 2. Grammar activity + questions
      const gramActId = `act_${pack.unitSlug}_grammar`;
      insertActivity.run(
        gramActId,
        lessonId,
        'GRAMMAR',
        2,
        JSON.stringify(pack.grammarNote.title),
        JSON.stringify(l('Konu anlatımını inceleyin ve aşağıdaki soruları yanıtlayın.', 'Study the grammar note and answer the exercises.', 'Lies die Erklärung und löse die Übungen.')),
        JSON.stringify(pack.grammarNote),
        null,
        null,
        now,
      );
      pack.grammarQuestions.forEach((q, idx) => {
        insertQuestion.run(
          `q_${pack.unitSlug}_g${idx + 1}`,
          gramActId,
          idx + 1,
          JSON.stringify({ text: q.prompt }),
          JSON.stringify(q.options),
          JSON.stringify(q.correct),
          JSON.stringify(q.explanation),
          'GRAMMAR',
        );
      });

      // 3. Listening activity (LOCKED transcript until submission!) + questions
      const listenActId = `act_${pack.unitSlug}_listening`;
      insertActivity.run(
        listenActId,
        lessonId,
        'LISTENING',
        3,
        JSON.stringify(pack.listening.title),
        JSON.stringify(l('Önce sesi dinleyip soruları teslim edin; transkript teslimden sonra açılır.', 'Listen and submit your answers first; the transcript unlocks after submission.', 'Erst hören und abgeben — das Transkript öffnet sich danach.')),
        JSON.stringify({ speakerLang: pack.listening.speakerLang, durationSeconds: 8 }),
        pack.listening.dialogueScript,
        `/api/media/audio/listening/${listenActId}`,
        now,
      );
      pack.listening.questions.forEach((q, idx) => {
        insertQuestion.run(
          `q_${pack.unitSlug}_l${idx + 1}`,
          listenActId,
          idx + 1,
          JSON.stringify({ text: q.prompt }),
          JSON.stringify(q.options),
          JSON.stringify(q.correct),
          JSON.stringify(q.explanation),
          'LISTENING',
        );
      });

      // 4. Reading activity + questions
      const readActId = `act_${pack.unitSlug}_reading`;
      insertActivity.run(
        readActId,
        lessonId,
        'READING',
        4,
        JSON.stringify(pack.reading.title),
        JSON.stringify(l('Özgün metni dikkatlice okuyun ve anlama sorularını yanıtlayın.', 'Read the original passage carefully and answer.', 'Lies den Originaltext und beantworte die Fragen.')),
        JSON.stringify({ passage: pack.reading.passage }),
        null,
        null,
        now,
      );
      pack.reading.questions.forEach((q, idx) => {
        insertQuestion.run(
          `q_${pack.unitSlug}_r${idx + 1}`,
          readActId,
          idx + 1,
          JSON.stringify({ text: q.prompt }),
          JSON.stringify(q.options),
          JSON.stringify(q.correct),
          JSON.stringify(q.explanation),
          'READING',
        );
      });

      // 5. Writing activity
      insertActivity.run(
        `act_${pack.unitSlug}_writing`,
        lessonId,
        'WRITING',
        5,
        JSON.stringify(pack.writing.title),
        JSON.stringify(pack.writing.prompt),
        JSON.stringify({
          minWords: pack.writing.minWords,
          targetKeywords: pack.writing.targetKeywords,
          rubricCriteria: pack.writing.rubricCriteria,
        }),
        null,
        null,
        now,
      );

      // 6. Speaking activity
      insertActivity.run(
        `act_${pack.unitSlug}_speaking`,
        lessonId,
        'SPEAKING',
        6,
        JSON.stringify(pack.speaking.title),
        JSON.stringify(pack.speaking.roleplayContext),
        JSON.stringify({
          speakerLang: pack.listening.speakerLang,
          modelLines: pack.speaking.modelLines,
          checklist: pack.speaking.checklist,
        }),
        null,
        null,
        now,
      );

      // 7. Interaction & Mediation activity
      insertActivity.run(
        `act_${pack.unitSlug}_mediation`,
        lessonId,
        'MEDIATION',
        7,
        JSON.stringify(pack.mediation.title),
        JSON.stringify(pack.mediation.taskPrompt),
        JSON.stringify({
          sourceText: pack.mediation.sourceText,
          expectedKeyPoints: pack.mediation.expectedKeyPoints,
        }),
        null,
        null,
        now,
      );
    }

    // ===================== KARAOKE TRACKS (6 ORIGINAL SYNTHESIZED EDUCATIONAL TRACKS) =====================
    const insertKaraoke = sqlite.prepare(`
      INSERT OR IGNORE INTO karaoke_tracks (id, language_id, level_code, title, duration_seconds, bpm, audio_asset_url, synced_lines_json, license_note, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED')
    `);

    const karaokeSeeds = [
      {
        id: 'kar_de_a1_1',
        langId: 'lang_de-for-tr',
        level: 'A1',
        title: 'Guten Morgen, kleiner Schritt',
        duration: 16,
        bpm: 96,
        lines: [
          { startSec: 0, endSec: 4, text: 'Guten Morgen, hallo Welt!', translation: 'Günaydın, merhaba dünya!' },
          { startSec: 4, endSec: 8, text: 'Ich lerne Deutsch, Schritt für Schritt.', translation: 'Adım adım Almanca öğreniyorum.' },
          { startSec: 8, endSec: 12, text: 'Der Tisch, die Lampe und das Buch,', translation: 'Masa, lamba ve kitap,' },
          { startSec: 12, endSec: 16, text: 'Jeden Tag ein neuer Satz!', translation: 'Her gün yeni bir cümle!' },
        ],
      },
      {
        id: 'kar_de_b1_1',
        langId: 'lang_de-for-tr',
        level: 'B1',
        title: 'Weil wir zusammen sprechen',
        duration: 16,
        bpm: 102,
        lines: [
          { startSec: 0, endSec: 4, text: 'Obwohl der Weg manchmal steil ist,', translation: 'Yol bazen dik olsa da,' },
          { startSec: 4, endSec: 8, text: 'Bleiben wir klar und Schritt für Schritt.', translation: 'Net kalırız ve adım adım ilerleriz.' },
          { startSec: 8, endSec: 12, text: 'Weil jedes Gespräch uns sicher macht,', translation: 'Çünkü her sohbet bizi daha güvenli kılar,' },
          { startSec: 12, endSec: 16, text: 'Wächst unsere Sprache Tag für Tag.', translation: 'Dilimiz günden güne büyür.' },
        ],
      },
      {
        id: 'kar_en_a1_1',
        langId: 'lang_en-for-tr',
        level: 'A1',
        title: 'Sunny Morning Rhythm',
        duration: 16,
        bpm: 98,
        lines: [
          { startSec: 0, endSec: 4, text: 'Good morning sun, a brand new day,', translation: 'Günaydın güneş, yepyeni bir gün,' },
          { startSec: 4, endSec: 8, text: 'There is a café on my way.', translation: 'Yolumun üstünde bir kafe var.' },
          { startSec: 8, endSec: 12, text: 'I drink my tea and say hello,', translation: 'Çayımı içer ve merhaba derim,' },
          { startSec: 12, endSec: 16, text: 'With every word my skills can grow!', translation: 'Her kelimeyle becerilerim büyür!' },
        ],
      },
      {
        id: 'kar_en_b2_1',
        langId: 'lang_en-for-tr',
        level: 'B2',
        title: 'Bridges Across Voices',
        duration: 16,
        bpm: 92,
        lines: [
          { startSec: 0, endSec: 4, text: 'Despite the distance on the map,', translation: 'Haritadaki mesafeye rağmen,' },
          { startSec: 4, endSec: 8, text: 'Shared conversation fills the gap.', translation: 'Ortak sohbet boşluğu doldurur.' },
          { startSec: 8, endSec: 12, text: 'We listen first to catch the tone,', translation: 'Tonunu yakalamak için önce dinleriz,' },
          { startSec: 12, endSec: 16, text: 'And build a voice that feels our own.', translation: 'Ve kendimize ait bir ses kurarız.' },
        ],
      },
      {
        id: 'kar_tr_a1_1',
        langId: 'lang_tr-for-foreigners',
        level: 'A1',
        title: 'Antalya’da Günaydın',
        duration: 16,
        bpm: 96,
        lines: [
          { startSec: 0, endSec: 4, text: 'Günaydın Antalya, deniz mavi!', translation: 'Good morning Antalya, the sea is blue!' },
          { startSec: 4, endSec: 8, text: 'Masada çay var, hava güzel.', translation: 'There is tea on the table, the weather is lovely.' },
          { startSec: 8, endSec: 12, text: 'Sokakta selam, merhaba komşu,', translation: 'Greetings on the street, hello neighbour,' },
          { startSec: 12, endSec: 16, text: 'Türkçe konuşmak bugün çok kolay!', translation: 'Speaking Turkish feels easy today!' },
        ],
      },
      {
        id: 'kar_tr_b1_1',
        langId: 'lang_tr-for-foreigners',
        level: 'B1',
        title: 'Yağmur Yağmış Sabahında',
        duration: 16,
        bpm: 90,
        lines: [
          { startSec: 0, endSec: 4, text: 'Sabah uyandım, gece yağmur yağmış,', translation: 'I woke up — it had rained overnight,' },
          { startSec: 4, endSec: 8, text: 'Sokaklar tertemiz, güneş açmış.', translation: 'The streets are spotless, the sun came out.' },
          { startSec: 8, endSec: 12, text: 'Komşum söyledi, pazar erken açılmış,', translation: 'My neighbour said the market opened early,' },
          { startSec: 12, endSec: 16, text: 'Her yeni cümle zihnimde kalmış.', translation: 'Every new sentence stayed in my mind.' },
        ],
      },
    ];

    for (const k of karaokeSeeds) {
      insertKaraoke.run(
        k.id,
        k.langId,
        k.level,
        k.title,
        k.duration,
        k.bpm,
        `/api/media/audio/karaoke/${k.id}`,
        JSON.stringify(k.lines),
        'Original synthesized educational audio — Teachers Kingdom v2.0 (CC-BY / Original)',
      );
    }

    // ===================== CHARADES / SESSIZ SINEMA (18 ORIGINAL VECTOR CARDS) =====================
    const insertCharade = sqlite.prepare(`
      INSERT OR IGNORE INTO charades_cards (id, language_id, level_code, category, target_word, article, hints_i18n_json, svg_key, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED')
    `);

    const charadeSeeds = [
      // DE
      { id: 'chr_de_1', langId: 'lang_de-for-tr', level: 'A1', cat: 'Günlük Yaşam', word: 'Kaffee', article: 'der', svg: 'coffee', hints: l('Sıcak sabah içeceği', 'Warm morning drink', 'Heißes Morgengetränk') },
      { id: 'chr_de_2', langId: 'lang_de-for-tr', level: 'A1', cat: 'Seyahat', word: 'Zug', article: 'der', svg: 'train', hints: l('Raylarda giden toplu taşıma', 'Travels on rails', 'Fährt auf Schienen') },
      { id: 'chr_de_3', langId: 'lang_de-for-tr', level: 'A2', cat: 'Günlük Yaşam', word: 'Fahrrad', article: 'das', svg: 'bicycle', hints: l('İki tekerlekli pedalsız olmaz', 'Two wheels and pedals', 'Zwei Räder mit Pedalen') },
      { id: 'chr_de_4', langId: 'lang_de-for-tr', level: 'B1', cat: 'İletişim', word: 'Brief', article: 'der', svg: 'envelope', hints: l('Zarf içinde yazılı mesaj', 'Written message in envelope', 'Nachricht im Umschlag') },
      { id: 'chr_de_5', langId: 'lang_de-for-tr', level: 'B2', cat: 'Eğitim', word: 'Bibliothek', article: 'die', svg: 'book', hints: l('Sessiz okuma ve kitap mekânı', 'Quiet place full of books', 'Ort voller Bücher') },
      { id: 'chr_de_6', langId: 'lang_de-for-tr', level: 'C1', cat: 'İletişim', word: 'Vortrag', article: 'der', svg: 'microphone', hints: l('Topluluk önünde uzman sunumu', 'Structured public talk', 'Fachliche Präsentation') },
      // EN
      { id: 'chr_en_1', langId: 'lang_en-for-tr', level: 'A1', cat: 'Günlük Yaşam', word: 'clock', article: 'a', svg: 'clock', hints: l('Zamanı gösterir', 'Shows hours and minutes', 'Zeigt die Uhrzeit') },
      { id: 'chr_en_2', langId: 'lang_en-for-tr', level: 'A1', cat: 'Doğa', word: 'sun', article: 'the', svg: 'sun', hints: l('Antalya’da neredeyse her gün parlar', 'Shines brightly in the sky', 'Scheint hell am Himmel') },
      { id: 'chr_en_3', langId: 'lang_en-for-tr', level: 'A2', cat: 'Seyahat', word: 'airplane', article: 'an', svg: 'plane', hints: l('Gökyüzünde uzun mesafe uçar', 'Flies across countries', 'Fliegt durch die Luft') },
      { id: 'chr_en_4', langId: 'lang_en-for-tr', level: 'B1', cat: 'Doğa', word: 'umbrella', article: 'an', svg: 'rain', hints: l('Yağmurda ıslanmamak için açılır', 'Keeps you dry in rain', 'Schützt vor Regen') },
      { id: 'chr_en_5', langId: 'lang_en-for-tr', level: 'B2', cat: 'Eğitim', word: 'compass', article: 'a', svg: 'compass', hints: l('Yön bulmaya yarar', 'Points north to guide travellers', 'Zeigt die Himmelsrichtung') },
      { id: 'chr_en_6', langId: 'lang_en-for-tr', level: 'C2', cat: 'İletişim', word: 'dialogue', article: 'a', svg: 'chat', hints: l('İki taraf arasında anlam inşası', 'Reciprocal exchange of ideas', 'Wechselseitiger Austausch') },
      // TR
      { id: 'chr_tr_1', langId: 'lang_tr-for-foreigners', level: 'A1', cat: 'Günlük Yaşam', word: 'çay', article: null, svg: 'coffee', hints: l('İnce belli bardakta sıcak içecek', 'Traditional Turkish hot tea', 'Traditioneller türkischer Tee') },
      { id: 'chr_tr_2', langId: 'lang_tr-for-foreigners', level: 'A1', cat: 'Eğitim', word: 'kitap', article: null, svg: 'book', hints: l('Sayfalarını çevirip okuruz', 'Has pages you read', 'Hat Seiten zum Lesen') },
      { id: 'chr_tr_3', langId: 'lang_tr-for-foreigners', level: 'A2', cat: 'Seyahat', word: 'bisiklet', article: null, svg: 'bicycle', hints: l('Sahilde pedalla sürülür', 'Ridden along the coast', 'Fährt mit Pedalen') },
      { id: 'chr_tr_4', langId: 'lang_tr-for-foreigners', level: 'B1', cat: 'Doğa', word: 'yağmur', article: null, svg: 'rain', hints: l('Bulutlardan düşen damlalar', 'Drops falling from clouds', 'Tropfen aus den Wolken') },
      { id: 'chr_tr_5', langId: 'lang_tr-for-foreigners', level: 'B2', cat: 'İletişim', word: 'mektup', article: null, svg: 'envelope', hints: l('Zarf içinde gönderilen yazı', 'Sent inside an envelope', 'Im Umschlag verschickt') },
      { id: 'chr_tr_6', langId: 'lang_tr-for-foreigners', level: 'C1', cat: 'İletişim', word: 'sunum', article: null, svg: 'microphone', hints: l('Dinleyicilere yapılandırılmış anlatım', 'Structured presentation', 'Strukturierte Präsentation') },
    ];

    for (const c of charadeSeeds) {
      insertCharade.run(
        c.id,
        c.langId,
        c.level,
        c.cat,
        c.word,
        c.article,
        JSON.stringify(c.hints),
        c.svg,
      );
    }

    // ===================== DIJIPEDI ENCYCLOPEDIA ARTICLES =====================
    const hasTeacherUser = Boolean(
      sqlite.prepare("SELECT 1 FROM users WHERE id = 'usr_teacher_kamil'").get(),
    );
    const hasAdminUser = Boolean(
      sqlite.prepare("SELECT 1 FROM users WHERE id = 'usr_admin_demo'").get(),
    );
    const seedAuthorId = hasTeacherUser ? 'usr_teacher_kamil' : null;
    const seedApprovedBy = hasAdminUser ? 'usr_admin_demo' : null;

    const insertDijipedi = sqlite.prepare(`
      INSERT OR IGNORE INTO dijipedi_articles (
        id, slug, language_code, level_code, topic, title_i18n_json, summary_i18n_json, body_i18n_json,
        status, author_id, approved_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, ?, ?, ?)
    `);

    const dijipediSeeds = [
      {
        id: 'dij_1',
        slug: 'almancada-artikel-sistemi',
        langCode: 'de-for-tr',
        level: 'A1',
        topic: 'Dilbilgisi & Sözlük',
        title: l('Almancada Artikel Sistemi (der, die, das) Nasıl Kalıcı Öğrenilir?', 'How to Master German Articles (der, die, das)', 'Das deutsche Artikelsystem sicher lernen'),
        summary: l('Artikelleri ezber yükünden çıkarıp renk kodları, son ek ipuçları ve aralıklı tekrar ile doğal refleks hâline getirin.', 'Turn German articles into natural habit with endings, colour cues, and SM-2 repetition.', 'Artikel mit Endungen, Farben und Intervalllernen verankern.'),
        body: l('Almancada her ismin üç cinsiyetten biri vardır: eril (der), dişil (die) ve nötr (das). Tek başına kelime ezberlemek yerine ismi her zaman artikeli ve çoğuluyla birlikte (ör. der Tisch – die Tische) kaydetmek, ileride Akkusativ ve Dativ kurallarında büyük hız kazandırır. Ayrıca -ung, -heit, -keit, -tion ile biten isimlerin neredeyse tamamı "die", -chen ve -lein ile bitenler ise "das" alır.', 'Every German noun carries grammatical gender: der (masculine), die (feminine), or das (neuter). Always store nouns with their article and plural. Endings such as -ung, -heit, -keit, and -tion reliably take "die", while diminutives in -chen and -lein take "das".', 'Jedes deutsche Nomen besitzt ein Genus (der/die/das). Endungen wie -ung, -heit, -keit und -tion verlangen stets „die“, Verkleinerungsformen auf -chen/-lein stets „das“.'),
      },
      {
        id: 'dij_2',
        slug: 'turkcede-unlu-ve-unsuz-uyumu',
        langCode: 'tr-for-foreigners',
        level: 'A1',
        topic: 'Ses Bilimi & Yapı',
        title: l('Türkçede Ünlü Uyumu ve Sert Ünsüz Benzeşmesi Rehberi', 'Guide to Turkish Vowel & Consonant Harmony', 'Vokal- und Konsonantenharmonie im Türkischen'),
        summary: l('Eklemeli Türkçe yapısının kalbi olan kalın/ince ünlü uyumu ve f-s-t-k-ç-ş-h-p kuralını örneklerle kavrayın.', 'Understand front/back vowel harmony and voiceless consonant shifts at the heart of Turkish.', 'Verstehe das harmonische Suffixsystem der türkischen Sprache.'),
        body: l('Türkçede ekler kelimenin son ünlüsüne uyum sağlar. İkili uyumda kalın ünlüler (a, ı, o, u) "-a/-da/-lar", ince ünlüler (e, i, ö, ü) "-e/-de/-ler" ekini seçer. Kelime f, s, t, k, ç, ş, h, p sert ünsüzlerinden biriyle bitiyorsa ekin başındaki d sesi t sesine dönüşür: ev-de, ama mutfak-ta ve park-ta.', 'Turkish suffixes harmonise with the last vowel of the stem. In two-way harmony, back vowels (a, ı, o, u) pick -da/-lar and front vowels (e, i, ö, ü) pick -de/-ler. After voiceless consonants (f,s,t,k,ç,ş,h,p), initial d shifts to t: evde vs. mutfakta.', 'Im Türkischen passen sich Endungen dem letzten Stammvokal an: hintere Vokale → -da, vordere → -de. Nach harten Konsonanten wird d zu t (mutfakta).'),
      },
      {
        id: 'dij_3',
        slug: 'cefr-arabuluculuk-mediation-nedir',
        langCode: 'all',
        level: 'B1',
        topic: 'CEFR & Pedagoji',
        title: l('CEFR Companion Volume: Arabuluculuk (Mediation) Neden Önemlidir?', 'CEFR Companion Volume: Why Mediation Matters', 'GER-Begleitband: Warum Mediation zentral ist'),
        summary: l('Avrupa Konseyi’nin 2020 çerçevesinde dil öğrenimi artık yalnızca gramer değil; metin, kavram ve iletişim arabuluculuğudur.', 'Under the 2020 Council of Europe Companion Volume, learners act as social agents who mediate texts, concepts, and communication.', 'Sprachmittlung verbindet Texte, Konzepte und Menschen über Sprachgrenzen hinweg.'),
        body: l('Geleneksel dil öğretimi dört beceriyi (okuma, dinleme, yazma, konuşma) birbirinden kopuk görürdü. Avrupa Konseyi’nin CEFR Companion Volume (2020) yaklaşımı iletişimi Alımlama, Üretim, Etkileşim ve Arabuluculuk olarak dört modda yapılandırır. Bir duyuruyu özetlemek, teknik bir tabloyu yalınlaştırmak veya iki kültür arasındaki nezaket farkını açıklamak gerçek yaşamın en değerli dil becerileridir.', 'The 2020 CEFR Companion Volume organizes communication into Reception, Production, Interaction, and Mediation. Summarising a notice, simplifying data for a non-specialist, or bridging cultural misunderstandings reflects how real humans actually use languages.', 'Der Begleitband 2020 gliedert Sprache in Rezeption, Produktion, Interaktion und Mediation – also das aktive Überbrücken von Informations- und Kulturgrenzen.'),
      },
      {
        id: 'dij_4',
        slug: 'ingilizcede-present-perfect-mantigi',
        langCode: 'en-for-tr',
        level: 'B1',
        topic: 'Dilbilgisi & Bağlam',
        title: l('İngilizcede Present Perfect ile Past Simple Arasındaki Bağlantı', 'Bridging Past and Present: Present Perfect vs. Past Simple', 'Present Perfect vs. Past Simple im Englischen'),
        summary: l('Türkçede doğrudan tek karşılığı olmayan Present Perfect kipini zaman çizgisi ve sonuç bağlantısıyla netleştirin.', 'Master the bridge between finished past timestamps and present-linked experience.', 'Zeitpunkt vs. Gegenwartsbezug klar unterscheiden.'),
        body: l('İngilizcede Past Simple zaman çizgisinde kapanmış bir noktayı gösterir ("yesterday", "in 2022", "two hours ago"). Present Perfect ise geçmişte başlayıp bugünle bağlantısı süren deneyimleri, sonuçları veya tamamlanmamış zaman dilimlerini ("since 2022", "yet", "so far") anlatır. Bu ayrım iş görüşmeleri ve raporlamada doğallığın anahtarıdır.', 'Past Simple anchors an event in a closed past time ("two hours ago"), whereas Present Perfect connects past action to the present moment ("since 2022", "so far", "yet"). Mastering this contrast transforms workplace clarity.', 'Past Simple markiert abgeschlossene Zeitpunkte, während Present Perfect eine Brücke zur Gegenwart schlägt.'),
      },
      {
        id: 'dij_5',
        slug: 'turkcede-di-ve-mis-kanitsallik',
        langCode: 'tr-for-foreigners',
        level: 'B1',
        topic: 'Kültür & Anlam Bilimi',
        title: l('Türkçede -di ve -miş Geçmiş Zamanının Duygusal ve Bilgi Kaynağı Nüansı', 'Evidential Nuance: Turkish -di vs. -miş', 'Evidentialität im Türkischen: -di vs. -miş'),
        summary: l('Türkçe konuşurken yalnızca ne olduğunu değil, bilgiyi nasıl edindiğinizi de fiil ekiyle anlatırsınız.', 'In Turkish, your verb ending signals whether you witnessed an event or heard/realised it indirectly.', 'Türkische Vergangenheitsendungen zeigen die Informationsquelle an.'),
        body: l('Yabancılar için Türkçenin en etkileyici özelliklerinden biri kanıtsallık (evidentiality) sistemidir. Gözünüzle gördüğünüz olayda "Kar yağdı" dersiniz; sabah perdeyi açıp sokakların bembeyaz olduğunu görünce "Gece kar yağmış!" diyerek şaşkınlık ve sonradan fark etme nüansını tek ekle aktarırsınız.', 'One of Turkish’s most expressive features is evidentiality: "-di" states direct observation, while "-miş" conveys hearsay, storytelling, or sudden realisation upon noticing evidence.', '„-di“ berichtet von eigener Beobachtung, während „-miş“ Hörensagen, Erzählung oder plötzliches Bemerken ausdrückt.'),
      },
      {
        id: 'dij_6',
        slug: 'almancada-modal-partikuller-ve-nezaket',
        langCode: 'de-for-tr',
        level: 'C1',
        topic: 'Kültür & İletişim',
        title: l('Almancada Modal Partiküller (doch, mal, ja, wohl) ve İletişim Tonu', 'German Modal Particles & Pragmatic Tone', 'Modalpartikeln und kommunikative Wirkung'),
        summary: l('C1–C2 düzeyinde Almancayı robotik olmaktan çıkarıp doğal ve incelikli kılan küçük sözcüklerin sırrı.', 'Discover how tiny unstressed particles soften requests and convey nuance at C1–C2.', 'Wie kleine Partikeln dem Deutschen Natürlichkeit und Feinheit verleihen.'),
        body: l('"Öffne das Fenster!" ile "Mach doch mal das Fenster auf!" arasında dilbilgisi değil, iletişim sıcaklığı farkı vardır. "mal" ricayı yumuşatır, "doch" dostça davet katar, "wohl" temkinli tahmin bildirir. C1 ve C2 düzeyinde bu incelikleri tanımak hem dinleme hem konuşma doğallığını zirveye taşır.', 'Compare "Öffne das Fenster!" with "Mach doch mal das Fenster auf!" — "mal" softens a request, "doch" adds friendly warmth, and "wohl" expresses measured probability. Mastering modal particles unlocks natural C1–C2 fluency.', 'Partikeln wie „mal“, „doch“ oder „wohl“ verändern nicht den Sachinhalt, aber entscheidend den Tonfall und die Höflichkeit.'),
      },
    ];

    for (const d of dijipediSeeds) {
      insertDijipedi.run(
        d.id,
        d.slug,
        d.langCode,
        d.level,
        d.topic,
        JSON.stringify(d.title),
        JSON.stringify(d.summary),
        JSON.stringify(d.body),
        seedAuthorId,
        seedApprovedBy,
        now,
        now,
      );
    }

    sqlite.exec('COMMIT');
  } catch (err) {
    sqlite.exec('ROLLBACK');
    throw err;
  }
}
