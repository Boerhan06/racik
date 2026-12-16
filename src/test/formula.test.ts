import { describe, expect, it } from "vitest";
import { analyzeBulletFormula } from "@/lib/bullet-formula";

describe("Rumus 5 Warna CV (Harvard / Jonathan Javier)", () => {
  it("mendeteksi 5/5 elemen pada contoh bullet berbahasa Inggris", () => {
    const res = analyzeBulletFormula(
      "Analyzed financial statements, business summary reports, and dashboard recaps in Excel to attain data for district managers, increasing store efficiency of all employees by 16%."
    );
    expect(res.flags.verb).toBe(true);
    expect(res.flags.tools).toBe(true);
    expect(res.flags.task).toBe(true);
    expect(res.flags.impact).toBe(true);
    expect(res.flags.metric).toBe(true);
    expect(res.score).toBe(5);
    expect(res.missing).toHaveLength(0);
    // Rekonstruksi teks harus 100% identik (zero fabrication)
    expect(res.segments.map((s) => s.text).join("")).toBe(
      "Analyzed financial statements, business summary reports, and dashboard recaps in Excel to attain data for district managers, increasing store efficiency of all employees by 16%."
    );
  });

  it("mendeteksi 5/5 elemen pada bullet berbahasa Indonesia", () => {
    const res = analyzeBulletFormula(
      "Membangun ulang dashboard analitik menggunakan React, TypeScript, dan Tailwind CSS sehingga waktu muat halaman turun 42%."
    );
    expect(res.flags.verb).toBe(true);
    expect(res.flags.tools).toBe(true);
    expect(res.flags.task).toBe(true);
    expect(res.flags.impact).toBe(true);
    expect(res.flags.metric).toBe(true);
    expect(res.score).toBe(5);
  });

  it("memberi flag kekurangan saat bullet pasif tanpa angka dan tools", () => {
    const res = analyzeBulletFormula(
      "Bertanggung jawab atas laporan keuangan harian di kantor."
    );
    expect(res.flags.verb).toBe(false);
    expect(res.flags.tools).toBe(false);
    expect(res.flags.impact).toBe(false);
    expect(res.flags.metric).toBe(false);
    expect(res.missing).toContain("verb");
    expect(res.missing).toContain("metric");
  });
});
