# User Flow per Peran

Sumber: PRD bagian 3 (aktor dan hak akses), bagian 4 (kebutuhan fungsional), dan bagian 9
(daftar 12 layar). Nomor layar di diagram memakai nomor dari PRD bagian 9.

Catatan penting: pembatasan menu di diagram ini hanya lapisan tampilan. Otorisasi yang
sebenarnya diberlakukan di server pada setiap endpoint (NFR-01, FR-02). Menyembunyikan menu
bukan pengamanan.

## 1. Peta peran ke layar

| No | Layar | Pemilik | Kasir |
|---|---|---|---|
| 1 | Login | ya | ya |
| 2 | Dashboard | ya | tidak |
| 3 | Daftar produk | ya (kelola) | ya (hanya baca) |
| 4 | Form produk | ya | tidak |
| 5 | Manajemen stok | ya | tidak |
| 6 | Kasir / POS | ya | ya |
| 7 | Riwayat transaksi | ya (semua) | ya (miliknya) |
| 8 | Laporan penjualan | ya | tidak |
| 9 | AI Assistant | ya | tidak |
| 10 | Rekomendasi restock | ya | tidak |
| 11 | Manajemen pengguna | ya | tidak |
| 12 | Profil dan ganti password | ya | ya |

## 2. Alur masuk (semua peran)

```mermaid
flowchart TD
    A([Buka aplikasi]) --> B{Sesi cookie masih sah?}
    B -- tidak --> C[Layar 1: Login]
    B -- ya --> R{Peran}
    C --> D[Isi email dan password]
    D --> E[POST /auth/login]
    E --> F{Kredensial benar dan akun aktif?}
    F -- tidak --> G[Layar 1: pesan error<br/>Email atau password salah]
    G --> D
    F -- ya --> H[Set cookie httpOnly]
    H --> R
    R -- owner --> I[Layar 2: Dashboard]
    R -- cashier --> J[Layar 6: Kasir]
```

## 3. Alur Pemilik

```mermaid
flowchart TD
    D[Layar 2: Dashboard<br/>omzet hari ini, jumlah transaksi,<br/>produk terlaris, stok menipis, grafik 7 dan 30 hari]

    D --> P[Layar 3: Daftar produk]
    D --> S[Layar 5: Manajemen stok]
    D --> K[Layar 6: Kasir]
    D --> T[Layar 7: Riwayat transaksi]
    D --> L[Layar 8: Laporan penjualan]
    D --> AI[Layar 9: AI Assistant]
    D --> RS[Layar 10: Rekomendasi restock]
    D --> U[Layar 11: Manajemen pengguna]
    D --> PR[Layar 12: Profil]

    D -- klik kartu stok menipis --> P
    D -- klik stok menipis --> RS

    P --> P1[Cari, filter kategori,<br/>filter status stok]
    P --> F[Layar 4: Form tambah atau ubah produk]
    F --> F1{Validasi SKU unik,<br/>harga dan stok minimum sah?}
    F1 -- tidak --> F2[Tandai field yang salah]
    F2 --> F
    F1 -- ya --> P
    P --> P2[Nonaktifkan produk]
    P2 --> P

    S --> S1[Tab stok masuk]
    S --> S2[Tab penyesuaian]
    S --> S3[Tab riwayat mutasi]
    S1 --> S1a[Pilih produk, isi jumlah dan keterangan]
    S1a --> S1b[Simpan: stock_movements type in]
    S1b --> S3
    S2 --> S2a[Pilih produk, isi stok hasil opname,<br/>alasan wajib diisi]
    S2a --> S2b{Alasan kosong?}
    S2b -- ya --> S2c[Tolak, tandai field alasan]
    S2c --> S2a
    S2b -- tidak --> S2d[Simpan: stock_movements type adjust]
    S2d --> S3

    T --> T1[Lihat detail transaksi]
    T1 --> T2[Void dengan alasan<br/>prioritas S]
    T2 --> T3{Alasan diisi?}
    T3 -- tidak --> T2
    T3 -- ya --> T4[Status voided,<br/>stok dikembalikan: type void_return]
    T4 --> T

    L --> L1[Pilih periode, kelompokkan<br/>per produk atau per kategori]
    L1 --> L2[Grafik dan tabel]
    L2 --> L3[Ekspor CSV<br/>prioritas S]

    AI --> AI1[Tulis pertanyaan bahasa Indonesia]
    AI1 --> AI2{Intent}
    AI2 -- out_of_scope atau permintaan ubah data --> AI3[Jawaban penolakan<br/>dengan penjelasan]
    AI2 -- restock --> RS
    AI2 -- data_question --> AI4[Generate SQL, validasi,<br/>eksekusi role read-only]
    AI4 --> AI5{Lolos validator dan eksekusi?}
    AI5 -- tidak --> AI6[Satu kali perbaikan SQL]
    AI6 --> AI7{Berhasil?}
    AI7 -- tidak --> AI8[Pesan gagal yang jujur]
    AI7 -- ya --> AI9[Jawaban, SQL yang bisa dibuka,<br/>tabel, grafik bila sesuai]
    AI5 -- ya --> AI9
    AI9 --> AI10[Umpan balik membantu atau tidak<br/>prioritas S]
    AI3 --> AI1
    AI8 --> AI1
    AI10 --> AI1

    RS --> RS1[Tabel saran: rata-rata jual per hari 14 hari,<br/>sisa stok, perkiraan hari bertahan, saran beli]
    RS1 --> RS2[Buka produk terkait]
    RS2 --> S1

    U --> U1[Tambah akun kasir]
    U --> U2[Nonaktifkan akun]
    U --> U3[Reset password]

    PR --> PR1[Ganti password]
    PR1 --> PR2{Password lama benar dan<br/>password baru memenuhi syarat?}
    PR2 -- tidak --> PR1
    PR2 -- ya --> PR3[Simpan, minta login ulang]
```

## 4. Alur Kasir

```mermaid
flowchart TD
    K[Layar 6: Kasir<br/>ramah sentuhan, target tablet]

    K --> K1[Cari atau pilih produk dari grid kategori]
    K1 --> K2{Stok tersedia?}
    K2 -- tidak --> K3[Tombol produk nonaktif,<br/>label Stok habis]
    K3 --> K1
    K2 -- ya --> K4[Tambah ke keranjang]
    K4 --> K5[Atur jumlah dengan tombol plus dan minus,<br/>atau hapus item]
    K5 --> K6[Ringkasan keranjang selalu terlihat:<br/>jumlah item dan total Rupiah]
    K6 --> K1
    K6 --> K7[Pilih metode bayar:<br/>tunai, QRIS manual, transfer manual]
    K7 --> K8[Simpan transaksi]
    K8 --> K9{Server: stok masih cukup<br/>untuk semua item?}
    K9 -- tidak --> K10[Tolak transaksi,<br/>tandai item yang stoknya kurang]
    K10 --> K5
    K9 -- ya --> K11[Satu transaksi database:<br/>simpan sale dan sale_items,<br/>kurangi stok, nomor invoice otomatis]
    K11 --> K12[Konfirmasi: nomor invoice dan total]
    K12 --> K13[Transaksi baru]
    K13 --> K
    K12 --> T[Layar 7: Riwayat transaksi miliknya]

    K --> P[Layar 3: Daftar produk<br/>hanya baca, tanpa tombol ubah]
    K --> PR[Layar 12: Profil dan ganti password]

    T --> T1[Lihat detail transaksi miliknya]
    T1 --> T2[Tanpa tombol void]
```

## 5. Alur ditolak karena peran

```mermaid
flowchart TD
    A[Kasir mencoba URL pemilik<br/>misalnya /laporan atau /ai] --> B[Menu tidak menampilkan tautan itu]
    B --> C[Permintaan tetap sampai ke server]
    C --> D[Server cek peran pada endpoint]
    D --> E[HTTP 403]
    E --> F[Layar pesan: Anda tidak punya akses ke halaman ini]
    F --> G[Tautan kembali ke Layar 6: Kasir]
```

## 6. Keadaan kosong, memuat, dan error

Didefinisikan untuk layar utama. Rinciannya digambar sebagai frame terpisah di berkas desain
(lihat `docs/ui/README.md`).

| Layar | Kosong | Memuat | Error |
|---|---|---|---|
| 2 Dashboard | Belum ada transaksi hari ini, omzet Rp 0, ajakan buka Kasir | Skeleton pada 4 kartu KPI dan area grafik | Gagal memuat ringkasan, tombol Coba lagi |
| 3 Daftar produk | Belum ada produk, tombol Tambah produk. Varian: hasil pencarian kosong dengan tombol Reset filter | Skeleton 6 baris tabel | Gagal memuat produk, tombol Coba lagi |
| 6 Kasir | Keranjang kosong, instruksi pilih produk di panel kiri | Skeleton pada grid produk | Gagal menyimpan transaksi, pesan alasan dan tombol Coba lagi. Varian: stok kurang, item ditandai |
| 7 Riwayat transaksi | Belum ada transaksi pada periode ini | Skeleton 6 baris | Gagal memuat riwayat, tombol Coba lagi |
| 8 Laporan | Tidak ada data pada periode yang dipilih | Skeleton grafik dan tabel | Gagal memuat laporan, tombol Coba lagi |
| 9 AI Assistant | Daftar contoh pertanyaan yang bisa diklik | Indikator sedang berpikir pada balon jawaban | Tiga ragam: permintaan ditolak, SQL gagal setelah satu perbaikan, LLM tidak tersedia |
| 10 Restock | Semua stok aman, tidak ada saran | Skeleton tabel | Gagal menghitung saran, tombol Coba lagi |
