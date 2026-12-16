import type { MasterProfile } from "@/types";
import { createEntry } from "./parser";
import { nowIso } from "./utils";

export function createSampleProfile(): MasterProfile {
  return {
    id: "master_default",
    name: "BURHAN ABDUR RAHMAN",
    headline: "AI / Machine Learning & Full-Stack Engineering Undergraduate",
    targetStatus: "Seeking Internship (2026)",
    contacts: [
      "Purwakarta, Indonesia",
      "+62 812-3456-7890",
      "burhanadu@gmail.com",
      "linkedin.com/in/burhan-ar",
      "github.com/Boerhan06",
    ],
    sections: {
      Ringkasan: [
        createEntry("", [
          "Mechatronics and Artificial Intelligence undergraduate at Universitas Pendidikan Indonesia (Expected Graduation: 2028) experienced in building production web apps, deterministic software, and edge-AI pipelines with Python, React, TypeScript, and ESP32-S3. Seeking an AI/ML or Software Engineering Internship.",
        ]),
      ],
      Pendidikan: [
        createEntry(
          "Universitas Pendidikan Indonesia, Purwakarta Campus — B.Sc. Mechatronics & AI | Aug 2024 – Present",
          [
            "Awarded Best Project App in Advanced Programming (Semester 3) and appointed Calculus Teaching Assistant for undergraduate cohorts.",
          ]
        ),
      ],
      Pengalaman: [
        createEntry(
          "Web Developer (Remote) — Logos Creative Agency, Jakarta | May 2026 – Oct 2026",
          [
            "Architected and deployed responsive client websites using React, TypeScript, and Technical SEO best practices, achieving Google Search Console indexing within 14 days.",
            "Designed 25+ brand-consistent Instagram posts and edited 15 Reels in Figma, Illustrator, and Premiere Pro, accelerating campaign turnaround by 30%.",
          ]
        ),
        createEntry(
          "Calculus Teaching Assistant — Universitas Pendidikan Indonesia | Sep 2025 – Jan 2026",
          [
            "Guided undergraduate students through weekly Calculus tutorials and graded assignments, improving exam readiness across 2 classes.",
          ]
        ),
      ],
      Proyek: [
        createEntry(
          "VibraCheck — CNC Bearing Fault Classification (Python, Scikit-learn, FFT) | 2026",
          [
            "Engineered an FFT vibration feature-extraction and classification pipeline in Python and Scikit-learn, achieving 94% test accuracy with <15 ms inference latency.",
          ]
        ),
        createEntry(
          "Racik — Offline ATS CV & Job Tailoring Desktop App (Tauri 2, React, Rust, SQLite) | 2026",
          [
            "Built a 100% offline desktop application using Tauri 2, Rust, React, and SQLite with deterministic keyword ranking and ATS self-test gate covering 16 automated unit tests.",
          ]
        ),
      ],
      Organisasi: [
        createEntry(
          "President — Lembaga Dakwah Kampus (LDK) UPI Purwakarta | 2024 – Present",
          [
            "Led Kampung Ramadhan community outreach program with cross-division committees, serving ~2,000 beneficiaries across Purwakarta.",
            "Directed Kuliah Kerja Dakwah (KKD) 5-day community service program coordinating logistics, partnerships, and volunteer operations.",
          ]
        ),
      ],
      Skill: [
        createEntry("", [
          "Languages: Python, TypeScript, JavaScript, Java, PHP, C++, SQL",
          "AI & Data: Scikit-learn, PyTorch, OpenCV, Pandas, NumPy, FFT, TinyML (ESP32-S3)",
          "Web & Desktop: React, Tailwind CSS, Laravel, Tauri 2, REST API, PostgreSQL, SQLite",
          "Tools: Git, GitHub Actions, Docker, Linux, Figma, Google Search Console",
        ]),
      ],
      Sertifikasi: [
        createEntry("", [
          "Programming Hub — Python, Java Advanced, PHP, Linux, Ethical Hacking (2026)",
        ]),
      ],
      Bahasa: [
        createEntry("", [
          "Indonesian (Native) · English (Professional Working Proficiency)",
        ]),
      ],
    },
    updatedAt: nowIso(),
  };
}
