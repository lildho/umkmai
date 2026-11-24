# Risk Register

Status: **open** (belum ditangani / masih berjalan), **mitigated** (mitigasi sudah
diterapkan dan terbukti), **occurred** (risiko benar-benar terjadi).

Sumber awal: PRD bagian 12. Diperbarui sepanjang pengerjaan.

| ID | Risiko | Dampak | Kemungkinan | Mitigasi | Status | Catatan terakhir |
|---|---|---|---|---|---|---|
| R1 | Akurasi text-to-SQL tidak konsisten | Jawaban AI salah dan menyesatkan | Sedang | Skema view sederhana, contoh few-shot, satu kali perbaikan SQL, tampilkan SQL ke pengguna, evaluasi terukur 20 pertanyaan | open | Belum dikerjakan; mitigasi dibangun pada fase 4. |
| R2 | LLM API gagal, kena rate limit, atau tidak ada internet saat demo | Fitur AI tidak bisa didemokan | Sedang | Simpan rekaman demo, cache beberapa jawaban contoh, siapkan API key cadangan | open | Kunci LLM belum dikonfigurasi. |
| R3 | Scope melebar | Tidak selesai tepat waktu | Tinggi | Pegang prioritas M, tunda S, tolak fitur di luar PRD | open | Fase 0 dijaga minimal: hanya kerangka, tanpa fitur. |
| R4 | Waktu pengerjaan sangat pendek (deadline pekan ini) | Kualitas turun | Tinggi | Urutan fase ketat dari KICKOFF.md, commit kecil dan sering, sisakan buffer di akhir | open | Fase 0 selesai pada hari 1 sesuai rencana PRD bagian 11. |
| R5 | AI menghasilkan SQL berbahaya | Kebocoran atau perubahan data | Sedang | Tiga lapis pertahanan: klasifikasi intent, validator `sqlglot`, role database read-only terbatas pada 3 view | open | Role read-only dan view dibuat pada fase 2, validator pada fase 4. |
| R6 | Data seed tidak realistis | Jawaban AI terlihat janggal saat demo | Sedang | Generator berpola (akhir pekan lebih ramai, produk laris berbeda), label sintetis, review manual | open | Generator seed dibuat pada fase 2. |
