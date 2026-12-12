# AGENTS.md — Racik

Panduan konteks dan aturan kerja utama untuk agen AI yang bekerja di repositori **Racik**.

## 1. Apa itu Racik?

**Racik** adalah aplikasi desktop lokal (*100% offline, tanpa AI, tanpa API key*) untuk:
1. Mengumpulkan dan merapikan data karier dari berbagai dokumen lama (`.docx`, `.pdf`, `.txt`, `.md`) menjadi satu **Master Profile** terstruktur (sumber kebenaran tunggal).
2. Menyesuaikan CV terhadap *Job Description* (JD) secara **deterministik** (mengurutkan dan memotong poin/proyek/skill berdasarkan kecocokan kata kunci JD, plus laporan kata kunci yang belum ada di CV).
3. Mengelola **Bank Jawaban** pendaftaran dengan variabel otomatis (`{{company}}`, `{{role}}`, `{{top_skills}}`, `{{name}}`) dan menyimpan **Riwayat Lamaran** per perusahaan.
4. Mengekspor CV ramah ATS (ukuran A4, satu kolom) ke **DOCX** dan **PDF** dalam 2 pilihan template (**Klasik ATS** dan **Modern Bersih**).

## 2. Prinsip Wajib (Non-Negotiable)

1. **Zero Fabrication / Tanpa Halusinasi**: Mesin tailoring **hanya** mengurutkan ulang, menyaring, atau memotong fakta yang sudah ada di Master Profile. Sistem tidak boleh menambah klaim, angka, atau pengalaman baru yang tidak ditulis pengguna.
2. **100% Offline & Privat**: Semua data disimpan lokal di SQLite. Aplikasi tidak boleh mengirim data CV ke server eksternal atau membutuhkan API key untuk fitur MVP.
3. **Human-in-the-Loop**: Setiap hasil ekstraksi dokumen maupun hasil tailoring JD selalu bisa diedit, diurutkan ulang, atau dinonaktifkan per item oleh pengguna sebelum diekspor.
4. **Bahasa UI Indonesia**: Seluruh antarmuka menggunakan Bahasa Indonesia yang ringkas dan natural. Parser dokumen dan label template ekspor tetap mendukung Bahasa Indonesia maupun Bahasa Inggris.
5. **Satu Kode Inti (Pure TypeScript Engine)**: Logika ekstraksi teks, normalisasi, deduplikasi, *keyword ranking*, interpolasi jawaban, dan pembangkitan DOCX berada di `src/lib/` agar mudah diuji dengan unit test tanpa bergantung pada UI.

## 3. Tech Stack

- **Desktop Shell**: Tauri 2 (Rust) + `tauri-plugin-sql` (SQLite), `tauri-plugin-dialog`, `tauri-plugin-fs`
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + komponen gaya shadcn/ui + Lucide icons
- **Parsing Dokumen (Offline)**: `jszip` (ekstrak XML `.docx` lengkap dengan list & tabel), `pdfjs-dist` (ekstrak teks `.pdf`), pembacaan langsung `.txt`/`.md`
- **Ekspor**: `docx` (file Word `.docx` native A4) + HTML/CSS A4 print-to-PDF (`window.print()` dengan `@media print`)
- **Testing**: Vitest untuk unit test seluruh engine offline (`src/lib/`)

## 4. Peta Dokumentasi

Baca dokumen berikut sesuai kebutuhan tugas:
- `docs/00-overview.md` — Ringkasan PRD, masalah, target pengguna, scope MVP vs masa depan, keputusan desain
- `docs/01-architecture.md` — Arsitektur Tauri 2 + React, struktur folder, pola penyimpanan (SQLite + fallback browser dev)
- `docs/02-data-model.md` — Skema SQLite dan tipe data TypeScript
- `docs/03-user-flows.md` — Alur pengguna utama langkah demi langkah
- `docs/04-tailoring-rules.md` — Aturan algoritma pencocokan kata kunci, stopword ID/EN, deduplikasi, dan jaminan anti-halusinasi
- `docs/05-tasks.md` — Checklist urutan pengerjaan (milestone)
- `docs/features/` — Spesifikasi detail per fitur (`master-profile.md`, `job-input.md`, `cv-tailoring.md`, `answer-generator.md`, `export.md`)

## 5. Konvensi Pengembangan

- Jalankan `npm run test` setelah mengubah logika di `src/lib/`.
- Jalankan `npm run build` dan `cargo check` (di `src-tauri/`) untuk memastikan integrasi frontend dan Tauri valid.
- Hindari logika bisnis berat di dalam komponen React; letakkan di `src/lib/` atau `src/db/`.
- Selalu pertahankan fallback penyimpanan lokal saat dijalankan di browser (`vite dev`) di luar runtime Tauri agar pengembangan UI tetap cepat.
