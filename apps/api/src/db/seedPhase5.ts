import type { DbContext } from './connection.js';

interface FfcBookSeed {
  id: string;
  slug: string;
  languageCode: 'en-for-tr' | 'de-for-tr' | 'tr-for-foreigners';
  levelBand: 'A1-A2' | 'B1+';
  editionLocale: 'tr' | 'en' | 'de';
  title: string;
  subtitle: string;
  sampleTopic: string;
  grammarPrompt: string;
  grammarOptions: string[];
  grammarAnswer: string;
  vocabPrompt: string;
  vocabOptions: string[];
  vocabAnswer: string;
  readingText: string;
  readingQuestion: string;
  readingAnswer: string;
  listeningScript: string;
  listeningAnswer: string;
  sampleRule: string;
  sampleBlankPrompt: string;
  sampleBlankOptions: string[];
  sampleBlankAnswer: string;
  errorPrompt: string;
  errorOptions: string[];
  errorAnswer: string;
  evaluationGuide: string;
}

const FFC_BOOKS: FfcBookSeed[] = [
  {
    id: 'ffc_en_a1a2',
    slug: 'en-a1-a2-tr',
    languageCode: 'en-for-tr',
    levelBand: 'A1-A2',
    editionLocale: 'tr',
    title: 'First Free Class — İngilizce A1–A2 (TR Baskı)',
    subtitle: '9 Aşama / 60 Alt Başlık · Süre sınırı yok · Devam zorunluluğu yok',
    sampleTopic: 'There is / There are (Nesne ve Konum Bildirme)',
    grammarPrompt: '3.2 Dil Bilgisi — Doğru fiili seçin: "She (work / works) every day."',
    grammarOptions: ['work', 'works'],
    grammarAnswer: 'works',
    vocabPrompt: '3.3 Kelime — Doğru kelimeyi seçin: "I drink (water / chair) every morning."',
    vocabOptions: ['water', 'chair'],
    vocabAnswer: 'water',
    readingText: 'My name is Ali. I live in Antalya. I work in a hotel. I start work at nine.',
    readingQuestion: '3.4 Okuma — Ali nerede çalışıyor ve işe saat kaçta başlıyor?',
    readingAnswer: 'Ali bir otelde çalışıyor (in a hotel) ve işe saat dokuzda (at nine) başlıyor.',
    listeningScript: "Your appointment is on Tuesday at ten o'clock.",
    listeningAnswer: 'Tuesday (Salı), ten o’clock (10:00).',
    sampleRule: 'Tekil ve sayılamayan isimler için "There is", çoğul isimler için "There are" kullanılır.',
    sampleBlankPrompt: '5.5 Alıştırma — Tamamlayın: "There ___ two windows in the room."',
    sampleBlankOptions: ['is', 'are'],
    sampleBlankAnswer: 'are',
    errorPrompt: '5.6 Hata Düzeltme — Düzeltin: "There are a book on the desk."',
    errorOptions: ['There is a book on the desk.', 'There are books on a desk.'],
    errorAnswer: 'There is a book on the desk.',
    evaluationGuide: 'Tek puandan yargı vermek yerine iki güçlü yön ve iki öncelikli odak kaydedin.',
  },
  {
    id: 'ffc_en_b1plus',
    slug: 'en-b1-plus-en',
    languageCode: 'en-for-tr',
    levelBand: 'B1+',
    editionLocale: 'en',
    title: 'First Free Class — English B1+ (EN Edition)',
    subtitle: '9 Stages / 60 Sections · No time limit · No obligation to continue',
    sampleTopic: 'Present Perfect vs. Past Simple',
    grammarPrompt: '3.2 Grammar — Choose the right form: "I (lived / have lived) in Antalya since 2022."',
    grammarOptions: ['lived', 'have lived'],
    grammarAnswer: 'have lived',
    vocabPrompt: '3.3 Vocabulary — Natural verb: "Could you (attend / assist) the client meeting on Thursday?"',
    vocabOptions: ['attend', 'assist'],
    vocabAnswer: 'attend',
    readingText: 'Selin joined a software company in Munich last March. Over the past six months, daily stand-up calls have made her much more confident.',
    readingQuestion: '3.4 Reading — When did Selin join and what built her confidence?',
    readingAnswer: 'Last March; daily stand-up calls over the past six months built her confidence.',
    listeningScript: 'Hi everyone, quick update: our Tuesday client meeting has been moved to Thursday at two thirty in the afternoon.',
    listeningAnswer: 'Thursday, 2:30 PM.',
    sampleRule: 'Use Past Simple for finished specific past times; Present Perfect for experience or unfinished time.',
    sampleBlankPrompt: '5.5 Practice — Complete: "___ you ___ the report yet?"',
    sampleBlankOptions: ['Did ... finish', 'Have ... finished'],
    sampleBlankAnswer: 'Have ... finished',
    errorPrompt: '5.6 Error Correction — Fix: "She has sent the email two hours ago."',
    errorOptions: ['She sent the email two hours ago.', 'She has been sending the email two hours ago.'],
    errorAnswer: 'She sent the email two hours ago.',
    evaluationGuide: 'Note tense contrast, natural flow, intelligible pronunciation, two strengths, and two next targets.',
  },
  {
    id: 'ffc_de_a1a2',
    slug: 'de-a1-a2-tr',
    languageCode: 'de-for-tr',
    levelBand: 'A1-A2',
    editionLocale: 'tr',
    title: 'First Free Class — Almanca A1–A2 (TR Baskı)',
    subtitle: '9 Aşama / 60 Alt Başlık · Süre sınırı yok · Devam zorunluluğu yok',
    sampleTopic: '„Es gibt“ + Akkusativ (-i hâli)',
    grammarPrompt: '3.2 Dil Bilgisi — Doğru fiili seçin: "Anna (arbeite / arbeitet) jeden Tag."',
    grammarOptions: ['arbeite', 'arbeitet'],
    grammarAnswer: 'arbeitet',
    vocabPrompt: '3.3 Kelime — Doğru ifadeyi seçin: "Ich trinke jeden Morgen (Wasser / einen Stuhl)."',
    vocabOptions: ['Wasser', 'einen Stuhl'],
    vocabAnswer: 'Wasser',
    readingText: 'Ich heiße Ali. Ich wohne in Antalya. Ich arbeite in einem Hotel. Ich fange um neun Uhr an zu arbeiten.',
    readingQuestion: '3.4 Okuma — Wo arbeitet Ali? Wann fängt er an?',
    readingAnswer: 'Ali arbeitet in einem Hotel und fängt um neun Uhr an.',
    listeningScript: 'Dein Termin ist am Dienstag um zehn Uhr.',
    listeningAnswer: 'Dienstag (Salı), zehn Uhr (10:00).',
    sampleRule: '„Es gibt“ yapısından sonra her zaman Akkusativ gelir (der Tisch → einen Tisch).',
    sampleBlankPrompt: '5.5 Alıştırma — Tamamlayın: "Es gibt ___ Tisch." (der Tisch)',
    sampleBlankOptions: ['ein', 'einen'],
    sampleBlankAnswer: 'einen',
    errorPrompt: '5.6 Hata Düzeltme — Düzeltin: "Es gibt kein Stuhl im Zimmer."',
    errorOptions: ['Es gibt keinen Stuhl im Zimmer.', 'Es gibt keine Stuhl im Zimmer.'],
    errorAnswer: 'Es gibt keinen Stuhl im Zimmer.',
    evaluationGuide: 'Mesajın anlaşılırlığı, fiil çekimi ve artikel farkındalığını gözlemleyip iki güçlü yön kaydedin.',
  },
  {
    id: 'ffc_de_b1plus',
    slug: 'de-b1-plus-de',
    languageCode: 'de-for-tr',
    levelBand: 'B1+',
    editionLocale: 'de',
    title: 'Erste kostenlose Stunde — Deutsch B1+ (DE Ausgabe)',
    subtitle: '9 Phasen / 60 Abschnitte · Kein Zeitlimit · Keine Verpflichtung',
    sampleTopic: 'Nebensätze mit „weil“, „dass“ und „obwohl“',
    grammarPrompt: '3.2 Grammatik — Richtige Wortstellung: "Er bleibt zu Hause, (...)"',
    grammarOptions: ['weil er Zeit hat', 'weil er hat Zeit'],
    grammarAnswer: 'weil er Zeit hat',
    vocabPrompt: '3.3 Wortschatz — Passendes Verb: "Ich möchte einen Termin beim Arzt (vereinbaren / verabreden)."',
    vocabOptions: ['vereinbaren', 'verabreden'],
    vocabAnswer: 'vereinbaren',
    readingText: 'Deniz arbeitet seit einem Jahr als Ingenieurin in Hamburg. Weil sie jeden Tag aktiv mit ihren Kollegen spricht, fühlt sie sich heute viel sicherer.',
    readingQuestion: '3.4 Lesen — Warum fühlt sich Deniz heute sicherer?',
    readingAnswer: 'Weil sie jeden Tag aktiv mit ihren Kollegen spricht.',
    listeningScript: 'Hallo zusammen, kurze Info: Unser Termin am Dienstag wurde auf Donnerstag um vierzehn Uhr dreißig verschoben.',
    listeningAnswer: 'Donnerstag, 14:30 Uhr.',
    sampleRule: 'Nach weil, dass und obwohl steht das konjugierte Verb am Ende des Nebensatzes.',
    sampleBlankPrompt: '5.5 Übung — Ergänzen Sie: "Wir gehen spazieren, ___ es stark regnet."',
    sampleBlankOptions: ['weil', 'obwohl'],
    sampleBlankAnswer: 'obwohl',
    errorPrompt: '5.6 Fehlerkorrektur — Korrigieren Sie: "Er kommt zur Stunde, obwohl er ist sehr müde."',
    errorOptions: ['Er kommt zur Stunde, obwohl er sehr müde ist.', 'Er kommt zur Stunde, obwohl ist er sehr müde.'],
    errorAnswer: 'Er kommt zur Stunde, obwohl er sehr müde ist.',
    evaluationGuide: 'Achte auf Verbendstellung, Kasusgebrauch und Verständlichkeit; notiere zwei Stärken und zwei Schwerpunkte.',
  },
  {
    id: 'ffc_tr_a1a2',
    slug: 'tr-a1-a2-en',
    languageCode: 'tr-for-foreigners',
    levelBand: 'A1-A2',
    editionLocale: 'en',
    title: 'First Free Class — Turkish A1–A2 (EN Edition)',
    subtitle: '9 Stages / 60 Sections · No time limit · No obligation to continue',
    sampleTopic: 'Var / Yok + Locative (-da / -de / -ta / -te)',
    grammarPrompt: '3.2 Grammar — Which form means "at home" (ev = house)?',
    grammarOptions: ['evde', 'evda'],
    grammarAnswer: 'evde',
    vocabPrompt: '3.3 Vocabulary — Choose the drink: "Her sabah (su / sandalye) içiyorum."',
    vocabOptions: ['su', 'sandalye'],
    vocabAnswer: 'su',
    readingText: "Benim adım Ali. Antalya'da yaşıyorum. Bir otelde çalışıyorum. İşe saat dokuzda başlıyorum.",
    readingQuestion: '3.4 Reading — Where does Ali live/work and when does he start?',
    readingAnswer: 'He lives in Antalya, works in a hotel, and starts at nine o’clock.',
    listeningScript: 'Randevunuz salı günü saat onda.',
    listeningAnswer: 'Salı (Tuesday), saat 10:00.',
    sampleRule: 'Back vowels → -da; front vowels → -de; after hard consonants (f,s,t,k,ç,ş,h,p) d becomes t.',
    sampleBlankPrompt: '5.5 Practice — Complete: "Mutfak___ çay var mı?"',
    sampleBlankOptions: ['mutfakda', 'mutfakta'],
    sampleBlankAnswer: 'mutfakta',
    errorPrompt: '5.6 Error Correction — Fix: "Parkda çok insan var."',
    errorOptions: ['Parkta çok insan var.', 'Parkte çok insan var.'],
    errorAnswer: 'Parkta çok insan var.',
    evaluationGuide: 'Celebrate accurate greetings and vowel-harmony attempts; record initial comfort and best starting unit.',
  },
  {
    id: 'ffc_tr_b1plus',
    slug: 'tr-b1-plus-tr',
    languageCode: 'tr-for-foreigners',
    levelBand: 'B1+',
    editionLocale: 'tr',
    title: 'İlk Ücretsiz Ders — Yabancılara Türkçe B1+ (TR Baskı)',
    subtitle: '9 Aşama / 60 Alt Başlık · Süre sınırı yok · Devam zorunluluğu yok',
    sampleTopic: 'Görülen (-di) ve Duyulan / Fark Edilen (-miş) Geçmiş Zaman',
    grammarPrompt: '3.2 Dil Bilgisi — Doğru eki seçin: "Sabah pencereden baktım, gece kar (yağdı / yağmış)."',
    grammarOptions: ['yağdı', 'yağmış'],
    grammarAnswer: 'yağmış',
    vocabPrompt: '3.3 Kelime — Doğal eşleşme: "Yarın için doktordan randevu (aldım / verdim)."',
    vocabOptions: ['aldım', 'verdim'],
    vocabAnswer: 'aldım',
    readingText: "Lukas iki yıl önce iş nedeniyle İstanbul'a taşındı. Arkadaşlarıyla her gün Türkçe konuşmaya özen gösterdi; bugün toplantılarda fikirlerini rahatça ifade ediyor.",
    readingQuestion: '3.4 Okuma — Lukas bugün nasıl rahat konuşabiliyor?',
    readingAnswer: 'Arkadaşlarıyla her gün Türkçe konuşmaya özen göstermesi sayesinde.',
    listeningScript: 'Merhaba, küçük bir güncelleme: Salı günkü randevumuz perşembe öğleden sonra saat iki buçuğa alındı.',
    listeningAnswer: 'Perşembe günü, saat 14:30.',
    sampleRule: 'Bizzat yaşanan olayda -di; başkasından duyulan veya sonradan fark edilen olayda -miş kullanılır.',
    sampleBlankPrompt: '5.5 Alıştırma — Tamamlayın: "Annem söyledi, kuzenim İzmir’e taşın___."',
    sampleBlankOptions: ['dı', 'mış'],
    sampleBlankAnswer: 'mış',
    errorPrompt: '5.6 Hata Düzeltme — Düzeltin (başkasından duyuldu): "Merve geçen ay yeni bir işe girdi, bana öyle söylediler."',
    errorOptions: ['Merve geçen ay yeni bir işe girmiş, bana öyle söylediler.', 'Merve geçen ay yeni bir işe girmişti, bana öyle söylediler.'],
    errorAnswer: 'Merve geçen ay yeni bir işe girmiş, bana öyle söylediler.',
    evaluationGuide: 'Ek doğruluğu, -di/-miş nüansı ve konuşma akıcılığı için iki güçlü yön ve iki odak alanı kaydedin.',
  },
];

// Exact 9-stage / 60-section structure from First Free Class v1.0 books (7+7+9+8+8+3+6+7+5 = 60)
const STAGE_BLUEPRINT: Array<{
  stage: number;
  title: string;
  sections: Array<{ code: string; title: string; body: string; prompt: string }>;
}> = [
  {
    stage: 1,
    title: 'Tanışma',
    sections: [
      { code: '1.1', title: 'Ben kimim?', body: 'Kamil Kabar (Kamil Teacher): 2004’ten bu yana yabancı dil öğrenme ve öğretme deneyimi.', prompt: 'Öğretmen hakkında merak ettiğin bir soru yaz.' },
      { code: '1.2', title: 'Eğitim geçmişi', body: 'Dumlupınar Üni. İngiliz Dili ve Edebiyatı & Akdeniz Üni. Alman Dili ve Edebiyatı.', prompt: 'Dil öğrenme deneyimi hakkında sormak istediklerin:' },
      { code: '1.3', title: 'Öğretmenlik deneyimi', body: 'British Town Dil Okulları birebir ve küçük grup (2–4 kişi) öğretmenlik deneyimi.', prompt: 'Daha önce özel ders veya grup dersi aldın mı?' },
      { code: '1.4', title: 'Öğretim tarzı', body: 'Anlayarak, kullanarak ve tekrar ederek öğrenme. "First Free Class" ücretsiz ilk adımdır.', prompt: 'Senin için verimli bir ders nasıl olmalı?' },
      { code: '1.5', title: 'Teachers Kingdom projesi', body: 'Ders dışı pratikle canlı kalan dijital dil ekosistemi (teacherskingdom.com).', prompt: 'Dijital bir platformdan en çok ne beklersin?' },
      { code: '1.6', title: 'Akademik ve eğitim hedefleri', body: 'Eğitim teknolojileri ve öğrenciden gelen dürüst geri bildirimlerle sürekli gelişim.', prompt: 'Eklemek istediğin soru/not:' },
      { code: '1.7', title: 'Kendini tanıtabilir misin?', body: 'Adını, yaşadığın şehri, işini/eğitimini ve ilgi alanlarını baskısızca paylaş.', prompt: 'Kısa kendini tanıtma notun:' },
    ],
  },
  {
    stage: 2,
    title: 'Keşfetme',
    sections: [
      { code: '2.1', title: 'Öğrenme geçmişi', body: 'Okul, kurs, özel ders veya bireysel çalışma geçmişini belirle.', prompt: 'Bu dili daha önce ne kadar çalıştın?' },
      { code: '2.2', title: 'Motivasyon', body: 'İş, göç, eğitim, seyahat veya günlük iletişim motivasyonunu netleştir.', prompt: 'Asıl öğrenme nedenin nedir?' },
      { code: '2.3', title: 'Somut hedefler', body: 'Hedef dilde yapmak istediğin gerçek yaşam görevlerini yaz.', prompt: '3 ay sonra neleri yapabilmek istiyorsun?' },
      { code: '2.4', title: 'Öğretmenden beklentiler', body: 'Açık anlatım, daha fazla konuşma, hata analizi veya sınav pratiği.', prompt: 'Öğretmeninden en önemli beklentin:' },
      { code: '2.5', title: 'Öğrenme güçlükleri', body: 'Artikel, zaman kipleri, dinleme, telaffuz veya konuşma çekincesi.', prompt: 'Seni en çok zorlayan alan hangisi?' },
      { code: '2.6', title: 'Çalışma alışkanlıkları', body: 'Haftalık gerçekçi müsaitlik ve tekrar düzeni.', prompt: 'Haftada kaç gün ve kaç dakika ayırabilirsin?' },
      { code: '2.7', title: 'Öz değerlendirme', body: 'Kendi hissiyatını paylaş; bir sonraki aşamada görevlerle karşılaştıracağız.', prompt: 'Mevcut seviyeni nasıl değerlendiriyorsun?' },
    ],
  },
  {
    stage: 3,
    title: 'Değerlendirme',
    sections: [
      { code: '3.1', title: 'Seviye belirleme geçmişi', body: 'Önceki test sonuçları (varsa); bu aşama yargılama değil başlangıç fotoğrafıdır.', prompt: 'Önceki sınav / seviye notun (varsa):' },
      { code: '3.2', title: 'Dil bilgisi görevi', body: 'Bağlam içinde temel dilbilgisi kullanımı.', prompt: '__DYNAMIC_3_2__' },
      { code: '3.3', title: 'Kelime bilgisi görevi', body: 'Temel kelimeleri bağlam içinde seçme.', prompt: '__DYNAMIC_3_3__' },
      { code: '3.4', title: 'Okuma görevi', body: '__DYNAMIC_3_4_TEXT__', prompt: '__DYNAMIC_3_4_Q__' },
      { code: '3.5', title: 'Dinleme görevi (Metin ayrı dosyada)', body: 'Öğretmenin sesli okuyacağı kısa duyurudan gün ve saati yakala. (Dinleme metni cevap anahtarıyla birlikte ayrı saklanır.)', prompt: 'Duyduğun gün ve saati yaz:' },
      { code: '3.6', title: 'Kısa yazma', body: 'Kendi sözlerinle 3–5 kısa cümle üret.', prompt: 'Kısa yazma yanıtın:' },
      { code: '3.7', title: 'Hazırlıksız konuşma', body: 'Kısa sözlü sorularla akıcılık ve anlaşılırlık gözlemi.', prompt: 'Konuşma öz değerlendirme notun:' },
      { code: '3.8', title: 'Anlık yapıcı geri bildirim', body: 'Yazılı ve sözlü bulgular ayrı değerlendirilir.', prompt: 'İki güçlü yön ve iki odak alanı:' },
      { code: '3.9', title: 'Değerlendirme yorumu', body: 'Bu değerlendirme sürecini nasıl deneyimledin?', prompt: 'Yorumun:' },
    ],
  },
  {
    stage: 4,
    title: 'Sistemi Keşfetme',
    sections: [
      { code: '4.1', title: 'Kişiselleştirilmiş müfredat', body: 'CEFR A1–C2 can-do çerçevesinde esnek ilerleme.', prompt: 'Öncelik vermek istediğin konu:' },
      { code: '4.2', title: 'Ücretli 60 dk ders yapısı', body: 'Tekrar → konu/örnekler → uygulama ve hata analizi → özet. (First Free Class’ta süre sınırı yoktur.)', prompt: 'Dersin en faydalı bulduğun aşaması:' },
      { code: '4.3', title: 'Özgün eğitim materyalleri', body: 'Seviyeye uygun özgün metin, ses ve dijital etkinlikler.', prompt: 'Materyal tercihin:' },
      { code: '4.4', title: 'Ödev yaklaşımı', body: 'Ödev ceza değil, öğrenme hızını ayarlayan geri bildirim aracıdır.', prompt: 'Uygun haftalık ödev yükün:' },
      { code: '4.5', title: 'Gelişim takibi', body: 'Başkalarıyla değil kendi başlangıç noktanla kıyaslama.', prompt: 'Gelişimini görmek istediğin ölçüt:' },
      { code: '4.6', title: 'Free Class Ailesi (4 Format)', body: 'First (süre sınırsız tanışma), Support (öğretmen onaylı), Loyalty (10+1), Referral (arkadaş ilk ücretli ders sonrası +1).', prompt: 'Free Class Ailesi hakkında sorun/notun:' },
      { code: '4.7', title: 'Öğrenci rehberi', body: 'Bu 60 alt başlıklı kitap bağımsız rehberin olarak da kullanılabilir.', prompt: 'Tekrar bakmak istediğin bölüm:' },
      { code: '4.8', title: 'Sistem soruları', body: 'Aklındaki her noktayı netleştir.', prompt: 'Sistemle ilgili sorun:' },
    ],
  },
  {
    stage: 5,
    title: 'Deneyimleme (Örnek Ders)',
    sections: [
      { code: '5.1', title: 'Isınma ve önceki bilgi bağlantısı', body: 'Örnek ders öncesi kısa hazırlık.', prompt: 'Kısa ısınma notun:' },
      { code: '5.2', title: 'Örnek ders konusu', body: '__DYNAMIC_TOPIC__', prompt: 'Bu konu günlük hayatında nerede işine yarar?' },
      { code: '5.3', title: 'Konu anlatımı', body: '__DYNAMIC_RULE__', prompt: 'Kuralı kendi sözlerinle 1 cümlede özetle:' },
      { code: '5.4', title: 'Örnek cümleler', body: 'Bağlam içinde olumlu, olumsuz ve soru örnekleri.', prompt: 'Kendi örnek cümleni yaz:' },
      { code: '5.5', title: 'Bağımsız alıştırma', body: 'Önce yardım almadan çöz; cevap anahtarı teslimden sonra ayrı açılır.', prompt: '__DYNAMIC_5_5__' },
      { code: '5.6', title: 'Hata düzeltme', body: 'Tipik hatayı bul, nedenini anla ve düzelt.', prompt: '__DYNAMIC_5_6__' },
      { code: '5.7', title: 'Kurala bakmadan tekrar', body: 'Bugünkü temel kuralı aklından özetle.', prompt: 'Tekrar özetin:' },
      { code: '5.8', title: 'Örnek ders yorumu', body: 'Ders hızı ve anlatım netliği nasıldı?', prompt: 'Geri bildirimin:' },
    ],
  },
  {
    stage: 6,
    title: 'Bağlantı Kurma',
    sections: [
      { code: '6.1', title: 'Teachers Kingdom platformu', body: 'Kelime (SM-2), Dilbilgisi, Dinleme, Okuma, Yazma, Konuşma, Arabuluculuk, Karaoke, Scharade, Quiz ve Sınav Bankası.', prompt: 'Önce denemek istediğin platform modülü:' },
      { code: '6.2', title: 'Yardımcı ücretsiz kaynaklar', body: 'Sözlükler, kısa dinleme alışkanlığı ve telaffuz tekrarı.', prompt: 'Kullandığın veya deneyeceğin kaynak:' },
      { code: '6.3', title: 'Araç değerlendirmesi', body: 'Dijital araçları ders dışı rutine bağlama.', prompt: 'Ders dışı dijital rutin notun:' },
    ],
  },
  {
    stage: 7,
    title: 'Planlama',
    sections: [
      { code: '7.1', title: 'Kısa ve orta vadeli hedefler', body: '4 haftalık ve 3 aylık gözlemlenebilir can-do hedefleri.', prompt: '4 haftalık ilk somut hedefin:' },
      { code: '7.2', title: 'Öğrenme yol haritası', body: 'Öncelikli beceri ve ünite sırası.', prompt: 'Öncelikli 3 konu/beceri:' },
      { code: '7.3', title: 'Haftalık ders programı', body: 'Online veya Antalya (Kepez/Konyaaltı) yüz yüze; birebir veya 2–4 kişilik küçük grup.', prompt: 'Tercih ettiğin gün, saat ve format:' },
      { code: '7.4', title: 'Bireysel çalışma rutini', body: 'Dersler arasında 10–20 dakikalık sürdürülebilir tekrar.', prompt: 'Kısa günlük tekrar planın:' },
      { code: '7.5', title: 'İlk ara kontrol tarihi', body: 'Somut bir görevle ilerleme kontrol noktası.', prompt: 'İlk kontrol tarihi / hedefi:' },
      { code: '7.6', title: 'Plan gerçekçilik onayı', body: 'Hayat tempona uymayan noktaları baştan revize edelim.', prompt: 'Plan hakkındaki yorumun:' },
    ],
  },
  {
    stage: 8,
    title: 'Anlaşma',
    sections: [
      { code: '8.1', title: 'Şeffaf ücretler ve süre', body: 'First Free Class: 0 TL, süre sınırı yok. Ücretli birebir: 500 TL / kesintisiz 60 dk. Küçük grup (2–4 kişi): kişi başı 250 TL / 60 dk.', prompt: 'Seçilen yapı (Birebir 500 TL / Grup 250 TL) ve notun:' },
      { code: '8.2', title: 'Ödeme bilgilendirmesi', body: 'Ödemeler ders/paket öncesi yazılı teyitle planlanır (çevrimiçi otomatik ödeme şu an kapalıdır).', prompt: 'Planlanan başlangıç notu:' },
      { code: '8.3', title: '24 saat iptal ve erteleme kuralı', body: 'En az 24 saat önce bildirilen değişiklik ücretsiz ertelenir; 24 saatten kısa iptal veya mazeretsiz katılmamada 60 dk hak düşer.', prompt: 'Program / iletişim notun:' },
      { code: '8.4', title: 'Öğretmenin sorumlulukları', body: 'Seviyeye uygun hazırlık, kesintisiz 60 dk verimli ders, saygılı ve yapıcı geri bildirim.', prompt: 'İletişim kanalı tercihin (+90 505 099 07 43):' },
      { code: '8.5', title: 'Öğrencinin sorumlulukları', body: 'Dürüst katılım, bağımsız deneme, anlamadığında sorma ve değişiklikleri ≥24 saat önce bildirme.', prompt: 'Düzenli uygulayacağın bir sorumluluk:' },
      { code: '8.6', title: 'Free Class Ailesi teyidi', body: 'First (1 kez, süresiz), Support (öğretmen onaylı), Loyalty (10 ücretli ders → +1), Referral (arkadaş ilk ücretli ders → +1).', prompt: 'Free Class kurallarıyla ilgili notun:' },
      { code: '8.7', title: 'Şeffaflık onayı', body: 'Tüm koşullar netleşmeden ücretli derse başlama taahhüdü verilmez.', prompt: 'Son soru veya önerin:' },
    ],
  },
  {
    stage: 9,
    title: 'Karar Verme',
    sections: [
      { code: '9.1', title: '9 aşamanın genel özeti', body: 'Tanışma, keşif, değerlendirme, sistem, örnek ders, platform, plan ve anlaşma özeti.', prompt: 'Senin için en çok ne netleşti?' },
      { code: '9.2', title: 'Son sorular', body: 'Baskı değil tam açıklık amaçlanır.', prompt: 'Kalan son sorun:' },
      { code: '9.3', title: 'Dürüst öğrenci geri bildirimi', body: 'Devam kararından bağımsız olarak geri bildirimin çok değerlidir.', prompt: 'First Free Class deneyimin nasıldı?' },
      { code: '9.4', title: 'Özgür karar', body: 'Devam et, 24–48 saat düşün veya devam etme — devam etmezsen sıfır ücret ve yükümlülük.', prompt: 'Kararın (Devam / Düşüneceğim / Şimdilik Hayır):' },
      { code: '9.5', title: 'Sonraki adımlar', body: 'Devam kararı varsa ilk ders günü, konusu ve hazırlık notu.', prompt: 'Sonraki ders tarihi ve hazırlık notu:' },
    ],
  },
];

export function seedPhase5FfcAndOperations(ctx: DbContext): void {
  const { sqlite } = ctx;
  const now = new Date().toISOString();

  sqlite.exec('BEGIN');
  try {
    const insBook = sqlite.prepare(`
      INSERT OR IGNORE INTO ffc_books (id, slug, language_code, level_band, edition_locale, title, subtitle, sample_topic, version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'v1.0')
    `);

    const insSection = sqlite.prepare(`
      INSERT OR IGNORE INTO ffc_sections (
        id, book_id, stage_number, section_code, order_index, stage_title, section_title,
        body_text, prompt_text, interactive_type, options_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insKey = sqlite.prepare(`
      INSERT OR IGNORE INTO ffc_answer_keys (id, book_id, listening_script_3_5, answers_json, evaluation_guide)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const book of FFC_BOOKS) {
      insBook.run(
        book.id,
        book.slug,
        book.languageCode,
        book.levelBand,
        book.editionLocale,
        book.title,
        book.subtitle,
        book.sampleTopic,
      );

      let orderIdx = 1;
      for (const stage of STAGE_BLUEPRINT) {
        for (const sec of stage.sections) {
          let bodyText = sec.body;
          let promptText = sec.prompt;
          let interactiveType: 'TEXT' | 'MCQ' | 'READING' | 'LISTENING_PROMPT' | 'ERROR_CORRECTION' = 'TEXT';
          let optionsJson: string | null = null;

          if (sec.code === '3.2') {
            promptText = book.grammarPrompt;
            interactiveType = 'MCQ';
            optionsJson = JSON.stringify(book.grammarOptions);
          } else if (sec.code === '3.3') {
            promptText = book.vocabPrompt;
            interactiveType = 'MCQ';
            optionsJson = JSON.stringify(book.vocabOptions);
          } else if (sec.code === '3.4') {
            bodyText = book.readingText;
            promptText = book.readingQuestion;
            interactiveType = 'READING';
          } else if (sec.code === '3.5') {
            interactiveType = 'LISTENING_PROMPT';
          } else if (sec.code === '5.2') {
            bodyText = `Örnek ders konusu: ${book.sampleTopic}`;
          } else if (sec.code === '5.3') {
            bodyText = book.sampleRule;
          } else if (sec.code === '5.5') {
            promptText = book.sampleBlankPrompt;
            interactiveType = 'MCQ';
            optionsJson = JSON.stringify(book.sampleBlankOptions);
          } else if (sec.code === '5.6') {
            promptText = book.errorPrompt;
            interactiveType = 'ERROR_CORRECTION';
            optionsJson = JSON.stringify(book.errorOptions);
          }

          insSection.run(
            `fsec_${book.id}_${sec.code.replace('.', '_')}`,
            book.id,
            stage.stage,
            sec.code,
            orderIdx++,
            stage.title,
            sec.title,
            bodyText,
            promptText,
            interactiveType,
            optionsJson,
          );
        }
      }

      insKey.run(
        `fkey_${book.id}`,
        book.id,
        book.listeningScript,
        JSON.stringify({
          '3.2': book.grammarAnswer,
          '3.3': book.vocabAnswer,
          '3.4': book.readingAnswer,
          '3.5': book.listeningAnswer,
          '5.5': book.sampleBlankAnswer,
          '5.6': book.errorAnswer,
        }),
        book.evaluationGuide,
      );
    }

    // Seed initial tutoring profile for demo student ONLY if demo student exists (never in production)
    const hasDemoStudent = Boolean(
      sqlite.prepare("SELECT 1 FROM users WHERE id = 'usr_student_demo'").get(),
    );
    if (hasDemoStudent) {
      sqlite
        .prepare(
          `INSERT OR IGNORE INTO student_tutoring_profiles (
            id, user_id, language_code, current_level, preferred_format, lesson_mode,
            purchased_credits, completed_paid_count, remaining_credits, referral_code,
            status, notes, created_at, updated_at
          ) VALUES ('stp_demo_student', 'usr_student_demo', 'de-for-tr', 'A1', 'ONLINE', 'ONE_TO_ONE', 0, 0, 0, 'REF-DEMO1', 'ACTIVE', 'Demo öğrenci takip profili', ?, ?)`,
        )
        .run(now, now);

      sqlite
        .prepare(
          `INSERT OR IGNORE INTO free_class_ledger (id, student_id, kind, delta, reason, created_at)
           VALUES ('fcl_demo_first', 'usr_student_demo', 'FIRST', 1, 'Yeni öğrenci First Free Class hakkı (süre sınırı yok)', ?)`,
        )
        .run(now);
    }

    sqlite.exec('COMMIT');
  } catch (err) {
    sqlite.exec('ROLLBACK');
    throw err;
  }
}
