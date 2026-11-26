# Design Tokens — Stitch "KulinerData"

Source: Stitch project `projects/17205036599043194338` ("KulinerData UMKM Login Portal").
Extracted on 2026-11-24 from the `tailwind.config` block embedded in each screen's exported HTML
(`docs/ui/stitch/*.html`).

These values are the **source of truth for appearance** (CLAUDE.md). Behaviour follows `PRD.md`.
Phase 3 replaces the placeholder scale currently in `frontend/tailwind.config.ts` and
`frontend/app/globals.css` with the values below.

## Verification note

The `tailwind.config` block was compared across the three screens exported so far
(`01-login.html`, `02-dashboard.html`, `03-daftar-produk.html`). The colour, radius, spacing,
font-family and font-size maps are **byte-identical** apart from key ordering, so the project uses
one shared design system rather than per-screen styling. The remaining nine screens were not yet
compared; see `coverage.md`.

## 1. Colour

The palette is a Material 3 scheme in warm terracotta over an off-white, slightly warm surface.
It satisfies the PRD's "clean, light mode, one accent colour" guidance: the single accent is
terracotta, and every other hue is a neutral warm grey or a status colour.

`darkMode: "class"` is declared in the config, but **no dark values are defined**, so the design is
light-mode only. That matches PRD section 9.

### Primary (accent — terracotta)

| Token | Hex |
|---|---|
| `primary` | `#9b2f00` |
| `on-primary` | `#ffffff` |
| `primary-container` | `#c2410c` |
| `on-primary-container` | `#ffece7` |
| `primary-fixed` | `#ffdbd0` |
| `primary-fixed-dim` | `#ffb59d` |
| `on-primary-fixed` | `#390c00` |
| `on-primary-fixed-variant` | `#832600` |

`primary-container` (`#c2410c`) is the colour actually used for primary buttons, active navigation
items, focus rings and chart strokes. `primary` (`#9b2f00`) is the darker hover state.

### Secondary (warm neutral)

| Token | Hex |
|---|---|
| `secondary` | `#645d58` |
| `on-secondary` | `#ffffff` |
| `secondary-container` | `#eae1da` |
| `on-secondary-container` | `#6a635e` |
| `secondary-fixed` | `#eae1da` |
| `secondary-fixed-dim` | `#cec5bf` |
| `on-secondary-fixed` | `#1f1b17` |
| `on-secondary-fixed-variant` | `#4b4641` |

### Tertiary (amber — used for "stok menipis")

| Token | Hex |
|---|---|
| `tertiary` | `#824500` |
| `on-tertiary` | `#ffffff` |
| `tertiary-container` | `#a65900` |
| `on-tertiary-container` | `#ffede1` |
| `tertiary-fixed` | `#ffdcc3` |
| `tertiary-fixed-dim` | `#ffb77d` |
| `on-tertiary-fixed` | `#2f1500` |
| `on-tertiary-fixed-variant` | `#6e3900` |

### Error

| Token | Hex |
|---|---|
| `error` | `#ba1a1a` |
| `on-error` | `#ffffff` |
| `error-container` | `#ffdad6` |
| `on-error-container` | `#93000a` |

### Surface and background

| Token | Hex |
|---|---|
| `background` | `#fff8f5` |
| `on-background` | `#1e1b19` |
| `surface` | `#fff8f5` |
| `on-surface` | `#1e1b19` |
| `surface-variant` | `#e9e1dd` |
| `on-surface-variant` | `#59413a` |
| `surface-bright` | `#fff8f5` |
| `surface-dim` | `#e0d8d5` |
| `surface-container-lowest` | `#ffffff` |
| `surface-container-low` | `#faf2ee` |
| `surface-container` | `#f4ece8` |
| `surface-container-high` | `#eee7e3` |
| `surface-container-highest` | `#e9e1dd` |
| `surface-tint` | `#ac3400` |

Cards sit on `surface-container-lowest` (pure white) against a `background` of `#fff8f5`.

### Outline and inverse

| Token | Hex |
|---|---|
| `outline` | `#8d7168` |
| `outline-variant` | `#e1bfb5` |
| `inverse-surface` | `#33302d` |
| `inverse-on-surface` | `#f7efeb` |
| `inverse-primary` | `#ffb59d` |

## 2. Typography

One family for all text: **Plus Jakarta Sans**, loaded from Google Fonts at weights
400, 500, 600 and 700. Icons use **Material Symbols Outlined**.

Every `fontFamily` key in the Stitch config maps to `["Plus Jakarta Sans"]`, so the named roles
below differ only in size, line height, letter spacing and weight.

| Role | Size | Line height | Letter spacing | Weight |
|---|---|---|---|---|
| `display-lg` | 32px | 40px | -0.02em | 700 |
| `display-md` | 24px | 32px | -0.015em | 700 |
| `headline-lg` | 20px | 28px | -0.01em | 600 |
| `headline-md` | 18px | 24px | — | 600 |
| `headline-sm` | 16px | 22px | — | 600 |
| `body-lg` | 16px | 24px | — | 400 |
| `body-md` | 14px | 20px | — | 400 |
| `body-sm` | 12px | 16px | — | 400 |
| `label-lg` | 14px | 20px | — | 600 |
| `label-md` | 12px | 16px | — | 600 |
| `label-sm` | 11px | 14px | — | 500 |
| `numeric-stat` | 28px | 36px | -0.01em | 700 |
| `numeric-table` | 14px | 20px | — | 500 |

`numeric-stat` is for KPI figures such as `Rp 2.450.000`. `numeric-table` is for figures inside
tables. Both matter for this project because every Rupiah amount is a number the owner reads at a
glance, so phase 3 should keep these roles rather than collapsing them into `body-*`.

Note: `display-lg` and `display-md` are declared in the config but were not seen in use on the
three screens exported so far; headings there use `headline-lg` and below.

## 3. Radius

| Token | Value |
|---|---|
| `DEFAULT` | 0.25rem (4px) |
| `lg` | 0.5rem (8px) |
| `xl` | 0.75rem (12px) |
| `full` | 9999px |

Cards and panels use `xl`. Buttons, inputs, table wrappers and chips use `lg`. Status pills and
avatars use `full`.

## 4. Spacing

| Token | Value |
|---|---|
| `space-xs` | 0.25rem (4px) |
| `space-sm` | 0.5rem (8px) |
| `space-md` | 1rem (16px) |
| `space-lg` | 1.5rem (24px) |
| `space-xl` | 2rem (32px) |
| `margin` | 1rem (16px) |
| `margin-desktop` | 2rem (32px) |
| `gutter` | 1.25rem (20px) |
| `gutter-desktop` | 1.5rem (24px) |

`margin-desktop` is the page padding on dashboard screens (`p-margin-desktop`). Default Tailwind
spacing utilities are used freely alongside these named tokens.

## 5. Layout shell

Taken from `02-dashboard.html` and `03-daftar-produk.html`, which share one shell:

- Fixed left sidebar, width `240px` (`w-60`), white, right border `1px` `#E7E5E4`.
- Sidebar header `h-16` with the KulinerData logo and the subtitle "Manajemen F&B".
- Sidebar navigation, in this order: Dashboard, Kasir / POS, Produk, Manajemen Stok,
  Riwayat Transaksi, Laporan Penjualan, AI Assistant, Rekomendasi Restock, Manajemen Pengguna.
- Sidebar footer: user avatar with initials, name, role badge, then Profil and Keluar links.
- Fixed top header `h-16`, offset by the sidebar (`left-60`), translucent white with
  `backdrop-blur-md`, holding the screen title plus a role badge.
- Main content `pt-16 p-margin-desktop` on `background`, with content stacked in a
  `flex flex-col gap-6`.

The active navigation item uses background `#FFF7ED` with text `#C2410C`.

## 6. Known inconsistency to carry into phase 3

The sidebar and parts of the dashboard shell use **raw hex values from Tailwind's `stone` palette**
instead of the design tokens:

| Raw value | Used for | Nearest token |
|---|---|---|
| `#E7E5E4` | sidebar and header borders | `outline-variant` `#e1bfb5` |
| `#57534E` | inactive navigation text | `secondary` `#645d58` |
| `#78716C` | muted icons and captions | `secondary` `#645d58` |
| `#1E1B19` | headings | `on-surface` `#1e1b19` (identical) |
| `#FFF7ED` | active navigation background | none exactly; near `primary-container` at low opacity |
| `#F5F5F4` | inner divider in sidebar footer | `surface-container-low` `#faf2ee` |

Status colours also reach outside the token set: the dashboard uses Tailwind `amber-*`,
`emerald-*` and `red-*` utilities for the stock warning card, the "Outlet Buka" dot and the
critical-stock row, while the product list uses the `tertiary-*` and `error-*` tokens for the same
meanings.

Phase 3 should map each raw value to its nearest token rather than copying the hex, and should pick
**one** convention for stock status. `tertiary` for "menipis" and `error` for "habis" is the
token-based choice and is what the product list already does. This is recorded as a gap in
`coverage.md` rather than silently resolved, per CLAUDE.md.

## 7. Viewport

Every screen was exported at desktop width only (`1600px` or `2560px`, `deviceType: DESKTOP`).
There is no tablet or mobile variant in the Stitch project. PRD NFR-03 requires the UI to be
responsive for laptop and tablet, and PRD section 9 requires the cashier screen to be
touch-friendly for tablets, so those breakpoints must be derived in phase 3 from the existing
visual language. Recorded as a gap in `coverage.md`.

## 8. Penyesuaian setelah implementasi (2026-11-26)

Dua hal diubah dari nilai Stitch, keduanya disengaja dan dicatat di sini supaya
tidak terbaca sebagai penyimpangan yang tidak sadar.

**Skala teks baca dinaikkan satu tingkat.** Ekspor Stitch menaruh `body-md` di
14px, yang terasa sempit untuk tabel panjang dan formulir yang mengisi sebagian
besar aplikasi ini. Nilai yang dipakai sekarang:

| Peran | Stitch | Dipakai |
|---|---|---|
| `body-md` | 14px / 20px | 15px / 24px |
| `body-sm` | 12px / 16px | 13px / 20px |
| `numeric-table` | 14px / 20px | 15px / 22px |
| `headline-lg` | 20px / 28px | 22px / 30px |
| `numeric-stat` | 28px / 36px | 30px / 38px |

Keluarga huruf, nama peran, dan bobotnya tidak berubah, sehingga maksud
desainnya tetap terjaga.

**Token gerak ditambahkan.** Stitch tidak mendefinisikan animasi sama sekali.
Ditambahkan satu kurva easing `cubic-bezier(0.22, 1, 0.36, 1)` dan tiga durasi
(120ms, 200ms, 320ms), supaya seluruh gerakan di aplikasi punya karakter sama.
Seluruh animasi dimatikan saat `prefers-reduced-motion: reduce`.
