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

## 2026-11-24 07:53 (Asia/Jakarta)
Planned: Menyiapkan tool desain untuk Fase 1 (UI/UX). Permintaan: memakai FigCraft lewat MCP,
bukan Figma.

Done:
- Memverifikasi FigCraft terpasang: `figcraft-cli.exe` versi 0.18.1 di
  `C:\Program Files\ArtCraft\FigCraft\`. Tidak ada di PATH (sudah dicek di PATH Git Bash,
  PowerShell, npm global, `%APPDATA%\npm`, `~/.cargo/bin`, `~/scoop/shims`).
- Memperbaiki `.mcp.json` di root proyek: `command` memakai path absolut ke exe, dan argumen
  `mcp --automation-write-root <root proyek>` sehingga akses berkas server dikurung hanya ke
  folder proyek ini.
- Menguji server lewat handshake JSON-RPC di stdio: server naik dalam mode headless, melaporkan
  `file access confined to {"read":[...project_mppl],"write":[...project_mppl]}`, dan `tools/list`
  mengembalikan 19 tool: list_commands, run_command, batch, create_node, set_properties,
  inspect_document, get_node, select, export, screenshot, open_file, save_file, undo, redo,
  pointer, key, type_text, inspect_ui, wait_for_changes.

Blocked / issues:
- Config awal tidak bisa jalan karena dua sebab: `command` memakai nama `figcraft-cli` yang tidak
  ada di PATH, dan argumen `--attach` dipakai tanpa PORT. Menurut `figcraft-cli mcp --help`,
  `--attach <PORT>` menyambung ke aplikasi yang dijalankan dengan `figcraft --control PORT`, dan
  mode attach menolak opsi `--automation-*-root`.
- Tool `figcraft` belum tersedia pada sesi ini karena `.mcp.json` bercakupan proyek dibaca saat
  sesi dimulai. Perlu sesi baru di folder ini, dengan persetujuan server saat diminta.

Decisions:
- Memakai mode headless (`mcp` tanpa `--attach`), bukan mode attach, karena hanya mode headless
  yang menerima `--automation-write-root`. Dengan begitu server hanya bisa menulis di dalam folder
  proyek, dan tidak perlu menjaga aplikasi FigCraft tetap terbuka pada port kontrol.
- FigCraft dipakai sebagai pengganti Figma untuk Fase 1. KICKOFF.md menyebut Figma MCP, tetapi
  jalurnya setara: bangun 12 layar, lalu ekspor screenshot ke `docs/ui/`. Berkas desain native
  FigCraft (`.figcraft`) disimpan di `docs/ui/` sebagai sumber, bukan tautan Figma.
- Jalur cadangan bila MCP tetap gagal: `figcraft-cli run <script.json> --out <file>` menjalankan
  skrip command secara headless dari shell, hasilnya sama tanpa tool MCP native.

Next: Restart sesi agar server `figcraft` termuat, lalu Fase 1 — user flow per peran, design
tokens, wireframe dan mockup hi-fi 12 layar, screenshot ke `docs/ui/`.
