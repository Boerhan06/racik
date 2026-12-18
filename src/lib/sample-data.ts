import type { MasterProfile } from "@/types";
import { createEntry } from "./parser";
import { nowIso } from "./utils";

/**
 * Data contoh netral (untuk pengguna baru yang mencoba Racik pertama kali).
 * Tidak memuat data pribadi pembuat aplikasi.
 */
export function createSampleProfile(): MasterProfile {
  return {
    id: "master_default",
    name: "Nadia Putri Pratama",
    headline: "Software & AI Engineering Undergraduate",
    targetStatus: "Seeking Internship (2026)",
    contacts: [
      "Bandung, Indonesia",
      "+62 812-0000-0000",
      "nadia.pratama@contoh.com",
      "linkedin.com/in/nadiapratama",
      "github.com/nadiapratama",
    ],
    sections: {
      Ringkasan: [
        createEntry("", [
          "Informatics undergraduate (GPA 3.75/4.00, expected 2027) experienced in building full-stack web applications and machine learning pipelines using TypeScript, React, Python, and SQLite. Seeking a Software or AI Engineering Internship.",
        ]),
      ],
      Pendidikan: [
        createEntry(
          "Institut Teknologi Nusantara — B.Sc. Informatics Engineering | Aug 2023 – Present",
          [
            "GPA 3.75/4.00 (Expected 2027); Best Capstone Project in Web & Data Engineering; Algorithms Teaching Assistant.",
          ]
        ),
      ],
      Pengalaman: [
        createEntry(
          "Full-Stack Web Developer (Remote) — Studio Digital Karya | May 2025 – Oct 2025",
          [
            "Architected, built, and deployed 3 responsive client websites using React, TypeScript, and Tailwind CSS, improving Lighthouse performance scores to 95+/100.",
            "Configured semantic HTML and technical SEO metadata so all deployed client pages were indexed on Google Search within 14 days.",
          ]
        ),
        createEntry(
          "Algorithms Teaching Assistant — Institut Teknologi Nusantara | Sep 2024 – Jan 2025",
          [
            "Assisted lecturers in delivering weekly lab tutorials and grading assignments for 60+ undergraduate students across 2 classes.",
          ]
        ),
      ],
      Proyek: [
        createEntry(
          "SmartTraffic — Vehicle Density Detection (Python, OpenCV, FastAPI) | github.com/nadiapratama/smarttraffic",
          [
            "Trained a real-time vehicle classification pipeline in Python and OpenCV achieving 91% validation accuracy at 28 FPS on 640x480 traffic feeds.",
            "Served live congestion metrics via a FastAPI REST endpoint and React monitoring dashboard.",
          ]
        ),
        createEntry(
          "KasirOffline — Local POS Desktop App (TypeScript, React, SQLite) | github.com/nadiapratama/kasiroffline",
          [
            "Built an offline-first point-of-sale web/desktop app with SQLite storage and CSV daily reconciliation reports serving 2 campus co-op stalls.",
          ]
        ),
      ],
      Organisasi: [
        createEntry(
          "Head of Tech Division — Himpunan Mahasiswa Informatika | 2024 – Present",
          [
            "Led a 12-person committee organizing an annual campus hackathon serving 180+ participants across 40+ teams.",
          ]
        ),
      ],
      Skill: [
        createEntry("", [
          "Languages: TypeScript, JavaScript, Python, Java, SQL",
          "Web & Backend: React, Next.js, Tailwind CSS, FastAPI, Node.js, REST API",
          "Data & Tools: Scikit-learn, OpenCV, Pandas, PostgreSQL, SQLite, Git, Linux",
        ]),
      ],
      Sertifikasi: [
        createEntry("", [
          "[Dicoding — Belajar Dasar Pemrograman Web](https://www.dicoding.com/)",
          "[Coursera — Python for Data Science](https://www.coursera.org/)",
        ]),
      ],
      Bahasa: [
        createEntry("", [
          "Indonesian (Native), English (Professional Working Proficiency)",
        ]),
      ],
    },
    updatedAt: nowIso(),
  };
}
