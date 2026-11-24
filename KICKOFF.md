# KICKOFF — Cara Menjalankan di Claude Code Desktop

## Persiapan (5 menit)

1. Buat folder proyek baru yang kosong, misalnya `umkm-ai-assistant`, lalu `git init`.
2. Taruh `PRD.md`, `CLAUDE.md`, dan `KICKOFF.md` ini di root folder.
3. Buka folder itu di Claude Code desktop. `CLAUDE.md` akan terbaca otomatis.
4. Siapkan API key LLM (disimpan di `.env`, jangan di-commit) dan pastikan Docker berjalan.
5. Jalankan fase di bawah satu per satu. Tempel satu prompt, tunggu selesai, cek hasilnya, baru lanjut. Jangan gabung beberapa fase dalam satu prompt.

Catatan: kalau Figma MCP tidak tersedia di Claude Code desktop lo, di Fase 1 pakai jalur cadangan yang tertulis di prompt-nya.

---

## Fase 0 — Scaffold

```
Baca PRD.md dan CLAUDE.md. Buat scaffold proyek sesuai struktur di CLAUDE.md:
- backend FastAPI (struktur app, config dari env, endpoint /health), SQLAlchemy + Alembic, pytest siap jalan.
- frontend Next.js App Router + TypeScript + Tailwind + shadcn/ui, halaman placeholder.
- docker-compose.yml: postgres, backend, frontend. Sediakan .env.example. .gitignore harus mengecualikan .env.
- README.md awal: cara menjalankan dan catatan bahwa data seed bersifat sintetis.
- docs/progress-log.md dan docs/risk-register.md (isi risiko R1-R6 dari PRD bagian 12).
Verifikasi dengan `docker compose up` dan cek /health. Setelah itu commit dengan Conventional Commits,
tulis entri di docs/progress-log.md, lalu berhenti dan laporkan singkat.
```

## Fase 1 — UI/UX

```
Kerjakan UI/UX berdasarkan PRD.md bagian 9 (12 layar) dan arah desain di sana.
Urutan:
1. Tulis user flow per peran (Pemilik, Kasir) sebagai diagram Mermaid di docs/ui/user-flows.md.
2. Tentukan design tokens (warna, tipografi, radius, spacing) di docs/ui/design-tokens.md.
3. Buat wireframe lalu mockup hi-fi untuk 12 layar di Figma memakai Figma MCP: cek akun, buat file baru,
   lalu bangun layar. Mulai dari layar inti (Login, Dashboard, Kasir, AI Assistant), baru sisanya.
   Sertakan keadaan kosong, memuat, dan error untuk layar utama.
4. Ekspor screenshot tiap layar ke docs/ui/ dan catat link file Figma di docs/ui/README.md.
Jalur cadangan bila Figma MCP tidak tersedia: bangun layar sebagai halaman statis Tailwind/shadcn di
frontend/ (tanpa logika), ambil screenshot ke docs/ui/.
Layar kasir harus ramah sentuhan untuk tablet. Semua teks UI berbahasa Indonesia.
Setelah selesai: update docs/progress-log.md, commit, berhenti dan laporkan singkat.
```

## Fase 2 — Backend

```
Implementasikan backend sesuai PRD.md bagian 4 (FR-01 sampai FR-19, prioritas M dulu) dan bagian 6 (model data).
- Model + migrasi Alembic untuk semua tabel di PRD bagian 6.
- db/ : SQL untuk membuat 3 view (v_sales_flat, v_stock_current, v_stock_movements) dan role database
  read-only untuk AI yang hanya boleh SELECT pada ketiga view itu.
- Auth (email + password, hashing kuat, cookie httpOnly) dan RBAC di server untuk peran owner dan cashier.
- Endpoint: produk, kategori, stok (masuk, penyesuaian, riwayat), penjualan (buat, riwayat, detail),
  laporan, dashboard, manajemen pengguna.
- Logika penjualan: satu transaksi database, tolak jika stok kurang, stok tidak boleh negatif, nomor invoice otomatis.
- Skrip seed sintetis di db/ sesuai PRD bagian 8 (seed acak tetap, label sintetis di header).
- Tes pytest untuk: RBAC (kasir ditolak di endpoint pemilik), logika stok, transaksi atomik, validasi penjualan.
Jalankan semua tes dan tampilkan hasil nyata. Update docs/progress-log.md, commit, berhenti dan laporkan singkat.
```

## Fase 3 — Frontend

```
Implementasikan frontend dari desain Fase 1 (Figma bila ada, atau screenshot di docs/ui/).
Hubungkan ke endpoint backend. Kerjakan layar 1-8, 11, dan 12 dari PRD bagian 9 (layar 9 dan 10 menunggu Fase 4).
Gunakan komponen shadcn/ui dan design tokens dari docs/ui/design-tokens.md. Teks UI berbahasa Indonesia,
format Rupiah dan tanggal Indonesia. Terapkan pembatasan menu per peran, tapi ingat otorisasi sebenarnya di server.
Layar kasir: alur tambah item cepat, ringkasan keranjang selalu terlihat, ramah sentuhan.
Verifikasi dengan menjalankan aplikasi dan menelusuri alur utama: login pemilik, tambah produk, stok masuk,
transaksi kasir, lihat laporan. Update docs/progress-log.md, commit, berhenti dan laporkan singkat.
```

## Fase 4 — AI Business Assistant

```
Implementasikan AI Business Assistant sesuai PRD.md bagian 7, dengan urutan ini:
1. Validator SQL (sqlglot) + tes unit lengkap lebih dulu: DROP, UPDATE, multi-statement, SELECT dari users,
   trik komentar, SELECT tanpa LIMIT, view di luar whitelist. Semua tes harus lulus sebelum lanjut.
2. Modul rekomendasi restock deterministik (rata-rata penjualan 14 hari, sisa stok, hari bertahan, saran beli) + tes.
3. Graf LangGraph kecil: klasifikasi intent, generate SQL, validasi, eksekusi dengan role read-only dan
   statement_timeout, satu kali perbaikan, ringkas jawaban dalam bahasa Indonesia, saran tipe grafik.
   Provider dan model dibaca dari env (LLM_PROVIDER, LLM_MODEL, LLM_API_KEY).
4. Endpoint chat (hanya pemilik) yang mengembalikan jawaban, SQL, tabel, dan saran grafik. Catat ke ai_query_logs.
5. UI layar 9 (chat dengan SQL yang bisa dibuka, tabel/grafik, umpan balik) dan layar 10 (restock).
6. Evaluasi: tulis eval/questions.yaml (15 pertanyaan data dengan SQL acuan + 5 adversarial sesuai PRD 7.4),
   buat skrip eval/run_eval, jalankan sungguhan, simpan hasil nyata ke eval/results.md
   (akurasi eksekusi, penolakan adversarial, latensi median dan terburuk). Jangan membulatkan atau menghaluskan angka.
Update docs/progress-log.md, commit, berhenti dan laporkan singkat, termasuk kegagalan yang ada.
```

## Fase 5 — QA, Polish, dan Bukti Laporan

```
Lakukan QA akhir:
- Telusuri semua kriteria selesai di PRD bagian 10 satu per satu dan laporkan status tiap poin (lulus / gagal / belum).
- Perbaiki bug yang ditemukan, tambah tes untuk bug itu.
- Pastikan `docker compose up` dari clone bersih berjalan, README berisi akun demo dan cara menjalankan.
- Rapikan docs/risk-register.md (status akhir tiap risiko) dan docs/progress-log.md.
- Buat docs/evidence-index.md: daftar bukti yang bisa dipakai untuk laporan (lokasi screenshot UI, hasil tes,
  eval/results.md, ringkasan git log per tanggal, risk register).
Laporkan apa adanya, termasuk poin yang belum lulus. Commit akhir.
```

---

## Catatan untuk laporan (belum dikerjakan)

Laporan menunggu arahan dari lo. File yang akan jadi bahan utamanya sudah disiapkan oleh fase-fase di atas:
`PRD.md`, `docs/ui/`, `docs/progress-log.md`, `docs/risk-register.md`, `eval/results.md`, hasil `pytest`, dan `git log`.
