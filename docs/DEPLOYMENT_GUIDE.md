# Güvenli ve Düşük Maliyetli Dağıtım Yönergesi (Deployment Guide)

> **Not:** Bu belge yalnızca hazırlık yönergesidir. Mevcut canlı `teacherskingdom.com` sitesinde veya DNS kayıtlarında onayınız olmadan hiçbir değişiklik yapılmamıştır.

## 1. Düşük Maliyetli Önerilen Topoloji
- **Tek Sunucu / Konteyner (Örn. €4–6/ay Linux VPS veya PaaS):**
  - `apps/web` statik derlemesi (`dist/`) Nginx veya Caddy ters vekil (otomatik Let's Encrypt HTTPS) ile sunulur.
  - `/api/*` istekleri yerel `127.0.0.1:4000` üzerindeki Node.js (`apps/api`) sürecine yönlendirilir.
  - Veritabanı başlangıçta SQLite WAL (`./data/teachers-kingdom.db`) + günlük şifreli yedekleme ile 0 TL ek maliyetle çalışır; trafik arttığında yönetilen PostgreSQL'e geçilebilir.

## 2. Üretim Öncesi Zorunlu Güvenlik Kontrol Listesi
1. `.env` dosyasını yalnızca sunucuda oluşturun (asla Git'e eklemeyin):
   - `NODE_ENV=production`
   - `SESSION_SECRET`: En az 64 karakter kriptografik rastgele değer (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - `WEB_ORIGIN`: Gerçek HTTPS alan adınız (örn. `https://v2.teacherskingdom.com`)
   - `PAYMENTS_ENABLED=false` (ödeme onayı verilene kadar kapalı)
2. Demo hesapları (`is_demo_account = 1`) üretimde silin veya güçlü gerçek parolalarla değiştirin.
3. HTTPS (TLS 1.2+) zorunlu kılın (`Secure` çerez bayrağı `NODE_ENV=production` iken otomatik etkinleşir).
4. SQLite kullanılıyorsa `sqlite3 teachers-kingdom.db ".backup ..."` komutuyla günlük otomatik yedek alın.
5. DNS geçişi öncesi yeni sürümü önce bir alt alan adında (örn. `staging.teacherskingdom.com`) test edin; mevcut canlı siteyi tam doğrulamadan değiştirmeyin.
