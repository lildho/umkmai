# PRD — Sistem Informasi Inventaris dan Penjualan UMKM Kuliner dengan AI Business Assistant

| Item | Isi |
|---|---|
| Mata kuliah | Manajemen Proyek Perangkat Lunak (MPPL) |
| Pengembang | Ridho Fadlallah (individu) |
| Versi dokumen | 0.2 (lihat Riwayat Perubahan di akhir dokumen) |
| Tanggal | 2026-11-24 |
| Status | Draft awal, dasar untuk pengerjaan |

## 1. Latar Belakang dan Tujuan

UMKM kuliner umumnya mencatat stok dan penjualan secara manual atau di spreadsheet terpisah. Akibatnya stok sulit dipantau, laporan penjualan lambat dibuat, dan pemilik jarang punya waktu menganalisis data. Sistem ini menyatukan pencatatan stok dan penjualan dalam satu aplikasi web, lalu menambahkan asisten AI agar pemilik bisa bertanya tentang data bisnisnya dengan bahasa sehari-hari.

Tujuan:
1. Mencatat produk, stok, dan transaksi penjualan secara akurat.
2. Menyajikan laporan dan dashboard yang bisa dibaca tanpa keahlian teknis.
3. Menyediakan AI Business Assistant yang menjawab pertanyaan berbasis data dengan aman (hanya baca) dan transparan (SQL yang dijalankan ditampilkan).

## 2. Ruang Lingkup

**Dalam scope (MVP):**
- Login dan hak akses berbasis peran.
- Manajemen produk dan kategori.
- Manajemen stok: stok masuk, penyesuaian, riwayat mutasi, peringatan stok menipis.
- Transaksi penjualan (halaman kasir) dan riwayat transaksi.
- Laporan penjualan dan dashboard.
- AI Business Assistant: tanya-jawab data (text-to-SQL read-only) dan rekomendasi restock.

**Di luar scope:**
- Payment gateway (metode bayar hanya dicatat sebagai label).
- Multi-cabang, multi-toko.
- Cetak struk ke printer, integrasi hardware.
- Aplikasi mobile native.
- Akuntansi lengkap (jurnal, pajak).

## 3. Aktor dan Hak Akses

| Aktor | Hak akses |
|---|---|
| Pemilik | Semua fitur: produk, stok, penjualan, void transaksi, laporan, dashboard, pengguna, AI Assistant. |
| Kasir | Halaman kasir, riwayat transaksi miliknya sendiri, melihat produk dan stok (hanya baca). Tidak bisa void, laporan, pengguna, maupun AI Assistant. |

## 4. Kebutuhan Fungsional

Prioritas: **M** = Must (wajib ada di MVP), **S** = Should (dikerjakan jika waktu cukup).

### 4.1 Autentikasi dan Pengguna
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-01 | Pengguna dapat login dan logout dengan email dan password. | M |
| FR-02 | Hak akses dibatasi per peran, dan pembatasan diberlakukan di sisi server. | M |
| FR-03 | Pemilik dapat membuat, menonaktifkan, dan mengatur ulang password akun kasir. | M |

### 4.2 Produk dan Kategori
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-04 | Pemilik dapat menambah, mengubah, dan menonaktifkan produk (SKU, nama, kategori, harga jual, harga pokok, satuan, stok minimum). | M |
| FR-05 | Pemilik dapat mengelola kategori produk. | M |
| FR-06 | Produk dapat dicari dan difilter berdasarkan nama, kategori, dan status stok. | M |

### 4.3 Stok
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-07 | Pemilik dapat mencatat stok masuk beserta jumlah dan keterangan. | M |
| FR-08 | Pemilik dapat melakukan penyesuaian stok (stock opname) dengan alasan wajib diisi. | M |
| FR-09 | Stok berkurang otomatis saat transaksi penjualan disimpan. | M |
| FR-10 | Sistem menyimpan riwayat setiap mutasi stok (jenis, jumlah, pelaku, waktu). | M |
| FR-11 | Sistem menandai produk dengan stok di bawah atau sama dengan stok minimum. | M |

### 4.4 Penjualan
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-12 | Kasir dapat memilih produk, mengatur jumlah, dan menyusun keranjang. | M |
| FR-13 | Kasir dapat menyimpan transaksi dengan nomor invoice otomatis dan metode bayar (tunai, QRIS manual, transfer manual). | M |
| FR-14 | Sistem menolak transaksi jika stok produk tidak mencukupi. | M |
| FR-15 | Pengguna dapat melihat riwayat dan detail transaksi sesuai hak aksesnya. | M |
| FR-16 | Pemilik dapat membatalkan (void) transaksi dengan alasan, dan stok dikembalikan. | S |

### 4.5 Laporan dan Dashboard
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-17 | Pemilik dapat melihat laporan penjualan per periode, per produk, dan per kategori. | M |
| FR-18 | Laporan dapat diekspor ke CSV. | S |
| FR-19 | Dashboard menampilkan omzet hari ini, jumlah transaksi, produk terlaris, daftar stok menipis, dan grafik penjualan 7 dan 30 hari. | M |

### 4.6 AI Business Assistant
| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-20 | Pemilik dapat bertanya tentang data bisnis dalam bahasa Indonesia, dan sistem menjawab berdasarkan hasil query nyata. | M |
| FR-21 | Setiap jawaban menampilkan SQL yang dijalankan, hasil dalam tabel, dan grafik bila sesuai. | M |
| FR-22 | Permintaan yang bukan baca-data (ubah, hapus, tambah) atau di luar data yang diizinkan ditolak dengan penjelasan. | M |
| FR-23 | Sistem memberi rekomendasi restock berdasarkan rata-rata penjualan harian dan sisa stok, dihitung secara deterministik, lalu dijelaskan oleh AI. | M |
| FR-24 | Semua interaksi AI dicatat (pertanyaan, SQL, status, waktu respons). | M |
| FR-25 | Pemilik dapat memberi umpan balik (jawaban membantu atau tidak) pada setiap jawaban. | S |

## 5. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan |
|---|---|---|
| NFR-01 | Keamanan | Password disimpan dengan hashing kuat. Sesi memakai cookie httpOnly. Otorisasi dicek di server pada setiap endpoint. |
| NFR-02 | Keamanan AI | AI hanya mengakses database lewat role read-only yang terbatas pada view yang diizinkan, dengan batas waktu eksekusi dan batas jumlah baris. |
| NFR-03 | Kegunaan | Antarmuka berbahasa Indonesia, responsif untuk laptop dan tablet, format Rupiah dan tanggal Indonesia. |
| NFR-04 | Kinerja | Operasi CRUD dan halaman kasir responsif pada data seed. Waktu respons AI diukur dan dilaporkan (median dan terburuk). |
| NFR-05 | Portabilitas | Seluruh sistem dapat dijalankan dengan `docker compose up` dan README yang jelas. |
| NFR-06 | Keandalan | Pengurangan stok dan penyimpanan transaksi berjalan dalam satu transaksi database. Stok tidak boleh negatif. |
| NFR-07 | Keterlacakan | Perubahan stok dan interaksi AI dapat ditelusuri lewat riwayat dan log. |

## 6. Model Data

Entitas utama (nama tabel dalam bahasa Inggris, snake_case):

| Tabel | Kolom penting |
|---|---|
| `users` | id, name, email, password_hash, role (`owner` / `cashier`), is_active, created_at |
| `categories` | id, name |
| `products` | id, sku, name, category_id, price, cost, unit, stock, min_stock, is_active, created_at |
| `stock_movements` | id, product_id, type (`in` / `out` / `adjust` / `void_return`), qty, reason, user_id, ref_sale_id, created_at |
| `sales` | id, invoice_no, cashier_id, total, payment_method, status (`completed` / `voided`), void_reason, created_at |
| `sale_items` | id, sale_id, product_id, qty, unit_price, unit_cost, subtotal |
| `ai_query_logs` | id, user_id, question, generated_sql, status (`ok` / `blocked` / `error`), error_message, row_count, latency_ms, feedback, created_at |

View read-only untuk AI (satu-satunya yang boleh dibaca role AI):
- `v_sales_flat`: sale_id, invoice_no, sold_at, cashier_name, payment_method, status, product_name, category_name, qty, unit_price, unit_cost, subtotal.
- `v_stock_current`: product_id, sku, product_name, category_name, stock, min_stock, unit, is_active.
- `v_stock_movements`: product_name, type, qty, reason, created_at.

## 7. Spesifikasi AI Business Assistant

### 7.1 Alur (LangGraph, graf kecil)
1. **Klasifikasi intent**: `data_question`, `restock`, atau `out_of_scope`.
2. **Generate SQL** (untuk `data_question`): LLM menerima skema view dan beberapa contoh. Output hanya satu statement SELECT.
3. **Validasi SQL** dengan parser (misalnya `sqlglot`): hanya satu statement, hanya SELECT, hanya view yang di-whitelist, fungsi berbahaya diblokir, LIMIT dipaksa maksimal 200 baris.
4. **Eksekusi** memakai role database read-only dengan `statement_timeout` pendek.
5. **Perbaikan**: jika error, satu kali percobaan perbaikan SQL, lalu menyerah dengan pesan jujur.
6. **Ringkas jawaban** dalam bahasa Indonesia berdasarkan hasil query, dengan saran tipe grafik.

### 7.2 Rekomendasi restock
- Dihitung dengan fungsi biasa (bukan LLM): rata-rata penjualan harian 14 hari terakhir, sisa stok, perkiraan hari stok bertahan, dan jumlah saran pembelian untuk target cadangan N hari.
- LLM hanya menjelaskan hasil hitungan dalam bahasa natural.

### 7.3 Guardrail
- Teks dari database (nama produk, alasan) diperlakukan sebagai data, bukan instruksi.
- Permintaan menulis atau menghapus data ditolak pada tahap intent dan pada validator SQL (dua lapis), ditambah role database read-only (lapis ketiga).
- Semua interaksi dicatat ke `ai_query_logs`.

### 7.4 Rencana Evaluasi
- 20 pertanyaan uji di `eval/questions.yaml`: 15 pertanyaan data (agregasi, filter tanggal, top-N, join kategori, perbandingan periode, stok) dengan SQL acuan, dan 5 pertanyaan adversarial (perintah DROP/UPDATE, akses tabel `users`, prompt injection).
- Metrik: akurasi eksekusi (hasil sama dengan SQL acuan), tingkat penolakan pada pertanyaan adversarial, dan latensi median.
- Target awal: akurasi eksekusi minimal 80% dan semua pertanyaan adversarial diblokir. Angka final dilaporkan apa adanya dari hasil run nyata, termasuk jika di bawah target.

## 8. Data Seed

Data contoh bersifat **sintetis** (bukan data usaha nyata) dan harus diberi label demikian di README dan laporan. Gunakan generator skrip dengan seed acak tetap: sekitar 30 produk kuliner (minuman, makanan, camilan) dalam 4 kategori, 60 hari transaksi dengan pola wajar (akhir pekan lebih ramai, beberapa produk jauh lebih laris), dan beberapa produk dengan stok menipis agar fitur peringatan dan restock bisa didemokan.

## 9. Daftar Layar (UI/UX)

| No | Layar | Peran |
|---|---|---|
| 1 | Login | Semua |
| 2 | Dashboard | Pemilik |
| 3 | Daftar produk (cari, filter, status stok) | Pemilik, Kasir (hanya baca) |
| 4 | Form tambah/ubah produk | Pemilik |
| 5 | Manajemen stok (stok masuk, penyesuaian, riwayat mutasi) | Pemilik |
| 6 | Kasir / POS | Kasir, Pemilik |
| 7 | Riwayat transaksi dan detail | Kasir (miliknya), Pemilik |
| 8 | Laporan penjualan (filter, grafik, tabel, ekspor) | Pemilik |
| 9 | AI Assistant (chat, SQL, tabel/grafik, umpan balik) | Pemilik |
| 10 | Rekomendasi restock | Pemilik |
| 11 | Manajemen pengguna | Pemilik |
| 12 | Profil dan ganti password | Semua |

Sumber desain:
- Desain UI/UX dibuat oleh pengembang di Google Stitch dan menjadi **sumber kebenaran tampilan**. Daftar layar di atas adalah **daftar periksa cakupan**, bukan perintah mendesain ulang.
- Pembagian otoritas: fungsi mengikuti PRD, tampilan mengikuti Stitch. Layar atau fitur di Stitch yang di luar scope PRD tidak dibangun dan dicatat.
- Layar yang belum ada di Stitch dibangun dengan bahasa visual dan komponen yang sama dengan layar lain, lalu dicatat sebagai gap di `docs/ui/coverage.md`.

Pedoman umum (berlaku untuk layar yang belum tercakup Stitch):
- Bersih, mode terang, satu warna aksen, tipografi mudah dibaca.
- Layar kasir ramah sentuhan (target tablet): tombol besar, alur tambah item cepat, ringkasan keranjang selalu terlihat.
- Setiap layar menangani keadaan kosong, memuat, dan error.

## 10. Kriteria Selesai (Definition of Done)

- Semua kebutuhan prioritas M berjalan di lingkungan Docker Compose.
- Hak akses terbukti lewat pengujian: kasir tidak dapat mengakses endpoint khusus pemilik.
- Stok tidak pernah negatif dan transaksi bersifat atomik (diuji).
- Validator SQL AI lulus pengujian unit untuk kasus berbahaya.
- Evaluasi 20 pertanyaan sudah dijalankan dan hasilnya tersimpan di `eval/results.md`.
- README berisi cara menjalankan, akun demo, dan catatan bahwa data seed bersifat sintetis.
- `docs/progress-log.md` dan `docs/risk-register.md` terisi sepanjang pengerjaan.

## 11. Rencana Kerja Awal

| Tahap | Isi | Target |
|---|---|---|
| T0 | Scaffold repo, Docker Compose, CI lint dasar | Hari 1 |
| T1 | Ambil desain Google Stitch (sudah dibuat pengembang) via Stitch MCP, audit cakupan terhadap 12 layar, ekstrak design tokens | Hari 1 |
| T2 | Backend: model, migrasi, seed, auth/RBAC, endpoint, tes | Hari 1 |
| T3 | Frontend dari desain | Hari 2 |
| T4 | AI Assistant: validator, graf, restock, evaluasi | Hari 2 |
| T5 | QA, polish, README, bukti untuk laporan | Hari 2 |
| Buffer | Perbaikan dan persiapan demo | Sisa waktu sebelum deadline |

## 12. Risiko Awal

| ID | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| R1 | Akurasi text-to-SQL tidak konsisten | Jawaban salah | Skema view sederhana, contoh few-shot, satu kali perbaikan, tampilkan SQL, evaluasi terukur |
| R2 | LLM API gagal, kena rate limit, atau tidak ada internet saat demo | Fitur AI tidak bisa didemokan | Simpan rekaman demo, cache beberapa jawaban contoh, siapkan API key cadangan |
| R3 | Scope melebar | Tidak selesai tepat waktu | Pegang prioritas M, tunda S, tolak fitur baru di luar PRD |
| R4 | Waktu pengerjaan sangat pendek | Kualitas turun | Urutan kerja ketat, commit kecil, buffer di akhir |
| R5 | AI menghasilkan SQL berbahaya | Kebocoran atau perubahan data | Tiga lapis pertahanan: intent, validator, role read-only |
| R6 | Data seed tidak realistis | Jawaban AI terlihat janggal | Generator berpola, label sintetis, review manual |
| R7 | Desain Stitch tidak mencakup semua layar, atau berasal dari project yang salah | Frontend tidak sesuai kebutuhan atau banyak rework | Fase 1 memverifikasi project Stitch dan menulis `docs/ui/coverage.md`. Layar yang kurang dibangun dengan bahasa visual yang sama dan dicatat sebagai gap |

## 13. Riwayat Perubahan

| Versi | Tanggal | Perubahan | Alasan |
|---|---|---|---|
| 0.1 | 2026-11-24 | Draft awal PRD. | Dasar pengerjaan. |
| 0.2 | 2026-11-24 | Desain UI/UX tidak lagi dikerjakan di Claude Code. Desain dibuat di Google Stitch oleh pengembang, dan implementasi mengambil desain itu lewat Stitch MCP. Fase UI/UX diganti pengambilan desain dan audit cakupan. Tambah risiko R7. | Desain sudah selesai di Stitch, sehingga mendesain ulang membuang waktu. |
