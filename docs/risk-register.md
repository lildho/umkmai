# Risk Register

Daftar risiko proyek. Risiko awal R1-R7 berasal dari PRD.md bagian 12.
Status yang dipakai: **open** (masih mungkin terjadi), **mitigated** (sudah ditangani),
**occurred** (sudah terjadi).

Terakhir diperbarui: 2026-11-24 15:16 (Asia/Jakarta).

| ID | Risiko | Dampak | Mitigasi | Status | Catatan |
|---|---|---|---|---|---|
| R1 | Akurasi text-to-SQL tidak konsisten | Jawaban AI salah | Skema view sederhana, contoh few-shot, satu kali perbaikan, tampilkan SQL ke pengguna, evaluasi terukur | open | Belum diuji. Baru bisa dinilai setelah evaluasi di fase 4. |
| R2 | LLM API gagal, kena rate limit, atau tidak ada internet saat demo | Fitur AI tidak bisa didemokan | Simpan rekaman demo, cache beberapa jawaban contoh, siapkan API key cadangan | open | Belum ada rekaman demo maupun key cadangan. |
| R3 | Scope melebar | Tidak selesai tepat waktu | Pegang prioritas M, tunda S, tolak fitur di luar PRD | open | Aturan sudah tertulis di CLAUDE.md. |
| R4 | Waktu pengerjaan sangat pendek | Kualitas turun | Urutan kerja ketat per fase, commit kecil, buffer di akhir | open | Deadline pekan ini. Fase 0 selesai. |
| R5 | AI menghasilkan SQL berbahaya | Kebocoran atau perubahan data | Tiga lapis: klasifikasi intent, validator sqlglot, role database read-only | open | Belum diimplementasikan (fase 2 untuk role, fase 4 untuk validator). |
| R6 | Data seed tidak realistis | Jawaban AI terlihat janggal | Generator berpola dengan seed acak tetap, label sintetis, review manual | open | Generator dibuat di fase 2. |
| R7 | Desain Stitch tidak mencakup semua layar, atau berasal dari project yang salah | Frontend tidak sesuai kebutuhan atau banyak rework | Fase 1 memverifikasi project Stitch dan menulis docs/ui/coverage.md. Layar yang kurang dibangun dengan bahasa visual yang sama dan dicatat sebagai gap | open | Fase 1 belum dijalankan pada repo ini. |
| R8 | Docker daemon tidak berjalan di mesin pengembang | Verifikasi `docker compose up` tertunda, bukti NFR-05 belum ada | Jalankan Docker Desktop sebelum verifikasi; catat hasil verifikasi apa adanya di progress log | mitigated | Terjadi saat fase 0: daemon mati dengan galat `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`. Setelah Docker Desktop dijalankan, seluruh verifikasi fase 0 lulus. |
| R9 | Volume database sisa percobaan lama memakai password berbeda dari `.env`, sehingga Postgres mengabaikan `POSTGRES_PASSWORD` saat kontainer dibuat ulang | Backend gagal konek (`FATAL: password authentication failed`), dan verifikasi NFR-05 bisa terlihat lulus padahal jalur klona bersih belum diuji | Verifikasi NFR-05 selalu dari volume kosong (`docker compose down -v` lalu `docker compose up --build`), bukan dari volume yang sudah ada | mitigated | Terjadi 2026-11-24 saat fase 0. Diverifikasi ulang pada 15:16 dari volume kosong: `/health` membalas `"database":"ok"` tanpa `ALTER USER`, dan log backend bersih dari galat autentikasi. |
