# 05 — Checklist Urutan Build (Tasks & Milestones)

## Milestone 1: Dokumentasi & Fondasi Proyek
- [x] Tulis `AGENTS.md` dan seluruh dokumentasi PRD/arsitektur di `docs/`
- [x] Inisialisasi proyek Vite + React + TypeScript + Tailwind CSS v4
- [x] Inisialisasi shell Tauri 2 (`src-tauri/`) dengan plugin SQLite, Dialog, dan FS
- [x] Siapkan konfigurasi Vitest dan komponen UI dasar (`src/components/ui/`)

## Milestone 2: Core Offline Engine (`src/lib/`)
- [x] Implementasi tipe domain (`src/types/index.ts`)
- [x] Implementasi `parser.ts` (deteksi section ID/EN, header/kontak, bullet PDF/DOCX)
- [x] Implementasi `doc-reader.ts` (`.docx` via JSZip, `.pdf` via pdfjs-dist, `.txt`/`.md`)
- [x] Implementasi `merger.ts` (similarity & deduplikasi multi-dokumen)
- [x] Implementasi `markdown.ts` (`master.md` <-> `MasterProfile`)
- [x] Implementasi `tailor.ts` (tokenizer ID/EN, ranking JD, laporan kata kunci)
- [x] Implementasi `answers.ts` (interpolasi variabel `{{company}}`, `{{role}}`, `{{top_skills}}`, `{{name}}`)
- [x] Implementasi `export-docx.ts` (2 template A4 ATS-friendly: Klasik ATS & Modern Bersih)
- [x] Tulis dan jalankan unit test Vitest untuk seluruh engine

## Milestone 3: Penyimpanan Lokal (`src/db/`)
- [x] Implementasi skema migrasi SQLite (`racik.db`)
- [x] Implementasi repository dual-mode (Tauri SQLite + fallback `localStorage`)

## Milestone 4: Antarmuka Lengkap Racik (`src/components/`)
- [x] Shell navigasi desktop (Sidebar + status lokal + shortcut)
- [x] Halaman **Master Profile** (Form terstruktur + Import Multi-Dokumen + Import/Export MD & JSON + contoh data awal)
- [x] Halaman **Racik CV** (Input JD + ranking otomatis + skor & laporan keyword + toggle/edit/cutoff + Live Preview A4 + Ekspor DOCX & PDF + Simpan Riwayat)
- [x] Halaman **Bank Jawaban** (CRUD template + tag + pencarian + preview variabel otomatis + salin 1 klik)
- [x] Halaman **Riwayat Lamaran** (Daftar lamaran tersimpan + detail + muat ulang ke Racik CV + hapus)

## Milestone 5: Verifikasi Akhir
- [x] Semua unit test Vitest lulus
- [x] `npm run build` (TypeScript + Vite) lulus tanpa error
- [ ] `cargo check` pada `src-tauri/` (terhambat SSL Schannel saat akses crates.io di environment lokal; siap dijalankan setelah sertifikat CA lokal tersedia)
