# Sistem Informasi Inventaris dan Penjualan UMKM Kuliner dengan AI Business Assistant

Proyek mata kuliah Manajemen Proyek Perangkat Lunak (MPPL). Pengembang: Ridho Fadlallah (individu).

Sistem ini menyatukan pencatatan stok dan penjualan untuk UMKM kuliner dalam satu aplikasi web,
lalu menambahkan AI Business Assistant agar pemilik dapat bertanya tentang data bisnisnya dalam
bahasa Indonesia. Kebutuhan lengkap ada di [PRD.md](PRD.md).

> **Data seed bersifat sintetis.** Seluruh data contoh pada sistem ini dibuat oleh skrip generator
> dan **bukan** data usaha nyata. Data tersebut hanya untuk pengembangan, pengujian, dan demonstrasi.

## Status

Fase 0 (scaffold) selesai. Fase berikutnya mengikuti urutan di [KICKOFF.md](KICKOFF.md).

| Fase | Isi | Status |
|---|---|---|
| 0 | Scaffold repo, Docker Compose | Selesai |
| 1 | Ambil desain Stitch, audit cakupan 12 layar | Belum |
| 2 | Backend: model, migrasi, seed, auth/RBAC, endpoint, tes | Belum |
| 3 | Frontend dari desain Stitch | Belum |
| 4 | AI Business Assistant dan evaluasi | Belum |
| 5 | QA, polish, bukti laporan | Belum |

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

3. Buka alamat berikut:

   | Layanan | Alamat |
   |---|---|
   | Frontend | <http://localhost:3000> |
   | Backend (health) | <http://localhost:8000/health> |
   | Dokumentasi API | <http://localhost:8000/docs> |
   | PostgreSQL | `localhost:5432` |

   Endpoint `/health` membalas `{"status":"ok", ...}` beserta status koneksi database.

4. Menghentikan layanan:

   ```bash
   docker compose down
   ```

   Tambahkan `-v` untuk sekaligus menghapus volume database.

## Menjalankan Tes

```bash
docker compose exec backend pytest -v
```

## Akun Demo

Belum tersedia. Akun demo dibuat oleh skrip seed pada fase 2 dan akan dicatat di bagian ini.

## Struktur Direktori

```
backend/    Aplikasi FastAPI, model, migrasi, tes, modul AI assistant
frontend/   Aplikasi Next.js
db/         SQL inisialisasi (view dan role read-only untuk AI), generator seed
eval/       questions.yaml, skrip run_eval, results.md
docs/       progress-log.md, risk-register.md, ui/ (ekspor Stitch, coverage, design tokens)
```

## Catatan Dokumen

- [PRD.md](PRD.md) adalah sumber kebenaran untuk **perilaku** sistem.
- Desain Stitch adalah sumber kebenaran untuk **tampilan**.
- [CLAUDE.md](CLAUDE.md) berisi aturan kerja pengembangan.
- [docs/progress-log.md](docs/progress-log.md) dan [docs/risk-register.md](docs/risk-register.md)
  diisi sepanjang pengerjaan sebagai bukti untuk laporan.
