# Progress Log

Catatan kerja per sesi. Waktu memakai zona Asia/Jakarta dan diambil dari jam sistem.

## 2026-11-24 14:53 (Asia/Jakarta)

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

## 2026-11-24 15:16 (Asia/Jakarta)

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

## 2026-11-24 15:41 (Asia/Jakarta)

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

## 2026-11-24 16:06 (Asia/Jakarta)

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
