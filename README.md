# Teachers Kingdom Education Universe v2.0

**Teachers Kingdom Education Universe v2.0**, dijital dil öğrenme platformunu (Türklere İngilizce, Türklere Almanca, Yabancılara Türkçe — A1–C2 CEFR), ölçme-değerlendirmeyi, yapay zekâ destekli kişisel eğitmeni, Öğretmen Stüdyosu ve Yönetici Panelini, First Free Class dijital kitap sistemini ve hibrit özel ders operasyonlarını tek çatıda birleştiren bağımsız, tam işlevli TypeScript web uygulamasıdır.

> **Önemli Güvence:** Bu kod tabanı (`teachers-kingdom-v2/`) tamamen bağımsızdır. Mevcut canlı `teacherskingdom.com` sitesine ve çalışma alanındaki orijinal `Teachers Kingdom/` kaynak dosyalarına dokunulmamıştır.

---

## 1. Kapsam ve Pedagojik Mimari

### Diller ve CEFR (18 Öğrenme Yolu · Pre-A1 Yok)
- **3 Dil Kolu:** Türklere İngilizce (`en-for-tr`), Türklere Almanca (`de-for-tr`), Yabancılara Türkçe (`tr-for-foreigners`).
- **6 CEFR Seviyesi:** `A1`, `A2`, `B1`, `B2`, `C1`, `C2`. **Pre-A1 kesinlikle yoktur** — hem veritabanı `CHECK` kısıtında hem Zod şemalarında hem tüm API uçlarında engellenir.
- **18 Bağımsız Öğrenme Yolu:** Her bir yol Avrupa Konseyi **CEFR Companion Volume (2020)** dört iletişim moduna (**Alımlama / Reception**, **Üretim / Production**, **Etkileşim / Interaction**, **Arabuluculuk / Mediation**) göre özgün çekirdek ünite, ders, dilbilgisi anlatımı, 5+ tematik kelime kartı ve 7 etkileşimli etkinlikle doldurulmuştur.
- **Dürüst Kapsam Beyanı:** 18 öğrenme yolunun tamamı çalışır, gerçek ve veritabanına kayıtlı çekirdek örnek müfredatla (`SAMPLE_CORE`) gelir; tam kapsamlı (yüzlerce saatlik) A1–C2 ders kitaplarının tamamı tek seferde üretilmemiştir. Bunun yerine öğretmen ve yöneticilerin **Öğretmen Stüdyosu → Yönetici Onay Kuyruğu** akışıyla yeni özgün ünite, soru, sınav ve Dijipedi makalesi ekleyebileceği tam işlevli içerik yönetim sistemi (CMS) teslim edilmiştir.
- **Bağımsız Arayüz Dili:** `TR`, `EN`, `DE` arayüz dilleri öğrenilen dilden tamamen bağımsız olarak anında değiştirilebilir.

### 14 Çalışan Öğrenme Modülü
1. **Kelime (`/kelime` & Ünite içi):** Tematik sözlük, flashcard, artikel/çoğul/IPA, telaffuz ve kalıcı **SM-2 Aralıklı Tekrar**.
2. **Dilbilgisi:** Özgün konu anlatımları, karşılaştırmalı örnekler, sık hatalar ve anında doğrulamalı uygulamalar.
3. **Dinleme:** Sunucuda üretilen telifsiz özgün WAV sesler + anlama soruları + **teslim sonrası açılan kilitli transkript**.
4. **Okuma:** Seviyeye özel özgün metinler, anlama ve yorumlama soruları.
5. **Yazma:** Özel karakter araç çubuklu editör (`ä ö ü ß ç ğ ı İ ö ş ü`), sıfır API maliyetli beceri bazlı ön değerlendirme ve öğretmen incelemesi.
6. **Konuşma:** Ayrı `MICROPHONE_RECORDING` kullanıcı iznine bağlı tarayıcı ses kaydı (`MediaRecorder`), telaffuz ve diyalog rol yapma (izin verilmezse mikrofonsuz rehberli modla sorunsuz çalışır).
7. **Etkileşim ve Arabuluculuk (Mediation):** Metin özetleme, açıklama ve diller/kültürler arası bilgi aktarma görevleri.
8. **Karaoke (`/karaoke`):** Özgün sentezlenmiş melodik/ritmik WAV sesler ile gerçek zamanlı senkronize metin ve hız/satır kontrolü.
9. **Scharade / Sessiz Sinema (`/scharade`):** Özgün vektörel SVG illüstrasyonlar, CEFR A1–C2 ve kategori filtresi, zamanlayıcı ve puanlama.
10. **Arena (`/arena`):** Seviyeye uygun zamana karşı yarışmalar ve yalnızca gerçek kullanıcı denemelerinden oluşan skor tablosu (18 yaş altı kullanıcılar anonimleştirilir).
11. **Quiz Merkezi (`/quiz`):** Dil, seviye (`A1–C2`) ve beceri filtreleri; Öğrenme Modu & Sınav Modu.
12. **Sınav Bankası (`/sinav-bankasi`):** Seviye belirleme ve süreli seviye sınavları, **sunucu tarafı güvenli cevap anahtarı** (teslim öncesi istemciye gönderilmez), beceri kırılımlı rapor.
13. **Dijipedi (`/dijipedi`):** Aranabilir dil ve kültür ansiklopedisi, favorileme ve sesli okuma.
14. **Persönlicher Trainer (`/egitmen`):** Öğrencinin seviyesine, gerçek hata geçmişine (`mistakes`) ve hedeflerine göre **tek soru → cevap bekleme → gerekçeli geri bildirim** döngüsü; sıfır API maliyetli varsayılan pedagojik motor + sunucu tarafı opsiyonel LLM adaptörü; üretilen öneriler öğretmen onay/düzenleme denetimine açıktır.

### Roller, Özel Ders ve First Free Class Sistemi
- **Öğrenci Paneli (`/panel`):** 18 yol ilerleme matrisi, Hatalarım (çözüldü işaretleme), Favoriler, Sınavlarım, Sınıflarım (davet koduyla katılım), Ödevlerim ve öğretmen onaylı AI önerileri.
- **Öğretmen Stüdyosu (`/ogretmen`):** Özgün ünite/Dijipedi/sınav/soru üretimi, sınıf & benzersiz `TK-XXXXXX` davet kodu üretimi, ödev oluşturma & değerlendirme, öğrenci analitiği, AI öneri onayı/düzenlemesi ve gerçek birebir hizmet seviyelerinin dijital A1–C2 kapsamından ayrı yönetimi.
- **Yönetici Paneli (`/yonetim`):** Kullanıcı/rol yönetimi, içerik onay kuyruğu (`PENDING_REVIEW` → `PUBLISHED`/`REJECTED`), hata bildirimleri (`bug_reports`) ve birebir/grup fiyat yönetimi.
- **Özel Ders Tanıtım & Başvuru (`/ozel-ders`):** Kamil Teacher, Antalya (Kepez/Konyaaltı) yüz yüze & Online, birebir `500 TL / kesintisiz 60 dk`, 2–4 kişilik küçük grup `kişi başı 250 TL / 60 dk`, iletişim/WhatsApp `+90 505 099 07 43`, şeffaf paket hesaplayıcı, SSS ve veritabanı kayıtlı çalışan başvuru formu. *(Online tahsilat ve gerçek ödeme entegrasyonu kapalıdır.)*
- **First Free Class (`/first-free-class`):** **Süre sınırı ve devam zorunluluğu yok** (`is_untimed = true`, `duration_minutes = null`); **9 aşama, 60 alt başlık, 6 dijital öğrenci kitabı** (`EN A1–A2 TR`, `EN B1+ EN`, `DE A1–A2 TR`, `DE B1+ DE`, `TR A1–A2 EN`, `TR B1+ TR`) ve teslim/öğretmen onayı sonrası açılan **6 ayrı cevap anahtarı + 3.5 dinleme metni**.
- **Ders Operasyonları (`/operasyon`):** Randevu, **24 saat iptal/erteleme kuralı**, 4'lü **Free Class Ailesi** (`First`, öğretmen onaylı `Support`, 10 tamamlanmış ücretli ders sonrası otomatik `Loyalty +1`, yönlendirilen arkadaş ilk ücretli dersini tamamlayınca otomatik `Referral +1`) ve manuel öğrenci/gelir takibi.

---

## 2. Teknoloji Yığını

- **Monorepo:** npm Workspaces (`packages/shared`, `apps/api`, `apps/web`)
- **Frontend:** React 19, TypeScript, Vite 6 (rota bazlı code-splitting), Tailwind CSS v4, React Router v7, Lucide Icons
- **Backend:** Node.js (v22+/v26), TypeScript, Hono, Zod doğrulama, `scrypt` şifre hashleme, `HttpOnly`/`SameSite=Lax` veritabanı oturumları, oran sınırlandırma (rate limiting) ve güvenlik başlıkları
- **Veritabanı:** İlişkisel SQL — Drizzle ORM + Node yerleşik `node:sqlite` (WAL modu, `PRAGMA foreign_keys=ON`, sıfır native derleme bağımlılığı) — PostgreSQL'e uyumlu standart şema (bkz. [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md))
- **Testler:** Vitest (birim + API entegrasyon + güvenlik denetimi) ve Playwright (masaüstü 1440×900 + mobil 390×844 uçtan uca tarayıcı testleri)

---

## 3. Kurulum ve Çalıştırma

### Gereksinimler
- Node.js `v22.5+` (yerel ortamda `v26.15.1` ile doğrulandı)
- npm `v10+`

### Kurulum
```bash
cd teachers-kingdom-v2
cp .env.example .env
npm install
npm run db:migrate
```
*(Windows PowerShell 5.1 üzerinde betik yürütme politikası kısıtlıysa `npm.cmd` ve `npx.cmd` kullanın.)*

### Geliştirme Sunucularını Başlatma
```bash
npm run dev
# API: http://localhost:4000
# Web: http://localhost:5173
```

### Derleme ve Test Komutları
```bash
npm run build        # @tk/shared + @tk/api + @tk/web TypeScript & Vite derlemesi
npm run test         # Birim, API entegrasyon ve güvenlik testleri (Vitest)
npm run test:e2e     # Masaüstü ve mobil uçtan uca tarayıcı testleri (Playwright)
```

---

## 4. Yerel Test / Demo Hesapları

> Bu hesaplar yalnızca yerel geliştirme ve rol doğrulaması içindir; kamuya açık sayfalarda sahte öğrenci istatistiği veya uydurma başarı verisi olarak gösterilmez.

| Rol | E-posta | Şifre | Açıklama |
|---|---|---|---|
| `ADMIN` | `admin@teacherskingdom.local` | `AdminDemo!2026` | Yönetici Paneli, içerik onayı, kullanıcı/rol ve fiyat yönetimi |
| `TEACHER` | `kamil@teacherskingdom.local` | `TeacherDemo!2026` | Öğretmen Stüdyosu, sınıflar/ödevler, AI öneri onayı, operasyonlar |
| `STUDENT` | `student@teacherskingdom.local` | `StudentDemo!2026` | Öğrenci Paneli, 18 yol, sınavlar, FFC ve Persönlicher Trainer |
| `STUDENT` (`<18`) | `minor@teacherskingdom.local` | `MinorDemo!2026` | Çocuk gizliliği doğrulama hesabı (analitik kilitli kapalı, Arena anonim) |

---

## 5. Gizlilik, Telif ve Yasal Sınırlar

- **Çocuk Koruması ve Ayrı İzinler:** Mikrofon kaydı (`MICROPHONE_RECORDING`), üçüncü taraf analitik (`ANALYTICS`) ve AI koçluğu (`AI_COACHING`) ayrı kullanıcı onaylarına bağlıdır. `<18` hesaplarda üçüncü taraf analitik sunucu kuralıyla kalıcı olarak kilitli kapalıdır.
- **Özgün İçerik:** Korunan ders kitaplarından, müzikten veya resmî sınavlardan içerik kopyalanmamıştır. Karaoke ve Dinleme sesleri sunucu içi sentezleyici ile özgün üretilir; Scharade görselleri özgün vektörel SVG'dir.
- **Resmî Sertifika Uyarısı:** Sınav Bankası, seviye belirleme testleri ve Persönlicher Trainer geri bildirimleri eğitim amaçlıdır; resmî bir CEFR sertifikası yerine geçmez.
- **Ödeme ve Dağıtım:** Online tahsilat/ödeme kapalıdır (`PAYMENTS_ENABLED=false`). Canlı dağıtım ve DNS adımları için [docs/DEPLOYMENT_GUIDE.md](./docs/DEPLOYMENT_GUIDE.md) incelenmeli ve yönetici onayı beklenmelidir.
