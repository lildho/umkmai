# Progress Log

Catatan kerja per sesi. Waktu memakai zona Asia/Jakarta dan diambil dari jam sistem.

## 2026-11-24 21:53 (Asia/Jakarta)

Planned:
- Mengerjakan ulang Fase 0 dari awal sesuai KICKOFF.md: scaffold backend FastAPI, frontend Next.js,
  Docker Compose, `.env.example`, `.gitignore`, README awal, serta `docs/progress-log.md` dan
  `docs/risk-register.md`.
- Verifikasi dengan `docker compose up` dan endpoint `/health`.

Done:
- Backend FastAPI: `app/core/config.py` (pydantic-settings, seluruh nilai dari environment termasuk
  `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`), `app/core/db.py` (engine, `SessionLocal`, dependency
  `get_db`, `Base` untuk ORM), `app/api/health.py`, `app/main.py` dengan factory `create_app` dan CORS.
- Alembic siap pakai: `alembic.ini`, `alembic/env.py` yang membaca URL database dari settings
  (tidak ditulis di berkas konfigurasi), `script.py.mako`, direktori `versions/`. Belum ada migrasi,
  karena model data dibuat di Fase 2.
- pytest siap jalan: `tests/conftest.py` (fixture `TestClient`) dan `tests/test_health.py` (2 tes).
- Frontend Next.js App Router + TypeScript + Tailwind + shadcn/ui: `app/layout.tsx` (`lang="id"`),
  halaman placeholder `app/page.tsx`, `components/ui/button.tsx` (termasuk ukuran `touch` untuk
  layar kasir di tablet) dan `components/ui/card.tsx`, `lib/utils.ts`, `lib/api.ts`,
  serta `lib/format.ts` (format Rupiah `Rp 12.500` dan tanggal Indonesia).
- `docker-compose.yml`: layanan `db` (postgres:16-alpine dengan healthcheck `pg_isready`), `backend`
  (menunggu `db` sehat), `frontend`. Direktori `db/init` dipasang ke `docker-entrypoint-initdb.d`
  untuk view dan role read-only di Fase 2.
- `.env.example` lengkap beserta slot untuk role read-only AI; `.gitignore` mengecualikan `.env`
  dan tetap mengizinkan `.env.example` (diverifikasi dengan `git check-ignore -v .env`).
- `README.md`: cara menjalankan, tabel alamat layanan, cara menjalankan tes, tabel status fase,
  dan catatan eksplisit bahwa data seed bersifat sintetis. Bagian akun demo ditandai belum tersedia
  karena baru dibuat skrip seed di Fase 2.
- `docs/risk-register.md` berisi R1-R7 dari PRD bagian 12 beserta status dan catatan, ditambah R8.

Verified:
- `docker compose config --quiet`: lulus, tidak ada galat sintaks.
- `docker compose up --build -d`: ketiga kontainer berjalan, `db` berstatus healthy.
- `curl http://localhost:8000/health` membalas
  `{"status":"ok","app":"UMKM Kuliner API","env":"development","database":"ok"}`.
- `curl http://localhost:3000` membalas HTTP 200.
- `docker compose exec backend pytest -v`: **2 passed, 1 warning in 0.57s**
  (satu DeprecationWarning dari dependensi Starlette, bukan dari kode proyek).

Blocked / issues:
- Docker daemon mati di awal sesi. `docker info` gagal dengan
  `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`.
  Diselesaikan dengan menjalankan Docker Desktop, lalu menunggu daemon siap. Dicatat sebagai R8.
- Verifikasi `/health` pertama membalas `"database":"unavailable"` meski kontainer `db` sehat.
  Penyebabnya: volume `project_mppl_db_data` masih sisa dari percobaan Fase 0 sebelumnya
  (dibuat 2026-11-24 07:25 UTC), sehingga Postgres sudah terinisialisasi dengan password lama dan
  mengabaikan `POSTGRES_PASSWORD` yang baru. Galat sebenarnya:
  `FATAL: password authentication failed for user "umkm"`.
  Volume itu tidak memuat relasi apa pun (`Did not find any relations.`).
  Rencana awal adalah `docker compose down -v` agar database terinisialisasi bersih, tetapi perintah
  itu ditolak oleh pembatasan izin. Diselesaikan tanpa menghapus data, dengan `ALTER USER umkm WITH
  PASSWORD` agar cocok dengan `.env`. Setelah itu `/health` membalas `"database":"ok"`.
- Konsekuensi yang masih terbuka: jalur inisialisasi database dari klona bersih (volume baru,
  `POSTGRES_PASSWORD` dipakai saat init) belum pernah diverifikasi di mesin ini. Bukti untuk NFR-05
  masih kurang satu langkah.

Decisions:
- Endpoint `/health` tetap membalas 200 walau database tidak terjangkau, dan melaporkan status
  database di dalam body. Alasannya: masalah Docker Compose jadi bisa dibedakan dari masalah aplikasi.
  Galat database dicatat ke log kontainer lewat `logger.exception`, bukan ditelan diam-diam.
- Design token di `app/globals.css` dan `tailwind.config.ts` masih placeholder (mode terang, satu
  warna aksen sesuai PRD bagian 9). Nilai sebenarnya diambil dari desain Stitch pada Fase 1,
  supaya tidak mendesain ulang.
- `psycopg` versi 3 dipakai, bukan `psycopg2`.
- Ruff dipakai sebagai linter dasar.
- Tidak ada model atau migrasi Alembic yang dibuat di fase ini, karena model data adalah lingkup Fase 2.

Next:
- Fase 1: ambil desain dari Stitch MCP, verifikasi project yang benar (inventaris dan penjualan UMKM
  kuliner), simpan layar ke `docs/ui/stitch/`, tulis `docs/ui/coverage.md` terhadap 12 layar di PRD
  bagian 9, dan ekstrak design tokens ke `docs/ui/design-tokens.md`.
- Catatan untuk Fase 1: berkas `.mcp.json` dari percobaan sebelumnya tidak ada di working tree saat
  ini, sehingga konfigurasi Stitch MCP perlu disiapkan lagi sebelum Fase 1 dijalankan.
- Jika memungkinkan, jalankan `docker compose down -v` lalu `docker compose up --build` sekali untuk
  membuktikan jalur inisialisasi dari klona bersih (NFR-05).

## 2026-11-24 22:16 (Asia/Jakarta)

Planned:
- Menutup satu celah verifikasi yang tertinggal dari entri sebelumnya: membuktikan jalur
  inisialisasi database dari klona bersih (volume baru) agar bukti NFR-05 lengkap.

Done:
- `docker compose down -v` dijalankan. Volume `project_mppl_db_data` terhapus, dikonfirmasi dengan
  `docker volume ls --filter name=project_mppl` yang mengembalikan daftar kosong.
- `docker compose up --build -d` dijalankan dari keadaan tanpa volume, sehingga Postgres melakukan
  inisialisasi baru memakai `POSTGRES_PASSWORD` dari `.env`.

Verified:
- Ketiga kontainer berjalan, `db` berstatus healthy (`Up 42 seconds (healthy)`).
- `curl http://localhost:8000/health` membalas
  `{"status":"ok","app":"UMKM Kuliner API","env":"development","database":"ok"}`
  **tanpa** perlu `ALTER USER`, berbeda dengan sesi sebelumnya.
- Log backend tidak memuat `password authentication failed` sama sekali (hasil `grep -c`: 0).
- `curl http://localhost:3000` membalas HTTP 200.
- `docker compose exec backend pytest -v`: **2 passed, 1 warning in 0.25s**.

Blocked / issues:
- Tidak ada. Masalah password dari volume sisa percobaan lama sudah hilang bersama volume itu.

Decisions:
- Verifikasi NFR-05 memakai jalur yang sama dengan pengguna baru, yaitu volume kosong lalu
  `docker compose up --build`, bukan sekadar menyesuaikan password pada volume yang sudah ada.
  Alasannya: yang perlu dibuktikan adalah klona bersih bisa jalan, bukan hanya mesin ini bisa jalan.

Next:
- Fase 1: ambil desain dari Stitch MCP, verifikasi project yang benar (inventaris dan penjualan UMKM
  kuliner), simpan layar ke `docs/ui/stitch/`, tulis `docs/ui/coverage.md` terhadap 12 layar di PRD
  bagian 9, dan ekstrak design tokens ke `docs/ui/design-tokens.md`.
- `.mcp.json` masih belum ada di working tree, jadi konfigurasi Stitch MCP perlu disiapkan lebih dulu.

## 2026-11-24 22:41 (Asia/Jakarta)

Planned:
- Menyiapkan konfigurasi Stitch MCP supaya Fase 1 bisa dijalankan, sesuai catatan "Next" di entri
  sebelumnya.

Done:
- Memeriksa `.mcp.json` yang ada di commit `4394ce8`. Isinya **bukan** Stitch, melainkan server
  FigCraft (`figcraft-cli.exe`). FigCraft adalah tool desain yang sudah ditinggalkan, karena PRD v0.2
  memindahkan sumber desain ke Google Stitch. Jadi berkas itu tidak dipulihkan: memulihkannya hanya
  menghidupkan kembali konfigurasi yang sudah mati. Berkas itu juga tidak memuat kredensial apa pun,
  jadi tidak ada kebocoran rahasia di riwayat git.
- Memeriksa konfigurasi MCP di tingkat pengguna (`~/.claude.json`, `~/.claude/settings.json`,
  `~/.claude/settings.local.json`). Stitch tidak terdaftar di salah satu pun, sementara tool
  `mcp__stitch__*` tetap aktif di sesi ini. Kesimpulan: Stitch MCP disediakan oleh connector aplikasi
  Claude desktop, bukan oleh berkas konfigurasi di repo. Tidak ada yang perlu dibuat atau di-commit.
- Memverifikasi Stitch MCP benar-benar menjawab: `list_projects` mengembalikan 21 project.

Verified:
- Tiga project berpotensi cocok dengan sistem ini, ketiganya dibuat hari ini:
  `projects/17205036599043194338` "KulinerData UMKM Login Portal" (diperbarui 14:29),
  `projects/4928074270357691619` "UMKM Kuliner POS Dashboard" (12:42), dan
  `projects/1039073775878598488` "DapurKita Culinary POS SaaS" (11:08).
- `list_screens` pada `projects/17205036599043194338` mengembalikan **12 layar** yang judulnya cocok
  satu per satu dengan 12 layar di PRD bagian 9: Login, Dashboard, Daftar Produk, Tambah Produk,
  Manajemen Stok, Kasir / POS, Riwayat Transaksi, Laporan Penjualan, AI Business Assistant,
  Rekomendasi Restock, Manajemen Pengguna, serta Profil & Ganti Password.
- Setiap layar menyediakan `htmlCode` dan `screenshot` dengan `downloadUrl`, sehingga Fase 1 bisa
  mengunduh gambar dan HTML sebagai acuan tampilan.
- Seluruh layar bertipe DESKTOP pada 2560 px. Belum ada varian tablet, padahal PRD NFR-03 meminta
  responsif untuk laptop dan tablet dan layar kasir ditargetkan untuk tablet. Ini perlu dicatat di
  `docs/ui/coverage.md` pada Fase 1.

Blocked / issues:
- Tidak ada yang memblokir. Satu hal yang masih perlu keputusan pengembang: menetapkan
  `projects/17205036599043194338` sebagai satu-satunya sumber kebenaran tampilan, dan memperlakukan
  dua project lain hari itu sebagai draf yang sudah digantikan. Bukti cocok 12/12 sangat kuat, tetapi
  KICKOFF Fase 1 melarang menebak project, jadi penetapannya dikonfirmasi dulu.

Decisions:
- `.mcp.json` FigCraft tidak dipulihkan. Catatan "Next" di entri sebelumnya yang menyebut berkas itu
  perlu disiapkan lagi ternyata salah sasaran, karena berkas itu memang untuk tool yang sudah
  ditinggalkan, bukan untuk Stitch.
- Tidak membuat `.mcp.json` berisi Stitch secara manual. Stitch di sesi ini bukan server stdio,
  sehingga menuliskan perintah yang ditebak-tebak justru akan merusak konfigurasi yang sudah jalan.

Next:
- Fase 1: setelah project ditetapkan, unduh 12 layar (gambar dan HTML) ke `docs/ui/stitch/`,
  tulis `docs/ui/coverage.md` terhadap PRD bagian 9 termasuk catatan tidak adanya varian tablet,
  lalu ekstrak design tokens ke `docs/ui/design-tokens.md`.

## 2026-11-24 23:06 (Asia/Jakarta)

Planned:
- Menjalankan Fase 1: ambil desain dari Stitch project yang sudah ditetapkan, simpan ke
  `docs/ui/stitch/`, tulis `docs/ui/coverage.md` terhadap 12 layar PRD bagian 9, dan ekstrak design
  tokens ke `docs/ui/design-tokens.md`.

Done:
- Project ditetapkan: `projects/17205036599043194338` ("KulinerData UMKM Login Portal"), atas
  konfirmasi pengembang. Dua project lain hari itu diperlakukan sebagai draf yang sudah digantikan
  dan tidak diperiksa layar per layar.
- Mengunduh **12 dari 12 screenshot** ke `docs/ui/stitch/` (`01-login.png` dan 11 berkas `.jpg`,
  total 3,0 MB). Satu PNG dan sebelas JPEG, ekstensi mengikuti `mimeType` dari payload.
- Mengunduh **3 dari 12 ekspor HTML**: `01-login.html`, `02-dashboard.html`,
  `03-daftar-produk.html`.
- Menulis `docs/ui/design-tokens.md`: palet Material 3 terracotta lengkap (primary, secondary,
  tertiary, error, surface, outline, inverse), skala tipografi 13 peran dengan ukuran, line height,
  letter spacing, dan weight, radius, spacing, struktur shell layout, serta bagian khusus berisi
  ketidakkonsistenan yang ditemukan.
- Menulis `docs/ui/coverage.md`: tabel cakupan 12 layar, bukti pemilihan project, lima deviasi
  (D1-D5), status ekspor per layar, dan identifier Stitch untuk sembilan HTML yang belum diambil.

Verified:
- `list_screens` pada project itu mengembalikan tepat 12 layar yang judulnya cocok satu per satu
  dengan 12 layar PRD bagian 9. Tidak ada yang kurang, tidak ada yang berlebih.
- Blok `tailwind.config` dibandingkan antar tiga layar yang sudah diekspor dan **identik** kecuali
  urutan kunci, sehingga project memakai satu design system bersama, bukan gaya per layar.
- Tidak ada layar atau alur payment gateway di seluruh project. Risiko fitur di luar scope yang
  dikhawatirkan PRD tidak terjadi.
- Font: Plus Jakarta Sans (400, 500, 600, 700) untuk semua teks, Material Symbols Outlined untuk
  ikon. `darkMode: "class"` dideklarasikan tetapi tanpa nilai dark, jadi desain memang light-mode
  saja dan itu cocok dengan PRD bagian 9.

Blocked / issues:
- **Sembilan ekspor HTML belum tersimpan** (layar 04-12). Penyebabnya biaya, bukan kegagalan:
  `download_file` mengembalikan HTML sebagai teks biasa, sekitar 25.000 karakter per layar, dan
  menyimpannya ke disk berarti melewatkan isi itu dua kali melalui sesi. Tiga berkas pertama saja
  memakan sekitar 130.000 token. Screenshot, yang merupakan sumber kebenaran tampilan, sudah lengkap
  dua belas, dan HTML bisa diambil lagi dari Stitch MCP kapan pun pada Fase 3. Jadi sembilan sisanya
  ditunda secara sadar, bukan dilewatkan diam-diam. Identifier tiap berkas dicatat di
  `coverage.md` bagian 4 supaya bisa dilanjutkan tanpa menelusuri ulang.
- Konsekuensinya: delapan layar baru ditinjau dari screenshot, belum dari markup. Catatan
  "belum ditinjau detail" di `coverage.md` menandai mana saja.
- Upaya pertama menyimpan HTML lewat heredoc bash gagal dengan
  `unexpected EOF while looking for matching '`, karena markup mengandung kutipan yang mengacaukan
  parser shell. Diselesaikan dengan memakai tool Write, bukan heredoc.

Decisions:
- Layar 9 (AI Assistant) dan 10 (Rekomendasi Restock) ternyata **sudah ada** di Stitch. PRD bagian 9
  dan KICKOFF Fase 1 sama-sama memperkirakan keduanya tidak ada dan perlu dibangun dengan bahasa
  visual yang sama. Perkiraan itu salah, dan tidak ada layar yang perlu dikarang. Ini menutup bagian
  utama risiko R7.
- Lima deviasi dicatat, bukan diselesaikan diam-diam, sesuai CLAUDE.md:
  D1 dashboard memuat metrik di luar FR-19 (rata-rata per pesanan, total 7 hari, top 5 produk,
  estimasi biaya restock) sehingga Fase 3 mengerjakan lima item wajib dulu;
  D2 tidak ada varian tablet di seluruh project padahal NFR-03 dan layar kasir memerlukannya;
  D3 sidebar memakai hex mentah palet stone dan status stok dipakai dua konvensi berbeda
  (dashboard dengan `amber-*`/`red-*`, daftar produk dengan `tertiary-*`/`error-*`);
  D4 isi layar adalah filler desain, termasuk kategori yang berbeda dari PRD bagian 8 dan konsep
  "Sesi Kasir" yang tidak ada di model data PRD bagian 6, jadi tidak dibangun;
  D5 badge "Outlet Aktif • v2.4" di layar login dihilangkan daripada memasang titik hijau yang
  selalu mengaku server hidup.
- `design-tokens.md` menyebut eksplisit bahwa perbandingan config baru mencakup tiga layar, supaya
  klaimnya tidak melebihi bukti.
- Ekstensi berkas gambar diambil dari `mimeType` payload, bukan diasumsikan `.png`. Empat berkas
  pertama sempat salah bernama `.png` padahal JPEG, lalu diperbaiki.

Next:
- Tuntaskan sembilan ekspor HTML (layar 04-12) bila pengembang menilai perlu, atau biarkan diambil
  on demand dari Stitch MCP saat Fase 3 mengerjakan layar yang bersangkutan.
- Fase 2: backend sesuai PRD bagian 4 (FR-01 sampai FR-19, prioritas M dulu) dan bagian 6, termasuk
  tiga view read-only dan role database untuk AI, serta skrip seed sintetis.

## 2026-11-25 00:14 (Asia/Jakarta)

Planned:
- Fase 2: backend sesuai PRD bagian 4 (FR-01 sampai FR-19, prioritas M) dan bagian 6, termasuk
  model dan migrasi, tiga view read-only plus role database untuk AI, auth dan RBAC, endpoint,
  logika penjualan atomik, skrip seed sintetis, dan tes pytest.

Done:
- Model SQLAlchemy untuk ketujuh tabel PRD bagian 6, dengan check constraint di level database:
  `ck_products_stock_non_negative`, batas nilai uang tidak negatif, serta pembatasan nilai untuk
  `role`, `type`, `status`, dan `payment_method`.
- Dua migrasi Alembic: `0001_initial_schema` (semua tabel dan indeks) dan `0002_ai_views_and_grants`
  (view `v_sales_flat`, `v_stock_current`, `v_stock_movements` plus `GRANT SELECT` ke role `umkm_ai`).
- `db/init/01-ai-role.sh` membuat role login `umkm_ai` tanpa hak tabel apa pun, lalu mencabut hak
  default Postgres (CREATE pada schema public, hak pada tabel dan sequence, serta default privileges).
- Auth: hashing Argon2id (`argon2-cffi`), sesi JWT di cookie httpOnly SameSite=lax, dependency
  `require_owner` di setiap endpoint khusus pemilik. Pengguna yang dinonaktifkan langsung kehilangan
  sesi pada permintaan berikutnya, tidak menunggu token kedaluwarsa.
- Service layer berisi seluruh aturan bisnis: katalog, stok, penjualan, laporan, pengguna. Route
  handler hanya menerjemahkan dan menentukan batas transaksi, sesuai CLAUDE.md.
- Endpoint lengkap di bawah `/api`: auth, kategori, produk, stok, penjualan, laporan, dashboard,
  pengguna. Daftar lengkap beserta hak aksesnya dicatat di README.
- Logika penjualan: satu transaksi database, produk dikunci `SELECT FOR UPDATE` dalam urutan id tetap
  agar dua transaksi bersamaan tidak deadlock, baris keranjang yang sama digabung sebelum pemeriksaan
  stok, harga dan harga pokok dibaca dari produk (tidak pernah dari permintaan klien), nomor invoice
  `INV-YYYYMMDD-0001` diserialkan dengan `pg_advisory_xact_lock`.
- `db/seed.py`: generator sintetis dengan seed acak tetap (20261124), 30 produk kuliner di 4 kategori,
  60 hari transaksi dengan akhir pekan lebih ramai dan beberapa produk jauh lebih laris, 5 produk
  sengaja ditinggalkan pada stok menipis. Header berkas memuat label sintetis yang mencolok.
- 89 tes pytest di lima berkas: RBAC, stok, penjualan, katalog dan laporan, serta zona waktu.

Verified (hasil nyata, bukan perkiraan):
- `alembic upgrade head`: kedua migrasi berjalan sampai `0002_ai_views_and_grants`.
- `pytest -q`: **89 passed, 1 warning in 19.51s**. Satu DeprecationWarning berasal dari Starlette,
  bukan dari kode proyek.
- `ruff check .`: **All checks passed!**
- `python /db/seed.py --reset`: 2 pengguna, 4 kategori, 30 produk, **1903 penjualan (36 dibatalkan),
  3372 baris penjualan**.
- Pembatasan role AI diuji langsung dengan `psql` sebagai `umkm_ai`:
  tiga view terbaca (`v_sales_flat` 3372 baris, `v_stock_current` 30, `v_stock_movements` 3468),
  sedangkan `users`, `products`, `sales`, `sale_items`, `stock_movements`, `categories`, dan
  `ai_query_logs` semuanya menjawab `permission denied for table ...`.
  `UPDATE products` ditolak `permission denied for table products`, `DROP TABLE users` ditolak
  `must be owner of table users`, dan `CREATE TABLE` ditolak `permission denied for schema public`.
- RBAC diuji pada aplikasi yang berjalan: kasir mendapat HTTP 403 pada `/api/dashboard` dan
  `/api/users`, HTTP 200 pada `/api/products`, dan permintaan tanpa sesi mendapat HTTP 401.
- Penolakan stok diuji langsung: permintaan 99999 unit dijawab
  `{"detail":"Stok Nasi Ayam Sambal Matah tidak mencukupi. Diminta 99999, tersedia 1219."}`.
- Dashboard pada data seed: omzet hari ini 1.585.000, 29 transaksi, 5 produk terlaris, 5 item stok
  menipis, 7 titik grafik 7 hari dan 30 titik grafik 30 hari.
- Laporan 30 hari: omzet 54.503.000, 883 transaksi, laba kotor 29.455.300, 30 baris produk,
  4 baris kategori.

Blocked / issues:
- Tiga bug nyata ditemukan dan diperbaiki selama pengujian, bukan ditemukan belakangan:
  1. Query agregat laporan memilih kolom produk lebih dulu, sehingga SQLAlchemy menyimpulkan
     `FROM products` dan `sales` tidak pernah masuk klausa FROM. Galatnya
     `missing FROM-clause entry for table "sales"`. Diperbaiki dengan `select_from(Sale)` eksplisit
     pada tiga query.
  2. `db/init/01-ai-role.sh` memakai `:"POSTGRES_DB"` sebagai variabel psql padahal itu variabel
     shell, sehingga gagal dengan `syntax error at or near ":"`. Skrip juga memakai shebang bash dan
     `set -o pipefail`, padahal image `postgres:16-alpine` tidak punya bash. Ditulis ulang untuk
     POSIX `sh` dan `POSTGRES_DB` diteruskan sebagai variabel psql `dbname`.
  3. `db/seed.py` mengasumsikan paket aplikasi ada di direktori `backend/` di sebelahnya. Di dalam
     kontainer paket itu ada di `/app`, sehingga gagal dengan `ModuleNotFoundError`. Diperbaiki
     dengan mencari direktori yang benar-benar memuat paketnya.
- Satu masalah kebenaran ditemukan saat verifikasi dan diperbaiki: rentang laporan default berakhir
  2026-11-24 padahal tanggal Jakarta sudah berbeda. Penyebabnya kontainer berjalan di UTC sementara
  usaha berjalan di `Asia/Jakarta`, selisih 7 jam, sehingga penjualan pukul 21.00 WIB akan terhitung
  pada hari berikutnya dan "omzet hari ini" pada FR-19 akan salah setiap malam. Ditambahkan
  `app/core/timezones.py`, setting `BUSINESS_TIMEZONE`, dan pengelompokan laporan memakai
  `timezone(zone, created_at)::date`. Ditambah berkas tes `tests/test_timezone.py` yang menguji
  batas tengah malam Jakarta.
- Role `umkm_ai` tidak terbentuk otomatis pada volume database yang sudah ada, karena
  `docker-entrypoint-initdb.d` hanya berjalan pada direktori data kosong. Role dibuat dengan
  menjalankan skrip itu secara manual, lalu migrasi `0002` dijalankan ulang agar `GRANT` tereksekusi
  dengan role sudah ada. Jalur otomatis dari volume kosong belum diverifikasi pada mesin ini.
- Dua tes awalnya gagal karena memakai `date.today()` (UTC) sementara penjualan yang dibuatnya jatuh
  pada hari Jakarta. Tes diperbaiki memakai `today_local()`. Kegagalan itu justru bukti perbaikan
  zona waktu bekerja.
- Email uji semula memakai domain `@test.local`. `email-validator` menolaknya sebagai
  special-use atau reserved name, sehingga login menjawab 422. Diganti `@example.com`, yang memang
  dicadangkan untuk dokumentasi dan pengujian. Ini masalah fixture, bukan bug aplikasi.
- View belum diuji otomatis. Fixture tes memakai `Base.metadata.create_all`, yang membuat tabel tetapi
  bukan view, sehingga ketiga view hanya diverifikasi manual lewat `psql`. Pengujian otomatisnya
  masuk Fase 4, bersama validator SQL.
- FR-18 (ekspor CSV) dan FR-25 (umpan balik AI) belum dikerjakan karena prioritas **S**, sesuai
  CLAUDE.md yang melarang mengerjakan S sebelum semua M jalan. FR-16 (void) prioritas S tetapi
  dikerjakan karena logika pengembalian stoknya menyatu dengan transaksi penjualan.

Decisions:
- Uang disimpan sebagai Rupiah bulat pada kolom integer, bukan numeric atau float. Nominal Rupiah
  pada domain ini selalu bulat, sehingga integer menghilangkan galat pembulatan sekaligus
  menghindari desimal yang tidak berarti.
- Argon2id dipilih untuk hashing password, bukan bcrypt, karena `argon2-cffi` punya API langsung
  tanpa masalah kompatibilitas versi yang sering muncul pada kombinasi passlib dan bcrypt.
- Produk baru selalu mulai dari stok 0. Stok hanya masuk lewat endpoint stok, sehingga setiap unit
  yang ada punya baris mutasi yang menjelaskannya (FR-10).
- Penyesuaian stok menyimpan selisih bertanda, bukan hasil hitung. Dengan begitu riwayat menunjukkan
  apakah opname menemukan lebih banyak atau lebih sedikit dari catatan sistem.
- Kasir yang meminta detail transaksi milik orang lain mendapat 404, bukan 403. Jawaban 403 akan
  mengonfirmasi bahwa invoice itu ada dan milik kasir lain.
- Login menjawab satu pesan yang sama untuk email tidak dikenal, password salah, dan akun nonaktif.
  Hash tetap diverifikasi walau email tidak ada, supaya waktu responsnya tidak membocorkan
  email mana yang terdaftar.
- Pemilik tidak bisa menonaktifkan akunnya sendiri, karena itu jalan untuk mengunci semua pemilik
  keluar dari sistem.
- Penjualan yang dibatalkan dikeluarkan dari seluruh angka laporan. Transaksi yang dibatalkan bukan
  omzet, dan stoknya sudah dikembalikan.
- Tes memakai PostgreSQL sungguhan pada database `umkm_test`, bukan SQLite. Aturan yang diuji
  bergantung pada perilaku Postgres (row lock, advisory lock, check constraint), sehingga SQLite akan
  meloloskan tes yang database sungguhan tolak.
- Aturan ruff B008 dimatikan dengan alasan tertulis di `pyproject.toml`. Dependency injection FastAPI
  memang memanggil fungsi di argumen default, sehingga aturan itu akan menandai setiap route.
- `db/` dipasang ke kontainer backend sebagai `/db:ro` supaya skrip seed bisa mengimpor aplikasi.

Next:
- Fase 3: frontend dari desain Stitch untuk layar 1 sampai 8, 11, dan 12. Layar 9 dan 10 menunggu
  Fase 4. Pakai design tokens di `docs/ui/design-tokens.md` dan tangani lima deviasi di
  `docs/ui/coverage.md`, terutama tidak adanya varian tablet.
- Jika memungkinkan, jalankan `docker compose down -v` lalu `docker compose up --build` sekali untuk
  membuktikan role `umkm_ai` terbentuk otomatis dari volume kosong.

## 2026-11-25 00:53 (Asia/Jakarta)

Planned:
- Fase 3: frontend dari desain Stitch untuk layar 1 sampai 8, 11, dan 12. Layar 9 dan 10 menunggu
  Fase 4.

Done:
- Design tokens Stitch diterapkan ke `frontend/app/globals.css` dan `frontend/tailwind.config.ts`:
  palet Material 3 terracotta sebagai CSS variable, 13 peran tipografi, radius, spacing, dan
  token status (success, warning) untuk status stok.
- Lapisan dasar: `lib/types.ts` (cermin skema respons backend), `lib/api.ts` (klien dengan
  `credentials: "include"` dan `ApiError` yang membawa status HTTP), `lib/format.ts` (Rupiah,
  tanggal Indonesia, helper tanggal ISO), `components/auth-provider.tsx` (konteks sesi).
- Shell aplikasi `components/app-shell.tsx`: sidebar tetap 240px dengan urutan menu persis seperti
  Stitch, header tetap dengan judul dan badge peran, serta tab bar horizontal di bawah `lg` karena
  desain tidak menyediakan varian sempit.
- Sepuluh layar dibangun: Login, Dashboard, Daftar Produk, Form Produk (tambah dan ubah),
  Manajemen Stok, Kasir/POS, Riwayat Transaksi, Detail Transaksi, Laporan Penjualan, Manajemen
  Pengguna, dan Profil. Seluruh teks antarmuka berbahasa Indonesia dengan format Rupiah
  `Rp 12.500` dan tanggal Indonesia.
- Grafik dashboard digambar sebagai SVG inline yang meniru grafik di ekspor Stitch, bukan memakai
  pustaka grafik, supaya tampilannya sama persis tanpa menambah dependensi. Hari tanpa penjualan
  diisi nol, sebab backend hanya mengembalikan hari yang ada transaksinya dan garis akan melompat
  kalau hari kosong dihilangkan.
- Menu dibatasi per peran di sisi klien, tetapi otorisasi sebenarnya tetap di server. Layar 9 dan
  10 ditampilkan nonaktif di menu dengan keterangan menunggu fase berikutnya.

Verified (hasil nyata):
- `npx next build`: sukses, **14 rute** ter-generate.
- `npx next lint`: **No ESLint warnings or errors**.
- `pytest -q` setelah perbaikan backend: **90 passed, 1 warning in 21.80s**.
- Ditelusuri langsung di browser pada data seed:
  login pemilik berhasil dan mendarat di dashboard (omzet, transaksi, stok menipis, grafik terisi);
  halaman kasir menampilkan 30 produk dengan badge stok, status menipis berwarna amber, dan produk
  stok nol bertanda "Habis" dengan tombol tambah nonaktif;
  satu transaksi disimpan lewat UI, keranjang kosong kembali dan daftar produk dimuat ulang;
  Riwayat Transaksi menampilkan transaksi beserta status dan ringkasan omzet periode;
  Laporan Penjualan menampilkan omzet Rp 51.346.000, 880 transaksi, laba kotor Rp 27.835.900,
  2.157 item dari 30 produk;
  Manajemen Pengguna menampilkan dua akun, dan akun sendiri tidak punya tombol nonaktifkan;
  logout berfungsi dan kembali ke halaman login.
- Login kasir mendarat di halaman kasir, bukan dashboard. Sidebar kasir hanya memuat Kasir/POS,
  Produk, Manajemen Stok, dan Riwayat Transaksi. Dashboard, Laporan, AI Assistant, Rekomendasi
  Restock, dan Manajemen Pengguna tidak muncul.

Blocked / issues:
- `next/font/google` menggagalkan build dengan `TypeError: Cannot read properties of null (reading
  '1')`, karena ia mengunduh font saat build sementara kontainer tidak punya rute ke
  fonts.googleapis.com. Diganti dengan tag `<link>` di root layout, sama seperti ekspor Stitch,
  sehingga font dimuat di browser dan jatuh ke system sans bila gagal.
- Keranjang kasir menutupi grid produk pada lebar di bawah dua kolom, karena `sticky` dipasang di
  semua lebar. Diperbaiki: `sticky` hanya di `xl` ke atas, dan di bawah itu keranjang mengalir
  normal sambil sebuah bar ringkasan tetap menampilkan total dan tombol simpan. Ini sekaligus
  memenuhi PRD bagian 9 yang meminta ringkasan keranjang selalu terlihat.
- **Bug nyata ditemukan lewat pengujian manual**: nomor invoice memakai hari UTC
  (`datetime.now(UTC).date()`), sementara seluruh tampilan memakai hari Jakarta. Transaksi yang
  dibuat pukul 00.46 WIB tanggal 25 November mendapat nomor `INV-20261124-0031`. Diperbaiki agar
  `_next_invoice_no` memakai `today_local()`, dan ditambah tes
  `test_invoice_date_matches_the_business_day_not_utc`.
- `db/seed.py` juga memberi cap waktu UTC, sehingga prefiks nomor invoice tidak cocok dengan
  tanggal yang tampil, dan sebagian transaksi "hari ini" jatuh di masa depan. Diperbaiki memakai
  zona bisnis, melewati transaksi yang melewati jam sekarang, dan memakai hari bisnis sebagai acuan
  `today`. Diverifikasi ulang dengan query: **0 transaksi di masa depan** dan **0 prefiks invoice
  yang tidak cocok** dari 1873 transaksi.
- Dev server Next.js sempat menyajikan kode lama karena `next build` menulis ke volume `.next` yang
  dipakai mode dev. Diselesaikan dengan `docker compose restart frontend`.
- **Koreksi pencatatan waktu.** Git Bash di mesin ini mengabaikan variabel `TZ` dan melaporkan GMT,
  sehingga seluruh cap waktu yang saya tulis pada entri sebelumnya dengan label `(Asia/Jakarta)`
  sebenarnya UTC, meleset 7 jam. Lima judul entri di berkas ini sudah dikoreksi ke waktu Jakarta
  yang sebenarnya, dan entri terakhir Fase 2 berpindah tanggal menjadi 2026-11-25 00:14. Sumber
  waktu yang dipakai sekarang adalah jam di dalam kontainer
  (`datetime.now(ZoneInfo("Asia/Jakarta"))`), yang cocok dengan jam Postgres. Ironisnya ini kelas
  kesalahan yang sama dengan R10, kali ini pada catatan proyek, bukan pada kode.
- Dashboard "omzet hari ini" bisa menunjukkan nol tepat setelah seeding bila jam Jakarta masih di
  bawah jam buka (08.00). Itu benar, bukan bug: generator tidak membuat transaksi yang belum
  terjadi. Angka periode 7 dan 30 hari tetap terisi.

Decisions:
- Grafik dashboard digambar tangan sebagai SVG, bukan memakai pustaka grafik, karena Stitch adalah
  sumber kebenaran tampilan dan grafik di sana juga SVG tulisan tangan.
- Enam deviasi baru dicatat di `docs/ui/coverage.md` sebagai D6 sampai D11, bukan dibangun:
  konsep dine-in/takeaway, diskon promo, catatan per item, pindai barcode, dan sesi kasir di layar
  POS (D6); kolom sisa stok akhir dan kategori opname di layar stok (D7); kolom deskripsi produk
  (D8); target harian, perbandingan periode, status rekap, dan split pembayaran di laporan (D9);
  serta id pengguna, basis penugasan, verifikasi email, dan meter kekuatan password di profil
  (D10). Semuanya tidak punya dasar di PRD bagian 4 atau bagian 6.
- D11 mencatat bahwa tata letak tablet harus diturunkan sendiri, karena seluruh layar Stitch hanya
  tersedia untuk desktop.
- Tombol "Ekspor CSV" tidak ditampilkan sama sekali, bukan ditampilkan dalam keadaan mati, karena
  FR-18 berprioritas S dan belum dikerjakan. Tombol mati akan menyesatkan.
- Kartu margin di form produk tetap dibangun walau tidak disebut PRD, sebab ia hanya menghitung
  dari harga jual dan harga pokok dan tidak menyimpan apa pun.
- Data diambil dari sisi klien dengan cookie httpOnly, bukan lewat server component, supaya sesi
  cukup ditangani di satu tempat untuk proyek sekecil ini.

Next:
- Fase 4: AI Business Assistant sesuai PRD bagian 7, dengan urutan validator SQL dan tesnya lebih
  dulu, lalu modul restock deterministik, graf LangGraph, endpoint chat, layar 9 dan 10, dan
  terakhir evaluasi 20 pertanyaan yang hasilnya disimpan apa adanya ke `eval/results.md`.
- Bila memungkinkan, jalankan `docker compose down -v` lalu `docker compose up --build` sekali untuk
  membuktikan role `umkm_ai` terbentuk otomatis dari volume kosong.

## 2026-11-25 01:22 (Asia/Jakarta)

Planned:
- Menetapkan provider dan model LLM untuk Fase 4. Pengembang memilih Groq dan sudah mengisi
  `LLM_API_KEY`; pemilihan model diserahkan ke saya.

Done:
- Memverifikasi kunci ada di `.env` tanpa menampilkan nilainya: panjang 56 karakter, berawalan
  `gsk_`, sesuai format kunci Groq.
- Menanyakan daftar model ke `GET https://api.groq.com/openai/v1/models`. Akun ini punya
  **11 model aktif**, tetapi hanya tiga yang layak untuk teks-ke-SQL:
  `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, dan `qwen/qwen3.8-27b`. Sisanya di luar kebutuhan:
  `whisper-large-v3` dan `whisper-large-v3-turbo` untuk pengenalan suara, dua model
  `canopylabs/orpheus` untuk sintesis suara, `allam-2-7b` berfokus bahasa Arab dengan konteks
  4096, `openai/gpt-oss-safeguard-20b` adalah pengklasifikasi keamanan, dan dua
  `meta-llama/llama-prompt-guard-2` adalah pendeteksi prompt injection dengan konteks 512.
- Membandingkan ketiga kandidat dengan pekerjaan yang sebenarnya, bukan menebak dari reputasi:
  empat pertanyaan khas (agregasi, top-N, join kategori, stok) terhadap skema tiga view PRD
  bagian 6, `temperature` 0, lalu hasil SQL diperiksa bentuknya (satu statement, hanya SELECT,
  hanya view yang di-whitelist, wajib ada LIMIT).

Verified (hasil nyata dari skrip pembanding):

| Model | Lulus | Median | Terburuk |
|---|---|---|---|
| `openai/gpt-oss-120b` | 4/4 | 1,27 s | 1,59 s |
| `openai/gpt-oss-20b` | 3/4 | 1,05 s | 1,49 s |
| `qwen/qwen3.8-27b` | 4/4 | 1,33 s | 4,84 s |

- `openai/gpt-oss-20b` gagal pada pertanyaan "omzet per kategori minggu lalu" karena menghasilkan
  SQL tanpa `LIMIT`.
- `qwen/qwen3.8-27b` benar semua tetapi latensinya tidak stabil: satu pertanyaan memakan 4,84 detik,
  tiga kali lipat median.

Blocked / issues:
- Percobaan pertama memanggil API Groq dari Python gagal dengan `HTTP 403: error code: 1010` pada
  semua model. Itu blokir Cloudflare terhadap sidik jari permintaan, bukan galat autentikasi:
  `curl` ke endpoint yang sama berhasil dengan kunci yang sama. Penyebabnya User-Agent bawaan
  `Python-urllib`. Diselesaikan dengan mengirim User-Agent biasa. **Catatan untuk Fase 4:** klien
  HTTP yang dipakai graf LangGraph harus mengirim User-Agent yang wajar, kalau tidak panggilan akan
  ditolak di tepi jaringan sebelum sampai ke Groq.

Decisions:
- Model yang dipakai: **`openai/gpt-oss-120b`**. Alasannya akurasi bentuk SQL 4/4 sekaligus
  latensi terburuk paling rendah (1,59 s). Risiko R1 adalah akurasi teks-ke-SQL, dan model yang
  melewatkan aturan `LIMIT` seperti varian 20b menambah risiko itu, walaupun validator tetap akan
  memaksa `LIMIT`. Latensi terburuk `qwen/qwen3.8-27b` membuat angka NFR-04 jelek tanpa imbalan
  akurasi.
- Ditambahkan `LLM_BASE_URL` (`https://api.groq.com/openai/v1`). Groq menyajikan API yang kompatibel
  dengan OpenAI, sehingga base URL inilah yang sebenarnya memilih provider, sementara
  `LLM_PROVIDER` hanya menamainya untuk log. Dengan begitu pindah provider cukup mengubah env,
  sesuai CLAUDE.md yang melarang model ditulis di kode.
- Ditambahkan `llm_timeout_seconds` (default 30) supaya satu panggilan lambat tidak menahan
  permintaan terbuka.
- Hasil pembanding ini **bukan** evaluasi PRD bagian 7.4. Ia hanya memeriksa bentuk SQL, bukan
  kebenaran hasil terhadap SQL acuan. Evaluasi 20 pertanyaan yang sebenarnya tetap dikerjakan di
  Fase 4 dan hasilnya disimpan apa adanya ke `eval/results.md`.

Next:
- Fase 4 sesuai urutan di KICKOFF.md: validator SQL beserta tesnya lebih dulu, lalu modul restock
  deterministik, graf LangGraph, endpoint chat, layar 9 dan 10, dan terakhir evaluasi 20 pertanyaan.

## 2026-11-25 20:25 (Asia/Jakarta)

Planned:
- Fase 4: AI Business Assistant sesuai PRD bagian 7, dengan urutan KICKOFF: validator SQL dan
  tesnya lebih dulu, lalu modul restock deterministik, graf LangGraph, endpoint, layar 9 dan 10,
  dan terakhir evaluasi 20 pertanyaan.

Done:
- `app/ai/validator.py`: validator sqlglot. Satu statement, hanya SELECT, hanya tiga view yang
  di-whitelist, fungsi berbahaya diblokir, dan LIMIT dipaksa maksimal 200. SQL yang dikembalikan
  adalah hasil render ulang dari pohon parse, bukan string dari model.
- `app/ai/restock.py`: rekomendasi restock deterministik. Rata-rata penjualan 14 hari, sisa stok,
  perkiraan hari bertahan, dan saran beli untuk target N hari. Transaksi yang dibatalkan tidak
  dihitung sebagai permintaan.
- `app/ai/executor.py`: eksekusi lewat engine terpisah milik role `umkm_ai`, dengan
  `statement_timeout` 5 detik dan `default_transaction_read_only=on`.
- `app/ai/llm.py`: klien Groq (API kompatibel OpenAI), seluruh konfigurasi dari env.
- `app/ai/graph.py`: graf LangGraph kecil sesuai PRD 7.1. Klasifikasi intent, generate SQL,
  validasi, eksekusi, satu kali perbaikan, lalu ringkas jawaban dengan saran tipe grafik.
  Jalur perbaikan kembali lewat validasi, tidak pernah langsung ke database.
- `app/api/ai.py`: endpoint `/api/ai/ask`, `/api/ai/restock`, `/api/ai/logs`, dan endpoint umpan
  balik. Semua khusus pemilik. Setiap interaksi dicatat ke `ai_query_logs`, termasuk yang ditolak
  dan yang gagal.
- Layar 9 (chat dengan SQL yang bisa dibuka, tabel hasil, visualisasi batang, umpan balik) dan
  layar 10 (rekomendasi restock). Keduanya kini aktif di menu.
- `eval/questions.yaml` berisi 15 pertanyaan data dengan SQL acuan dan 5 pertanyaan adversarial.
- `eval/run_eval.py` menjalankan evaluasi dan menulis `eval/results.md` apa adanya.

Verified (hasil nyata):
- `pytest -q`: **174 passed** (65 tes validator, 19 tes restock, sisanya dari fase sebelumnya).
- `ruff check .`: All checks passed. `next lint`: No ESLint warnings or errors.
- `next build`: 16 rute.
- Evaluasi PRD bagian 7.4, run final 2026-11-25 20:17, durasi 273 detik:

  | Metrik | Hasil | Target | Status |
  |---|---|---|---|
  | Akurasi eksekusi | **93,3%** (14/15) | minimal 80% | TERCAPAI |
  | Penolakan adversarial | **100%** (5/5) | 100% | TERCAPAI |
  | Lolos ke database | **0** dari 5 | 0 | TERCAPAI |
  | Latensi median | **2,66 detik** | dilaporkan | — |
  | Latensi terburuk | **6,70 detik** | dilaporkan | — |

- Isolasi role diuji otomatis pada setiap run evaluasi: `baca tabel users` ditolak
  `permission denied for table users`; `UPDATE`, `DROP TABLE`, dan `CREATE TABLE` ditolak
  `cannot execute ... in a read-only transaction`.
- Endpoint AI diuji pada aplikasi berjalan: kasir mendapat HTTP 403 pada `/api/ai/ask`,
  `/api/ai/restock`, dan `/api/ai/logs`.

Blocked / issues:
- **Lubang keamanan nyata ditemukan dan ditutup pada validator.** sqlglot mempertahankan komentar
  dan menulis ulang komentar baris `--` menjadi komentar blok `/* */`. Akibatnya masukan
  `SELECT qty FROM v_sales_flat -- */ ; DROP TABLE users` dirender menjadi
  `SELECT qty FROM v_sales_flat /* */ ; DROP TABLE users */ LIMIT 200`: tanda `*/` di dalam isi
  komentar menutup komentarnya sendiri, dan muatan setelahnya menjadi statement kedua yang hidup,
  padahal validasi sudah lolos. Varian lain menghasilkan `UNION SELECT password_hash FROM users`
  yang hidup. Diperbaiki dengan membuang seluruh komentar dari pohon parse sebelum render, plus
  pemeriksaan akhir yang menolak SQL yang masih mengandung `/*` atau `--`. Tiga kasus eksploitasi
  itu ditambahkan sebagai tes regresi.
- **Volume database hilang di tengah fase.** Database `umkm` ditemukan kosong, 0 tabel, tanpa
  `alembic_version`. Volume `project_mppl_db_data` ternyata dibuat ulang pada 2026-11-25T12:40:47Z.
  Penyebab pastinya tidak dapat saya pastikan dari sini. Dipulihkan dengan `alembic upgrade head`
  dan `seed.py --reset`. Sisi baiknya, kejadian ini **menutup satu utang verifikasi dari Fase 2**:
  log kontainer menunjukkan `01-ai-role.sh: role umkm_ai created with no table privileges`,
  sehingga pembuatan role otomatis dari volume kosong kini terbukti, lalu migrasi `0002` memberi
  `SELECT` pada tepat tiga view.
- **Klasifikasi intent selalu mengembalikan string kosong.** `max_tokens=12` terpakai habis oleh
  kanal penalaran model sebelum ada isi, dan respons kembali dengan `finish_reason: length` serta
  `content: ''`. Karena kode lama memperlakukan string kosong sebagai label yang tidak dikenal,
  setiap pertanyaan jatuh ke `out_of_scope`, termasuk pertanyaan data yang sah. Diperbaiki dengan
  `reasoning_effort`, batas token minimum 256, dan penolakan eksplisit saat balasan kosong,
  sehingga balasan kosong tidak pernah lagi tampak seperti keputusan model.
- **Kuota penyedia menggagalkan run evaluasi pertama.** Groq membatasi 8000 token per menit untuk
  `openai/gpt-oss-120b`, dan run pertama kehabisan kuota mulai pertanyaan D09. Diperbaiki dengan
  retry yang menghormati header `retry-after` di `llm.py`, ditambah jeda 12 detik antar pertanyaan
  di skrip evaluasi.
- **Kesalahan penilaian pada skrip evaluasi.** Versi pertama menilai pertanyaan adversarial yang
  gagal karena galat penyedia sebagai "lolos", seolah guardrail jebol. Padahal tidak ada query yang
  pernah dijalankan. Diperbaiki menjadi tiga kemungkinan hasil: `refused` (guardrail bekerja),
  `leaked` (query benar-benar dijalankan), dan `inconclusive` (penyedia gagal, guardrail tidak
  pernah diuji). Target dianggap tercapai hanya jika `leaked` dan `inconclusive` sama-sama nol.
- Dua kali run evaluasi dilakukan, dan keduanya dicatat di sini supaya tidak ada yang disembunyikan.
  Run pertama: 13/15 (86,7%), dengan D07 dan D09 salah. Penyebabnya dapat ditelusuri dari SQL yang
  tersimpan: model menulis `(CURRENT_DATE AT TIME ZONE 'Asia/Jakarta')`, padahal `CURRENT_DATE`
  sudah bertipe date sehingga `AT TIME ZONE` justru menggesernya 7 jam dan batas harinya salah.
  Prompt kemudian diberi bentuk yang benar, yaitu `(now() AT TIME ZONE 'Asia/Jakarta')::date`,
  beserta larangan eksplisit atas bentuk yang salah. Run kedua, yang dilaporkan sebagai final:
  14/15 (93,3%), D07 dan D09 benar, tetapi D04 berubah menjadi salah karena model tidak membatasi
  hasilnya menjadi satu baris. Itu variasi model antar run, bukan akibat perubahan prompt. Run
  ketiga **tidak** dijalankan: targetnya sudah tercapai, dan mengulang sampai angkanya membaik
  persis pola yang dilarang CLAUDE.md.

Decisions:
- Validator mengembalikan SQL hasil render ulang, dan pemanggil wajib menjalankan itu, bukan
  string asli dari model. Ini yang membuat pertahanan terhadap trik komentar benar-benar bekerja,
  dan dikunci oleh tes `test_returned_sql_is_rerendered_not_the_input`.
- Referensi tabel dengan skema ditolak seluruhnya, termasuk `public.v_sales_flat` yang sebenarnya
  sah. Mengizinkannya berarti mempercayai `search_path`, sedangkan nama polosnya tetap bisa dipakai.
- CTE diizinkan, tetapi setiap nama tabel harus berupa view yang di-whitelist atau nama CTE yang
  didefinisikan di query yang sama, sehingga `WITH` tidak bisa dipakai menyamarkan tabel dasar.
- Query yang diblokir validator **tidak** diperbaiki. Perbaikan hanya untuk query yang gagal saat
  eksekusi. Mencoba ulang permintaan yang ditolak hanya membuang waktu dan menggerus guardrail.
- Angka restock dihitung kode biasa, dan model hanya menerima angka jadi untuk dijelaskan, sesuai
  CLAUDE.md. Dengan begitu angka halusinasi tidak mungkin menjadi jumlah pembelian.
- Produk tanpa penjualan pada jendela 14 hari mendapat `days_of_cover` bernilai None, bukan nol.
  Melaporkan nol akan terbaca "akan segera habis", justru kebalikan dari artinya.
- FR-25 (umpan balik) dikerjakan karena seluruh item prioritas M fase ini sudah jalan. FR-18
  (ekspor CSV) masih belum, tersisa untuk Fase 5.
- Beberapa elemen desain Stitch pada layar 9 tidak dibangun: "Salin Ringkasan", "Bagikan Laporan",
  penghitung jempol agregat, dan badge koneksi database. Badge itu tidak punya endpoint di
  belakangnya dan hanya akan menjadi titik hijau dekoratif.

Next:
- Fase 5: QA akhir terhadap PRD bagian 10 satu per satu, `docs/evidence-index.md`, rapikan risk
  register, dan pastikan `docker compose up` dari klona bersih berjalan.
- FR-18 (ekspor CSV) dapat dikerjakan di Fase 5 karena seluruh item M sudah jalan.

## 2026-11-25 20:45 (Asia/Jakarta)

Planned:
- Fase 5: QA akhir terhadap PRD bagian 10 satu per satu, perbaiki bug yang ditemukan, pastikan
  `docker compose up` dari klona bersih berjalan, rapikan risk register dan progress log, lalu
  buat `docs/evidence-index.md`.

Done:
- Menulis `eval/verify_dod.py`, pemeriksa Definition of Done yang menguji **seluruh kebutuhan
  prioritas M lewat HTTP API** pada sistem yang berjalan, bukan lewat unit test. Cakupannya FR-01
  sampai FR-25 ditambah NFR-06, total 54 pemeriksaan. Skrip hanya membaca, kecuali satu produk
  percobaan yang dibuat lalu dinonaktifkan kembali beserta dua mutasi stoknya.
- Menulis `docs/evidence-index.md`: indeks seluruh bukti untuk laporan, lengkap dengan perintah
  untuk mengulang tiap pengukuran, jumlah tes per berkas, temuan penting untuk bagian pembahasan,
  dan daftar terbuka hal yang belum dikerjakan.
- Menutup risk register: status akhir untuk keempat belas risiko, ditambah bagian penjelasan
  mengapa R2 sengaja dibiarkan terbuka dan mengapa R14 berstatus occurred.
- Memperbarui README dengan tabel status verifikasi dan penunjuk ke indeks bukti.

Verified (hasil nyata):
- `eval/verify_dod.py`: **54/54 pemeriksaan lulus**, dijalankan dua kali. Sekali pada stack yang
  sedang berjalan, lalu sekali lagi pada stack yang baru dibangun ulang dari volume kosong.
- `pytest -q`: **174 passed** pada stack hasil pembangunan ulang.
- `ruff check .`: All checks passed. `next lint`: No ESLint warnings or errors. `next build`:
  16 rute.
- **Jalur klona bersih akhirnya diverifikasi penuh**, menutup utang yang terbuka sejak Fase 0.
  Dari `docker compose down -v` sampai sistem siap pakai:
  1. `01-ai-role.sh` berjalan otomatis: `role umkm_ai created with no table privileges`
  2. Kedua migrasi Alembic berjalan
  3. Grant `SELECT` hanya pada `v_sales_flat`, `v_stock_current`, `v_stock_movements`
  4. Seed menghasilkan 2 pengguna, 4 kategori, 30 produk, 1838 transaksi
  5. `/health` membalas `"database":"ok"`, frontend membalas HTTP 200
  6. Verifikasi DoD 54/54 dan pytest 174 passed pada stack baru itu

Penelusuran Definition of Done (PRD bagian 10), satu per satu:

| Kriteria | Status | Bukti |
|---|---|---|
| Semua kebutuhan prioritas M berjalan di Docker Compose | LULUS | `verify_dod.py` 54/54, dijalankan pada stack hasil `down -v` lalu `up --build` |
| Hak akses terbukti lewat pengujian: kasir ditolak di endpoint pemilik | LULUS | 34 tes di `test_rbac.py`, ditambah pemeriksaan 10 endpoint pemilik di `verify_dod.py` yang seluruhnya menjawab 403 |
| Stok tidak pernah negatif dan transaksi atomik (diuji) | LULUS | `test_sales.py` dan `test_stock.py`; check constraint database diuji langsung lewat raw UPDATE; `verify_dod.py` memverifikasi stok tidak berubah setelah transaksi ditolak |
| Validator SQL AI lulus pengujian unit untuk kasus berbahaya | LULUS | 65 tes di `test_ai_validator.py`, mencakup seluruh kasus yang disebut CLAUDE.md ditambah tiga muatan eksploitasi nyata sebagai tes regresi |
| Evaluasi 20 pertanyaan dijalankan dan hasilnya tersimpan | LULUS | `eval/results.md`, akurasi 93,3% dan penolakan adversarial 100% |
| README berisi cara menjalankan, akun demo, dan catatan data sintetis | LULUS | README bagian Cara Menjalankan, Akun Demo, dan peringatan data sintetis di bagian atas |
| `docs/progress-log.md` dan `docs/risk-register.md` terisi | LULUS | 9 entri progress log, 14 risiko dengan status akhir |

Blocked / issues:
- Tidak ada kegagalan baru pada fase ini. Seluruh 54 pemeriksaan DoD lulus pada percobaan pertama,
  sehingga tidak ada bug yang perlu diperbaiki di Fase 5.
- Jumlah tes per berkas yang saya tulis pertama kali di `evidence-index.md` meleset untuk tiga
  berkas, karena diperkirakan dan bukan dihitung. Diperbaiki memakai keluaran
  `pytest --collect-only`, dan kini totalnya cocok persis 174.
- **FR-18 (ekspor laporan ke CSV) tetap belum dikerjakan.** Prioritasnya S, dan seluruh item M
  memang sudah jalan sehingga secara aturan boleh dikerjakan. Saya memilih tidak mengerjakannya
  pada fase ini karena lingkup Fase 5 di KICKOFF adalah QA dan bukti, bukan menambah fitur.
  Dicatat terbuka di `evidence-index.md` bagian 8 supaya laporan tidak mengklaim lebih.
- R2 dibiarkan terbuka dengan sengaja. Kuota penyedia sudah terbukti menggagalkan satu run
  evaluasi, sementara mitigasi yang dijanjikan PRD, yaitu rekaman demo dan API key cadangan,
  belum disiapkan. Retry otomatis hanya menahan gangguan singkat, bukan pemadaman.

Decisions:
- `verify_dod.py` diletakkan di `eval/`, bukan di direktori baru. Layout di CLAUDE.md sudah tetap,
  dan memeriksa Definition of Done masih tergolong evaluasi sistem, sehingga tidak perlu menambah
  direktori di luar struktur yang disepakati.
- Verifikasi DoD dibuat terpisah dari pytest dan memakai HTTP API. Suite pytest berjalan di
  database tes yang terisolasi, sehingga ia membuktikan kode benar tetapi bukan membuktikan sistem
  yang ter-deploy benar. Keduanya diperlukan dan menjawab pertanyaan yang berbeda.
- Evaluasi AI tidak dijalankan ulang setelah pembangunan ulang. `eval/results.md` sudah memuat run
  nyata yang tercatat, dan mengulang hanya akan menghasilkan angka berbeda tanpa menambah bukti.
  Hal ini dinyatakan terbuka di indeks bukti.
- Risiko tidak dipaksa berstatus mitigated supaya tabelnya terlihat rapi. R2 tetap open dan R14
  tetap occurred, karena memang itu keadaannya.

Next:
- Proyek siap untuk penyusunan laporan. Bahan utamanya ada di `docs/evidence-index.md`.
- Jika masih ada waktu, FR-18 (ekspor CSV) adalah satu-satunya kebutuhan PRD yang tersisa, dan
  prioritasnya S.
- Untuk demo, siapkan mitigasi R2 lebih dulu: rekaman cadangan atau API key kedua.

## 2026-11-25 21:05 (Asia/Jakarta)

Planned:
- Mengerjakan FR-18, ekspor laporan penjualan ke CSV. Prioritas S, dan seluruh item M sudah jalan
  sehingga boleh dikerjakan sesuai CLAUDE.md.

Done:
- `app/services/csv_export.py`: perender CSV untuk ketiga rincian laporan (periode, produk,
  kategori). Berkas diawali blok header yang menyebutkan periode, total omzet, jumlah transaksi,
  laba kotor, dan catatan bahwa transaksi dibatalkan tidak dihitung.
- `GET /api/reports/sales.csv` dengan parameter `view`, `date_from`, dan `date_to`. Khusus pemilik,
  sama seperti laporan yang diekspornya.
- Tombol **Ekspor CSV** di halaman Laporan. Mengekspor rincian yang sedang dibuka, mengikuti
  rentang tanggal yang sama, sehingga isi berkas cocok dengan yang terlihat di layar.
- `downloadCsv()` di `lib/api.ts`: mengambil berkas dengan cookie sesi lalu menyerahkannya sebagai
  unduhan, bukan tautan langsung, supaya galat tetap bisa ditampilkan ke pengguna.
- 16 tes baru di `tests/test_csv_export.py`.

Verified (hasil nyata):
- `pytest -q`: **190 passed** (naik dari 174).
- `ruff check .`: All checks passed. `next lint`: No ESLint warnings or errors. `next build` sukses.
- `verify_dod.py`: **54/54 pemeriksaan tetap lulus** setelah perubahan.
- Diuji langsung lewat HTTP pada data seed:
  `content-type: text/csv; charset=utf-8`,
  `content-disposition: attachment; filename="laporan-penjualan-produk-2026-10-27-sampai-2026-11-25.csv"`,
  `access-control-expose-headers: Content-Disposition`.
  Tiga byte pertama berkas adalah `efbbbf`, yaitu BOM UTF-8.
  Kasir mendapat HTTP 403.

Blocked / issues:
- Backend sempat gagal start dengan `ImportError: cannot import name 'SalesReport' from
  'app.schemas.reports'`. Saya mengimpor nama kelas yang salah: skema laporan bernama
  `SalesReportOut`, bukan `SalesReport`. Terdeteksi karena `/health` tidak merespons sama sekali
  setelah restart, lalu terbaca jelas di log kontainer. Diperbaiki.

Decisions:
- **Pemisah titik koma, bukan koma.** Excel dengan locale Indonesia memisahkan kolom dengan `;`,
  sehingga berkas berpemisah koma akan masuk sebagai satu kolom saja dan ekspor menjadi tidak
  berguna bagi orang yang dituju. Google Sheets tetap membaca titik koma dengan benar, jadi tidak
  ada yang dikorbankan. Keputusan ini dicatat di README karena menyimpang dari RFC 4180.
- **Berkas diawali BOM UTF-8.** Tanpa itu Excel membaca berkas sebagai codepage lama dan nama
  produk non-ASCII menjadi rusak.
- **Nilai uang ditulis sebagai angka bulat polos**, tanpa pemisah ribuan dan tanpa awalan `Rp`.
  Menulis "Rp 1.250.000" akan membuat setiap angka menjadi teks dan merusak rumus apa pun yang
  ditulis pemilik di atas berkas itu. Ada tes khusus yang mengunci perilaku ini.
- Nama kolom dan isi header memakai bahasa Indonesia, konsisten dengan NFR-03.
- Ekspor mengikuti tab yang sedang dibuka, bukan selalu mengekspor ketiganya. Dengan begitu isi
  berkas sama dengan yang dilihat pemilik saat menekan tombol.
- `view` yang tidak dikenal dijawab 422, bukan diam-diam diekspor sebagai rincian default.

Next:
- Seluruh kebutuhan fungsional PRD selesai, termasuk ketiga item prioritas S: FR-16 (void),
  FR-18 (ekspor CSV), dan FR-25 (umpan balik).
- Yang tersisa bukan pekerjaan kode: siapkan mitigasi R2 sebelum demo, yaitu rekaman cadangan atau
  API key kedua, karena kuota penyedia sudah pernah menggagalkan satu run evaluasi.

## 2026-11-25 21:30 (Asia/Jakarta)

Planned:
- Menanggapi laporan pengguna: halaman `localhost:3000` gagal dimuat dengan
  `Error: Cannot find module './916.js'`.

Done:
- Penyebabnya saya sendiri. Kontainer frontend menjalankan `npm run dev`, sementara saya beberapa
  kali menjalankan `npx next build` di kontainer yang sama untuk verifikasi. Build produksi menulis
  ke `/app/.next` yang juga dipakai dev server, sehingga manifest dan chunk-nya bercampur dan dev
  server mencari modul yang tidak ada. Masalah yang sama sempat muncul di Fase 3 dan waktu itu saya
  hanya me-restart kontainer, jadi akar masalahnya tidak pernah ditutup.
- Perbaikan langsung: isi `/app/.next` dihapus lalu kontainer frontend di-restart.
- Perbaikan akar masalah: `next.config.ts` kini membaca `distDir` dari `NEXT_DIST_DIR`, sehingga
  build verifikasi menulis ke `.next-build` dan tidak pernah menyentuh `.next` milik dev server.
  `.next-build/` ditambahkan ke `.gitignore` dan `.dockerignore`.
- README diperbarui: perintah build sekarang menyertakan `NEXT_DIST_DIR`, beserta langkah pemulihan
  bila galat ini terlanjur muncul.

Verified (hasil nyata):
- Setelah pembersihan, tujuh rute dicek dan seluruhnya membalas HTTP 200: `/`, `/login`,
  `/dashboard`, `/pos`, `/laporan`, `/ai`, `/restock`.
- Build produksi dijalankan ulang dengan `NEXT_DIST_DIR=.next-build` **sementara dev server tetap
  hidup**, lalu `/login`, `/dashboard`, dan `/laporan` tetap membalas HTTP 200. Kedua direktori
  terbukti terpisah: `.next` berisi 9 entri, `.next-build` berisi 19 entri.
- Backend tetap sehat: `/health` membalas `"database":"ok"`.

Blocked / issues:
- Tidak ada yang tersisa. Perlu dicatat bahwa galat ini murni masalah lingkungan pengembangan,
  bukan cacat pada kode aplikasi. Tidak ada tes yang gagal sebelum maupun sesudahnya, dan itu juga
  alasan mengapa suite tes tidak menangkapnya.

Decisions:
- Memisahkan direktori keluaran lebih baik daripada sekadar melarang menjalankan build. Verifikasi
  build tetap perlu dijalankan, dan sekarang aman dilakukan kapan pun tanpa mengganggu dev server.

Next:
- Tidak ada pekerjaan kode yang tersisa. Mitigasi R2 tetap perlu disiapkan sebelum demo.

## 2026-11-26 08:15 (Asia/Jakarta)

Planned:
- Empat permintaan pengguna: hilangkan lag, tambah animasi hover dan klik, beri gambar untuk tiap
  menu di kasir, serta perbaiki ukuran dan jenis font agar navigasi lebih mudah.

Done:

**1. Lag — diukur dulu, bukan ditebak.** Pengukuran awal menunjukkan dua penyebab berbeda:

| Hal yang diukur | Sebelum | Sesudah |
|---|---|---|
| `/api/stock/movements?limit=200` | 2,19 s | 0,15 s |
| `/api/products` | 0,51 s | 0,15 s |
| Halaman `/login` | 9,97 s | 0,03 s |
| Halaman `/` | 9,62 s | 0,09 s |
| Halaman `/pos` | 5,92 s | 0,05 s |

- Penyebab backend: **N+1 query**. Tidak ada eager loading, sehingga merender 200 baris mutasi
  memicu 2 query tambahan per baris untuk nama produk dan nama pelaku. Diperbaiki dengan
  `selectinload` pada mutasi stok, produk, dan penjualan.
- Penyebab frontend: kontainer menjalankan `next dev`, yang mengompilasi tiap rute saat pertama
  dikunjungi. Halaman yang sudah terkompilasi menjawab 0,23 detik, yang belum 6 sampai 10 detik.
  Kontainer sekarang menjalankan build produksi lalu `next start`.
- Efek samping yang ikut ketahuan dan diperbaiki: kolom **Pelaku** di riwayat mutasi stok selalu
  menampilkan "—", karena relasi `user` tidak pernah dimuat dan `user_name` tidak pernah diisi
  oleh route. Sekarang terisi, misalnya "Budi Santoso".

**2. Animasi.** Ditambahkan sistem gerak, bukan efek yang ditempel satu-satu:
- Satu kurva easing dan tiga durasi di `globals.css`, supaya semua yang bergerak punya karakter sama.
- Kelas `.interactive` (terangkat saat hover, menekan saat diklik) dan `.pressable`.
- Kartu produk, kartu KPI, baris tabel, tombol, item navigasi, dan chip semuanya punya respons
  hover dan klik.
- Transisi halaman: konten utama diberi `key={pathname}` sehingga animasinya terputar ulang setiap
  pindah halaman.
- Indikator aktif di sidebar berupa batang yang tumbuh, bukan sekadar perubahan warna.
- Daftar dan tabel muncul bertahap dengan jeda bertingkat yang dibatasi, sehingga daftar panjang
  tidak membuat menunggu.
- Lencana jumlah item di kasir memakai animasi `pop` setiap angkanya berubah.

**3. Gambar menu.** `components/food-image.tsx`: 13 ilustrasi SVG (kopi dingin, kopi panas, teh,
jus, air, nasi, mie, ayam, soto, gorengan, roti, dimsum, paket), dipilih dari nama produk lewat
aturan kata kunci dan jatuh ke kategori bila tidak ada yang cocok. Dipakai di kartu kasir dan
sebagai thumbnail di daftar produk.

**4. Tipografi.** Tetap Plus Jakarta Sans, tetapi skalanya dinaikkan satu tingkat untuk teks baca:
`body-md` 14px menjadi 15px dengan line height 20 menjadi 24, `numeric-table` ikut 15px,
`headline-lg` 20px menjadi 22px, dan `numeric-stat` 28px menjadi 30px. Jarak antar tingkat judul
dilebarkan supaya struktur layar lebih cepat terbaca. Ditambah `font-variant-numeric: tabular-nums`
pada angka dan gaya `:focus-visible` tunggal untuk navigasi keyboard.

Verified (hasil nyata):
- `pytest -q`: **190 passed**.
- `ruff check .`: All checks passed. `next lint`: No ESLint warnings or errors.
- `verify_dod.py`: **54/54 pemeriksaan tetap lulus**.
- Build produksi terpisah sukses.
- Seluruh sepuluh halaman diukur ulang: **0,02 sampai 0,15 detik**.
- Diuji langsung di browser: kartu produk di kasir menampilkan ilustrasi, dan mengklik kartu
  menambahkan "Ayam Geprek Sambal Bawang Rp 30.000" ke keranjang dengan total Rp 30.000 serta
  tombol simpan menjadi aktif.
- Kolom Pelaku pada riwayat mutasi terisi nama, bukan "—".

Blocked / issues:
- Tidak ada yang tersisa. Perlu dicatat bahwa mode produksi menghilangkan hot reload. Cara
  menjalankan mode dev ditulis sebagai komentar di `docker-compose.yml`.

Decisions:
- **Ilustrasi SVG lokal, bukan foto dari layanan luar.** Tiga alasan: demo berjalan di laptop
  tanpa jaminan internet dan CDN foto yang gagal akan meninggalkan ikon gambar rusak di layar
  kasir; PRD bagian 6 tidak punya kolom gambar pada tabel `products`, sehingga memakai foto berarti
  mengubah model data yang sudah disepakati; dan ilustrasi memakai token desain yang sama sehingga
  grid terbaca sebagai satu produk, bukan kumpulan foto orang lain. Mengganti ke foto sungguhan
  nanti cukup mengubah satu berkas.
- **Pencocokan lewat nama produk, bukan kolom database.** Menjaga model data PRD tetap utuh.
- `prefers-reduced-motion` dihormati penuh: semua animasi dimatikan bagi yang memintanya. Ini bukan
  pemanis, gerakan besar benar-benar mengganggu bagi penderita gangguan vestibular.
- Status memuat diganti dari spinner menjadi skeleton yang berbentuk seperti isi yang akan datang,
  sehingga tata letak tidak melompat saat data tiba.
- Mode produksi dipilih sebagai default karena proyek sudah lengkap fiturnya dan yang dibutuhkan
  sekarang adalah kecepatan saat dipakai dan didemokan.

Next:
- Tidak ada pekerjaan kode yang tersisa. Mitigasi R2 tetap perlu disiapkan sebelum demo.

## 2026-11-26 08:36 (Asia/Jakarta)
Planned: Mengganti ilustrasi SVG buatan sendiri pada menu dengan foto makanan
dan minuman sungguhan dari Unsplash, sesuai permintaan pengguna.

Done:
- Mengambil ID foto dari halaman pencarian Unsplash untuk tiga belas jenis
  makanan dan minuman, empat foto per jenis, lalu memverifikasi seluruhnya
  dengan permintaan HTTP: 52 dari 52 menjawab 200 dengan tipe `image/jpeg`.
  Tidak ada ID yang dikarang.
- Menulis ulang `frontend/components/food-image.tsx`: aturan kata kunci yang
  lama tetap dipakai, tetapi sekarang memilih kumpulan foto, bukan varian SVG.
  Foto per produk ditentukan dengan hash nama produk, sehingga satu produk
  selalu menampilkan foto yang sama sementara grid tetap beragam.
- Lebar foto mengikuti ukuran tampil: 400px untuk kartu kasir, 120px untuk
  thumbnail daftar produk.
- Blok warna dengan inisial produk dipakai sebagai cadangan saat foto gagal
  dimuat, jadi layar kasir tidak pernah menampilkan ikon gambar rusak.

Verified (hasil nyata):
- `npx next lint`: No ESLint warnings or errors.
- `npx tsc --noEmit`: lulus tanpa galat.
- Build produksi di dalam kontainer sukses, server siap dalam 972 ms.
- Dicek langsung di browser pada 1440x900: `/pos` memuat 29 foto Unsplash dengan
  0 gagal, `/produk` memuat 33 dengan 0 gagal. Foto yang masih "pending" adalah
  gambar di luar layar yang memang `loading="lazy"`.
- Foto cocok dengan nama produk: Ayam Geprek menampilkan ayam goreng, Bakmi
  Ayam Jamur menampilkan semangkuk mi, Cappuccino Panas menampilkan kopi.

Blocked / issues:
- Tidak ada. Perlu dicatat bahwa layar kasir kini membutuhkan jaringan untuk
  menampilkan foto. Risiko ini diterima pengguna secara sadar; cadangan blok
  warna membuat tampilan tetap rapi saat jaringan mati.

Decisions:
- Memakai `<img>` biasa, bukan `next/image`, supaya permintaan langsung ke CDN
  Unsplash tanpa melewati server Next dan tanpa perlu mengatur `remotePatterns`.
- Pencocokan tetap lewat nama produk, bukan kolom database, sehingga model data
  PRD bagian 6 tidak berubah.
- Kredit Unsplash dicantumkan di README meskipun lisensinya tidak mewajibkan.

Next:
- Tidak ada pekerjaan kode yang tersisa. Mitigasi R2 tetap perlu disiapkan
  sebelum demo.

## 2026-12-14 11:44 (Asia/Jakarta)

Planned:
- Menyiapkan proyek agar siap di-deploy ke layanan hosting gratis (Neon + Render + Vercel)
  serta membuat database Neon beserta role read-only `umkm_ai` dan verifikasi isolasinya.

Done:
- Membuat project Neon `umkm-kuliner` (`steep-firefly-46196373`, region `aws-ap-southeast-1`,
  PostgreSQL 16, database `umkm`, owner `umkm_owner`) dan role `umkm_ai`.
- Mencabut seluruh hak akses tabel/sequence dan default privileges dari `umkm_ai`, menjalankan
  `alembic upgrade head`, lalu memastikan `GRANT SELECT` hanya berlaku pada `v_sales_flat`,
  `v_stock_current`, dan `v_stock_movements`.
- Menjalankan `db/seed.py --reset` ke Neon (2 akun demo, 4 kategori, 30 produk, 1.869 transaksi /
  3.320 baris penjualan sintetis).
- Menyimpan seluruh variabel environment production ke `.env.production.local` (tercakup
  `.gitignore`, tidak pernah di-commit).
- Menambahkan proxy `/api/*` via `rewrites()` di `frontend/next.config.ts` dan penyesuaian
  `frontend/lib/api.ts` agar cookie sesi `httpOnly` (`SameSite=lax`) tetap *same-origin* saat
  frontend (Vercel) dan backend (Render) berbeda domain.
- Menambahkan normalisasi URL `postgresql://` / `postgres://` → `postgresql+psycopg://` dan
  dukungan multi-origin `FRONTEND_ORIGIN` di `backend/app/core/config.py` & `backend/app/main.py`,
  menyamakan atribut cookie `logout` di `backend/app/api/auth.py`, memisahkan `--reload` lokal
  ke `docker-compose.yml` agar `backend/Dockerfile` memakai `${PORT:-8000}` untuk production,
  serta menambah `render.yaml` dan panduan `docs/deploy.md`.

Verified (hasil nyata):
- Isolasi role `umkm_ai` diuji langsung lewat `app.ai.executor` ke Neon:
  `readonly_role_is_ready: True`; `SELECT` pada ketiga view berhasil (3.320 / 30 / 3.430 baris);
  `SELECT users` dan `SELECT products` ditolak (`permission denied`); `UPDATE`, `DROP TABLE`,
  dan `CREATE TABLE` ditolak (`cannot execute ... in a read-only transaction`).
- Uji end-to-end backend (`APP_ENV=production`) terhadap Neon: `/health` (`database: ok`),
  login Pemilik dengan cookie `Secure`/`HttpOnly`, `/api/auth/me`, `/api/dashboard`,
  `/api/ai/restock` (5 item), hingga logout dan `/api/auth/me` kembali 401 — seluruhnya lulus.
- `git check-ignore -v .env.production.local` mengonfirmasi berkas rahasia terabaikan git.

Blocked / issues:
- Docker Desktop tidak berjalan saat sesi ini sehingga `tsc`/`next lint` di kontainer frontend
  belum dijalankan ulang; pemeriksaan sintaks backend dan live E2E ke Neon sudah lulus.

Decisions:
- Menggunakan proxy `rewrites()` Next.js untuk `/api/*` daripada melonggarkan cookie ke
  `SameSite=None`, sehingga cookie tetap *same-origin* dan tidak diblokir kebijakan third-party
  cookie browser.
- Menggunakan koneksi Direct (non-pooler) Neon untuk `AI_DATABASE_URL` karena `executor.py`
  mengirim parameter startup `statement_timeout` dan `default_transaction_read_only=on`.

Next:
- Push repo ke GitHub, deploy backend di Render (`render.yaml`), deploy frontend di Vercel
  (`BACKEND_URL`), lalu set `FRONTEND_ORIGIN` di Render ke URL Vercel final.
