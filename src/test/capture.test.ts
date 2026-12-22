import { describe, expect, it } from "vitest";
import { getStarterAnswerTemplates } from "@/lib/answers";
import { parseCapturedApplication } from "@/lib/job-capture";
import { createEmptyProfile, createEntry } from "@/lib/parser";

describe("Tangkap Lowongan (SS / Copas / Form Parser)", () => {
  it("mengekstrak perusahaan, posisi, lokasi, dan mencocokkan isian form dari Master Profile & Bank Jawaban", () => {
    const profile = createEmptyProfile();
    profile.name = "Burhan Abdur Rahman";
    profile.contacts = [
      "Purwakarta, Indonesia",
      "+62 895-0190-1000",
      "burhanadu@gmail.com",
      "linkedin.com/in/burhan-ar",
      "github.com/Boerhan06",
    ];
    profile.sections["Skill"] = [
      createEntry("", ["Languages: TypeScript, Python, Rust, Java"]),
    ];

    const raw = `
K-Champion!
Start your professional journey with Kalbe Consumer Health through real projects.
Position: Software Developer Intern
Willing to work from office (WFO) at Pulomas or Cikarang
Email *
LinkedIn Profile *
Mengapa kamu tertarik melamar posisi ini di perusahaan kami? *
Kapan kamu bisa mulai bergabung (notice period)?
Switch accounts
Draft saved
    `;

    const parsed = parseCapturedApplication(
      raw,
      profile,
      getStarterAnswerTemplates()
    );

    expect(parsed.company).toBe("Kalbe Consumer Health");
    expect(parsed.role).toBe("Software Developer Intern");
    expect(parsed.location).toContain("WFO");
    expect(parsed.jdText).not.toContain("Switch accounts");

    const emailQ = parsed.questions.find((q) => /email/i.test(q.question));
    expect(emailQ?.answer).toBe("burhanadu@gmail.com");

    const linkedinQ = parsed.questions.find((q) =>
      /linkedin/i.test(q.question)
    );
    expect(linkedinQ?.answer).toBe("linkedin.com/in/burhan-ar");

    const motQ = parsed.questions.find((q) => /mengapa/i.test(q.question));
    expect(motQ?.answer).toContain("Kalbe Consumer Health");
    expect(motQ?.answer).toContain("Software Developer Intern");
    expect(motQ?.answer).toContain("TypeScript");

    const availQ = parsed.questions.find((q) => /notice period/i.test(q.question));
    expect(availQ?.answer).toContain("Kalbe Consumer Health");
  });
});
