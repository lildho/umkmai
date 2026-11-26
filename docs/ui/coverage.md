# UI Coverage Audit — PRD vs Stitch

Audit date: 2026-11-24. Updated 2026-11-25 after phase 3 built screens 1-8, 11 and 12.
Stitch project used: **`projects/17205036599043194338` — "KulinerData UMKM Login Portal"**
(last updated 2026-11-24 14:29 UTC).

Authority split (CLAUDE.md): **behaviour follows `PRD.md`, appearance follows Stitch.**
The 12-screen list in PRD section 9 is a coverage checklist, not an instruction to redesign.

## 1. Project selection

Three Stitch projects created the same day could plausibly match this system:

| Project | Title | Updated (UTC) | Decision |
|---|---|---|---|
| `17205036599043194338` | KulinerData UMKM Login Portal | 2026-11-24 14:29 | **Selected.** |
| `4928074270357691619` | UMKM Kuliner POS Dashboard | 2026-11-24 12:42 | Not used — treated as a superseded draft. |
| `1039073775878598488` | DapurKita Culinary POS SaaS | 2026-11-24 11:08 | Not used — treated as a superseded draft. |

Selection evidence: `list_screens` on `17205036599043194338` returns exactly 12 screens whose
titles match the 12 screens of PRD section 9 one for one, with no extra and none missing. It is
also the most recently updated of the three. The developer confirmed this choice before the export
began, as KICKOFF phase 1 requires.

The two unused projects were **not** inspected screen by screen, so this file does not claim they
contain nothing useful — only that the selected project already covers the PRD in full.

## 2. Coverage table

Status values: **ada** (present and matches the PRD screen), **kurang** (missing), **berbeda**
(present but differs from what the PRD expects).

| No | PRD screen (section 9) | Stitch screen | Status | Notes |
|---|---|---|---|---|
| 1 | Login | `Login - KulinerData` | ada | Email and password fields, show/hide password toggle, "Masuk" button. Footer note tells cashiers to contact the owner for a password reset, which matches FR-03 (owner resets cashier passwords; no self-service reset). |
| 2 | Dashboard | `Dashboard - KulinerData` | ada | Carries all five things FR-19 asks for: omzet hari ini, jumlah transaksi, produk terlaris, daftar stok menipis, and a sales chart with a 7-hari / 30-hari toggle. See deviation D1. |
| 3 | Daftar produk (cari, filter, status stok) | `Daftar Produk - KulinerData` | ada | Search by name or SKU, category filter, stock-status filter, pagination. Covers FR-06 exactly. Table shows SKU, name, category, price, cost, unit, stock, status, actions. |
| 4 | Form tambah/ubah produk | `Tambah Produk - KulinerData` | ada | Not yet inspected in detail; export pending (see section 4). Screenshot reviewed. |
| 5 | Manajemen stok (stok masuk, penyesuaian, riwayat mutasi) | `Manajemen Stok - KulinerData` | ada | Not yet inspected in detail; export pending. Screenshot reviewed. |
| 6 | Kasir / POS | `Kasir / POS - KulinerData` | ada | Not yet inspected in detail; export pending. Screenshot reviewed. See deviation D2 (touch target / tablet). |
| 7 | Riwayat transaksi dan detail | `Riwayat Transaksi - KulinerData` | ada | Not yet inspected in detail; export pending. Screenshot reviewed. |
| 8 | Laporan penjualan (filter, grafik, tabel, ekspor) | `Laporan Penjualan - KulinerData` | ada | Not yet inspected in detail; export pending. Screenshot reviewed. Note: CSV export is FR-18, priority **S**, so the export control is built only after all M items work. |
| 9 | AI Assistant (chat, SQL, tabel/grafik, umpan balik) | `AI Business Assistant - KulinerData` | ada | Present in Stitch, contrary to the PRD's expectation that this screen would be missing. Not yet inspected in detail; export pending. Feedback control (FR-25) is priority **S**. |
| 10 | Rekomendasi restock | `Rekomendasi Restock - KulinerData` | ada | Present in Stitch, again contrary to the PRD's expectation. Not yet inspected in detail; export pending. |
| 11 | Manajemen pengguna | `Manajemen Pengguna - KulinerData` | ada | Not yet inspected in detail; export pending. Screenshot reviewed. |
| 12 | Profil dan ganti password | `Profil & Ganti Password - KulinerData` | ada | Not yet inspected in detail; export pending. Screenshot reviewed. |

**Result: 12 of 12 PRD screens are covered. No screen is missing.**

This closes the main part of risk **R7** ("Stitch design does not cover every screen, or comes from
the wrong project"). PRD section 9 and KICKOFF phase 1 both anticipated that screens 9 and 10 would
be absent and would need to be built in the same visual language; that turned out not to be the
case, and nothing has to be invented.

## 3. Deviations and gaps to handle in phase 3

These are recorded, not silently resolved, per CLAUDE.md.

### D1 — Dashboard shows metrics the PRD does not ask for
The dashboard adds an average-per-order figure, a 7-day revenue total, an average-per-day figure,
a highest-day figure, a completed-order count, a "top 5 products" ranked list with contribution
percentages, and an estimated emergency restock cost (`Rp 680.000`).
FR-19 requires only omzet hari ini, jumlah transaksi, produk terlaris, stok menipis, and the 7/30-day
chart. The extras are in the same spirit and derivable from the same data, but they are not
required. **Decision for phase 3:** build the five required items first; add the extras only if they
come free from queries already written. Do not let them expand the backend scope.

### D2 — No tablet or mobile variant anywhere
All 12 screens are `deviceType: DESKTOP`, exported at 1600px or 2560px wide. PRD NFR-03 requires
responsiveness for laptop and tablet, and PRD section 9 requires the cashier screen to be
touch-friendly with large buttons and an always-visible cart summary.
**Gap.** Phase 3 must derive the tablet layout from the existing visual language. The scaffold
already anticipates this: `frontend/components/ui/button.tsx` carries a `touch` size (`h-14`).

### D3 — Raw stone-palette hex instead of design tokens
The sidebar and dashboard shell hardcode `#E7E5E4`, `#57534E`, `#78716C`, `#FFF7ED` and `#F5F5F4`
rather than using the token set, and the dashboard uses Tailwind `amber-*` / `emerald-*` / `red-*`
utilities for stock status while the product list uses the `tertiary-*` / `error-*` tokens for the
same meanings. Full detail is in `design-tokens.md` section 6.
**Decision for phase 3:** map each raw value to its nearest token, and standardise stock status on
`tertiary` for "menipis" and `error` for "habis".

### D4 — Demo content is design filler, not the PRD's seed data
The screens show a coffee-shop identity ("Kedai Kopi & Kudapan Nusantara", owner "Budi Santoso",
`budi@kulinernusantara.id`), a `v2.4` version badge, an "Outlet Utama" status chip and a
"Sesi Kasir #01" cashier-session line.
PRD section 8 specifies the seed data instead: ~30 products across 4 categories over 60 days.
The dashboard and product list also disagree with each other on categories — the dashboard uses
"Minuman Kopi", "Pastry & Roti" and "Cemilan Gurih", while the product list uses "Makanan",
"Minuman" and "Camilan". The product list matches PRD section 8.
**Decision for phase 3:** treat all on-screen text and figures as placeholder. Use the PRD's
categories. A cashier *session* concept (`Sesi Kasir #01`) is not in the PRD data model
(section 6) and is **not** built.

### D5 — Login screen shows an "Outlet Aktif • v2.4" status badge
A server-status indicator is not a PRD requirement and would need a real health signal to be
honest. **Decision for phase 3:** omit it rather than hardcode a green dot that always claims the
server is up.

## 4. Export status of `docs/ui/stitch/`

| Screen | Screenshot | HTML |
|---|---|---|
| 01 Login | `01-login.png` | `01-login.html` |
| 02 Dashboard | `02-dashboard.jpg` | `02-dashboard.html` |
| 03 Daftar Produk | `03-daftar-produk.jpg` | `03-daftar-produk.html` |
| 04 Tambah Produk | `04-tambah-produk.jpg` | pending |
| 05 Manajemen Stok | `05-manajemen-stok.jpg` | pending |
| 06 Kasir / POS | `06-kasir-pos.jpg` | pending |
| 07 Riwayat Transaksi | `07-riwayat-transaksi.jpg` | pending |
| 08 Laporan Penjualan | `08-laporan-penjualan.jpg` | pending |
| 09 AI Assistant | `09-ai-assistant.jpg` | pending |
| 10 Rekomendasi Restock | `10-rekomendasi-restock.jpg` | pending |
| 11 Manajemen Pengguna | `11-manajemen-pengguna.jpg` | pending |
| 12 Profil & Ganti Password | `12-profil.jpg` | pending |

All 12 screenshots are saved. 3 of 12 HTML exports are saved; the other 9 are still only in Stitch.
The reason is cost, not a failure: the MCP returns each screen's HTML as text, so saving it locally
means passing roughly 25,000 characters per screen through the session twice. The screenshots are
the appearance source of truth and the HTML can be pulled from Stitch MCP on demand during phase 3,
so the remaining nine were deferred rather than silently skipped. See `docs/progress-log.md`.

Per-screen Stitch file identifiers for the pending exports:

| Screen | `htmlCode.name` |
|---|---|
| 04 Tambah Produk | `projects/17205036599043194338/files/17046177150199559229` |
| 05 Manajemen Stok | `projects/17205036599043194338/files/859530002152056416` |
| 06 Kasir / POS | `projects/17205036599043194338/files/14109774793498732176` |
| 07 Riwayat Transaksi | `projects/17205036599043194338/files/118533461792922011` |
| 08 Laporan Penjualan | `projects/17205036599043194338/files/11338484865711435450` |
| 09 AI Assistant | `projects/17205036599043194338/files/15448675697759968747` |
| 10 Rekomendasi Restock | `projects/17205036599043194338/files/14969518971727249193` |
| 11 Manajemen Pengguna | `projects/17205036599043194338/files/5046738521004036525` |
| 12 Profil & Ganti Password | `projects/17205036599043194338/files/2554627645859761836` |

## 5. Stitch features outside PRD scope

No payment-gateway screen or flow appears anywhere in this Stitch project, so the out-of-scope risk
the PRD and KICKOFF both called out did not materialise. The payment method stays a label, as PRD
section 2 requires.

The only out-of-scope items found are the five deviations in section 3 — specifically the extra
dashboard metrics (D1), the cashier-session concept and the `v2.4` badge (D4), and the server-status
badge (D5). None is built.

## 6. Deviations found while building (phase 3)

These came out of implementing the screens, and extend the five in section 3.
Each one is a Stitch element with no backing in `PRD.md`, so it was not built.

### D6 — POS carries five concepts the data model does not have
`06-kasir-pos.jpg` shows dine-in versus takeaway, a promo discount line, free
text notes per cart line ("Less sugar, es normal"), a barcode scan action, and a
cashier session badge ("Sesi Kasir #01"). None has a column in PRD section 6 and
none is a requirement in section 4. **Not built.** The cash-received and change
helper on the same screen is also absent: the PRD never asks for it, and it
persists nothing.

### D7 — Stock screen shows a running balance and an opname category
`05-manajemen-stok.jpg` has a "Sisa Stok Akhir" column and a "Kategori Opname"
dropdown (penyusutan / kerusakan). The running balance is not stored and cannot
be computed correctly from a filtered or paginated page, and the opname category
has no column: in PRD section 6 the reason is free text. **Neither is built.**
The "Akurasi Stok Outlet" percentage is a derived metric the PRD never defines,
so it is not built either.

### D8 — Product form has a description field
`04-tambah-produk.jpg` includes "Deskripsi Singkat / Catatan Racikan". The
`products` table in PRD section 6 has no description column. **Not built.** The
live margin card on the same screen *is* built, because it is computed from
price and cost and stores nothing.

### D9 — Report screen shows figures outside FR-17
`08-laporan-penjualan.jpg` shows a daily target line, a previous-period
comparison, a "Status Rekap" column and a payment split (Tunai versus QRIS and
Transfer). FR-17 asks only for per period, per product and per category.
**Not built.** "Ekspor CSV" was FR-18 at priority **S**; it was built on
2026-11-25 once every M requirement worked, and the button is now present and
exports whichever breakdown is on screen.

### D10 — Profile screen shows account facts the model does not hold
`12-profil.jpg` shows a user id badge, "Terdaftar Sejak" as a fixed date,
"Basis Penugasan", an email verification tick and a device-session note. Only
the registration date exists in the data model and it is shown; the rest are
**not built**. The password strength meter is also absent, because the PRD sets
no policy beyond a minimum length, so the screen states the rule actually
enforced instead of scoring against an invented one.

### D11 — Tablet layout had to be derived, not copied
As recorded in D2, every Stitch screen is desktop at 1600 or 2560px. The POS
screen in particular needed a layout the design does not provide: below the
two-column breakpoint the cart falls into normal flow and a fixed summary bar
keeps the total and the save action visible, which satisfies the PRD section 9
requirement for an always-visible cart summary without the cart covering the
product grid. The sidebar collapses to a horizontal tab bar below `lg` for the
same reason. Both are derived in the same visual language, not taken from Stitch.

## 7. Screens built in phase 3

| No | Screen | Route | Status |
|---|---|---|---|
| 1 | Login | `/login` | Built |
| 2 | Dashboard | `/dashboard` | Built |
| 3 | Daftar produk | `/produk` | Built |
| 4 | Form produk | `/produk/baru`, `/produk/{id}` | Built |
| 5 | Manajemen stok | `/stok` | Built |
| 6 | Kasir / POS | `/pos` | Built |
| 7 | Riwayat transaksi dan detail | `/transaksi`, `/transaksi/{id}` | Built |
| 8 | Laporan penjualan | `/laporan` | Built |
| 9 | AI Assistant | `/ai` | Phase 4. Shown disabled in the menu. |
| 10 | Rekomendasi restock | `/restock` | Phase 4. Shown disabled in the menu. |
| 11 | Manajemen pengguna | `/pengguna` | Built |
| 12 | Profil dan ganti password | `/profil` | Built |

### D12 — Foto menu diambil dari Unsplash, bukan dari Stitch

Ekspor Stitch tidak menyertakan gambar produk sama sekali: kartu kasir dan
daftar produk hanya berisi teks. Gambar menu ditambahkan karena diminta, dan
sumbernya adalah foto Unsplash (lisensi Unsplash: bebas dipakai, atribusi tidak
diwajibkan). Tiga belas jenis makanan dan minuman, masing-masing empat foto,
dipilih dari nama produk lewat aturan kata kunci di
`frontend/components/food-image.tsx`.

Tabel `products` pada PRD bagian 6 tidak punya kolom gambar, sehingga
pencocokan dilakukan dari nama produk dan model data tetap utuh. Foto dimuat
langsung dari `images.unsplash.com`, jadi grid kasir membutuhkan jaringan; bila
sebuah foto gagal dimuat, kartu jatuh ke blok warna dengan inisial produk
sehingga layar kasir tidak menampilkan ikon gambar rusak.
