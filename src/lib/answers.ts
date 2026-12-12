import type { AnswerTemplate } from "@/types";
import { nowIso } from "./utils";

export interface AnswerVariables {
  company?: string;
  role?: string;
  topSkills?: string[];
  name?: string;
}

export function renderAnswerTemplate(
  body: string,
  vars: AnswerVariables
): string {
  const company = vars.company?.trim() || "[Nama Perusahaan]";
  const role = vars.role?.trim() || "[Nama Posisi]";
  const name = vars.name?.trim() || "[Nama Kamu]";
  const topSkills =
    vars.topSkills && vars.topSkills.length > 0
      ? vars.topSkills.slice(0, 5).join(", ")
      : "[Skill Utama]";

  return body
    .replace(/\{\{\s*company\s*\}\}/gi, company)
    .replace(/\{\{\s*role\s*\}\}/gi, role)
    .replace(/\{\{\s*top_skills\s*\}\}/gi, topSkills)
    .replace(/\{\{\s*name\s*\}\}/gi, name);
}

export function getStarterAnswerTemplates(): AnswerTemplate[] {
  const ts = nowIso();
  return [
    {
      id: "ans_motivasi",
      question: "Mengapa kamu tertarik melamar posisi ini di perusahaan kami?",
      category: "Motivasi",
      tags: ["motivasi", "perusahaan", "kenapa tertarik"],
      body: "Saya tertarik bergabung dengan {{company}} untuk posisi {{role}} karena tantangan produk dan kebutuhan teknisnya sangat selaras dengan pengalaman saya di {{top_skills}}. Saya ingin berkontribusi langsung dalam tim untuk membangun solusi yang berdampak nyata sekaligus terus berkembang bersama {{company}}.",
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "ans_perkenalan",
      question: "Ceritakan singkat tentang diri kamu dan pengalaman relevan.",
      category: "Pengalaman",
      tags: ["perkenalan", "about me", "ringkasan"],
      body: "Halo, saya {{name}}. Saya memiliki pengalaman mengerjakan proyek dan sistem dengan fokus pada {{top_skills}}. Saat melamar sebagai {{role}} di {{company}}, saya membawa kebiasaan kerja yang rapi, terukur, dan terbiasa berkolaborasi lintas tim dari perancangan hingga rilis.",
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "ans_proyek",
      question: "Ceritakan proyek paling menantang yang pernah kamu kerjakan.",
      category: "Teknis",
      tags: ["proyek", "tantangan", "star"],
      body: "Salah satu proyek paling menantang yang pernah saya tangani melibatkan {{top_skills}}. Tantangan utamanya adalah menjaga kualitas dan kecepatan pengerjaan dengan kebutuhan yang terus berkembang. Saya memecah pekerjaan menjadi milestone kecil yang teruji, mendokumentasikan keputusan teknis, dan hasilnya dapat digunakan secara stabil oleh pengguna.",
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "ans_ketersediaan",
      question: "Kapan kamu bisa mulai bergabung (notice period)?",
      category: "Gaji & Ketersediaan",
      tags: ["notice period", "ketersediaan", "mulai kerja"],
      body: "Saya dapat menyesuaikan jadwal mulai bergabung untuk posisi {{role}} di {{company}} setelah proses finalisasi selesai (tersedia segera / sesuai notice period yang disepakati).",
      createdAt: ts,
      updatedAt: ts,
    },
  ];
}
