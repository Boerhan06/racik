import { describe, expect, it } from "vitest";
import {
  applyVaultItemToProfile,
  compactDisplayUrl,
  extractGithubUsername,
} from "@/lib/vault";
import { createEmptyProfile } from "@/lib/parser";
import type { VaultItem } from "@/types";

describe("Brankas Diri & Integrasi GitHub", () => {
  it("mengekstrak username GitHub dari berbagai format input", () => {
    expect(extractGithubUsername("Boerhan06")).toBe("Boerhan06");
    expect(extractGithubUsername("@Boerhan06")).toBe("Boerhan06");
    expect(extractGithubUsername("https://github.com/Boerhan06")).toBe(
      "Boerhan06"
    );
    expect(extractGithubUsername("github.com/Boerhan06/racik")).toBe(
      "Boerhan06"
    );
    expect(extractGithubUsername("tidak valid spasi")).toBe("");
  });

  it("memasukkan item proyek + referensi link GitHub ke Master Profile tanpa fabrikasi", () => {
    const empty = createEmptyProfile();
    const item: VaultItem = {
      id: "vault_1",
      title: "VibraCheck",
      category: "github",
      period: "2026",
      tags: ["Python", "Scikit-learn", "FFT"],
      githubUrl: "https://github.com/Boerhan06/vibracheck",
      liveUrl: "https://vibracheck.vercel.app",
      content:
        "Engineered FFT vibration classifier achieving 94% accuracy on CNC bearing dataset.",
      targetSection: "Proyek",
      createdAt: "2026-12-17T00:00:00.000Z",
      updatedAt: "2026-12-17T00:00:00.000Z",
    };

    const updated = applyVaultItemToProfile(empty, item);
    expect(updated.sections["Proyek"]).toHaveLength(1);
    expect(updated.sections["Proyek"][0].title).toBe(
      "VibraCheck (Python, Scikit-learn, FFT) | 2026"
    );
    expect(updated.sections["Proyek"][0].bullets[0].text).toContain("94%");
    expect(updated.sections["Proyek"][0].bullets[1].text).toContain(
      "GitHub: github.com/Boerhan06/vibracheck"
    );
    expect(updated.contacts).toContain("github.com/Boerhan06");
    expect(compactDisplayUrl("https://www.github.com/Boerhan06/")).toBe(
      "github.com/Boerhan06"
    );
  });
});
