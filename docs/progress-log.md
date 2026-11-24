# Progress Log

Catatan kerja per sesi. Waktu memakai zona Asia/Jakarta.

## 2026-11-24 07:28 (Asia/Jakarta)
Planned: Fase 0 dari KICKOFF.md — scaffold repositori sesuai struktur di CLAUDE.md (backend FastAPI,
frontend Next.js, Docker Compose, .env.example, .gitignore, README, docs), lalu verifikasi
`docker compose up` dan endpoint `/health`.

Done:
- `backend/`: aplikasi FastAPI (`app/main.py`), konfigurasi dari environment via pydantic-settings
  (`app/core/config.py`, tanpa nilai rahasia di source), engine dan session SQLAlchemy 2.x
  (`app/core/db.py`), endpoint `/health` dan `/api/health` yang juga menguji koneksi database,
  Alembic siap pakai (`alembic.ini`, `alembic/env.py`, belum ada revisi), pytest siap jalan
  (3 tes `/health` lulus), Dockerfile berbasis `python:3.12-slim`.
- `frontend/`: Next.js 15 App Router + TypeScript + Tailwind CSS 3 + shadcn/ui (`components.json`,
  komponen `button` dan `card`), design token warna hangat F&B di `app/globals.css`, halaman
  placeholder berbahasa Indonesia, helper format Rupiah dan tanggal Indonesia di `lib/format.ts`,
  Dockerfile berbasis `node:22-alpine`.
- `docker-compose.yml`: layanan `db` (postgres:16-alpine, healthcheck `pg_isready`, volume data,
  mount `db/init`), `backend` (menunggu db healthy, healthcheck ke `/health`), `frontend`.
- `.env.example` lengkap (database, role AI read-only, sesi, variabel LLM dikosongkan).
  `.gitignore` mengecualikan `.env` tetapi tetap mengikutkan `.env.example`.
- `README.md`: cara menjalankan, tabel alamat layanan, cara menjalankan tes dan migrasi, serta
  catatan eksplisit bahwa data seed bersifat sintetis.
- `docs/progress-log.md` dan `docs/risk-register.md` (R1-R6 dari PRD bagian 12, status awal `open`).

Verifikasi nyata:
- `docker compose up -d --build` berhasil (exit 0). Status: db healthy, backend up, frontend up.
- `GET http://localhost:8000/health` -> HTTP 200,
  `{"status":"ok","app":"UMKM Kuliner API","env":"development","database":"ok"}`.
- `GET http://localhost:8000/api/health` -> HTTP 200, isi sama.
- `GET http://localhost:3000/` -> HTTP 200.
- `docker compose exec backend pytest` -> 3 passed.
- `docker compose exec backend alembic current` -> berjalan, belum ada revisi (sesuai rencana).

Blocked / issues:
- Docker Desktop tidak berjalan saat percobaan pertama (`failed to connect to the docker API at
  npipe:////./pipe/dockerDesktopLinuxEngine`). Diselesaikan dengan menjalankan Docker Desktop
  lebih dulu, lalu `docker compose up` sukses.

Decisions:
- Versi dependensi dipin eksplisit (Next.js 15.1.6, React 19.0.0, Tailwind 3.4.17, FastAPI 0.115.6,
  SQLAlchemy 2.0.36) agar build dapat diulang. Tailwind 3 dipilih, bukan 4, karena kompatibilitas
  shadcn/ui lebih teruji dan waktu pengerjaan pendek (risiko R4).
- `/health` mengembalikan `status: "degraded"` ketimbang HTTP 500 bila database tidak tersedia,
  dan tidak pernah menampilkan nilai konfigurasi apa pun.
- Endpoint health dipasang di dua jalur (`/health` dan `/api/health`) agar health check Docker
  dan pemanggilan dari frontend lewat prefix API sama-sama bekerja.
- `AI_DATABASE_URL` dan variabel LLM sudah disiapkan di `.env.example` tetapi dibiarkan kosong;
  diisi pada fase 2 dan 4.
- Belum ada model atau migrasi Alembic. Tabel PRD bagian 6 dibuat pada fase 2 sesuai KICKOFF.md.

Next: Fase 1 — UI/UX (user flow per peran, design tokens, wireframe dan mockup hi-fi 12 layar,
screenshot ke `docs/ui/`).
