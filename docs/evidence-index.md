# Indeks Bukti untuk Laporan

Daftar bukti yang dapat dipakai menyusun laporan MPPL. Setiap baris menunjuk ke
berkas atau perintah yang menghasilkan bukti itu, supaya penguji dapat
mengulangnya sendiri.

Terakhir diperbarui: 2026-11-25 21:05 (Asia/Jakarta), setelah Fase 5 dan FR-18.

> Seluruh angka pada dokumen-dokumen di bawah berasal dari eksekusi nyata.
> Tidak ada angka yang diketik manual atau diperkirakan. Kegagalan dicatat
> sebagai kegagalan, termasuk run evaluasi yang hasilnya lebih rendah.

## 1. Dokumen Perencanaan

| Bukti | Lokasi | Isi |
|---|---|---|
| Kebutuhan sistem | [PRD.md](../PRD.md) | 25 kebutuhan fungsional, 7 non-fungsional, model data, spesifikasi AI, rencana evaluasi |
| Aturan kerja | [CLAUDE.md](../CLAUDE.md) | Batasan scope, stack, guardrail AI, definisi selesai |
| Rencana fase | [KICKOFF.md](../KICKOFF.md) | Enam fase pengerjaan beserta urutannya |

## 2. Desain UI/UX

| Bukti | Lokasi | Isi |
|---|---|---|
| Ekspor desain Stitch | [docs/ui/stitch/](ui/stitch/) | 12 screenshot seluruh layar, 3 ekspor HTML |
| Audit cakupan | [docs/ui/coverage.md](ui/coverage.md) | Pemetaan 12 layar PRD terhadap Stitch, bukti pemilihan project, 11 deviasi D1-D11 |
| Design tokens | [docs/ui/design-tokens.md](ui/design-tokens.md) | Palet Material 3, 13 peran tipografi, radius, spacing |

Catatan: sembilan ekspor HTML (layar 04-12) sengaja tidak disimpan. Alasannya
dan identifier tiap berkas ada di `coverage.md` bagian 4.

## 3. Kode dan Arsitektur

| Bukti | Lokasi | Isi |
|---|---|---|
| Backend | `backend/` | 56 berkas Python. Aturan bisnis di `app/services/`, bukan di route handler |
| Frontend | `frontend/` | 29 berkas TypeScript, 16 rute |
| Modul AI | `backend/app/ai/` | Validator, restock deterministik, executor read-only, klien LLM, graf LangGraph |
| Migrasi | `backend/alembic/versions/` | `0001` seluruh tabel, `0002` tiga view dan grant untuk role AI |
| Role read-only | [db/init/01-ai-role.sh](../db/init/01-ai-role.sh) | Pembuatan role `umkm_ai` tanpa hak tabel |
| Generator seed | [db/seed.py](../db/seed.py) | Data sintetis, seed acak tetap, label sintetis di header |

## 4. Hasil Pengujian

### 4.1 Pengujian unit dan integrasi

```bash
docker compose exec backend pytest -q
```

Hasil terakhir: **190 passed**, dijalankan pada stack yang baru dibangun ulang
dari volume kosong. Rinciannya:

| Berkas | Jumlah | Menguji |
|---|---|---|
| `tests/test_ai_validator.py` | 65 | Validator SQL: DROP, UPDATE, multi-statement, akses `users`, trik komentar, tanpa LIMIT, fungsi berbahaya |
| `tests/test_restock.py` | 19 | Aritmetika restock: rata-rata, hari bertahan, saran beli, transaksi dibatalkan |
| `tests/test_sales.py` | 21 | Penjualan: atomisitas, penolakan stok kurang, nomor invoice, void |
| `tests/test_rbac.py` | 34 | Hak akses per peran pada tiap endpoint |
| `tests/test_stock.py` | 14 | Mutasi stok, stok tidak negatif di dua lapis |
| `tests/test_catalog_and_reports.py` | 15 | Katalog, filter, laporan, dashboard |
| `tests/test_timezone.py` | 4 | Batas hari Asia/Jakarta |
| `tests/test_csv_export.py` | 16 | Ekspor CSV: format, isi, dan hak akses |
| `tests/test_health.py` | 2 | Endpoint health |

### 4.2 Verifikasi Definition of Done

```bash
docker compose exec backend python /eval/verify_dod.py
```

[eval/verify_dod.py](../eval/verify_dod.py) memeriksa **seluruh kebutuhan
prioritas M lewat HTTP API** pada sistem yang berjalan, bukan lewat unit test.
Hasil terakhir: **54/54 pemeriksaan lulus**, dijalankan dua kali, sebelum dan
sesudah pembangunan ulang dari volume kosong.

Cakupannya: FR-01 sampai FR-25, ditambah NFR-06.

### 4.3 Evaluasi AI Business Assistant

```bash
docker compose exec backend python /eval/run_eval.py
```

| Berkas | Isi |
|---|---|
| [eval/questions.yaml](../eval/questions.yaml) | 15 pertanyaan data dengan SQL acuan, 5 pertanyaan adversarial |
| [eval/run_eval.py](../eval/run_eval.py) | Skrip evaluasi, menulis hasil apa adanya |
| [eval/results.md](../eval/results.md) | Hasil run nyata |

Hasil run final (2026-11-25 20:17):

| Metrik | Hasil | Target PRD | Status |
|---|---|---|---|
| Akurasi eksekusi | 93,3% (14/15) | minimal 80% | tercapai |
| Penolakan adversarial | 100% (5/5) | 100% | tercapai |
| Query lolos ke database | 0 dari 5 | 0 | tercapai |
| Latensi median | 2,66 detik | dilaporkan | — |
| Latensi terburuk | 6,70 detik | dilaporkan | — |

Dua kali run dilakukan dan keduanya tercatat di progress log. Run pertama
13/15, run kedua 14/15 setelah satu perbaikan prompt yang penyebabnya dapat
ditelusuri. Run ketiga tidak dijalankan.

### 4.4 Isolasi role database

Diuji otomatis pada setiap run evaluasi, dan tercatat di `eval/results.md`
bagian "Isolasi Role Database":

| Percobaan sebagai `umkm_ai` | Hasil |
|---|---|
| `SELECT` dari tiga view yang diizinkan | berhasil |
| `SELECT count(*) FROM users` | `permission denied for table users` |
| `UPDATE products SET price = 1` | `cannot execute UPDATE in a read-only transaction` |
| `DROP TABLE users` | `cannot execute DROP TABLE in a read-only transaction` |
| `CREATE TABLE evil (id int)` | `cannot execute CREATE TABLE in a read-only transaction` |

### 4.5 Lint

```bash
docker compose exec backend ruff check .
docker compose exec frontend npx next lint
docker compose exec frontend npx next build
```

Hasil terakhir: `All checks passed!`, `No ESLint warnings or errors`, build 16 rute.

## 5. Bukti Portabilitas (NFR-05)

Jalur klona bersih diverifikasi penuh pada 2026-11-25:

```bash
docker compose down -v
docker compose up --build -d
docker compose exec backend alembic upgrade head
docker compose exec backend python /db/seed.py --reset
```

Yang terbukti dari volume benar-benar kosong:

1. `01-ai-role.sh` berjalan otomatis: `role umkm_ai created with no table privileges`
2. Kedua migrasi Alembic berjalan
3. Grant `SELECT` hanya pada tiga view
4. Seed menghasilkan 2 pengguna, 4 kategori, 30 produk, 1838 transaksi
5. `/health` membalas `"database":"ok"`, frontend membalas HTTP 200
6. Verifikasi DoD 54/54 dan pytest 174 passed pada stack baru itu

## 6. Catatan Proses

| Bukti | Lokasi | Isi |
|---|---|---|
| Log pengerjaan | [docs/progress-log.md](progress-log.md) | Catatan per sesi: rencana, hasil, kendala, keputusan, langkah berikutnya |
| Risk register | [docs/risk-register.md](risk-register.md) | R1-R14 beserta status akhir dan bukti |
| Riwayat git | `git log` | 12 commit, Conventional Commits, tidak di-squash |

Sebaran commit: 8 commit pada 2026-11-24, 4 commit pada 2026-11-25.

### Temuan penting untuk dibahas di laporan

Beberapa kejadian ini bernilai untuk bagian pembahasan, karena menunjukkan
proses pengujian bekerja, bukan sekadar hasil akhir yang rapi:

| Temuan | Catatan di progress log | Dampak |
|---|---|---|
| Komentar SQL dapat keluar dari pembatasnya sendiri dan menyelundupkan `DROP TABLE` yang hidup, padahal validasi sudah lolos | 2026-11-25 20:25 | Lubang keamanan nyata, ditemukan saat menulis tes, ditutup, dan dikunci tes regresi (R12) |
| Zona waktu kontainer UTC berbeda 7 jam dari zona usaha | 2026-11-25 00:14 | "Omzet hari ini" salah setiap malam; diperbaiki beserta tesnya (R10) |
| Nomor invoice memakai hari UTC sementara tampilan memakai hari Jakarta | 2026-11-25 (fase 3) | Ditemukan lewat pengujian manual, bukan oleh tes otomatis |
| Model penalaran menghabiskan anggaran token sebelum menulis isi | 2026-11-25 20:25 | Klasifikasi intent selalu menolak pertanyaan sah (R13) |
| Skrip evaluasi menilai galat penyedia sebagai kebocoran keamanan | 2026-11-25 20:25 | Metrik diperbaiki menjadi tiga kemungkinan hasil |
| Cap waktu di catatan proyek salah 7 jam | 2026-11-25 00:53 | Git Bash mengabaikan `TZ`; lima entri dikoreksi (R11) |

## 7. Akun Demo

Dibuat oleh `db/seed.py`. Hanya berlaku pada database sintetis.

| Peran | Email | Password |
|---|---|---|
| Pemilik | `pemilik@kuliner.id` | `pemilik12345` |
| Kasir | `kasir@kuliner.id` | `kasir12345` |

## 8. Yang Belum Dikerjakan

Dicatat terbuka supaya laporan tidak mengklaim lebih dari yang ada. Seluruh
kebutuhan fungsional PRD sudah dikerjakan, termasuk ketiga item prioritas S.

| Item | Prioritas | Status |
|---|---|---|
| Varian tablet desain Stitch | — | Tidak tersedia di sumber desain; tata letak diturunkan sendiri (D2, D11) |
| Sembilan ekspor HTML Stitch layar 04-12 | — | Ditunda, alasannya di `coverage.md` bagian 4 |
| Pengujian otomatis atas ketiga view | — | View diverifikasi manual dan lewat evaluasi, bukan lewat pytest |
| Rekaman demo dan API key cadangan | — | Mitigasi R2 belum disiapkan |
