# 03 — Alur Pengguna (User Flows)

## Alur 1: Setup Awal Master Profile (Import Multi-Dokumen atau Manual)

```mermaid
flowchart LR
    A[Buka Racik] --> B{Punya CV lama?}
    B -- Ya --> C[Pilih banyak file .docx/.pdf/.txt/.md]
    C --> D[Ekstrak teks & gabung duplikat otomatis]
    D --> E[Review & edit di Form Master Profile]
    B -- Tidak --> E
    E --> F[Simpan ke SQLite lokal]
```

## Alur 2: Meracik CV dari Job Description & Ekspor

```mermaid
flowchart LR
    A[Buka tab Racik CV] --> B[Isi Perusahaan, Posisi & Tempel JD]
    B --> C[Atur Maks Poin & Maks Proyek]
    C --> D[Mesin urutkan bullet/proyek/skill berdasarkan keyword JD]
    D --> E[Cek Laporan Kata Kunci Cocok vs Belum Ada]
    E --> F[Review, toggle, atau edit inline hasil CV]
    F --> G[Pilih Template: Klasik ATS / Modern Bersih]
    G --> H[Preview A4 -> Ekspor DOCX atau Cetak PDF]
    H --> I[Simpan ke Riwayat Lamaran]
```

## Alur 3: Mengisi Pertanyaan Lamaran dari Bank Jawaban

```mermaid
flowchart LR
    A[Buka tab Bank Jawaban] --> B[Pilih lamaran aktif atau isi Perusahaan/Posisi]
    B --> C[Cari template jawaban berdasarkan pertanyaan/tag]
    C --> D[Variabel {{company}}, {{role}}, {{top_skills}} terisi otomatis]
    D --> E[Edit ringan bila perlu -> Salin 1 klik]
```

## Alur 4: Membuka Ulang Riwayat Lamaran

```mermaid
flowchart LR
    A[Buka tab Riwayat Lamaran] --> B[Pilih perusahaan/posisi sebelumnya]
    B --> C[Lihat snapshot CV, skor keyword & jawaban]
    C --> D[Muat ke Editor Racik CV atau langsung Ekspor ulang]
```
