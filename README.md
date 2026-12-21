<div align="center">
  <img src="./public/logo.svg" alt="Logo Racik" width="84" height="84" />

  <h1>Racik</h1>
  <p>
    <strong>Aplikasi desktop lokal (100% offline, tanpa AI, tanpa API key) untuk merapikan Master CV dari banyak dokumen, menyesuaikannya dengan Job Description tanpa halusinasi, mengelola Bank Jawaban, dan terhubung ke AI lain lewat MCP.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Tauri-2.5-24C8D8?style=flat-square&logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Framer_Motion-12-0055FF?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion" />
    <img src="https://img.shields.io/badge/SQLite-Lokal-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/MCP-JSON--RPC_2.0-4C5BD4?style=flat-square" alt="MCP Server" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-1F6B50?style=flat-square" alt="MIT License" /></a>
    <a href="https://saweria.co/Boerhan06"><img src="https://img.shields.io/badge/Donasi-Saweria-FAAD14?style=flat-square&logo=buymeacoffee&logoColor=black" alt="Donasi via Saweria" /></a>
  </p>
  

  <p>
    <a href="https://github.com/Boerhan06/racik/releases/latest">
      <img src="https://img.shields.io/badge/Download_Racik_untuk_Windows_(.exe)-4C5BD4?style=for-the-badge&logo=windows&logoColor=white" alt="Download Racik untuk Windows (.exe)" />
    </a>
    <a href="https://github.com/Boerhan06/racik/releases">
      <img src="https://img.shields.io/github/v/release/Boerhan06/racik?style=for-the-badge&color=1F6B50&label=Rilis_Terbaru" alt="Rilis Terbaru" />
    </a>
  </p>
</div>

---

## Ringkasan Masalah & Solusi

Setiap kali melamar ke lowongan baru, pencari kerja biasanya harus:
1. Membongkar beberapa file CV lama yang tercecer (`.docx`, `.pdf`, catatan `.md`).
2. Mengedit dan menyusun ulang poin pengalaman/proyek secara manual agar cocok dengan *Job Description* (JD).
3. Menulis ulang jawaban pertanyaan form pendaftaran yang terus berulang (*"Mengapa tertarik?"*, *"Ceritakan proyek terbaikmu"*).

**Racik** menyelesaikan alur tersebut dalam hitungan menit dengan 3 prinsip utama:
- **Zero Fabrication (0% Halusinasi)**: Mesin tailoring **hanya mengurutkan ulang dan menyaring** fakta yang sudah ada di Master Profile. Tidak pernah mengarang pengalaman, metrik, atau skill baru.
- **100% Offline & Privat**: Seluruh data disimpan lokal di SQLite (`racik.db`). Tidak ada data CV yang dikirim ke server eksternal dan tidak membutuhkan API key.
- **Human-in-the-Loop**: Semua hasil ekstraksi dokumen, urutan poin, pilihan template, hingga warna aksen selalu bisa diedit sebelum diekspor.

---

## Fitur Utama

### 1. Beranda & Manajemen Versi CV
- Sapaan ringkas dan akses cepat **Buat CV** atau **Impor** dokumen lama.
- Grid kartu versi CV lengkap dengan **thumbnail pratinjau A4 mini**, badge posisi target (mis. `Data Engineer`, `Frontend Engineer`), skor kecocokan JD, dan tanggal pembaruan.

### 2. Import Multi-Dokumen & Auto-Deduplikasi
- Drag-and-drop banyak file sekaligus (`.docx`, `.pdf`, `.txt`, `.md`).
- Deteksi judul bagian otomatis dalam **Bahasa Indonesia & Inggris** (`Pengalaman`/`Experience`, `Proyek`/`Projects`, `Skill`/`Technical Skills`, dll.).
- Deduplikasi otomatis antar-dokumen menggunakan *Ratcliff/Obershelp sequence similarity* — secara cerdas mempertahankan versi bullet yang lebih lengkap.
- Peringatan lembut otomatis bila PDF merupakan hasil scan/gambar tanpa lapisan teks.
- Mendukung impor & ekspor backup `master.md` dan `.json`.

### 3. Editor 3 Kolom + Live Preview A4
- **Kolom Kiri**: Bar progres kelengkapan CV dan navigasi 10 seksi (`Kontak`, `Ringkasan`, `Pengalaman`, `Proyek`, `Pendidikan`, `Skill`, `Sertifikasi`, `Organisasi`, `Prestasi`, `Bahasa`) dengan indikator terisi/kosong.
- **Kolom Tengah**: Form kartu terstruktur dengan **accordion** per entri, **drag-and-drop** untuk mengubah urutan poin, dan badge `Relevan +N` untuk poin yang cocok dengan JD.
- **Kolom Kanan**: Live Preview A4 real-time dengan kontrol zoom (`60%–140%`, klik angka untuk reset `100%`), akses cepat Drawer Lowongan, Template, dan Export.

### 4. Sesuaikan dengan Lowongan (Drawer Kanan)
- Tempel teks JD (ID/EN) atau muat dari file (`.txt`, `.md`, `.docx`, `.pdf`).
- Kontrol batas **Maks poin / entri** dan **Maks proyek**.
- **Lingkaran skor kecocokan kata kunci** + dua kelompok chip pill: **Sudah ada** (mint) dan **Belum ada** (peach), lengkap dengan pengingat anti-fabrikasi.
- Simpan snapshot lamaran per perusahaan agar bisa dibuka dan diekspor ulang kapan saja.

### 5. Galeri 6 Template ATS-Friendly & Export DOCX/PDF
- **6 Template A4 Satu Kolom**: `Klasik ATS`, `Modern Bersih`, `Minimalis Editorial`, `Profesional Garis`, `Ringkas 1 Halaman`, dan `Akademik Rapi`.
- **6 Swatch Warna Aksen** + **4 Pilihan Font** (`Plus Jakarta Sans`, `Inter`, `Calibri`, `Georgia`).
- **Ekspor DOCX Native** (via `docx`, A4 210 × 297 mm, `keepNext` pada judul) & **Ekspor PDF** (stylesheet `@media print` A4 presisi).

### 6. Bank Jawaban Offline
- Simpan template jawaban pendaftaran per kategori (`Motivasi`, `Pengalaman`, `Teknis`, `Gaji & Ketersediaan`, `Umum`) dengan pencarian & tag.
- Interpolasi variabel otomatis: `{{company}}`, `{{role}}`, `{{top_skills}}`, dan `{{name}}` + tombol **Salin** 1 klik.

### 7. Koneksi MCP AI (Antigravity, Gemini, Claude, Cursor)
- Racik menyertakan **MCP Server lokal** (`mcp/racik-mcp-server.mjs`) berbasis **JSON-RPC 2.0 over stdio** sehingga AI client favoritmu bisa langsung membaca Master CV, menjalankan ranking JD, dan mengambil Bank Jawaban secara lokal.
- Tersedia juga tombol **Salin ke Gemini Chat** 1-klik untuk menempel konteks Master Profile + JD + aturan anti-halusinasi langsung ke Gemini Web Chat.

---

## Arsitektur & Alur Data

```mermaid
flowchart LR
    A[Dokumen Lama<br/>.docx .pdf .txt .md] --> B[Offline Parser &<br/>Dedupe Merger]
    B --> C[(SQLite Lokal<br/>racik.db)]
    C --> D[Editor 3 Kolom<br/>+ Live Preview A4]
    E[Job Description] --> F[Deterministic JD<br/>Keyword Ranker]
    C --> F
    F --> D
    D --> G[Export DOCX / PDF]
    C --> H[Bank Jawaban<br/>Variabel Otomatis]
    C --> I[Racik MCP Server<br/>stdio JSON-RPC 2.0]
    I --> J[Antigravity / Gemini<br/>Claude / Cursor]
```

### Tech Stack

| Lapisan | Teknologi | Peran |
|---|---|---|
| Desktop Shell | **Tauri 2** (Rust) | Window native ringan, akses FS, Dialog, dan SQLite |
| Frontend | **React 19 + TypeScript + Vite** | Antarmuka cepat, modular, dan type-safe |
| Styling & Animasi | **Tailwind CSS v4 + Framer Motion + Lucide** | Sistem desain pastel lavender (grid 8px) & mikro-interaksi presisi |
| Penyimpanan | **SQLite** (`@tauri-apps/plugin-sql`) | Database lokal 1 file + fallback `localStorage` saat mode browser dev |
| Parsing Dokumen | **`jszip`** + **`pdfjs-dist`** | Ekstraksi teks `.docx` (XML list & tabel) dan `.pdf` 100% offline |
| Ekspor | **`docx`** + `@media print` A4 | File Word `.docx` native & cetak/simpan PDF A4 ramah ATS |
| Integrasi AI | **Node.js MCP Server** (`stdio`) | Menghubungkan data lokal Racik ke AI client via Model Context Protocol |
| Testing | **Vitest** | Unit test engine offline & protokol JSON-RPC MCP |

---

## Integrasi MCP (Model Context Protocol)

Racik menyediakan server MCP standar di [`mcp/racik-mcp-server.mjs`](./mcp/racik-mcp-server.mjs).

- **Tools**: `get_master_profile`, `tailor_cv_for_jd`, `list_answer_templates`, `list_applications`, `add_profile_bullet`
- **Resources**: `racik://master-profile.md`, `racik://master-profile.json`, `racik://answer-bank.json`, `racik://applications.json`
- **Prompts**: `review_cv_for_job`, `draft_application_answers`

Contoh konfigurasi (juga tersedia generator 1-klik di halaman **Pengaturan → Koneksi MCP AI**):

```json
{
  "mcpServers": {
    "racik": {
      "command": "node",
      "args": [
        "D:/Projek/2026/kerhan-yok/mcp/racik-mcp-server.mjs",
        "--data",
        "C:/Users/NamaKamu/.racik/racik-mcp-data.json"
      ]
    }
  }
}
```

---

## Struktur Proyek

```text
kerhan-yok/
├── AGENTS.md                        # Aturan & konteks utama untuk agen AI
├── mcp/
│   └── racik-mcp-server.mjs         # Server MCP lokal (JSON-RPC 2.0 over stdio)
├── public/
│   └── logo.svg                     # Logo vektor Racik (ungu pastel)
├── docs/
│   ├── 00-overview.md               # Ringkasan PRD, scope MVP vs v2, metrik
│   ├── 01-architecture.md           # Arsitektur Tauri 2 + React + SQLite
│   ├── 02-data-model.md             # Skema SQLite & tipe domain
│   ├── 03-user-flows.md             # Alur pengguna utama
│   ├── 04-tailoring-rules.md        # Algoritma ranking & jaminan 0% halusinasi
│   ├── 05-tasks.md                  # Checklist milestone pengerjaan
│   ├── 06-design-tokens.md          # Token desain pastel (CSS variables)
│   ├── 07-mcp-integration.md        # Panduan koneksi MCP ke AI client
│   └── features/                    # Spesifikasi detail per fitur
├── src/
│   ├── App.tsx                      # App Shell, Sidebar, MotionConfig, navigasi layar
│   ├── index.css                    # Design tokens CSS variables & @media print A4
│   ├── types/index.ts               # Tipe TypeScript domain
│   ├── db/                          # Skema SQLite & repository dual-mode
│   ├── lib/                         # Pure TypeScript Engine (parser, merger, tailor, docx, mcp)
│   ├── components/
│   │   ├── ui/                      # Primitives, RacikLogo, PastelBlob
│   │   ├── home/                    # Layar 1: Beranda
│   │   ├── import/                  # Layar 2: Import dokumen multi-file
│   │   ├── editor/                  # Layar 3 & 4: Editor 3 kolom + Drawer JD
│   │   ├── templates/               # Layar 5: Galeri 6 template, warna & font
│   │   ├── export/                  # Live Preview A4 & Modal Export
│   │   ├── answers/                 # Bank Jawaban
│   │   └── settings/                # Pengaturan & Panel Koneksi MCP AI
│   └── test/                        # Unit test Vitest (engine & MCP)
└── src-tauri/                       # Shell desktop Tauri 2 (Rust)
```

---

## Instalasi & Menjalankan Lokal

### Prasyarat
- **Node.js 20+**
- **Rust & Cargo** + **Visual Studio C++ Build Tools (MSVC)** *(khusus untuk menjalankan/build aplikasi desktop Tauri 2 di Windows)*

### Perintah Pengembangan

```powershell
# 1. Pasang dependensi
npm install

# 2. Jalankan unit test (engine offline + protokol MCP)
npm run test

# 3. Jalankan mode web dev cepat (http://localhost:1420)
npm run dev

# 4. Build bundle produksi frontend
npm run build

# 5. Jalankan aplikasi desktop Tauri 2
npm run tauri dev

# 6. Build installer desktop (.msi / .exe di src-tauri/target/release/bundle/)
npm run tauri build

# 7. Jalankan Racik MCP Server secara langsung (stdio)
npm run mcp
```

---

## Keputusan Desain (Portfolio Highlights)

1. **Mengapa Tauri 2, bukan Electron?**
   Installer jauh lebih kecil (~5–15 MB vs 100 MB+) dan penggunaan RAM jauh lebih rendah, namun tetap memakai ekosistem React + TypeScript + Tailwind yang modern.
2. **Mengapa Deterministik Offline di MVP, bukan langsung LLM?**
   Masalah terbesar CV generator berbasis AI adalah fabrikasi klaim palsu (*hallucination*) dan ketergantungan pada biaya/kuota API. Pendekatan deterministik (*token weighting* + *stable sort*) menjamin **0% halusinasi**, bekerja instan (<50 ms), dan 100% privat.
3. **Mengapa MCP Server Lokal?**
   Pengguna yang tetap ingin berdiskusi atau meminta review dari AI favoritnya (Antigravity, Gemini, Claude, Cursor) bisa menghubungkan Master Profile Racik secara lokal melalui protokol standar MCP tanpa perlu menanam API key di dalam aplikasi Racik.
4. **Mengapa Storage Dual-Mode (SQLite + localStorage)?**
   Aplikasi menggunakan SQLite native saat berjalan di Tauri 2, dan otomatis fallback ke `localStorage` saat dijalankan via `npm run dev` di browser agar siklus pengembangan UI tetap sangat cepat.

---

## Roadmap (v2)

- [ ] Tracker status lamaran (Kanban: Dilamar → Screening → Interview → Offer)
- [ ] Dukungan OCR offline untuk membaca PDF hasil scan/gambar
- [ ] Multi-profile (misalnya profil terpisah untuk Frontend vs Data Engineering)
- [ ] Ekstensi browser untuk menangkap teks JD langsung dari portal lowongan

---

## Dukung Pengembangan (Saweria)

Racik dibuat **100% gratis, offline, dan open-source** tanpa iklan maupun langganan. Jika Racik membantumu merapikan CV dan melamar kerja lebih cepat, kamu bisa mendukung pengembangannya lewat Saweria:

[![Traktir via Saweria](https://img.shields.io/badge/Traktir_Kopi_via_Saweria-FAAD14?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://saweria.co/Boerhan06)

---

## Lisensi

Proyek ini dirilis di bawah lisensi **[MIT License](./LICENSE)** — bebas digunakan, dimodifikasi, dan dibagikan dengan tetap menyertakan atribusi lisensi.
