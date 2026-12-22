import { describe, expect, it } from "vitest";
import {
  findUnevidencedSkills,
  getLocalizedSectionTitle,
  runAtsAudit,
  runClaimGuard,
} from "@/lib/ats-audit";
import { mergeProfiles } from "@/lib/merger";
import { createEmptyProfile, createEntry, parseLines } from "@/lib/parser";
import { normalizeExtractedText, parseDateRange } from "@/lib/sanitizer";

describe("Normalisasi OCR & Kamus Typo Teknis", () => {
  it("memperbaiki spasi rusak small-caps, tahun, email, dan typo teknis", () => {
    expect(normalizeExtractedText("E DUCATION")).toBe("EDUCATION");
    expect(normalizeExtractedText("202 5")).toBe("2025");
    expect(normalizeExtractedText("burhanadu @gmail.com")).toBe(
      "burhanadu@gmail.com"
    );
    expect(normalizeExtractedText("Jawa, Php, PostrageSQL, Mysql")).toBe(
      "Java, PHP, PostgreSQL, MySQL"
    );
    // Alamat "Jawa Barat" TIDAK boleh diubah menjadi "Java Barat"
    expect(normalizeExtractedText("Purwakarta, Jawa Barat")).toBe(
      "Purwakarta, Jawa Barat"
    );
  });

  it("mendeteksi tanggal terbalik (end < start) pada validator tanggal", () => {
    const reversed = parseDateRange("Calculus TA | Sept 2025 – Jan 2025");
    expect(reversed?.isReversed).toBe(true);

    const valid = parseDateRange("Calculus TA | Sep 2025 – Jan 2026");
    expect(valid?.isReversed).toBe(false);

    const present = parseDateRange("UPI | Aug 2024 – Present");
    expect(present?.isReversed).toBe(false);
    expect(present?.endYm).toBeNull();
  });
});

describe("Deduplikasi 1 Summary & 1 Blok Skill Unik", () => {
  it("menggabungkan 3 dokumen tanpa menumpuk 3 ringkasan atau skill duplikat", () => {
    const p1 = parseLines([
      "Burhan Abdur Rahman",
      "burhanadu @gmail.com | - ar",
      "SUMMARY",
      "Video editing specialist with experience in Premiere Pro.",
      "SKILLS",
      "Programming: Jawa, Php, PostrageSQL",
    ]);
    const p2 = parseLines([
      "Burhan Abdur Rahman",
      "burhanadu@gmail.com",
      "RINGKASAN",
      "Mechatronics and Artificial Intelligence undergraduate with hands-on experience in Java, PHP/Laravel, and React.",
      "SKILL",
      "Java, PHP, React, Docker, PostgreSQL",
    ]);

    const merged = mergeProfiles([p1, p2]);
    // Hanya 1 ringkasan aktif
    expect(merged.sections["Ringkasan"][0].bullets).toHaveLength(1);
    // Fragmen rusak "- ar" terbuang & email valid tidak dobel
    expect(merged.contacts).toEqual(["burhanadu@gmail.com"]);
    // Skill terdeduplikasi lintas kategori & flat (Java, PHP, PostgreSQL tidak muncul 2x)
    const allSkillText = merged.sections["Skill"][0].bullets
      .map((b) => b.text)
      .join(" | ");
    expect(allSkillText).toContain("Java");
    expect(allSkillText).toContain("PostgreSQL");
    expect(allSkillText.match(/\bJava\b/g)?.length).toBe(1);
    expect(allSkillText.match(/\bPostgreSQL\b/g)?.length).toBe(1);
  });
});

describe("ATS Self-Test Gate & Bahasa Tunggal", () => {
  it("memblokir export jika ada tanggal terbalik, entri kosong, dan >1 ringkasan", () => {
    const broken = createEmptyProfile();
    broken.name = "Burhan Abdur Rahman";
    broken.contacts = ["burhanadu@gmail.com"];
    broken.sections["Ringkasan"] = [
      createEntry("", ["Summary 1.", "Summary 2."]),
    ];
    broken.sections["Pengalaman"] = [
      createEntry("Calculus TA | Sept 2025 – Jan 2025", ["Assisted lecturers."]),
      createEntry("Freelance UI/UX Designer | Feb 2026 – May 2026", []),
    ];

    const audit = runAtsAudit(broken);
    expect(audit.passed).toBe(false);
    expect(audit.errors.some((e) => e.category === "Ringkasan")).toBe(true);
    expect(audit.errors.some((e) => e.category === "Tanggal")).toBe(true);
    expect(audit.errors.some((e) => e.category === "Entri Kosong")).toBe(true);
  });

  it("memetakan heading konsisten satu bahasa (EN / ID)", () => {
    expect(getLocalizedSectionTitle("Pengalaman", "en")).toBe("Experience");
    expect(getLocalizedSectionTitle("Organisasi", "en")).toBe(
      "Organizational Experience"
    );
    expect(getLocalizedSectionTitle("Pengalaman", "id")).toBe("Pengalaman");
  });

  it("Claim Guard memblokir inflasi angka (~2,000 -> 2,000+) & Metric Linter + Placeholder Gate aktif", () => {
    const master = createEmptyProfile();
    master.name = "Burhan Abdur Rahman";
    master.contacts = ["burhanadu@gmail.com", "+62 895-0190-1000"];
    master.sections["Organisasi"] = [
      createEntry("LDK Purwakarta", ["Served ~2,000 beneficiaries."]),
    ];
    master.sections["Proyek"] = [
      createEntry("VibraCheck | Python", ["Built web app without numbers."]),
    ];
    master.sections["Skill"] = [createEntry("", ["Python, Rust, Kotlin"])];

    const inflated = structuredClone(master);
    inflated.sections["Organisasi"][0].bullets[0].text =
      "Served 2,000+ beneficiaries.";

    const guard = runClaimGuard(master, inflated);
    expect(guard.passed).toBe(false);
    expect(guard.violations.some((v) => v.includes("2,000+"))).toBe(true);

    const unevidenced = findUnevidencedSkills(master);
    expect(unevidenced).toContain("Rust");
    expect(unevidenced).toContain("Kotlin");
    expect(unevidenced).not.toContain("Python");

    // Placeholder [N] wajib memblokir export
    const withPlaceholder = structuredClone(master);
    withPlaceholder.sections["Proyek"][0].bullets[0].text =
      "Tested on [N] samples.";
    const audit = runAtsAudit(withPlaceholder);
    expect(audit.passed).toBe(false);
    expect(audit.errors.some((e) => e.category === "Placeholder")).toBe(true);
    expect(audit.warnings.some((w) => w.category === "Bukti Skill")).toBe(true);
  });

  it("mengabaikan hyperlink Markdown valid [label](https://...) pada cek Placeholder & estimasi halaman per template", () => {
    const profile = createEmptyProfile();
    profile.name = "Burhan Abdur Rahman";
    profile.contacts = ["burhanadu@gmail.com", "+62 895-0190-1000"];
    profile.sections["Sertifikasi"] = [
      createEntry("", [
        "[Programming Hub — Java Advanced Certification](https://drive.google.com/file/d/1ow1ICxo0C49aX4bfQZiWuRq68DtEXGav/view?usp=drive_link)",
        "[Programming Hub — Linux Certification](https://drive.google.com/file/d/1zi1Cao0m6H7UV7v72mZGQfVhs9sDMmEb/view?usp=sharing)",
      ]),
    ];
    profile.sections["Proyek"] = [
      createEntry("Racik | github.com/Boerhan06/racik", [
        "Built offline ATS CV app with 15 unit tests and 5-tool local MCP server.",
      ]),
    ];

    const audit = runAtsAudit(profile, "academic");
    expect(audit.passed).toBe(true);
    expect(audit.errors).toHaveLength(0);
    expect(audit.estimatedPages).toBe(1);

    // Template academic harus muat lebih banyak baris per halaman daripada classic
    const dense = structuredClone(profile);
    dense.sections["Proyek"] = Array.from({ length: 12 }, (_, i) =>
      createEntry(`Project ${i + 1}`, [
        `Built module ${i + 1} processing 1,000 requests per second.`,
        `Reduced latency by 25% across ${i + 2} services.`,
      ])
    );
    const classicAudit = runAtsAudit(dense, "classic");
    const academicAudit = runAtsAudit(dense, "academic");
    expect(classicAudit.estimatedPages).toBeGreaterThanOrEqual(
      academicAudit.estimatedPages
    );
  });
});
