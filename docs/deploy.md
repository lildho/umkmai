# Panduan Deploy Gratis Tanpa Kartu Kredit (Neon + Vercel)

Aplikasi ini siap di-deploy **100% gratis tanpa kartu kredit** dengan arsitektur:

- **Database:** Neon Lakebase Postgres 16 (region `aws-ap-southeast-1`, Singapore) — sudah dilengkapi role read-only `umkm_ai`.
- **Backend (FastAPI):** Vercel (Python Serverless Function, `backend/api/index.py` + `backend/vercel.json`, `maxDuration: 60` detik).
- **Frontend (Next.js):** Vercel (Hobby / Free), mem-proxy `/api/*` ke backend lewat `rewrites()` di `frontend/next.config.ts` agar cookie sesi `httpOnly` (`SameSite=lax`) tetap *same-origin*.
- **AI LLM:** Groq (`openai/gpt-oss-120b`).

> Semua nilai environment production lokal (termasuk `DATABASE_URL` dan `AI_DATABASE_URL` Neon) tersimpan di berkas **`.env.production.local`** (diabaikan oleh `.gitignore`, **jangan pernah di-commit**).

---

## 1. Deploy Backend di Vercel

1. Buka [vercel.com/new](https://vercel.com/new) dan import repository GitHub `lildho/umkmai`.
2. Ubah pengaturan berikut sebelum klik Deploy:
   - **Project Name:** misalnya `umkmai-api`
   - **Root Directory:** klik *Edit* → pilih **`backend`**
   - **Framework Preset:** biarkan *Other* (atau *FastAPI* jika terdeteksi otomatis)
3. Buka bagian **Environment Variables** → salin/paste isi berkas `.env.production.local`:
   - `DATABASE_URL`
   - `AI_DATABASE_URL` *(URL **direct** Neon tanpa `-pooler`)*
   - `APP_ENV` = `production`
   - `DEBUG` = `false`
   - `SECRET_KEY`
   - `BUSINESS_TIMEZONE` = `Asia/Jakarta`
   - `FRONTEND_ORIGIN` = `https://placeholder.vercel.app` *(akan diperbarui di langkah 2)*
   - `LLM_PROVIDER` = `groq`
   - `LLM_MODEL` = `openai/gpt-oss-120b`
   - `LLM_BASE_URL` = `https://api.groq.com/openai/v1`
   - `LLM_API_KEY`
4. Klik **Deploy**.
5. Setelah selesai, buka `https://<nama-backend-kamu>.vercel.app/health` dan pastikan membalas `{"status":"ok", ..., "database":"ok"}`.
   *(Opsional, disarankan: di **Project Settings → Functions → Function Region**, pilih **Singapore (`sin1`)** agar satu region dengan database Neon.)*

---

## 2. Deploy Frontend di Vercel

1. Buka [vercel.com/new](https://vercel.com/new) lagi dan import repository yang sama (`lildho/umkmai`).
2. Ubah pengaturan berikut:
   - **Project Name:** misalnya `umkmai`
   - **Root Directory:** klik *Edit* → pilih **`frontend`**
   - **Framework Preset:** Next.js (otomatis)
3. Buka **Environment Variables** dan tambahkan **1 variabel saja**:
   - `BACKEND_URL` = `https://<nama-backend-kamu>.vercel.app` *(tanpa garis miring di akhir)*
   - Tidak perlu mengatur `NEXT_PUBLIC_API_URL` — saat `BACKEND_URL` diisi, `next.config.ts` otomatis mengarahkan browser ke `/api/*` di origin frontend lalu meneruskannya ke backend sehingga cookie sesi `httpOnly` tetap *same-origin*.
4. Klik **Deploy**.
5. Setelah mendapat URL frontend (misalnya `https://umkmai.vercel.app`), kembali ke project **Backend (`umkmai-api`) → Settings → Environment Variables**, ubah `FRONTEND_ORIGIN` menjadi URL frontend tersebut, lalu **Redeploy** backend.

---

## 3. Akun Demo & Verifikasi Pasca-Deploy

Data pada Neon adalah **data sintetis** hasil `db/seed.py`:

| Peran | Email | Password |
|---|---|---|
| Pemilik | `pemilik@kuliner.id` | `pemilik12345` |
| Kasir | `kasir@kuliner.id` | `kasir12345` |

Checklist cepat setelah live:
1. Login sebagai Pemilik → masuk `/dashboard`, lalu refresh halaman dan pastikan tetap login (membuktikan cookie `httpOnly` bekerja).
2. Buka `/pos`, buat 1 transaksi, pastikan stok berkurang.
3. Buka `/ai` dan tanyakan *"Berapa total omzet dari semua transaksi yang selesai?"* (membuktikan role `umkm_ai` + Groq berjalan).
4. Login sebagai Kasir di jendela incognito → pastikan akses ke `/dashboard` atau `/ai` ditolak.

---

## Alternatif Backend Lain (Jika Perlu Container Penuh)
- **Hugging Face Spaces (Docker SDK):** gratis 2 vCPU / 16 GB RAM tanpa kartu kredit, menggunakan `backend/Dockerfile` (`PORT=7860`).
- **Render:** `render.yaml` tetap tersedia di root repo apabila memakai akun Render yang sudah terverifikasi.
