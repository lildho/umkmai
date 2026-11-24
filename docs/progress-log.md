# Progress Log

Catatan kerja per sesi. Waktu memakai zona Asia/Jakarta.

## 2026-11-24 14:29 (Asia/Jakarta)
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

## 2026-11-24 14:53 (Asia/Jakarta)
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

## 2026-11-24 15:02 (Asia/Jakarta)
Planned: Memeriksa ulang permintaan scaffold Fase 0 terhadap isi repositori, lalu memverifikasi
kembali `docker compose up` dan endpoint `/health` dari kondisi bersih (Docker mati, container
belum ada).

Done:
- Audit isi repositori terhadap permintaan: seluruh butir sudah ada dan sudah ter-commit pada
  `2bd6157` dan `4394ce8`. Backend FastAPI dengan konfigurasi dari environment dan endpoint
  `/health`, SQLAlchemy dan Alembic, pytest siap jalan; frontend Next.js App Router dengan
  TypeScript, Tailwind, shadcn/ui, dan halaman placeholder; `docker-compose.yml` berisi tiga
  layanan `db`, `backend`, `frontend`; `.env.example` tersedia; `.gitignore` mengecualikan `.env`
  dan tetap mengikutkan `.env.example`; README memuat cara menjalankan dan catatan data seed
  sintetis pada baris 15-17; `docs/progress-log.md` dan `docs/risk-register.md` berisi R1-R6.
  Tidak ada berkas baru yang perlu dibuat pada sesi ini.
- Memperbaiki stempel waktu dua entri log sebelumnya. Kepala entri tertulis `07:28` dan `07:53`
  dengan label `(Asia/Jakarta)`, padahal itu jam UTC. Waktu Asia/Jakarta yang sebenarnya adalah
  `14:29` dan `14:53`, sesuai tanggal commit `git log --date=format:'%Y-%m-%d %H:%M %z'`
  (`2bd6157` pada 14:29 +0700, `4394ce8` pada 14:53 +0700). Jam sistem saat sesi ini: `date`
  mengembalikan `Tue Nov 24 14:59:40 SEAST 2026` dan `date -u` mengembalikan `07:59:40 UTC`,
  jadi waktu lokal mesin memang GMT+7.

Verifikasi nyata (dijalankan ulang pada sesi ini, dari kondisi tanpa container):
- `docker compose up -d --build` -> exit 0. `umkm_db` healthy, `umkm_backend` healthy,
  `umkm_frontend` up.
- `GET http://localhost:8000/health` -> HTTP 200,
  `{"status":"ok","app":"UMKM Kuliner API","env":"development","database":"ok"}`.
- `GET http://localhost:8000/api/health` -> HTTP 200, isi sama.
- `GET http://localhost:3000/` -> HTTP 200.
- `docker compose exec backend pytest -q` -> 3 tes lulus, sisa satu DeprecationWarning dari
  `starlette.testclient` tentang alias `anyio.abc.BlockingPortal` (bukan kegagalan).
- `docker compose exec backend alembic current` -> berjalan, belum ada revisi (sesuai rencana).

Blocked / issues:
- Permintaan pertama ke `/health` mengembalikan HTTP 000 (koneksi gagal) karena backend masih
  dalam proses start. Tiga permintaan berikutnya mengembalikan HTTP 200 secara konsisten setelah
  container berstatus healthy. Jadi perlu menunggu healthcheck, bukan cacat pada endpoint.

Decisions:
- Tidak membangun ulang scaffold yang sudah ada dan sudah ter-commit. Permintaan ulang dijawab
  dengan audit dan verifikasi ulang, agar riwayat git tetap menjadi bukti yang bersih (aturan
  CLAUDE.md: commit kecil, jangan squash, jangan mengarang hasil).

Next: Fase 1 — UI/UX dengan FigCraft: user flow per peran, design tokens, wireframe dan mockup
hi-fi 12 layar, screenshot ke `docs/ui/`.

## 2026-11-24 15:45 (Asia/Jakarta)
Planned: Fase 1 dari KICKOFF.md — user flow per peran, design tokens, wireframe dan mockup hi-fi
untuk 12 layar PRD bagian 9 memakai FigCraft lewat MCP, lalu ekspor screenshot ke `docs/ui/`.

Done:
- `docs/ui/user-flows.md`: peta peran ke layar, lalu lima diagram Mermaid — alur masuk, alur
  Pemilik (produk, stok, transaksi, laporan, AI, restock, pengguna, profil), alur Kasir, alur
  permintaan yang ditolak karena peran, dan tabel keadaan kosong/memuat/error untuk tujuh layar
  utama.
- `docs/ui/design-tokens.md`: warna (12 token, HSL dan heksadesimal), aturan badge status stok,
  tipografi 9 tingkat berbasis Inter, radius, spacing kelipatan 4, tata letak, elevasi, aturan
  ramah sentuhan layar kasir (target sentuh minimal 44×44, tombol produk 160×112, tombol simpan
  tinggi 56), format Rupiah dan tanggal Indonesia, serta daftar komponen berulang.
- Token `success` (`145 55% 34%`) dan `warning` (`35 92% 48%`) ditambahkan ke
  `frontend/app/globals.css` dan `frontend/tailwind.config.ts` supaya dokumen dan kode memakai
  nilai yang sama.
- `docs/ui/umkm-kuliner-ui.figcraft` (103 KB) berisi tiga halaman terisi: halaman token dan
  komponen, 12 wireframe lo-fi, dan 12 mockup hi-fi. Sidebar pemilik dibuat sebagai komponen
  FigCraft dan dipakai sebagai instance pada 10 layar, dengan keadaan menu aktif diatur per layar.
- Ekspor PNG ke `docs/ui/`: 12 berkas `hifi-01-login.png` sampai `hifi-12-profil.png`,
  `tokens-komponen.png`, dan `wireframe-semua-layar.png`.
- `docs/ui/README.md`: isi berkas desain, daftar screenshot dengan pemetaan ke nomor layar PRD,
  catatan bahwa data pada mockup sintetis, dan daftar yang belum selesai.

Verifikasi nyata:
- Screenshot render dari FigCraft diperiksa untuk halaman token, wireframe layar kasir, dan
  mockup hi-fi Login, Dashboard, Kasir, serta AI Assistant. Tata letak, warna, dan teks Indonesia
  tampil sesuai rencana.
- Seluruh 14 perintah ekspor mengembalikan path dan ukuran berkas (81 KB sampai 284 KB).
- Berkas desain disimpan ulang beberapa kali selama pengerjaan; simpan terakhir 103.093 byte.

Blocked / issues:
- Batas pemakaian (usage limit) sesi tercapai sebelum halaman 4 berkas desain (frame khusus untuk
  keadaan kosong, memuat, dan error) sempat digambar. Halaman 4 sudah dibuat tetapi masih kosong.
  Definisi tertulis tiap keadaan ada di `docs/ui/user-flows.md` bagian 6.
- Dua kesalahan parameter saat memakai MCP FigCraft, keduanya langsung diperbaiki: properti
  `padding` ditolak pada layer teks (hanya frame yang punya auto layout), dan `component.create`
  tidak menerima parameter `name`.

Decisions:
- Sidebar dibuat sebagai komponen dengan instance per layar, bukan digambar ulang tiap layar,
  supaya jumlah layer dan jumlah panggilan MCP jauh lebih kecil dan menu tetap konsisten.
- Komponen lain (tombol, badge, field, baris tabel) digambar langsung di tiap layar dan
  didokumentasikan sekali di halaman token, karena waktu pengerjaan pendek (risiko R4).
- Layar kasir memakai frame 1194×834 mendatar tanpa sidebar penuh agar ruang layar tablet dipakai
  maksimal, sesuai arah desain PRD bagian 9.
- Data pada mockup memakai nama produk dan angka yang konsisten antar layar (misalnya Es Teh Manis
  dan Ayam Geprek muncul sebagai stok menipis di dashboard, daftar produk, kasir, dan restock)
  supaya layar dapat dibaca sebagai satu cerita saat demo.

Next: Melanjutkan sisa Fase 1, yaitu menggambar halaman 4 (keadaan kosong, memuat, error) dan
mengekspornya, lalu Fase 2 — backend: model, migrasi Alembic, view dan role read-only, auth dan
RBAC, endpoint, seed sintetis, serta tes pytest.
