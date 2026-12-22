import type { CvLanguage, MasterProfile, TemplateId } from "@/types";
import { ENTRY_SECTIONS, norm } from "./parser";
import { isValidEmail, isValidPhone, parseDateRange } from "./sanitizer";

export type AtsIssueSeverity = "error" | "warning";

export interface AtsIssue {
  id: string;
  severity: AtsIssueSeverity;
  category: string;
  message: string;
}

export interface AtsAuditResult {
  passed: boolean;
  score: number;
  estimatedPages: number;
  errors: AtsIssue[];
  warnings: AtsIssue[];
}

export interface ClaimGuardResult {
  passed: boolean;
  violations: string[];
}

const SECTION_LABELS_EN: Record<string, string> = {
  Ringkasan: "Summary",
  Pendidikan: "Education",
  Proyek: "Projects",
  Pengalaman: "Experience",
  Organisasi: "Organizational Experience",
  Skill: "Skills",
  Sertifikasi: "Certifications",
  Prestasi: "Achievements",
  Bahasa: "Languages",
  Lainnya: "Additional",
};

const SECTION_LABELS_ID: Record<string, string> = {
  Ringkasan: "Ringkasan",
  Pendidikan: "Pendidikan",
  Proyek: "Proyek",
  Pengalaman: "Pengalaman",
  Organisasi: "Organisasi",
  Skill: "Keahlian",
  Sertifikasi: "Sertifikasi",
  Prestasi: "Prestasi",
  Bahasa: "Bahasa",
  Lainnya: "Lainnya",
};

export function getLocalizedSectionTitle(
  sec: string,
  lang: CvLanguage = "en"
): string {
  const map = lang === "en" ? SECTION_LABELS_EN : SECTION_LABELS_ID;
  return map[sec] ?? sec;
}

const BROKEN_SPACE_RE = /\b[A-Z]\s+[A-Z]{3,}\b|\b(?:19|20)\d\s+\d\b|\s+@/;
const MARKDOWN_LINK_RE = /\[([^\]]+)\]\((?:https?:\/\/|mailto:)[^)]+\)/gi;
const UNFILLED_PLACEHOLDER_RE = /\[[^\]]{1,40}\]/;
const NUMBER_TOKEN_RE = /[~+]?\d[\d.,]*%?\+?/g;

/**
 * Mengubah link Markdown valid `[Label](https://...)` menjadi teks tampilannya saja
 * agar tidak memicu false-positive placeholder `[ ]` maupun menggelembungkan estimasi panjang baris.
 */
export function stripMarkdownLinks(text: string): string {
  return text.replace(MARKDOWN_LINK_RE, "$1");
}

/**
 * Claim Guard: memverifikasi bahwa CV hasil tailoring/generate tidak menambah klaim,
 * teks baru, atau menginflasi angka (mis. ~2,000 menjadi 2,000+) di luar Master Profile.
 */
export function runClaimGuard(
  master: MasterProfile,
  candidate: MasterProfile
): ClaimGuardResult {
  const violations: string[] = [];

  const masterBullets = new Set<string>();
  const masterNumbers = new Set<string>();

  const collectMasterText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    masterBullets.add(trimmed);
    for (const m of trimmed.match(NUMBER_TOKEN_RE) ?? []) {
      masterNumbers.add(m);
    }
  };

  collectMasterText(master.name);
  if (master.headline) collectMasterText(master.headline);
  if (master.targetStatus) collectMasterText(master.targetStatus);
  for (const c of master.contacts) collectMasterText(c);
  for (const entries of Object.values(master.sections)) {
    for (const e of entries) {
      collectMasterText(e.title);
      for (const b of e.bullets) collectMasterText(b.text);
    }
  }

  for (const [sec, entries] of Object.entries(candidate.sections)) {
    for (const e of entries) {
      for (const b of e.bullets) {
        const txt = b.text.trim();
        if (!txt) continue;
        if (!masterBullets.has(txt)) {
          violations.push(
            `Teks baru/diubah di ${sec} tidak ada di Master Profile: "${txt.slice(0, 50)}"`
          );
        }
        for (const num of txt.match(NUMBER_TOKEN_RE) ?? []) {
          if (!masterNumbers.has(num)) {
            violations.push(
              `Angka "${num}" di ${sec} tidak identik dengan Master Profile (potensi inflasi klaim).`
            );
          }
        }
      }
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Mengekstrak daftar skill individual dari section Skill dan memverifikasi
 * apakah setiap skill memiliki bukti di Proyek, Pengalaman, Pendidikan, atau Sertifikasi.
 */
export function findUnevidencedSkills(profile: MasterProfile): string[] {
  const skillEntries = profile.sections["Skill"] ?? [];
  if (skillEntries.length === 0) return [];

  const evidenceParts: string[] = [];
  for (const sec of [
    "Ringkasan",
    "Pengalaman",
    "Proyek",
    "Pendidikan",
    "Sertifikasi",
    "Organisasi",
  ]) {
    for (const e of profile.sections[sec] ?? []) {
      if (e.title) evidenceParts.push(stripMarkdownLinks(e.title));
      for (const b of e.bullets) evidenceParts.push(stripMarkdownLinks(b.text));
    }
  }
  const evidenceText = evidenceParts.join(" ").toLowerCase();
  if (!evidenceText.trim()) return [];

  const unevidenced: string[] = [];
  for (const e of skillEntries) {
    for (const b of e.bullets) {
      const body = b.text.includes(":")
        ? b.text.split(":").slice(1).join(":")
        : b.text;
      const items = body
        .split(/\s*[,;|•·]\s*/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      for (const item of items) {
        // Ambil token inti sebelum tanda kurung (mis. "SQL (MySQL, PostgreSQL)" -> cek "sql" atau "mysql")
        const cleanTokens = item
          .toLowerCase()
          .replace(/[()]/g, " ")
          .split(/[\s/,]+/)
          .filter((t) => t.length >= 2);
        const hasProof = cleanTokens.some((t) => evidenceText.includes(t));
        if (!hasProof && !unevidenced.includes(item)) {
          unevidenced.push(item);
        }
      }
    }
  }
  return unevidenced;
}

export function runAtsAudit(
  profile: MasterProfile,
  templateId: TemplateId = "classic"
): AtsAuditResult {
  const errors: AtsIssue[] = [];
  const warnings: AtsIssue[] = [];
  let idx = 0;

  const addError = (category: string, message: string) => {
    errors.push({ id: `err_${idx++}`, severity: "error", category, message });
  };
  const addWarning = (category: string, message: string) => {
    warnings.push({
      id: `warn_${idx++}`,
      severity: "warning",
      category,
      message,
    });
  };

  // 1. Cek Identitas & Kontak Wajib
  if (!profile.name.trim()) {
    addError("Kontak", "Nama lengkap belum diisi.");
  }
  if (UNFILLED_PLACEHOLDER_RE.test(stripMarkdownLinks(profile.name))) {
    addError("Placeholder", "Nama masih berisi placeholder [ ].");
  }
  const hasEmail = profile.contacts.some((c) => isValidEmail(c));
  if (!hasEmail) {
    addError("Kontak", "Email valid belum ada di bagian kontak.");
  }
  const hasPhone = profile.contacts.some((c) => isValidPhone(c));
  if (!hasPhone) {
    addWarning("Kontak", "Nomor telepon/WhatsApp belum dicantumkan.");
  }
  for (const c of profile.contacts) {
    if (UNFILLED_PLACEHOLDER_RE.test(stripMarkdownLinks(c))) {
      addError("Placeholder", `Kontak masih berisi placeholder belum diisi: "${c}".`);
    }
  }

  // 2. Cek 1 Summary
  const summaryCount = (profile.sections["Ringkasan"] ?? []).reduce(
    (acc, e) => acc + e.bullets.filter((b) => b.text.trim()).length,
    0
  );
  if (summaryCount > 1) {
    addError(
      "Ringkasan",
      `Terdapat ${summaryCount} paragraf ringkasan. ATS & HRD mensyaratkan maksimal 1 ringkasan.`
    );
  }

  // 3. Cek seluruh section: placeholder [ ], spasi rusak, tanggal terbalik, entri kosong, metric linter
  const seenBullets = new Set<string>();
  const seenDates = new Map<string, string>();
  let totalLinesEstimate = 4;
  let bulletsWithoutMetrics = 0;

  const charsPerLine =
    templateId === "academic" ? 104 : templateId === "compact" ? 98 : 92;
  const linesPerPage =
    templateId === "academic" ? 72 : templateId === "compact" ? 64 : 52;

  for (const [sec, entries] of Object.entries(profile.sections)) {
    if (!entries || entries.length === 0) continue;
    totalLinesEstimate += 2;

    for (const entry of entries) {
      const title = entry.title.trim();
      const nonEmptyBullets = entry.bullets.filter((b) => b.text.trim());

      if (title) {
        const visibleTitle = stripMarkdownLinks(title);
        totalLinesEstimate += 1.4;
        if (UNFILLED_PLACEHOLDER_RE.test(visibleTitle)) {
          addError(
            "Placeholder",
            `Placeholder [ ] belum diisi di ${sec}: "${visibleTitle.slice(0, 45)}".`
          );
        }
        if (BROKEN_SPACE_RE.test(visibleTitle)) {
          addError(
            "Teks Rusak",
            `Pola spasi rusak terdeteksi di ${sec}: "${visibleTitle.slice(0, 45)}".`
          );
        }

        const dr = parseDateRange(title);
        if (dr?.isReversed) {
          addError(
            "Tanggal",
            `Tanggal terbalik di "${title.slice(0, 45)}" (${dr.raw}) — perlu konfirmasi.`
          );
        }
        if (dr && ENTRY_SECTIONS.has(sec)) {
          const prev = seenDates.get(dr.raw.toLowerCase());
          if (prev && nonEmptyBullets.length === 0) {
            addError(
              "Entri Kosong",
              `"${title.slice(0, 40)}" punya tanggal sama dengan "${prev.slice(0, 30)}" dan belum ada poin.`
            );
          } else {
            seenDates.set(dr.raw.toLowerCase(), title);
          }
        }
      }

      if (
        (sec === "Pengalaman" || sec === "Proyek") &&
        title &&
        nonEmptyBullets.length === 0
      ) {
        addError(
          "Entri Kosong",
          `Entri "${title.slice(0, 45)}" di ${sec} belum memiliki poin.`
        );
      }

      if (ENTRY_SECTIONS.has(sec) && nonEmptyBullets.length > 4) {
        addWarning(
          "Kepadatan",
          `"${title.slice(0, 35) || sec}" memiliki ${nonEmptyBullets.length} poin (disarankan 2–4 poin).`
        );
      }

      for (const b of nonEmptyBullets) {
        const txt = b.text.trim();
        const visibleTxt = stripMarkdownLinks(txt);
        totalLinesEstimate += Math.max(
          1,
          Math.ceil(visibleTxt.length / charsPerLine)
        );

        if (UNFILLED_PLACEHOLDER_RE.test(visibleTxt)) {
          addError(
            "Placeholder",
            `Placeholder [ ] wajib diisi atau dihapus di ${sec}: "${visibleTxt.slice(0, 45)}...".`
          );
        }

        if (BROKEN_SPACE_RE.test(visibleTxt)) {
          addError(
            "Teks Rusak",
            `Pola spasi/OCR rusak di ${sec}: "${visibleTxt.slice(0, 45)}...".`
          );
        }

        const key = norm(visibleTxt);
        if (key.length >= 16) {
          if (seenBullets.has(key)) {
            addWarning(
              "Duplikasi",
              `Poin duplikat ditemukan di ${sec}: "${visibleTxt.slice(0, 40)}...".`
            );
          } else {
            seenBullets.add(key);
          }
        }

        if (sec !== "Ringkasan" && visibleTxt.length > 210) {
          addWarning(
            "Panjang Poin",
            `Poin di ${sec} terlalu panjang (>2 baris): "${visibleTxt.slice(0, 40)}...".`
          );
        }

        // Metric Linter untuk Pengalaman & Proyek
        if (
          (sec === "Pengalaman" || sec === "Proyek") &&
          !/\d/.test(visibleTxt)
        ) {
          bulletsWithoutMetrics += 1;
        }
      }
    }
  }

  if (bulletsWithoutMetrics > 0) {
    addWarning(
      "Metrik",
      `${bulletsWithoutMetrics} poin Pengalaman/Proyek belum memiliki angka/skala (akurasi, jumlah data, user, atau durasi).`
    );
  }

  // 4. Skill Evidence Check
  const unevidenced = findUnevidencedSkills(profile);
  if (unevidenced.length > 0) {
    addWarning(
      "Bukti Skill",
      `Skill belum terlihat buktinya di proyek/pengalaman CV ini: ${unevidenced.slice(0, 6).join(", ")}.`
    );
  }

  // 5. Estimasi halaman disesuaikan kepadatan margin & font per template
  const estimatedPages = Math.max(1, Math.ceil(totalLinesEstimate / linesPerPage));
  if (estimatedPages > 1) {
    addWarning(
      "Halaman",
      `Estimasi CV sekitar ${estimatedPages} halaman. Untuk mahasiswa/early-career disarankan 1 halaman.`
    );
  }

  const penalty = errors.length * 18 + warnings.length * 6;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  return {
    passed: errors.length === 0,
    score,
    estimatedPages,
    errors,
    warnings,
  };
}
