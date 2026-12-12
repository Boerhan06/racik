# 01 — Arsitektur Teknis: Racik

## 1. Gambaran Umum

Racik menggunakan arsitektur **Tauri 2 (Thin Rust Shell) + React/TypeScript (UI & Core Engine) + SQLite (Local Persistence)**.

Seluruh logika domain (ekstraksi dokumen, deduplikasi, ranking JD, interpolasi jawaban, pembangkitan DOCX) dijalankan secara lokal di TypeScript murni (`src/lib/`), sementara Rust di `src-tauri/` hanya menangani shell window, akses SQLite (`tauri-plugin-sql`), dialog file native (`tauri-plugin-dialog`), dan penulisan file (`tauri-plugin-fs`).

## 2. Tech Stack

| Lapisan | Teknologi | Peran |
|---|---|---|
| Desktop Shell | Tauri 2 (Rust) | Window native, ukuran installer kecil, akses FS & SQLite aman |
| UI Framework | React 19 + TypeScript + Vite | Antarmuka cepat, type-safe, modular |
| Styling & Komponen | Tailwind CSS v4 + komponen shadcn/ui + Lucide | UI desktop bersih, konsisten, responsif |
| Database | SQLite via `@tauri-apps/plugin-sql` | Penyimpanan lokal terstruktur 1 file (`racik.db`) |
| Parser Dokumen | `jszip` (DOCX XML) + `pdfjs-dist` (PDF) | Ekstraksi teks offline tanpa runtime Python |
| Ekspor DOCX | `docx` | Menghasilkan file `.docx` A4 ramah ATS |
| Ekspor PDF | HTML/CSS A4 Preview + `@media print` | Cetak/simpan PDF presisi sesuai preview |
| Testing | Vitest | Unit test parser, merger, JD ranker, template jawaban |

## 3. Struktur Folder

```text
kerhan-yok/
├── AGENTS.md
├── docs/
│   ├── 00-overview.md
│   ├── 01-architecture.md
│   ├── 02-data-model.md
│   ├── 03-user-flows.md
│   ├── 04-tailoring-rules.md
│   ├── 05-tasks.md
│   └── features/
│       ├── master-profile.md
│       ├── job-input.md
│       ├── cv-tailoring.md
│       ├── answer-generator.md
│       └── export.md
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── types/
│   │   └── index.ts              # Tipe domain: Profile, Entry, JobApplication, AnswerTemplate
│   ├── lib/
│   │   ├── utils.ts              # Helper className (cn) & utilitas umum
│   │   ├── parser.ts             # Parser teks/baris -> Profile, deteksi section ID/EN
│   │   ├── doc-reader.ts         # Pembaca .docx (JSZip XML), .pdf (pdfjs-dist), .txt/.md
│   │   ├── merger.ts             # Deduplikasi & penggabungan banyak Profile
│   │   ├── markdown.ts           # Konversi Profile <-> master.md
│   │   ├── tailor.ts             # Tokenizer ID/EN, JD keyword weighting, ranking, gap report
│   │   ├── answers.ts            # Interpolasi variabel {{company}}, {{role}}, {{top_skills}}
│   │   └── export-docx.ts        # Pembangkit file .docx (Klasik ATS & Modern Bersih)
│   ├── db/
│   │   ├── schema.ts             # DDL SQLite (migrations)
│   │   └── repository.ts         # Abstraksi penyimpanan (Tauri SQLite + fallback localStorage)
│   ├── components/
│   │   ├── ui/                   # Komponen dasar pastel (Button, Card, Input, Badge, Toggle, PastelBlob)
│   │   ├── home/                 # Layar 1: Beranda (sapaan, CTA, grid kartu versi CV thumbnail A4 mini)
│   │   ├── import/               # Layar 2: Import dokumen (drag-drop, daftar file, peringatan PDF scan)
│   │   ├── editor/               # Layar 3 & 4: Editor 3 kolom (accordion, drag poin, preview A4) + JdDrawer
│   │   ├── templates/            # Layar 5: Galeri 6 template, 6 swatch pastel, pilihan font
│   │   ├── export/               # Live Preview A4 (6 template) + Modal Export DOCX & PDF
│   │   ├── answers/              # Bank Jawaban & preview variabel otomatis
│   │   └── settings/             # Pengaturan, status privasi offline, & cadangan data
│   └── test/                     # Unit test Vitest untuk src/lib/
└── src-tauri/
    ├── Cargo.toml
    ├── tauri.conf.json
    ├── capabilities/default.json
    └── src/
        ├── lib.rs
        └── main.rs
```

## 4. Strategi Storage Dual-Mode (Tauri + Dev Browser)

`src/db/repository.ts` mendeteksi apakah aplikasi berjalan di dalam runtime Tauri (`'__TAURI_INTERNALS__' in window`):
- **Di Tauri Desktop**: Memuat `sqlite:racik.db` melalui `@tauri-apps/plugin-sql`, menjalankan migrasi tabel otomatis saat startup, dan menggunakan dialog file native untuk simpan/buka file.
- **Di Browser (`npm run dev`)**: Otomatis fallback ke `localStorage` dan download/upload browser standar agar pengembangan dan pratinjau UI tetap lancar tanpa hambatan.
