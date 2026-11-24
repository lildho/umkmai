# Design Tokens

Arah desain dari PRD bagian 9: bersih, mode terang, nuansa hangat untuk F&B, satu warna aksen,
tipografi mudah dibaca, layar kasir ramah sentuhan untuk tablet.

Sumber kebenaran token berada di `frontend/app/globals.css` (variabel CSS, format HSL yang
dipakai shadcn/ui) dan dipetakan ke utilitas Tailwind di `frontend/tailwind.config.ts`.
Nilai heksadesimal di bawah adalah hasil konversi dari HSL yang sama, dipakai saat menggambar
mockup di FigCraft.

## 1. Warna

Satu warna aksen: oranye bakar (`primary`). Netral dibuat hangat (bersemu krem), bukan abu-abu
dingin, agar cocok untuk kuliner.

### 1.1 Dasar dan permukaan

| Token | HSL | Hex | Dipakai untuk |
|---|---|---|---|
| `background` | `40 33% 98%` | `#FCFAF8` | Latar halaman |
| `foreground` | `24 10% 10%` | `#1C1917` | Teks utama |
| `card` | `0 0% 100%` | `#FFFFFF` | Permukaan kartu, tabel, panel |
| `card-foreground` | `24 10% 10%` | `#1C1917` | Teks di atas kartu |
| `muted` | `36 25% 95%` | `#F5F3EF` | Latar baris tabel bergantian, kepala tabel |
| `muted-foreground` | `24 6% 45%` | `#7A716C` | Teks sekunder, label, satuan |
| `accent` | `36 40% 92%` | `#F3ECE2` | Latar hover, chip kategori |
| `accent-foreground` | `24 10% 18%` | `#322D29` | Teks di atas accent |
| `secondary` | `36 30% 94%` | `#F4F1EB` | Tombol sekunder |
| `secondary-foreground` | `24 10% 18%` | `#322D29` | Teks tombol sekunder |
| `border` | `30 15% 88%` | `#E5E0DC` | Garis pemisah, batas kartu |
| `input` | `30 15% 88%` | `#E5E0DC` | Batas field |
| `ring` | `24 85% 45%` | `#D45F11` | Cincin fokus keyboard |

### 1.2 Aksen dan status

| Token | HSL | Hex | Dipakai untuk |
|---|---|---|---|
| `primary` | `24 85% 45%` | `#D45F11` | Tombol utama, tautan aktif, seri utama grafik |
| `primary-foreground` | `40 33% 98%` | `#FCFAF8` | Teks di atas primary |
| `destructive` | `0 72% 45%` | `#C52020` | Hapus, void, pesan error, badge Stok habis |
| `destructive-foreground` | `40 33% 98%` | `#FCFAF8` | Teks di atas destructive |
| `success` | `145 55% 34%` | `#27864F` | Badge Stok aman, konfirmasi transaksi tersimpan |
| `warning` | `35 92% 48%` | `#EB8D0A` | Badge Stok menipis, baris peringatan restock |

`success` dan `warning` ditambahkan pada fase ini karena PRD FR-11 dan FR-19 memerlukan penanda
status stok yang dapat dibedakan. Keduanya ikut ditulis ke `frontend/app/globals.css` dan
`frontend/tailwind.config.ts` agar token dokumen dan kode tidak berbeda.

### 1.3 Aturan status stok

| Kondisi | Badge | Warna |
|---|---|---|
| `stock = 0` | Stok habis | `destructive` |
| `stock <= min_stock` | Stok menipis | `warning` |
| `stock > min_stock` | Stok aman | `success` |

Warna tidak dipakai sebagai satu-satunya pembeda. Setiap badge selalu membawa teks.

## 2. Tipografi

Keluarga huruf: **Inter**, fallback `ui-sans-serif, system-ui, "Segoe UI", sans-serif`.
Dipilih karena angka mudah dibaca pada nominal Rupiah dan tabel padat.

Angka pada kolom nominal dan jumlah memakai angka dengan lebar sama (`font-variant-numeric:
tabular-nums`) supaya kolom tetap lurus.

| Peran teks | Ukuran | Tebal | Tinggi baris | Dipakai untuk |
|---|---|---|---|---|
| `display` | 32 px | 700 | 40 px | Angka besar KPI dashboard |
| `h1` | 24 px | 600 | 32 px | Judul halaman |
| `h2` | 20 px | 600 | 28 px | Judul kartu dan bagian |
| `h3` | 16 px | 600 | 24 px | Subjudul, kepala tabel |
| `body` | 14 px | 400 | 20 px | Teks isi, sel tabel |
| `body-lg` | 16 px | 400 | 24 px | Teks isi layar kasir (jarak pandang tablet) |
| `label` | 13 px | 500 | 18 px | Label field, nama kolom |
| `caption` | 12 px | 400 | 16 px | Keterangan, stempel waktu |
| `mono` | 13 px | 400 | 20 px | SQL di layar AI Assistant, nomor invoice, SKU |

Huruf monospasi: `ui-monospace, "JetBrains Mono", "Cascadia Mono", Consolas, monospace`.

## 3. Radius

Nilai dasar `--radius: 0.625rem` (10 px), sama dengan `frontend/app/globals.css`.

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `radius-sm` | 6 px | Badge, chip, field kecil |
| `radius-md` | 8 px | Tombol, input |
| `radius-lg` | 10 px | Kartu, panel, dialog |
| `radius-xl` | 14 px | Tombol produk di layar kasir |
| `radius-full` | 9999 px | Avatar, indikator bulat |

## 4. Spacing

Skala kelipatan 4 px. Nama mengikuti satuan Tailwind.

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `space-1` | 4 px | Jarak ikon ke teks |
| `space-2` | 8 px | Jarak antar elemen dalam satu baris |
| `space-3` | 12 px | Padding dalam sel tabel |
| `space-4` | 16 px | Padding kartu, jarak antar field |
| `space-6` | 24 px | Jarak antar kartu, padding kartu besar |
| `space-8` | 32 px | Padding halaman, jarak antar bagian |
| `space-12` | 48 px | Jarak atas judul halaman pada layar lebar |

## 5. Tata letak

| Item | Nilai |
|---|---|
| Lebar frame desktop | 1440 x 1024 px |
| Lebar frame tablet (kasir) | 1194 x 834 px, orientasi mendatar |
| Lebar sidebar | 240 px, menyusut ke 72 px (hanya ikon) di bawah 1280 px |
| Lebar maksimum isi | 1200 px, ditengahkan |
| Tinggi header halaman | 64 px |
| Kolom grid | 12 kolom, gutter 24 px |
| Panel keranjang kasir | 380 px, menempel di kanan, selalu terlihat |

## 6. Elevasi

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `shadow-sm` | `0 1px 2px rgba(28, 25, 23, 0.06)` | Kartu diam |
| `shadow-md` | `0 4px 12px rgba(28, 25, 23, 0.08)` | Kartu hover, dropdown |
| `shadow-lg` | `0 12px 32px rgba(28, 25, 23, 0.12)` | Dialog, panel keranjang |

## 7. Aturan ramah sentuhan (layar kasir)

Berlaku untuk layar 6 (Kasir / POS), target tablet 1194 x 834.

| Item | Nilai minimum |
|---|---|
| Target sentuh | 44 x 44 px |
| Tombol produk | 160 x 112 px |
| Tombol jumlah plus dan minus | 48 x 48 px |
| Tombol simpan transaksi | tinggi 56 px, selebar panel keranjang |
| Jarak antar target sentuh | 12 px |
| Ukuran teks terkecil di layar kasir | 14 px, nama produk 16 px |

Tidak ada aksi di layar kasir yang hanya bisa dijangkau lewat hover atau klik kanan.

## 8. Format tampilan

Mengikuti NFR-03. Implementasi ada di `frontend/lib/format.ts`.

| Jenis | Format | Contoh |
|---|---|---|
| Rupiah | `Rp` lalu pemisah ribuan titik, tanpa desimal | `Rp 12.500` |
| Tanggal panjang | hari, bulan panjang, tahun | `24 November 2026` |
| Tanggal pendek | `dd/mm/yyyy` | `24/11/2026` |
| Waktu | 24 jam | `14.35` |
| Jumlah dan satuan | angka lalu satuan | `12 porsi` |
| Persentase | satu angka desimal | `12,5%` |

## 9. Komponen berulang

Komponen shadcn/ui yang dipakai ulang di seluruh layar, dibangun sebagai komponen di berkas
FigCraft dan sebagai komponen React pada fase 3.

| Komponen | Keadaan yang digambar |
|---|---|
| Sidebar navigasi | Item diam, hover, aktif, nonaktif karena peran |
| Header halaman | Judul, keterangan, tombol aksi kanan |
| Kartu KPI | Normal, memuat (skeleton), error |
| Tabel data | Normal, baris hover, kosong, memuat, error |
| Badge status stok | Aman, menipis, habis |
| Tombol | Primary, secondary, destructive, ghost, nonaktif, sedang memproses |
| Field input | Normal, fokus, error dengan pesan, nonaktif |
| Dialog | Konfirmasi dan form |
| Balon chat AI | Pertanyaan pengguna, jawaban, sedang berpikir, ditolak, error |
| Blok SQL | Tertutup dan terbuka |
| Panel keranjang | Kosong dan berisi item |
