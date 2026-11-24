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
