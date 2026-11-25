# Risk Register

Daftar risiko proyek. Risiko awal R1-R7 berasal dari PRD.md bagian 12.
Status yang dipakai: **open** (masih mungkin terjadi), **mitigated** (sudah ditangani),
**occurred** (sudah terjadi).

Terakhir diperbarui: 2026-11-25 20:45 (Asia/Jakarta), status akhir setelah Fase 5.

| ID | Risiko | Dampak | Mitigasi | Status | Catatan |
|---|---|---|---|---|---|
| R1 | Akurasi text-to-SQL tidak konsisten | Jawaban AI salah | Skema view sederhana, satu kali perbaikan, tampilkan SQL ke pengguna, evaluasi terukur | mitigated | Diukur di Fase 4: akurasi eksekusi 93,3% (14/15), di atas target 80%. Ketidakkonsistenan terbukti nyata namun terkendali: antar dua run, pertanyaan yang salah berpindah (run 1 gagal di D07 dan D09, run 2 gagal di D04). Sisa risiko diterima, sebab SQL selalu ditampilkan ke pengguna sehingga jawaban dapat diperiksa sendiri. |
| R2 | LLM API gagal, kena rate limit, atau tidak ada internet saat demo | Fitur AI tidak bisa didemokan | Simpan rekaman demo, cache beberapa jawaban contoh, siapkan API key cadangan | **open** | **Terjadi di fase 4.** Kuota Groq 8000 token per menit menggagalkan run evaluasi pertama mulai D09. Ditangani dengan retry yang menghormati `retry-after` dan jeda antar pertanyaan. Risiko saat demo tetap ada: belum ada rekaman demo maupun API key cadangan. |
| R3 | Scope melebar | Tidak selesai tepat waktu | Pegang prioritas M, tunda S, tolak fitur di luar PRD | mitigated | Tidak terjadi. Seluruh prioritas M selesai lebih dulu, FR-16 dan FR-25 dikerjakan hanya setelah itu, dan FR-18 tetap ditunda. Sebelas fitur Stitch di luar PRD dicatat sebagai D1-D11 di `docs/ui/coverage.md` dan tidak dibangun. |
| R4 | Waktu pengerjaan sangat pendek | Kualitas turun | Urutan kerja ketat per fase, commit kecil, buffer di akhir | mitigated | Seluruh enam fase selesai. Kualitas terjaga: 174 tes lulus, 54/54 pemeriksaan Definition of Done lulus, lint bersih. Satu konsekuensi nyata: sembilan ekspor HTML Stitch ditunda demi waktu, dicatat di `coverage.md`. |
| R5 | AI menghasilkan SQL berbahaya | Kebocoran atau perubahan data | Tiga lapis: klasifikasi intent, validator sqlglot, role database read-only | mitigated | Ketiga lapis selesai dan diuji di fase 4: 5 dari 5 pertanyaan adversarial ditolak, 0 lolos ke database. Satu lubang nyata ditemukan dan ditutup pada lapis kedua, yaitu komentar yang bisa keluar dari pembatasnya sendiri; lihat progress log 2026-11-25 20:25 dan tes regresinya. Lapis ketiga terbukti di fase 2. Diuji dengan `psql` sebagai `umkm_ai`: tiga view terbaca, sedangkan setiap tabel dasar menjawab `permission denied for table ...`, `UPDATE` dan `CREATE TABLE` ditolak, dan `DROP TABLE users` ditolak `must be owner of table users`. Lapis intent dan validator menyusul di fase 4. |
| R6 | Data seed tidak realistis | Jawaban AI terlihat janggal | Generator berpola dengan seed acak tetap, label sintetis, review manual | mitigated | `db/seed.py` selesai di fase 2: seed acak tetap 20261124, 30 produk di 4 kategori, 1903 penjualan selama 60 hari dengan akhir pekan lebih ramai, 5 produk pada stok menipis. Label sintetis ada di header skrip dan di README. Kewajaran angka masih perlu ditinjau ulang saat evaluasi AI di fase 4. |
| R7 | Desain Stitch tidak mencakup semua layar, atau berasal dari project yang salah | Frontend tidak sesuai kebutuhan atau banyak rework | Fase 1 memverifikasi project Stitch dan menulis docs/ui/coverage.md. Layar yang kurang dibangun dengan bahasa visual yang sama dan dicatat sebagai gap | mitigated | Project terverifikasi cocok 12/12 dengan PRD bagian 9, dan sepuluh layar sudah dibangun di fase 3 tanpa perlu mengarang layar baru. Sebelas deviasi dicatat di coverage.md sebagai D1-D11. Sisa risiko: seluruh layar Stitch hanya desktop, sehingga tata letak tablet diturunkan sendiri (D2 dan D11). |
| R8 | Docker daemon tidak berjalan di mesin pengembang | Verifikasi `docker compose up` tertunda, bukti NFR-05 belum ada | Jalankan Docker Desktop sebelum verifikasi; catat hasil verifikasi apa adanya di progress log | mitigated | Terjadi saat fase 0: daemon mati dengan galat `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`. Setelah Docker Desktop dijalankan, seluruh verifikasi fase 0 lulus. |
| R9 | Volume database sisa percobaan lama memakai password berbeda dari `.env`, sehingga Postgres mengabaikan `POSTGRES_PASSWORD` saat kontainer dibuat ulang | Backend gagal konek (`FATAL: password authentication failed`), dan verifikasi NFR-05 bisa terlihat lulus padahal jalur klona bersih belum diuji | Verifikasi NFR-05 selalu dari volume kosong (`docker compose down -v` lalu `docker compose up --build`), bukan dari volume yang sudah ada | mitigated | Terjadi 2026-11-24 saat fase 0. Diverifikasi ulang pada 15:16 dari volume kosong: `/health` membalas `"database":"ok"` tanpa `ALTER USER`, dan log backend bersih dari galat autentikasi. |
| R10 | Zona waktu kontainer (UTC) berbeda dari zona waktu usaha (Asia/Jakarta, UTC+7) | Setiap angka harian salah. Penjualan malam terhitung pada hari berikutnya, sehingga "omzet hari ini" pada FR-19 keliru setiap malam | Timestamp disimpan UTC, tetapi pengelompokan harian memakai `timezone(zone, created_at)::date` dan setting `BUSINESS_TIMEZONE`. Diuji di `tests/test_timezone.py` pada batas tengah malam Jakarta | mitigated | Terjadi dan terdeteksi saat verifikasi fase 2: rentang laporan default berakhir 2026-11-24 padahal tanggal Jakarta sudah berbeda. |
| R11 | Git Bash di mesin pengembang mengabaikan variabel `TZ` dan melaporkan GMT | Cap waktu pada catatan proyek salah 7 jam dan bisa salah tanggal, sehingga bukti untuk laporan tidak akurat | Ambil waktu dari jam di dalam kontainer (`datetime.now(ZoneInfo("Asia/Jakarta"))` atau `now() AT TIME ZONE 'Asia/Jakarta'` di Postgres), jangan dari `TZ=Asia/Jakarta date` | mitigated | Terjadi pada fase 0 sampai 2. Lima judul entri di `docs/progress-log.md` sudah dikoreksi, satu di antaranya berpindah tanggal. Kelas kesalahan yang sama dengan R10, kali ini pada catatan, bukan pada kode. |
| R12 | sqlglot mempertahankan komentar, dan isi komentar yang mengandung `*/` menutup pembatasnya sendiri saat dirender ulang | Statement kedua yang sudah lolos validasi menjadi hidup, misalnya `DROP TABLE users` atau `UNION SELECT password_hash FROM users` | Buang seluruh komentar dari pohon parse sebelum render, tolak hasil yang masih memuat `/*` atau `--`, dan kunci dengan tes regresi atas tiga muatan eksploitasi | mitigated | Ditemukan saat menulis tes validator di fase 4, sebelum sistem dipakai. |
| R13 | Model penalaran menghabiskan anggaran token pada kanal penalaran sehingga `content` kembali kosong | Klasifikasi intent selalu jatuh ke `out_of_scope`, dan seluruh pertanyaan data yang sah ikut ditolak | Pakai `reasoning_effort`, terapkan batas token minimum, dan tolak balasan kosong secara eksplisit alih-alih memperlakukannya sebagai keputusan model | mitigated | Terjadi dan diperbaiki di fase 4. |
| R14 | Volume database terhapus di luar kendali proyek | Seluruh data pengembangan hilang, termasuk skema dan seed | Skema dipulihkan dengan `alembic upgrade head`, data dengan `seed.py --reset`; keduanya reprodusibel dan seed memakai seed acak tetap | occurred | Terjadi 2026-11-25. Pemulihan memakan waktu beberapa menit dan tidak ada yang hilang permanen karena seluruhnya dapat dibangkitkan ulang. |

## Status Akhir (Fase 5)

| Status | Jumlah | Risiko |
|---|---|---|
| mitigated | 12 | R1, R3, R4, R5, R6, R7, R8, R9, R10, R11, R12, R13 |
| open | 1 | R2 |
| occurred | 1 | R14 |

**R2 sengaja dibiarkan terbuka.** Kuota penyedia sudah terbukti menggagalkan
satu run evaluasi, dan mitigasi yang dijanjikan PRD belum disiapkan: belum ada
rekaman demo dan belum ada API key cadangan. Jika demo dilakukan tanpa itu,
kegagalan penyedia akan membuat fitur AI tidak bisa ditunjukkan. Retry otomatis
di `app/ai/llm.py` hanya menahan gangguan singkat, bukan pemadaman.

**R14 berstatus occurred, bukan mitigated.** Volume database memang pernah
hilang. Dampaknya terbatas karena skema dan data seluruhnya dapat dibangkitkan
ulang, dan hal itu sudah dibuktikan pada Fase 5 lewat pembangunan ulang dari
volume kosong.
