import { describe, expect, it } from "vitest";
import {
  extractExperienceFromText,
  getExperienceMatchRank,
  inferJobCategory,
  JOB_FIELD_PRESETS,
  JOB_FIELD_PRESETS_TEKNIK,
  JOB_FIELD_PRESETS_UMUM,
  JOB_PORTAL_FILTERS,
  matchesIslandFilter,
  matchesPortalFilter,
  sortJobListings,
  STARRED_CATEGORIES,
  TOP3_ID_SOURCES,
} from "@/lib/job-search";
import type { JobListing } from "@/types";

function makeJob(overrides: Partial<JobListing> = {}): JobListing {
  return {
    id: overrides.id ?? "job_1",
    title: overrides.title ?? "Software Engineer",
    company: overrides.company ?? "Acme",
    location: overrides.location ?? "Jakarta, Indonesia",
    source: overrides.source ?? "LinkedIn",
    jobType: overrides.jobType ?? "Full-time",
    postedAt: overrides.postedAt ?? "2026-12-26",
    postedTs: overrides.postedTs ?? 1700000000,
    url: overrides.url ?? "https://example.com/job/1",
    snippet: overrides.snippet ?? "",
    salary: overrides.salary ?? null,
    salaryMax: overrides.salaryMax ?? 0,
    ...overrides,
  };
}

describe("extractExperienceFromText", () => {
  it("parses year ranges in ID and EN", () => {
    expect(extractExperienceFromText("Pengalaman 1-2 tahun di React")).toEqual({
      expMinMonths: 12,
      expMaxMonths: 24,
      expLabel: "1–2 thn",
    });
    expect(extractExperienceFromText("3 – 5 years experience")).toEqual({
      expMinMonths: 36,
      expMaxMonths: 60,
      expLabel: "3–5 thn",
    });
  });

  it("parses minimum and plus years", () => {
    expect(extractExperienceFromText("Minimal 1 tahun pengalaman")).toEqual({
      expMinMonths: 12,
      expMaxMonths: null,
      expLabel: "1+ thn",
    });
    expect(extractExperienceFromText("Requires 3+ years in backend")).toEqual({
      expMinMonths: 36,
      expMaxMonths: null,
      expLabel: "3+ thn",
    });
  });

  it("parses months, fresh graduate, and internship", () => {
    expect(extractExperienceFromText("Pengalaman 6 bulan")).toEqual({
      expMinMonths: 0,
      expMaxMonths: 6,
      expLabel: "6 bln",
    });
    expect(extractExperienceFromText("Open for fresh graduate")).toEqual({
      expMinMonths: 0,
      expMaxMonths: 11,
      expLabel: "Fresh Grad",
    });
    expect(extractExperienceFromText("Lowongan Magang IT")).toEqual({
      expMinMonths: 0,
      expMaxMonths: 6,
      expLabel: "Magang",
    });
  });

  it("returns nulls when unspecified", () => {
    expect(extractExperienceFromText("Membangun aplikasi web modern")).toEqual({
      expMinMonths: null,
      expMaxMonths: null,
      expLabel: null,
    });
  });
});

describe("matchesIslandFilter", () => {
  it("matches Bandung / Purwakarta / Subang sub-region", () => {
    const bandungJob = makeJob({ location: "Bandung, West Java" });
    const purwakartaJob = makeJob({ location: "Purwakarta, Jawa Barat" });
    const subangJob = makeJob({ location: "Subang, Indonesia" });
    const medanJob = makeJob({ location: "Medan, Sumatera Utara" });

    expect(
      matchesIslandFilter(bandungJob, "jawa", "bandung_purwakarta_subang", false)
    ).toBe(true);
    expect(
      matchesIslandFilter(purwakartaJob, "jawa", "bandung_purwakarta_subang", false)
    ).toBe(true);
    expect(
      matchesIslandFilter(subangJob, "jawa", "bandung_purwakarta_subang", false)
    ).toBe(true);
    expect(
      matchesIslandFilter(medanJob, "jawa", "bandung_purwakarta_subang", false)
    ).toBe(false);
  });

  it("matches Jabodetabek and Sumatera", () => {
    const jaksel = makeJob({ location: "South Jakarta, Indonesia" });
    const tangerang = makeJob({ location: "BSD City, Tangerang" });
    const medan = makeJob({ location: "Medan, North Sumatra" });
    const batam = makeJob({ location: "Batam, Kepulauan Riau" });

    expect(matchesIslandFilter(jaksel, "jawa", "jabodetabek", false)).toBe(true);
    expect(matchesIslandFilter(tangerang, "jawa", "jabodetabek", false)).toBe(true);
    expect(matchesIslandFilter(medan, "sumatera", undefined, false)).toBe(true);
    expect(matchesIslandFilter(batam, "sumatera", "batam", false)).toBe(true);
    expect(matchesIslandFilter(jaksel, "sumatera", undefined, false)).toBe(false);
  });

  it("handles remote_id and includeRemoteId", () => {
    const remoteJob = makeJob({ location: "Remote - Indonesia" });
    const usRemote = makeJob({ location: "Remote (US only)" });
    const surabayaJob = makeJob({ location: "Surabaya, East Java" });

    expect(matchesIslandFilter(remoteJob, "remote_id")).toBe(true);
    expect(matchesIslandFilter(usRemote, "remote_id")).toBe(false);
    expect(matchesIslandFilter(surabayaJob, "remote_id")).toBe(false);
    expect(matchesIslandFilter(remoteJob, "sumatera", "medan", true)).toBe(true);
    expect(matchesIslandFilter(remoteJob, "sumatera", "medan", false)).toBe(false);
  });
});

describe("getExperienceMatchRank", () => {
  it("ranks exact match 0, unspecified 1, mismatch -1", () => {
    const intern = makeJob({ jobType: "Magang", title: "Frontend Intern" });
    const fresh = makeJob({ snippet: "Fresh graduate welcome" });
    const mid = makeJob({ snippet: "Minimal 2 tahun pengalaman" });
    const senior = makeJob({ snippet: "5+ years experience required" });
    const unknown = makeJob({ snippet: "Work with a great team" });

    expect(getExperienceMatchRank(intern, "intern_0_6")).toBe(0);
    expect(getExperienceMatchRank(fresh, "fresh_lt1")).toBe(0);
    expect(getExperienceMatchRank(mid, "exp_1_2")).toBe(0);
    expect(getExperienceMatchRank(mid, "intern_0_6")).toBe(-1);
    expect(getExperienceMatchRank(senior, "exp_5_plus")).toBe(0);
    expect(getExperienceMatchRank(senior, "fresh_lt1")).toBe(-1);
    expect(getExperienceMatchRank(unknown, "exp_1_2")).toBe(1);
    expect(getExperienceMatchRank(senior, "all")).toBe(0);
  });
});

describe("sortJobListings", () => {
  it("groups Indonesian priority portals first, newest inside each group for newest_top3", () => {
    const jobs: JobListing[] = [
      makeJob({ id: "remotive_newest", source: "Remotive", postedTs: 4000 }),
      makeJob({ id: "kalibrr_new", source: "Kalibrr", postedTs: 3000 }),
      makeJob({ id: "glints_mid", source: "Glints", postedTs: 2000 }),
      makeJob({ id: "linkedin_new", source: "LinkedIn", postedTs: 2500 }),
      makeJob({ id: "jobstreet_old", source: "JobStreet", postedTs: 1500 }),
      makeJob({ id: "dealls_old", source: "Dealls", postedTs: 1000 }),
    ];

    const sorted = sortJobListings(jobs, "newest_top3");
    expect(sorted.map((j) => j.id)).toEqual([
      "kalibrr_new",
      "linkedin_new",
      "glints_mid",
      "jobstreet_old",
      "dealls_old",
      "remotive_newest",
    ]);
  });
});

describe("inferJobCategory & general presets", () => {
  it("detects general non-IT roles cleanly", () => {
    expect(
      inferJobCategory(
        makeJob({
          title: "Staff Administrasi & HRD",
          snippet: "Mengelola rekrutmen dan dokumen kantor",
        })
      )
    ).toBe("Admin & HR");
    expect(
      inferJobCategory(
        makeJob({
          title: "Finance Accounting Staff",
          snippet: "Laporan pajak bulanan dan audit internal",
        })
      )
    ).toBe("Keuangan & Bisnis");
    expect(
      inferJobCategory(
        makeJob({
          title: "Digital Marketing Specialist",
          snippet: "SEO, social media, dan kampanye brand",
        })
      )
    ).toBe("Marketing & Sales");
    expect(
      inferJobCategory(
        makeJob({
          title: "Graphic Designer",
          snippet: "Illustrator dan desain visual produk",
        })
      )
    ).toBe("Desain & Kreatif");
    expect(
      inferJobCategory(
        makeJob({
          title: "Supply Chain Operations",
          snippet: "Logistik, procurement, dan warehouse",
        })
      )
    ).toBe("Operasional");
    expect(
      inferJobCategory(
        makeJob({
          title: "Customer Service Representative",
          snippet: "Membantu pelanggan setiap hari",
        })
      )
    ).toBe("Operasional");
    expect(
      inferJobCategory(
        makeJob({
          title: "Guru Matematika",
          snippet: "Pengajar SMA",
        })
      )
    ).toBe("Pendidikan & Umum");
  });

  it("keeps existing Teknik and Beasiswa detection intact", () => {
    expect(
      inferJobCategory(makeJob({ title: "AI Engineer", snippet: "PyTorch dan LLM" }))
    ).toBe("AI & ML");
    expect(
      inferJobCategory(makeJob({ title: "Robotics Engineer", snippet: "PLC dan ESP32" }))
    ).toBe("Mekatronika & IoT");
    expect(
      inferJobCategory(makeJob({ title: "Data Analyst", snippet: "SQL dan BigQuery" }))
    ).toBe("Data & Cloud");
    expect(
      inferJobCategory(makeJob({ title: "Backend Developer", snippet: "TypeScript Node" }))
    ).toBe("Software & IT");
    expect(
      inferJobCategory(makeJob({ title: "Beasiswa S2 LPDP", jobType: "Beasiswa" }))
    ).toBe("Beasiswa");
  });

  it("exposes JOB_FIELD_PRESETS_UMUM and preserves JOB_FIELD_PRESETS compatibility", () => {
    expect(JOB_FIELD_PRESETS).toBe(JOB_FIELD_PRESETS_TEKNIK);
    expect(JOB_FIELD_PRESETS_UMUM.map((p) => p.id)).toEqual([
      "admin_hr",
      "finance",
      "marketing",
      "design",
      "ops",
      "cs",
      "edu",
      "beasiswa_umum",
    ]);
    expect(STARRED_CATEGORIES).toHaveLength(12);
    expect(TOP3_ID_SOURCES.has("KitaLulus")).toBe(true);
    expect(TOP3_ID_SOURCES.has("Disnakerja")).toBe(true);
    expect(TOP3_ID_SOURCES.has("LokerBUMN")).toBe(true);
    expect(JOB_PORTAL_FILTERS[0].id).toBe("linkedin");
    expect(JOB_PORTAL_FILTERS.some((p) => p.id === "kitalulus")).toBe(true);
    expect(JOB_PORTAL_FILTERS.some((p) => p.id === "disnakerja")).toBe(true);
    expect(JOB_PORTAL_FILTERS.some((p) => p.id === "lokerbumn")).toBe(true);
    expect(matchesPortalFilter(makeJob({ source: "LinkedIn" }), "linkedin")).toBe(true);
    expect(matchesPortalFilter(makeJob({ source: "Kalibrr" }), "linkedin")).toBe(false);
    expect(matchesPortalFilter(makeJob({ source: "KitaLulus" }), "linkedin")).toBe(false);
    expect(matchesPortalFilter(makeJob({ source: "Dealls" }), "linkedin")).toBe(false);
  });
});
