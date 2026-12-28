# Teachers Kingdom v2.0 — Cloudflare Uygunluk, Hosting Maliyet, Ön Yayın ve Rollback Raporu

> Bu doküman yerel üretim hazırlıkları (`prep/production-readiness` branch) ve canlıya geçiş öncesi teknik fizibilite değerlendirmesini özetler. Onay olmadan hiçbir ücretli servis, canlı deployment veya DNS değişikliği yapılmaz; `PAYMENTS_ENABLED=false` kilitlidir.

## 1. Cloudflare Workers + Static Assets + D1 (+ R2) Değerlendirmesi

### Ücretsiz Plan Limitleri
- **Cloudflare Workers Free:** `100.000` istek/gün, **istek başına `10 ms` aktif CPU**, `128 MB` bellek, `50` alt istek.
- **Workers Static Assets:** Saf statik varlıklarda sınırsız/kotasız istek.
- **Cloudflare D1 Free:** `5 milyon` satır okuma/gün, `100.000` satır yazma/gün, toplam `5 GB` (`500 MB`/DB), en fazla `10` DB.
- **Cloudflare R2 Free:** `10 GB/ay` depolama, `1M` Class A / `10M` Class B işlem, `$0` egress *(ücretsiz katman için kart tanımlı olması gerekir)*.

### Kritik Güvenlik Kısıtı (Kimlik Doğrulama / Parola Karması)
- Workers Web Crypto `crypto.subtle` yalnızca `PBKDF2` destekler ve üretimde **`100.000` iterasyon üst sınırı** uygular (`scrypt`, `bcrypt`, `Argon2` yoktur). OWASP önerisi PBKDF2-SHA256 için `600.000` iterasyon veya bellek-yoğun `Argon2id`/`scrypt` olduğundan, `100.000` PBKDF2'ye inmek güvenliği zayıflatır ve **reddedilmiştir**.
- WASM `Argon2id`/`scrypt` ise Workers Free'nin `10 ms` CPU sınırını aşar.
- **Sonuç:** Güvenlikten ödün vermeden saf Workers Free (`$0/ay`) üzerinde self-hosted güçlü parola doğrulaması uygun değildir. Cloudflare'de güvenli seçenek **Workers Paid (`$5/ay`, 30 sn CPU)** + D1 + R2'dir; ancak aşağıda listelenen tam asenkron D1 + WAF + statik WAV + WASM KDF port çalışması gerekir.

### Workers + D1 İçin Gerekli Kod Değişiklikleri
1. Tüm `node:sqlite` senkron sorgularının asenkron `D1Database` / `drizzle-orm/d1` ve `env.DB.batch([...])` yapısına taşınması.
2. Bellek içi `rateLimit.ts` yerine Cloudflare WAF Rate Limiting kurallarının (veya Durable Object) kullanılması.
3. Dinamik WAV sentezinin build zamanı statik `.wav` çıktısına çevrilmesi (Static Assets) ve öğrenci konuşma kayıtları için R2 bağlanması.
4. `crypto.scryptSync` yerine Workers Paid üzerinde WASM `Argon2id`/`scrypt` (veya harici IdP).
5. `wrangler.jsonc` SPA fallback (`not_found_handling: "single-page-application"`) yapılandırması.

### Toplam Aylık Maliyet Karşılaştırması
- **Cloudflare Workers Free + D1:** `$0/ay` — **Önerilmez** (10 ms CPU + 100k PBKDF2 güvenlik kısıtı + yüksek kod port maliyeti).
- **Cloudflare Workers Paid + Static Assets + D1 + R2 Free:** `$5/ay` — Güvenli (30 sn CPU), sunucusuz; ancak kapsamlı D1/WASM kod geçişi gerekir.
- **Railway Hobby + Persistent Volume (Önerilen PaaS):** `$5/ay` (5$ kullanım kredisi dahil; +1–5 GB volume ~$0.15–0.75/ay) — **Sıfır kod yeniden yazımı**, mevcut Node `scrypt` + SQLite WAL aynen çalışır, otomatik HTTPS + geçici test adresi.
- **Hetzner Cloud CX23 (2 vCPU, 4 GB RAM, 40 GB NVMe):** `~€5.99/ay` (~`$6.50/ay`) — Sıfır kod yeniden yazımı, yüksek kapasite; Linux/Caddy bakım sorumluluğu gerektirir.
- **Render Starter + Persistent Disk:** `~$7.50–8/ay` (`$7` + `$0.25/GB`) — Always-on, sıfır kod değişikliği (Free planı kalıcı disk desteklemediği için SQLite'a uygun değildir).
- **Fly.io Micro-VM + Volume:** `~$3–6/ay` (256–512 MB RAM; kart gerekir; 2 GB RAM'de `~$20+/ay`).

## 2. Ön Yayın (`v2.teacherskingdom.com`) ve Google Workspace DNS Koruma Planı
1. İlk doğrulama sağlayıcının geçici HTTPS test adresinde (`*.up.railway.app` veya `*.workers.dev`) ayrı test veritabanı ile yapılır (0 DNS değişikliği).
2. Ardından Cloudflare DNS'te yalnızca `v2` CNAME/A kaydı eklenerek `v2.teacherskingdom.com` açılır.
3. Kök alan (`@`), `www` ve tüm **Google Workspace kayıtları (`MX`, `SPF`, `DKIM`, `DMARC`, doğrulama `TXT`)** kesinlikle değiştirilmez.
4. Staging tamamen ayrı veritabanı kullanır; `COOKIE_DOMAIN` boş bırakılarak oturum çerezleri `v2` alt alanıyla sınırlı tutulur.

## 3. Yerel Üretim Hazırlıkları (`prep/production-readiness`)
- **Demo Hesapları:** Üretimde varsayılan kapalı (`SEED_DEMO_USERS=false`), üretimde `true` verilirse fail-fast hata, üretimde `is_demo_account=1` giriş/oturum engeli, giriş ekranında demo kutusunun otomatik gizlenmesi.
- **Güvenli Yönetim CLI:** `npm run create-admin` (12+ karakter karmaşık şifre politikası, `.local`/demo e-posta reddi, `is_demo_account=0`) ve `npm run purge-demos`.
- **Oturum ve HTTP Güvenliği:** CSRF `Origin` + `Sec-Fetch-Site` doğrulaması, `POST /api/auth/logout-all`, `HSTS`/`CSP`/`Permissions-Policy`, `cf-connecting-ip` destekli rate limiter, `PAYMENTS_ENABLED=false` fail-fast kilidi.
- **Responsive UI:** 1280px üst menü taşması gruplanmış erişilebilir açılır menülerle (`Modüller & Sınav`, `Paneller`) çözüldü; `1024×768`, `1280×800`, `1440×900` ve `390×844` görünümlerde sıfır taşma ve sıfır kırpılma doğrulandı.
- **Docker/Caddy:** Seçilecek hosting kesinleşene kadar bilinçli olarak eklenmedi.

## 4. Canlı Geçiş Öncesi Yedekleme, Veri Aktarımı ve Veri Kayıpsız Rollback
1. **Canlı V1 Yedekleri:** Cloudflare DNS zone export (Google Workspace MX/SPF/DKIM/DMARC dahil), ChatGPT Sites kaynak/medya arşivi ve mevcut tüm form/veri kayıtları SHA-256 ile doğrulanır.
2. **Yedek & Restore Tatbikatı:** Geçiş öncesi SQLite `VACUUM INTO` ile atomik yedek alınır, `PRAGMA integrity_check;` ve ayrı test DB'ye geri yükleme doğrulaması yapılır.
3. **Veri Kayıpsız Rollback:** Rollback gerekirse yalnızca ana alan yönlendirmesi eski canlıya döndürülür; **V2 veritabanı asla silinmez veya üzerine yazılmaz**. `T_cutover`–`T_rollback` arasındaki tüm yeni kayıtlar (`users`, `tutoring_applications`, `ffc_sessions`, `lesson_bookings`, `free_class_ledger`, `activity_attempts`, `exam_attempts`, `bug_reports`) salt-okunur V2 DB'den `VACUUM INTO` + JSON/CSV delta çıktısıyla korunarak bir sonraki geçişe taşınır.
