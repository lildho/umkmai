# Deliverable UI/UX (Fase 1)

Berkas desain: `docs/ui/umkm-kuliner-ui.figcraft` (FigCraft, dibuat lewat MCP headless).
Bukan tautan Figma: fase ini memakai FigCraft sebagai pengganti Figma, sesuai keputusan yang
dicatat di `docs/progress-log.md`. Berkas native disimpan di repositori ini sehingga dapat dibuka
ulang tanpa akun layanan apa pun.

## Isi berkas desain

| Halaman | Isi |
|---|---|
| 1 — Tokens & Komponen | Swatch 12 warna dengan nilai HSL dan heksadesimal, skala tipografi 9 tingkat, komponen berulang (tombol 6 keadaan, badge status stok, field input 4 keadaan) |
| 2 — Wireframe | 12 wireframe lo-fi, satu per layar PRD bagian 9 |
| 3 — Hi-Fi | 12 mockup hi-fi, satu per layar PRD bagian 9 |
| 4 — Keadaan (kosong, memuat, error) | **Belum diisi.** Lihat bagian "Yang belum selesai" |

## Dokumen pendamping

| Berkas | Isi |
|---|---|
| `user-flows.md` | User flow per peran (Pemilik, Kasir) sebagai diagram Mermaid, plus alur masuk, alur ditolak karena peran, dan tabel keadaan kosong/memuat/error per layar |
| `design-tokens.md` | Warna, tipografi, radius, spacing, tata letak, elevasi, aturan ramah sentuhan untuk layar kasir, format Rupiah dan tanggal, daftar komponen berulang |

Nilai token di `design-tokens.md` sama dengan `frontend/app/globals.css` dan
`frontend/tailwind.config.ts`. Token `success` dan `warning` ditambahkan pada fase ini karena
FR-11 dan FR-19 memerlukan penanda status stok; keduanya ikut ditulis ke kode frontend.

## Screenshot

| Berkas | Layar PRD |
|---|---|
| `hifi-01-login.png` | 1 Login |
| `hifi-02-dashboard.png` | 2 Dashboard |
| `hifi-03-daftar-produk.png` | 3 Daftar produk |
| `hifi-04-form-produk.png` | 4 Form tambah/ubah produk |
| `hifi-05-manajemen-stok.png` | 5 Manajemen stok |
| `hifi-06-kasir-pos.png` | 6 Kasir / POS (tablet 1194×834) |
| `hifi-07-riwayat-transaksi.png` | 7 Riwayat transaksi dan detail |
| `hifi-08-laporan.png` | 8 Laporan penjualan |
| `hifi-09-ai-assistant.png` | 9 AI Assistant |
| `hifi-10-restock.png` | 10 Rekomendasi restock |
| `hifi-11-pengguna.png` | 11 Manajemen pengguna |
| `hifi-12-profil.png` | 12 Profil dan ganti password |
| `tokens-komponen.png` | Halaman token dan komponen |
| `wireframe-semua-layar.png` | 12 wireframe lo-fi dalam satu gambar |

Ukuran frame: 1440×1024 untuk seluruh layar desktop, dan 1194×834 mendatar untuk layar kasir
(target tablet). Angka pada mockup adalah data contoh sintetis, bukan data usaha nyata.

## Yang belum selesai

- Halaman 4 berkas desain (keadaan kosong, memuat, dan error sebagai frame tersendiri) belum
  digambar. Definisi tertulis untuk setiap keadaan sudah ada di `user-flows.md` bagian 6, dan
  beberapa keadaan sudah tampak di mockup (produk stok habis yang tidak bisa ditekan pada layar
  kasir, baris transaksi dibatalkan, akun nonaktif, field dengan pesan error pada halaman
  komponen), tetapi frame khusus per keadaan belum dibuat.
