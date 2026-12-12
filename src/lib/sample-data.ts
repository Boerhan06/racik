import type { MasterProfile } from "@/types";
import { createEntry } from "./parser";
import { nowIso } from "./utils";

export function createSampleProfile(): MasterProfile {
  return {
    id: "master_default",
    name: "Burhan Pratama",
    contacts: [
      "burhan.pratama@email.com",
      "+62 812-3456-7890",
      "Jakarta, Indonesia",
      "linkedin.com/in/burhanpratama",
      "github.com/burhanpratama",
    ],
    sections: {
      Ringkasan: [
        createEntry("", [
          "Software Engineer dengan pengalaman 3+ tahun membangun aplikasi web dan desktop menggunakan TypeScript, React, Node.js, dan SQLite. Terbiasa merancang arsitektur yang rapi, teruji, dan berfokus pada kecepatan pengguna.",
        ]),
      ],
      Pengalaman: [
        createEntry("Frontend Engineer — PT Nusantara Digital | 2024 – Sekarang", [
          "Membangun ulang dashboard analitik internal menggunakan React, TypeScript, dan Tailwind CSS sehingga waktu muat halaman turun 42%.",
          "Merancang komponen UI reusable bersama tim desain untuk mempercepat pengiriman fitur lintas 4 squad produk.",
          "Mengintegrasikan REST API dan mekanisme caching lokal agar halaman laporan tetap responsif pada koneksi lambat.",
          "Menulis unit test otomatis menggunakan Vitest untuk alur checkout dan validasi formulir kritikal.",
        ]),
        createEntry("Fullstack Developer — Studio Karya Mandiri | 2022 – 2024", [
          "Mengembangkan aplikasi manajemen inventori berbasis Node.js, PostgreSQL, dan React untuk 15 cabang ritel.",
          "Mengoptimalkan query SQL laporan bulanan dari 12 detik menjadi di bawah 800 ms melalui indexing dan agregasi.",
          "Menyusun pipeline CI/CD di GitHub Actions untuk pengecekan tipe TypeScript dan deployment otomatis.",
        ]),
      ],
      Proyek: [
        createEntry("Racik — Aplikasi Desktop Peracik CV Offline (Tauri 2, React, SQLite)", [
          "Membangun aplikasi desktop ringan berbasis Tauri 2 dan Rust dengan penyimpanan SQLite lokal 100% offline.",
          "Mengimplementasikan ekstraktor multi-dokumen (.docx, .pdf, .md) dengan deduplikasi otomatis dan ekspor DOCX/PDF ramah ATS.",
          "Merancang mesin ranking kata kunci deterministik untuk menyesuaikan CV terhadap Job Description tanpa halusinasi.",
        ]),
        createEntry("KasirKilat — Sistem POS Offline-First (TypeScript, IndexedDB, PWA)", [
          "Membangun aplikasi kasir offline-first yang menyinkronkan transaksi ke server begitu koneksi internet kembali tersedia.",
          "Menerapkan cetak struk termal dan laporan penjualan harian ekspor CSV.",
        ]),
      ],
      Pendidikan: [
        createEntry("S1 Teknik Informatika — Universitas Negeri Jakarta | 2018 – 2022", [
          "IPK 3.74 / 4.00 — Fokus Rekayasa Perangkat Lunak dan Basis Data.",
        ]),
      ],
      Skill: [
        createEntry("", [
          "Bahasa: TypeScript, JavaScript, SQL, Rust (dasar), Python",
          "Frontend: React, Tailwind CSS, Vite, HTML/CSS, Accessibility",
          "Backend & Desktop: Node.js, Tauri 2, PostgreSQL, SQLite, REST API",
          "Tools: Git, GitHub Actions, Vitest, Docker, Figma",
        ]),
      ],
      Bahasa: [
        createEntry("", [
          "Bahasa Indonesia (Aktif / Penutur Asli)",
          "Bahasa Inggris (Profesional — baca dokumentasi & komunikasi teknis)",
        ]),
      ],
    },
    updatedAt: nowIso(),
  };
}
