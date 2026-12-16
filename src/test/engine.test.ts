import { describe, expect, it } from "vitest";
import { renderAnswerTemplate } from "@/lib/answers";
import { generateDocxBytes } from "@/lib/export-docx";
import { profileFromMarkdown, profileToMarkdown } from "@/lib/markdown";
import { isSimilar, mergeProfiles } from "@/lib/merger";
import { detectSection, parseLines } from "@/lib/parser";
import { createSampleProfile } from "@/lib/sample-data";
import { extractTokens, tailorProfile } from "@/lib/tailor";

describe("Parser & Section Detection", () => {
  it("mendeteksi heading section dalam Bahasa Indonesia dan Inggris", () => {
    expect(detectSection("PENGALAMAN KERJA")).toBe("Pengalaman");
    expect(detectSection("Work Experience:")).toBe("Pengalaman");
    expect(detectSection("Technical Skills")).toBe("Skill");
    expect(detectSection("## Proyek Pribadi")).toBe("Proyek");
    expect(detectSection("- Membangun dashboard React")).toBeNull();
  });

  it("mem-parse baris CV lengkap termasuk kontak dan bullet PDF", () => {
    const lines = [
      "Budi Santoso",
      "budi@example.com | +62 812-0000-1111 | github.com/budisantoso",
      "PENGALAMAN",
      "Software Engineer — PT Maju | 2023 – Sekarang",
      "\uf0b7 Membangun API menggunakan Node.js dan PostgreSQL",
      "• Mengoptimalkan performa frontend React",
      "SKILL",
      "React, TypeScript, Node.js, PostgreSQL",
    ];
    const profile = parseLines(lines);
    expect(profile.name).toBe("Budi Santoso");
    expect(profile.contacts).toContain("budi@example.com");
    expect(profile.sections["Pengalaman"]).toHaveLength(1);
    expect(profile.sections["Pengalaman"][0].bullets).toHaveLength(2);
    expect(profile.sections["Skill"][0].bullets.map((b) => b.text)).toEqual([
      "React",
      "TypeScript",
      "Node.js",
      "PostgreSQL",
    ]);
  });
});

describe("Merger & Deduplikasi", () => {
  it("menggabungkan dua dokumen yang tumpang tindih dan memilih bullet lebih lengkap", () => {
    const p1 = parseLines([
      "Budi Santoso",
      "budi@example.com",
      "PENGALAMAN",
      "Frontend Engineer — PT Maju",
      "- Membangun dashboard React untuk tim operasional",
    ]);
    const p2 = parseLines([
      "Budi Santoso",
      "linkedin.com/in/budi",
      "EXPERIENCE",
      "Frontend Engineer — PT Maju (2023-2025)",
      "- Membangun dashboard React untuk tim operasional sehingga lebih cepat",
      "- Menulis unit test dengan Vitest",
    ]);

    expect(
      isSimilar(
        "Membangun dashboard React untuk tim operasional",
        "Membangun dashboard React untuk tim operasional sehingga lebih cepat",
        0.8
      )
    ).toBe(true);

    const merged = mergeProfiles([p1, p2]);
    expect(merged.contacts).toContain("budi@example.com");
    expect(merged.contacts).toContain("linkedin.com/in/budi");
    expect(merged.sections["Pengalaman"]).toHaveLength(1);
    expect(merged.sections["Pengalaman"][0].title).toContain("2023-2025");
    expect(merged.sections["Pengalaman"][0].bullets).toHaveLength(2);
  });
});

describe("Markdown Round-Trip", () => {
  it("mengonversi MasterProfile ke master.md dan kembali tanpa kehilangan struktur", () => {
    const sample = createSampleProfile();
    const md = profileToMarkdown(sample);
    const parsed = profileFromMarkdown(md);

    expect(parsed.name).toBe(sample.name);
    expect(parsed.contacts.length).toBe(sample.contacts.length);
    expect(parsed.sections["Pengalaman"].length).toBe(
      sample.sections["Pengalaman"].length
    );
    expect(parsed.sections["Proyek"].length).toBe(
      sample.sections["Proyek"].length
    );
  });
});

describe("Tailoring Deterministik & Zero Fabrication", () => {
  it("mempertahankan kata teknis seperti kubernetes dan postgres saat tokenisasi", () => {
    const toks = extractTokens(
      "Mencari engineer menguasai Kubernetes, PostgreSQL, Next.js, Go, dan C++"
    );
    expect(toks).toContain("kubernetes");
    expect(toks).toContain("postgresql");
    expect(toks).toContain("next.js");
    expect(toks).toContain("go");
    expect(toks).toContain("c++");
    expect(toks).not.toContain("mencari");
    expect(toks).not.toContain("menguasai");
  });

  it("mengurutkan bullet berdasarkan relevansi JD tanpa mengubah teks asli", () => {
    const sample = createSampleProfile();
    const jd =
      "Dibutuhkan Creative Web & Content Specialist dengan keahlian Figma, Illustrator, Premiere Pro, dan Instagram Reels.";
    const originalBullets = new Set(
      sample.sections["Pengalaman"][0].bullets.map((b) => b.text)
    );

    const res = tailorProfile(sample, jd, { maxBullets: 2 });
    const tailoredBullets = res.profile.sections["Pengalaman"][0].bullets;

    expect(tailoredBullets).toHaveLength(2);
    // Bullet Figma/Illustrator/Premiere Pro harus naik ke urutan pertama
    expect(tailoredBullets[0].text.toLowerCase()).toContain("figma");
    // Nol fabrikasi: semua bullet harus persis berasal dari Master Profile
    for (const b of tailoredBullets) {
      expect(originalBullets.has(b.text)).toBe(true);
    }
    expect(res.report.matched.length).toBeGreaterThan(0);
    expect(res.report.matchScore).toBeGreaterThan(0);
  });
});

describe("Bank Jawaban & Ekspor DOCX", () => {
  it("mengisi variabel template jawaban dengan benar", () => {
    const rendered = renderAnswerTemplate(
      "Saya {{name}} tertarik melamar {{role}} di {{company}} dengan skill {{top_skills}}.",
      {
        name: "Burhan",
        role: "Frontend Engineer",
        company: "PT Contoh",
        topSkills: ["React", "TypeScript"],
      }
    );
    expect(rendered).toBe(
      "Saya Burhan tertarik melamar Frontend Engineer di PT Contoh dengan skill React, TypeScript."
    );
  });

  it("menghasilkan bytes DOCX valid (ZIP signature PK) untuk kedua template", async () => {
    const sample = createSampleProfile();
    const classicBytes = await generateDocxBytes(sample, "classic");
    const modernBytes = await generateDocxBytes(sample, "modern");

    expect(classicBytes.byteLength).toBeGreaterThan(2000);
    expect(modernBytes.byteLength).toBeGreaterThan(2000);
    // DOCX adalah arsip ZIP yang diawali bytes 'P' (0x50) 'K' (0x4B)
    expect(classicBytes[0]).toBe(0x50);
    expect(classicBytes[1]).toBe(0x4b);
    expect(modernBytes[0]).toBe(0x50);
    expect(modernBytes[1]).toBe(0x4b);
  });
});
