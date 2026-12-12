# Racik

**Racik** adalah aplikasi desktop lokal (*100% offline, tanpa AI, tanpa API key*) untuk mengumpulkan riwayat karier dari banyak dokumen lama menjadi satu **Master Profile**, menyesuaikannya terhadap *Job Description* (JD) tanpa risiko halusinasi, mengelola **Bank Jawaban**, dan mengekspor CV ramah ATS ke **DOCX** dan **PDF**.

## Fitur Utama (MVP)

- **Master Profile Terstruktur**: Kelola identitas, kontak, Ringkasan, Pengalaman, Proyek, Pendidikan, Skill, Sertifikasi, Organisasi, Prestasi, dan Bahasa. Dilengkapi editor form maupun editor Markdown (`master.md`) + backup `.json`.
- **Impor Multi-Dokumen & Auto-Deduplikasi**: Baca banyak file `.docx`, `.pdf`, `.txt`, `.md` sekaligus, deteksi bagian (Bahasa Indonesia & Inggris), dan gabungkan duplikat otomatis.
- **Racik CV Deterministik (0% Halusinasi)**: Urutkan ulang bullet, proyek, dan skill berdasarkan bobot kata kunci JD (ID/EN), atur batas maks poin/proyek, tampilkan laporan kata kunci cocok vs belum ada, serta kontrol tampilkan/sembunyikan per poin.
- **Template & Ekspor ATS-Friendly**: Live preview ukuran A4 satu kolom dengan 2 template (**Klasik ATS** & **Modern Bersih**), ekspor native **DOCX** dan cetak/simpan **PDF**.
- **Bank Jawaban Offline**: Template jawaban pendaftaran dengan variabel otomatis (`{{company}}`, `{{role}}`, `{{top_skills}}`, `{{name}}`), filter kategori/tag, dan salin 1 klik.
- **Riwayat Lamaran**: Simpan dan muat ulang snapshot CV + JD per perusahaan secara lokal di SQLite.

## Keputusan Desain

1. **Mengapa Tauri 2 + React/TypeScript + SQLite?**
   Installer jauh lebih ringan dibanding Electron (~5–15 MB), hemat RAM, penyimpanan lokal satu file (`racik.db`), sekaligus menampilkan ekosistem antarmuka modern.
2. **Mengapa 100% Offline Tanpa AI di MVP?**
   Generator CV berbasis LLM rentan menambah klaim palsu (*hallucination*) dan bergantung pada biaya/kuota API. Pendekatan deterministik (*keyword ranking* + *stable sort*) menjamin 0% fabrikasi fakta, instan, dan sepenuhnya privat.

## Menjalankan Proyek

Prasyarat: **Node.js 20+** dan **Rust/Cargo** (untuk mode desktop Tauri).

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan unit test engine offline
npm run test

# 3. Jalankan mode web dev (cepat untuk pengembangan UI)
npm run dev

# 4. Jalankan aplikasi desktop Tauri 2
npm run tauri dev

# 5. Build installer desktop
npm run tauri build
```

## Dokumentasi Proyek

- [`AGENTS.md`](./AGENTS.md) — Konteks dan aturan kerja agen
- [`docs/00-overview.md`](./docs/00-overview.md) — Ringkasan PRD & keputusan desain
- [`docs/01-architecture.md`](./docs/01-architecture.md) — Arsitektur & struktur folder
- [`docs/02-data-model.md`](./docs/02-data-model.md) — Skema SQLite & tipe domain
- [`docs/03-user-flows.md`](./docs/03-user-flows.md) — Alur pengguna
- [`docs/04-tailoring-rules.md`](./docs/04-tailoring-rules.md) — Algoritma ranking & jaminan nol-fabrikasi
- [`docs/05-tasks.md`](./docs/05-tasks.md) — Checklist milestone
