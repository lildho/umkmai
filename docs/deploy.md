# Panduan Deploy Gratis (Neon + Render + Vercel)

Aplikasi ini sudah disiapkan untuk di-deploy gratis tanpa kartu kredit dengan arsitektur:

- **Database:** Neon Lakebase Postgres 16 (region `aws-ap-southeast-1`, Singapore) — sudah dilengkapi role read-only `umkm_ai`.
- **Backend (FastAPI):** Render (Free Web Service, Singapore) *atau* Hugging Face Spaces (Docker SDK).
- **Frontend (Next.js):** Vercel (Hobby / Free), mem-proxy `/api/*` ke backend lewat `rewrites()` di `frontend/next.config.ts` agar cookie sesi `httpOnly` (`SameSite=lax`) tetap *same-origin*.
- **AI LLM:** Groq (`openai/gpt-oss-120b`).

> Semua nilai environment production lokal (termasuk `DATABASE_URL` dan `AI_DATABASE_URL` Neon) tersimpan di berkas **`.env.production.local`** (diabaikan oleh `.gitignore`, **jangan pernah di-commit**).

---

## 1. Push Repository ke GitHub

Jika repo belum terhubung ke GitHub, buat repository baru di GitHub lalu jalankan:

```bash
git remote add origin https://github.com/<username>/<nama-repo>.git
git push -u origin master
```

---

## 2. Deploy Backend di Render (Gratis, Region Singapore)

### Opsi A — Otomatis dengan Blueprint (`render.yaml`)
1. Buka [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**.
2. Pilih repository GitHub ini. Render otomatis membaca `render.yaml`.
3. Isi 4 variabel yang diminta (salin dari `.env.production.local`):
   - `DATABASE_URL`
   - `AI_DATABASE_URL` *(wajib pakai URL **direct** tanpa `-pooler`)*
   - `LLM_API_KEY`
   - `FRONTEND_ORIGIN` *(isi sementara `https://placeholder.vercel.app`, lalu perbarui setelah langkah 3)*
4. Klik **Apply**, tunggu build selesai, lalu verifikasi `https://<service-anda>.onrender.com/health` membalas `"database": "ok"`.

### Opsi B — Manual Web Service
- **Root Directory:** `backend`
- **Runtime:** Python 3
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/health`
- **Environment Variables:** salin seluruh variabel dari `.env.production.local`.

> **Catatan Free Tier Render:** service akan tidur (*sleep*) setelah 15 menit tanpa trafik (cold start ~30–50 detik pada akses pertama). Sebelum presentasi/demo, buka `/health` 1 menit sebelumnya agar backend hangat.

---

## 3. Deploy Frontend di Vercel (Gratis)

1. Buka [vercel.com/new](https://vercel.com/new) dan import repository GitHub ini.
2. Pada pengaturan project:
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend`
3. Tambahkan **Environment Variable**:
   - `BACKEND_URL` = `https://<service-anda>.onrender.com` *(tanpa garis miring di akhir)*
   - Tidak perlu mengatur `NEXT_PUBLIC_API_URL` — saat `BACKEND_URL` diisi, `next.config.ts` otomatis mengarahkan request browser ke `/api/*` di origin Vercel lalu meneruskannya ke Render sehingga cookie sesi tetap *same-origin*.
4. Klik **Deploy**.
5. Setelah mendapat URL Vercel (misalnya `https://umkm-kuliner.vercel.app`), kembali ke **Render → Environment** dan perbarui:
   - `FRONTEND_ORIGIN` = `https://umkm-kuliner.vercel.app`

---

## 4. Akun Demo & Verifikasi Pasca-Deploy

Data pada Neon adalah **data sintetis** hasil `db/seed.py`:

| Peran | Email | Password |
|---|---|---|
| Pemilik | `pemilik@kuliner.id` | `pemilik12345` |
| Kasir | `kasir@kuliner.id` | `kasir12345` |

Checklist cepat setelah live:
1. Login sebagai Pemilik → pastikan masuk ke `/dashboard` dan refresh halaman tetap login (membuktikan cookie `httpOnly` berhasil).
2. Buka `/pos`, buat 1 transaksi, pastikan stok berkurang.
3. Buka `/ai` dan tanyakan *"Berapa total omzet dari semua transaksi yang selesai?"* (membuktikan role `umkm_ai` + Groq berjalan).
4. Login sebagai Kasir di jendela incognito → pastikan akses ke `/dashboard` atau `/ai` ditolak.
