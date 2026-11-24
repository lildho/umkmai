# Sistem Informasi Inventaris dan Penjualan UMKM Kuliner dengan AI Business Assistant

Proyek mata kuliah Manajemen Proyek Perangkat Lunak (MPPL), dikerjakan individu.
Sumber kebenaran ruang lingkup ada di [PRD.md](PRD.md).

Aplikasi web untuk mencatat produk, stok, dan penjualan UMKM kuliner, dilengkapi
AI Business Assistant yang menjawab pertanyaan tentang data bisnis secara **hanya-baca**
dan menampilkan SQL yang dijalankan.

## Status

Fase 0 (scaffold) selesai: kerangka backend, frontend, dan Docker Compose sudah berjalan.
Fitur fungsional (produk, stok, penjualan, laporan, AI Assistant) dikerjakan pada fase berikutnya.

## Catatan penting: data seed bersifat sintetis

Seluruh data contoh pada repositori ini **sintetis** — dibuat oleh skrip generator dengan
seed acak tetap, **bukan** data usaha nyata milik UMKM mana pun. Angka omzet, produk, dan
transaksi di dalamnya tidak boleh dipakai sebagai acuan bisnis.

## Teknologi

| Lapisan | Teknologi |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy, Alembic, pytest |
| Database | PostgreSQL 16 |
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| AI | LangGraph, `sqlglot` untuk validasi SQL (fase 4) |
| Infrastruktur | Docker Compose |

## Cara menjalankan

Prasyarat: Docker dan Docker Compose.

1. Siapkan berkas environment:

   ```bash
   cp .env.example .env
   ```

   Isi nilainya sesuai kebutuhan. Berkas `.env` sudah diabaikan Git — jangan pernah di-commit.
   Kunci LLM (`LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`) baru diperlukan pada fase 4.

2. Jalankan seluruh layanan:

   ```bash
   docker compose up --build
   ```

3. Buka alamat berikut:

   | Layanan | Alamat |
   |---|---|
   | Frontend | <http://localhost:3000> |
   | Backend (health check) | <http://localhost:8000/health> |
   | Dokumentasi API | <http://localhost:8000/docs> |

   `/health` mengembalikan JSON seperti:

   ```json
   {"status":"ok","app":"UMKM Kuliner API","env":"development","database":"ok"}
   ```

4. Menghentikan layanan:

   ```bash
   docker compose down
   ```

   Tambahkan `-v` bila ingin menghapus volume database.

## Menjalankan tes

```bash
docker compose run --rm backend pytest
```

Atau secara lokal, dari direktori `backend/`:

```bash
pip install -r requirements-dev.txt
pytest
```

## Migrasi database

Tabel sesuai PRD bagian 6 dibuat pada fase 2. Perintahnya:

```bash
docker compose exec backend alembic upgrade head
```

## Akun demo

Belum tersedia. Akun demo dibuat bersama skrip seed pada fase 2 dan dicatat di bagian ini.

## Struktur repositori

```
backend/    Aplikasi FastAPI, model, migrasi, tes, modul AI assistant
frontend/   Aplikasi Next.js
db/         SQL inisialisasi (view dan role read-only AI), generator data seed
eval/       questions.yaml, skrip run_eval, results.md
docs/       progress-log.md, risk-register.md, ui/ (screenshot, ekspor)
```

## Dokumen pendukung

- [PRD.md](PRD.md) — kebutuhan produk
- [docs/progress-log.md](docs/progress-log.md) — catatan kerja per sesi
- [docs/risk-register.md](docs/risk-register.md) — daftar risiko dan statusnya
