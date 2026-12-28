# Teachers Kingdom v2.0 — Railway Free (`0 TL`) Hazırlık, Ölçüm ve Private GitHub Rehberi

> Yalnızca yerel hazırlık ve ölçüm dokümanıdır. Dış push, deploy, ücretli abonelik veya DNS değişikliği içermez; `PAYMENTS_ENABLED=false` kilitlidir.

## 1. Railway Free Plan Özeti (`https://docs.railway.com/pricing/free-plan`)
- **Ücret:** `$0/ay`, kredi kartı gerekmez.
- **Aylık Kredi:** `$5/ay` kullanım kredisi (yeni hesaplar 30 günlük Trial ile başlar, sonra standart Free plana geçer).
- **Kaynak Limitleri:** `0.5 GB (512 MB)` RAM, `1 vCPU`, `1` Persistent Volume (`0.5 GB / 512 MB`), `10 GB` 1 Object Storage Bucket, `1 GB` ephemeral disk, `4 GB` imaj.
- **Uyku / Uyanma:** `5–10 dk` hareketsizlikte otomatik uyur (`$0` compute), gelen istekte uyanır; Persistent Volume üzerindeki SQLite WAL verileri korunur.
- **Alan Adı:** Standart Free planda otomatik HTTPS `*.up.railway.app` adresi kullanılır (özel domain `v2.teacherskingdom.com` + uyumasız çalışma + `5 GB` Volume için ileride tek tıkla Hobby `$5/ay` planına geçilebilir; sıfır kod değişikliği).

## 2. Yerel Ölçüm ve Restart Kalıcılık Sonuçları (`NODE_ENV=production`, `DATA_DIR` ayrı disk)
- **Tek Süreç (`node --import tsx src/server.ts`):** API + derlenmiş SPA (`apps/web/dist`: `587.36 KB`) tek Node sürecinde.
- **Soğuk Başlangıç:** `455–482 ms` (`< 0.5 sn`).
- **Bellek:** Boşta `68–71 MB`, yoğun yükte (36+ eşzamanlı istek + `scrypt` giriş + WAV sentez + FFC + SPA) pik **`80 MB` WorkingSet / `85 MB` Private** (`512 MB` limitin `%16,6`sı).
- **Kalıcı Disk:** Tüm 18 CEFR yolu, 126 etkinlik, 6 FFC kitabı (360 bölüm), 4 sınav, 1 gerçek admin, 2 örnek First Free Class başvurusu ve 1 FFC oturumuyla toplam **`952 KB` (`0.93 MB`)** (`512 MB` Volume limitin `%0,18`i; aktif yazmada WAL+SHM ~`73 KB`).
- **Restart & `SIGKILL` Testi:** Örnek First Free Class başvurusu (`requestedFirstFreeClass: true`) ve FFC dijital kitap oturumu hem kontrollü yeniden başlatma (`SIGTERM` + `PRAGMA wal_checkpoint(TRUNCATE)`) hem de ani kesinti (`SIGKILL` + SQLite WAL crash recovery) sonrasında eksiksiz doğrulandı (`PRAGMA integrity_check = ok`, 0 demo hesabı).

## 3. Private GitHub `teachers-kingdom-v2` ve `.gitignore` Güvenliği
- `.gitignore` tüm `.env*` (`!.env.example`), `data/`, `backups/`, `*.db*`, `*.sqlite*`, `*.pem`, `*.key`, `secrets/`, `storage/recordings/*` ve test çıktılarını engeller.
- Git geçmişinde ve mevcut indekste gerçek `.env`, `.db`, parola veya kullanıcı verisi yoktur.
- Onay verildiğinde private repo oluşturma ve Railway Free kurulumu için ortam değişkenleri:
  - `NODE_ENV=production`, `RAILPACK_NODE_VERSION=24`, `DATA_DIR=/data`, `SERVE_STATIC_WEB=true`, `TRUST_PROXY=true`, `SEED_DEMO_USERS=false`, `PAYMENTS_ENABLED=false`, `WEB_ORIGIN=https://<SUBDOMAIN>.up.railway.app`, `SESSION_SECRET=<64+ random hex>`.
  - Persistent Volume Mount Path: `/data`.
  - Yönetici oluşturma: `ADMIN_EMAIL=... ADMIN_NAME=... ADMIN_ROLE=ADMIN ADMIN_PASSWORD=... npm run create-admin`.
