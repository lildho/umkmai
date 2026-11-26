# Sistem Informasi Inventaris dan Penjualan UMKM Kuliner dengan AI Business Assistant

Proyek mata kuliah Manajemen Proyek Perangkat Lunak (MPPL). Pengembang: Ridho Fadlallah (individu).

Sistem ini menyatukan pencatatan stok dan penjualan untuk UMKM kuliner dalam satu aplikasi web,
lalu menambahkan AI Business Assistant agar pemilik dapat bertanya tentang data bisnisnya dalam
bahasa Indonesia. Kebutuhan lengkap ada di [PRD.md](PRD.md).

> **Data seed bersifat sintetis.** Seluruh data contoh pada sistem ini dibuat oleh skrip generator
> dan **bukan** data usaha nyata. Data tersebut hanya untuk pengembangan, pengujian, dan demonstrasi.

## Status

Seluruh enam fase di [KICKOFF.md](KICKOFF.md) selesai. Status verifikasi terakhir dan
daftar bukti ada di [docs/evidence-index.md](docs/evidence-index.md).

| Fase | Isi | Status |
|---|---|---|
| 0 | Scaffold repo, Docker Compose | Selesai |
| 1 | Ambil desain Stitch, audit cakupan 12 layar | Selesai (9 ekspor HTML ditunda, lihat `docs/ui/coverage.md`) |
| 2 | Backend: model, migrasi, seed, auth/RBAC, endpoint, tes | Selesai |
| 3 | Frontend dari desain Stitch | Selesai |
| 4 | AI Business Assistant dan evaluasi | Selesai |
| 5 | QA, polish, bukti laporan | Selesai |

## Teknologi

- **Backend**: Python 3.12, FastAPI, SQLAlchemy, Alembic, PostgreSQL 16, pytest.
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui.
- **AI Assistant** (fase 4): LangGraph, `sqlglot` untuk validasi SQL. Provider dan model LLM dibaca
  dari variabel lingkungan, tidak pernah ditulis di kode.
- **Menjalankan**: Docker Compose.

## Cara Menjalankan

Prasyarat: Docker dan Docker Compose, serta Docker daemon yang sudah berjalan.

> Jika volume database dari percobaan sebelumnya masih ada, Postgres mengabaikan
> `POSTGRES_PASSWORD` yang baru dan koneksi akan gagal dengan
> `password authentication failed`. Mulai dari keadaan bersih dengan `docker compose down -v`.

1. Salin berkas contoh variabel lingkungan, lalu isi nilainya:

   ```bash
   cp .env.example .env
   ```

   `.env` tidak pernah di-commit. Isi minimal yang perlu diubah: `POSTGRES_PASSWORD`,
   `DATABASE_URL`, dan `SECRET_KEY`. Variabel `LLM_PROVIDER`, `LLM_MODEL`, dan `LLM_API_KEY`
   baru diperlukan pada fase 4.

2. Jalankan seluruh layanan:

   ```bash
   docker compose up --build
   ```

3. Terapkan migrasi database, lalu isi data contoh:

   ```bash
   docker compose exec backend alembic upgrade head
   docker compose exec backend python /db/seed.py --reset
   ```

   Migrasi `0002` membuat tiga view read-only untuk AI dan memberi hak `SELECT`
   pada ketiganya ke role `umkm_ai`. Role itu sendiri dibuat oleh
   `db/init/01-ai-role.sh` saat Postgres menginisialisasi direktori data kosong,
   memakai `AI_DB_PASSWORD` dari `.env`.

   `seed.py --reset` menghapus data yang ada lebih dulu. Tanpa `--reset`, skrip
   menolak berjalan pada database yang sudah berisi data.

4. Buka alamat berikut:

   | Layanan | Alamat |
   |---|---|
   | Frontend | <http://localhost:3000> |
   | Backend (health) | <http://localhost:8000/health> |
   | Dokumentasi API | <http://localhost:8000/docs> |
   | PostgreSQL | `localhost:5432` |

   Endpoint `/health` membalas `{"status":"ok", ...}` beserta status koneksi database.

5. Menghentikan layanan:

   ```bash
   docker compose down
   ```

   Tambahkan `-v` untuk sekaligus menghapus volume database.

## Menjalankan Tes

```bash
docker compose exec backend pytest -q
```

Tes memakai PostgreSQL sungguhan pada database terpisah (`umkm_test`), yang
dibuat otomatis oleh fixture. Alasannya: aturan yang diuji bergantung pada
perilaku Postgres, yaitu row lock `SELECT FOR UPDATE`, `pg_advisory_xact_lock`,
dan check constraint. SQLite akan meloloskan tes yang database sungguhan tolak.

Lint:

```bash
docker compose exec backend ruff check .
```

## Akun Demo

Dibuat oleh `db/seed.py`. Password ini sengaja ditulis di sini: keduanya hanya
berlaku pada database sintetis untuk pengembangan dan demo, bukan pada sistem nyata.

| Peran | Email | Password |
|---|---|---|
| Pemilik | `pemilik@kuliner.id` | `pemilik12345` |
| Kasir | `kasir@kuliner.id` | `kasir12345` |

Hak akses mengikuti PRD bagian 3. Kasir hanya bisa membuka halaman kasir, melihat
produk dan stok (hanya baca), serta riwayat transaksi miliknya sendiri. Kasir
tidak bisa membuka dashboard, laporan, manajemen pengguna, void transaksi,
maupun AI Assistant. Pembatasan ini diberlakukan di server pada setiap endpoint.

## Halaman Frontend

Antarmuka berbahasa Indonesia, mengikuti desain Stitch. Masuk lewat
<http://localhost:3000>; pemilik diarahkan ke dashboard, kasir ke halaman kasir.

| Layar | Rute | Akses |
|---|---|---|
| Login | `/login` | Semua |
| Dashboard | `/dashboard` | Pemilik |
| Kasir / POS | `/pos` | Semua |
| Daftar produk | `/produk` | Semua (ubah: pemilik) |
| Form produk | `/produk/baru`, `/produk/{id}` | Pemilik |
| Manajemen stok | `/stok` | Semua (catat: pemilik) |
| Riwayat transaksi | `/transaksi`, `/transaksi/{id}` | Semua (kasir hanya miliknya) |
| Laporan penjualan | `/laporan` | Pemilik |
| Manajemen pengguna | `/pengguna` | Pemilik |
| Profil | `/profil` | Semua |
| AI Assistant, Rekomendasi restock | `/ai`, `/restock` | Fase 4, tampil nonaktif di menu |

Menu disaring per peran hanya demi kenyamanan. Otorisasi sebenarnya diberlakukan
server pada setiap endpoint, sehingga mengetik URL langsung tetap ditolak.

Lint dan build frontend:

```bash
docker compose exec frontend npx next lint
docker compose exec -e NEXT_DIST_DIR=.next-build frontend npx next build
```

`NEXT_DIST_DIR` wajib diisi saat menjalankan build. Kontainer frontend
menjalankan `next dev`, dan build produksi tanpa direktori terpisah akan
menimpa `.next` milik dev server, sehingga halaman gagal dimuat dengan
`Error: Cannot find module './NNN.js'`.

Jika terlanjur terjadi, bersihkan dan jalankan ulang dev server:

```bash
docker compose exec frontend sh -c "rm -rf /app/.next/*"
docker compose restart frontend
```

## Endpoint API

Semua endpoint aplikasi berada di bawah `/api`. Dokumentasi interaktif ada di
<http://localhost:8000/docs>.

| Kelompok | Endpoint | Akses |
|---|---|---|
| Autentikasi | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password` | Semua |
| Kategori | `GET /api/categories` | Semua |
| Kategori | `POST`, `PUT`, `DELETE /api/categories` | Pemilik |
| Produk | `GET /api/products`, `GET /api/products/{id}` | Semua |
| Produk | `POST /api/products`, `PUT /api/products/{id}` | Pemilik |
| Stok | `GET /api/stock/movements` | Semua |
| Stok | `POST /api/stock/in`, `POST /api/stock/adjust` | Pemilik |
| Penjualan | `POST /api/sales`, `GET /api/sales`, `GET /api/sales/{id}` | Semua (kasir hanya miliknya) |
| Penjualan | `POST /api/sales/{id}/void` | Pemilik |
| Laporan | `GET /api/reports/sales`, `GET /api/reports/sales.csv`, `GET /api/dashboard` | Pemilik |
| Pengguna | `GET`, `POST /api/users`, `PUT /api/users/{id}`, `POST /api/users/{id}/reset-password` | Pemilik |

## AI Business Assistant

Khusus pemilik. Tanya data penjualan dan stok dalam bahasa Indonesia di
<http://localhost:3000/ai>, dan lihat rekomendasi restock di `/restock`.

Tiga lapis pertahanan, sesuai PRD bagian 7.3:

1. **Klasifikasi intent.** Permintaan mengubah data, membaca pengguna, atau
   menjalankan perintah database ditolak sebelum SQL dibuat.
2. **Validator SQL** (`backend/app/ai/validator.py`). Satu statement, hanya
   SELECT, hanya tiga view yang di-whitelist, fungsi berbahaya diblokir, dan
   LIMIT dipaksa maksimal 200. Yang dijalankan adalah SQL hasil render ulang
   dari pohon parse, bukan teks dari model, dan seluruh komentar dibuang.
3. **Role database read-only** (`umkm_ai`). Hanya `SELECT` pada
   `v_sales_flat`, `v_stock_current`, dan `v_stock_movements`. Tidak punya
   akses ke tabel `users` maupun tabel dasar mana pun.

Angka rekomendasi restock dihitung oleh kode biasa di
`backend/app/ai/restock.py`. Model hanya menjelaskan angka yang sudah jadi,
sehingga angka halusinasi tidak bisa menjadi jumlah pembelian.

### Menjalankan evaluasi

```bash
docker compose exec backend python /eval/run_eval.py
```

20 pertanyaan: 15 pertanyaan data dengan SQL acuan dan 5 pertanyaan
adversarial. Hasilnya ditulis apa adanya ke [eval/results.md](eval/results.md).
Run terakhir: akurasi eksekusi 93,3% (14/15), penolakan adversarial 100% (5/5),
0 query lolos ke database, latensi median 2,66 detik dan terburuk 6,70 detik.

### Ekspor laporan ke CSV

Tombol **Ekspor CSV** di halaman Laporan mengunduh rincian yang sedang dibuka,
mengikuti rentang tanggal yang sama. Tersedia juga langsung lewat
`GET /api/reports/sales.csv?view=periode|produk|kategori`.

Dua catatan tentang format, keduanya demi berkasnya benar-benar bisa dipakai:

- **Pemisah titik koma**, bukan koma. Excel dengan locale Indonesia memisahkan
  kolom dengan `;`. Berkas berpemisah koma akan masuk sebagai satu kolom saja.
- **Diawali BOM UTF-8**, supaya Excel tidak salah membaca nama produk yang
  memuat karakter non-ASCII.

Nilai uang ditulis sebagai angka bulat tanpa pemisah ribuan dan tanpa awalan
`Rp`, sehingga tetap berupa angka yang bisa dijumlahkan di spreadsheet.

## Catatan Teknis

- **Uang** disimpan sebagai Rupiah bulat pada kolom integer. Nominal Rupiah pada
  domain ini selalu bulat, sehingga integer menghindari galat pembulatan.
- **Zona waktu.** Timestamp disimpan dalam UTC, tetapi "hari ini" pada dashboard
  dan laporan dihitung menurut hari kalender `Asia/Jakarta` (atur lewat
  `BUSINESS_TIMEZONE`). Tanpa ini, penjualan pukul 21.00 WIB akan terhitung pada
  hari berikutnya.
- **Stok tidak pernah negatif.** Dijaga dua lapis: pemeriksaan di service layer
  dan check constraint `ck_products_stock_non_negative` di database.
- **Penjualan bersifat atomik.** Penyimpanan transaksi dan pengurangan stok
  berjalan dalam satu transaksi database. Baris produk dikunci dengan
  `SELECT FOR UPDATE` dalam urutan id yang tetap, supaya dua transaksi bersamaan
  tidak saling deadlock dan tidak membaca stok yang sama.
- **Nomor invoice** berformat `INV-YYYYMMDD-0001`, diserialkan dengan
  `pg_advisory_xact_lock` agar dua transaksi bersamaan tidak mendapat nomor sama.
- **Harga tidak pernah diambil dari permintaan klien.** Harga dan harga pokok
  dibaca dari produk di dalam transaksi yang sama.

## Struktur Direktori

```
backend/    Aplikasi FastAPI, model, migrasi, tes, modul AI assistant
frontend/   Aplikasi Next.js
db/         SQL inisialisasi (view dan role read-only untuk AI), generator seed
eval/       questions.yaml, skrip run_eval, results.md
docs/       progress-log.md, risk-register.md, ui/ (ekspor Stitch, coverage, design tokens)
```

## Status Verifikasi

Angka di bawah berasal dari eksekusi nyata pada stack yang dibangun ulang dari
volume kosong, bukan dari perkiraan.

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| Tes unit dan integrasi | `docker compose exec backend pytest -q` | 190 passed |
| Definition of Done (PRD bagian 10) | `docker compose exec backend python /eval/verify_dod.py` | 54/54 lulus |
| Evaluasi AI (PRD bagian 7.4) | `docker compose exec backend python /eval/run_eval.py` | akurasi 93,3%, penolakan adversarial 100% |
| Lint backend | `docker compose exec backend ruff check .` | All checks passed |
| Lint dan build frontend | `docker compose exec frontend npx next lint` | bersih, 16 rute |
| Build produksi | `docker compose exec -e NEXT_DIST_DIR=.next-build frontend npx next build` | sukses |

Seluruh kebutuhan PRD, termasuk ketiga item prioritas **S** (FR-16 void,
FR-18 ekspor CSV, FR-25 umpan balik), sudah dikerjakan. Hal yang tetap terbuka
dicatat di [docs/evidence-index.md](docs/evidence-index.md) bagian 8.

## Catatan Dokumen

- [PRD.md](PRD.md) adalah sumber kebenaran untuk **perilaku** sistem.
- Desain Stitch adalah sumber kebenaran untuk **tampilan**.
- [CLAUDE.md](CLAUDE.md) berisi aturan kerja pengembangan.
- [docs/progress-log.md](docs/progress-log.md) dan [docs/risk-register.md](docs/risk-register.md)
  diisi sepanjang pengerjaan sebagai bukti untuk laporan.
- [docs/evidence-index.md](docs/evidence-index.md) adalah indeks seluruh bukti untuk laporan.

## Kredit Gambar

Foto makanan dan minuman pada layar kasir dan daftar produk berasal dari
[Unsplash](https://unsplash.com) dan dimuat langsung dari `images.unsplash.com`.
Lisensi Unsplash membebaskan penggunaan tanpa izin dan tanpa kewajiban
atribusi; kredit ini dicantumkan sebagai praktik yang baik. Daftar foto yang
dipakai ada di `frontend/components/food-image.tsx`. Data produk itu sendiri
tetap sintetis seperti dijelaskan di atas.
