import type { AnswerTemplate, MasterProfile } from "@/types";
import { isTauriRuntime } from "@/db/repository";
import { renderAnswerTemplate } from "./answers";
import { readDocumentLines } from "./doc-reader";
import { isValidEmail, isValidPhone } from "./sanitizer";
import { createId } from "./utils";

export interface DetectedFormQuestion {
  id: string;
  question: string;
  kind: "fact" | "essay";
  sourceLabel: string;
  answer: string;
}

export interface CapturedApplication {
  company: string;
  role: string;
  location: string;
  jdText: string;
  questions: DetectedFormQuestion[];
}

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|bmp)$/i;

const FORM_BOILERPLATE_RE =
  /^(?:switch accounts?|draft saved|the name, email address and photo associated|when you upload files and submit|\*\s*indicates required question|menunjukkan pertanyaan yang wajib diisi|wajib diisi|your answer|jawaban anda|submit|kirim|clear form|kosongkan formulir|next|berikutnya|back|kembali|page \d+ of \d+)$/i;

const ROLE_LINE_RE =
  /\b(intern(?:ship)?|magang|engineer|developer|programmer|analyst|scientist|designer|architect|manager|specialist|coordinator|consultant|staff|officer|lead|administrator|technician|researcher)\b/i;

const QUESTION_PREFIX_RE =
  /^(?:why|what|how|when|where|tell\s+(?:us|me)|describe|explain|share|list|mention|mengapa|kenapa|apa|bagaimana|kapan|ceritakan|jelaskan|sebutkan|berapa|apakah|ketersediaan|notice\s*period|expected\s*salary|ekspektasi\s*gaji|gaji\s*yang\s*diharapkan)\b/i;

const FACT_FIELD_PATTERNS: Array<{
  re: RegExp;
  label: string;
  extract: (profile: MasterProfile) => string;
}> = [
  {
    re: /\b(email|e-mail|surel)\b/i,
    label: "Master Profile · Email",
    extract: (p) => p.contacts.find((c) => isValidEmail(c)) ?? "",
  },
  {
    re: /\b(phone|whatsapp|wa|no\.?\s*hp|nomor\s*(?:telepon|hp|wa)|handphone)\b/i,
    label: "Master Profile · Telepon",
    extract: (p) => p.contacts.find((c) => isValidPhone(c)) ?? "",
  },
  {
    re: /\b(linkedin)\b/i,
    label: "Master Profile · LinkedIn",
    extract: (p) =>
      p.contacts.find((c) => c.toLowerCase().includes("linkedin.com")) ?? "",
  },
  {
    re: /\b(github|git\s*repo|portofolio|portfolio)\b/i,
    label: "Master Profile · GitHub",
    extract: (p) =>
      p.contacts.find((c) => c.toLowerCase().includes("github.com")) ?? "",
  },
  {
    re: /\b(full\s*name|nama\s*lengkap|your\s*name)\b/i,
    label: "Master Profile · Nama",
    extract: (p) => p.name.trim(),
  },
  {
    re: /\b(domisili|domicile|current\s*location|alamat|city|kota\s*asal)\b/i,
    label: "Master Profile · Domisili",
    extract: (p) =>
      p.contacts.find(
        (c) =>
          !isValidEmail(c) &&
          !isValidPhone(c) &&
          !/https?:\/\/|linkedin\.com|github\.com/i.test(c)
      ) ?? "",
  },
  {
    re: /\b(gpa|ipk|universitas|university|jurusan|major|pendidikan|education)\b/i,
    label: "Master Profile · Pendidikan",
    extract: (p) => {
      const edu = p.sections["Pendidikan"]?.[0];
      if (!edu) return "";
      return [edu.title, edu.bullets[0]?.text].filter(Boolean).join(" — ");
    },
  },
];

export async function ocrImageFile(file: File): Promise<string> {
  if (!isTauriRuntime()) {
    throw new Error(
      "OCR screenshot offline menggunakan Windows Native OCR aktif di aplikasi desktop Tauri (.exe). Di mode browser, silakan copas teks atau unggah PDF."
    );
  }
  const buf = new Uint8Array(await file.arrayBuffer());
  const ext = file.name.split(".").pop() || "png";
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<string>("ocr_image_bytes", {
    bytes: Array.from(buf),
    ext,
  });
}

export async function extractCaptureFile(file: File): Promise<string> {
  if (file.type.startsWith("image/") || IMAGE_EXT_RE.test(file.name)) {
    return ocrImageFile(file);
  }
  const lines = await readDocumentLines({
    name: file.name,
    data: await file.arrayBuffer(),
  });
  return lines.join("\n");
}

function extractTopSkills(profile: MasterProfile): string[] {
  const out: string[] = [];
  for (const entry of profile.sections["Skill"] ?? []) {
    for (const b of entry.bullets) {
      const body = b.text.includes(":")
        ? b.text.split(":").slice(1).join(":")
        : b.text;
      for (const item of body.split(/\s*[,;|•·]\s*/)) {
        const clean = item.trim();
        if (clean.length >= 2 && !out.includes(clean)) {
          out.push(clean);
        }
        if (out.length >= 6) return out;
      }
    }
  }
  return out;
}

function tokenizeSimple(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3)
  );
}

function matchBestTemplate(
  question: string,
  templates: AnswerTemplate[]
): AnswerTemplate | null {
  if (templates.length === 0) return null;
  const qLower = question.toLowerCase();
  const qTokens = tokenizeSimple(question);

  let best: AnswerTemplate | null = null;
  let bestScore = 0;

  for (const tpl of templates) {
    let score = 0;
    const tplTokens = tokenizeSimple(
      `${tpl.question} ${tpl.category} ${tpl.tags.join(" ")}`
    );
    for (const t of qTokens) {
      if (tplTokens.has(t)) score += 2;
    }
    // Bonus sinonim umum pertanyaan lamaran ID/EN
    if (
      /\b(why|mengapa|kenapa|tertarik|motivasi|interest)\b/.test(qLower) &&
      tpl.category.toLowerCase().includes("motivasi")
    ) {
      score += 5;
    }
    if (
      /\b(about\s*yourself|diri\s*kamu|perkenalan|introduce|background)\b/.test(
        qLower
      ) &&
      (tpl.category.toLowerCase().includes("pengalaman") ||
        tpl.tags.some((t) => t.toLowerCase().includes("perkenalan")))
    ) {
      score += 5;
    }
    if (
      /\b(project|proyek|challenging|menantang|achievement)\b/.test(qLower) &&
      (tpl.category.toLowerCase().includes("teknis") ||
        tpl.tags.some((t) => t.toLowerCase().includes("proyek")))
    ) {
      score += 5;
    }
    if (
      /\b(notice|kapan|available|availability|ketersediaan|mulai|start\s*date|salary|gaji)\b/.test(
        qLower
      ) &&
      tpl.category.toLowerCase().includes("ketersediaan")
    ) {
      score += 5;
    }

    if (score > bestScore) {
      bestScore = score;
      best = tpl;
    }
  }

  return bestScore >= 2 ? best : null;
}

export function parseCapturedApplication(
  rawText: string,
  profile: MasterProfile,
  answerTemplates: AnswerTemplate[]
): CapturedApplication {
  const rawLines = rawText
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/^[•·▪▸\-–—*]+\s*/, "").trim())
    .filter((l) => l.length > 0 && !FORM_BOILERPLATE_RE.test(l));

  let company = "";
  let role = "";
  let location = "";

  // 1. Deteksi Perusahaan
  for (const line of rawLines) {
    const labeled = /^(?:company|perusahaan|organization|instansi)\s*[:\-–]\s*(.+)$/i.exec(
      line
    );
    if (labeled) {
      company = labeled[1].trim().slice(0, 80);
      break;
    }
    const ptMatch = /\b((?:PT|CV)\.?\s+[A-Z][A-Za-z0-9&\s.,-]{2,45})/.exec(line);
    if (ptMatch) {
      company = ptMatch[1].replace(/[.,]+$/, "").trim();
      break;
    }
    const withAt =
      /\b(?:with|at|di)\s+([A-Z][A-Za-z0-9&]+(?:\s+[A-Z][A-Za-z0-9&]+){0,3})/.exec(
        line
      );
    if (withAt && !/^(Indonesia|Jakarta|Bandung|Pulomas|Cikarang|Office|Head Office)$/i.test(withAt[1])) {
      company = withAt[1].trim();
      break;
    }
  }

  // 2. Deteksi Posisi / Role
  for (const line of rawLines) {
    const labeled = /^(?:position|posisi|role|lowongan|job\s*title)\s*[:\-–]\s*(.+)$/i.exec(
      line
    );
    if (labeled) {
      role = labeled[1].trim().slice(0, 80);
      break;
    }
  }
  if (!role) {
    const roleCandidate = rawLines.find(
      (l) =>
        l.length <= 75 &&
        ROLE_LINE_RE.test(l) &&
        !l.endsWith("?") &&
        !/^(?:active|available|willing|strong|discover)/i.test(l)
    );
    if (roleCandidate) role = roleCandidate;
  }

  // 3. Deteksi Lokasi / Mode Kerja
  const locLine = rawLines.find((l) =>
    /\b(wfo|wfh|hybrid|remote|jakarta|bandung|cikarang|pulomas|pulogadung|surabaya|yogyakarta|tangerang|bsd|bekasi|indonesia)\b/i.test(
      l
    )
  );
  if (locLine) {
    location = locLine.slice(0, 90);
  }

  // 4. Deteksi Pertanyaan / Isian Form
  const topSkills = extractTopSkills(profile);
  const questions: DetectedFormQuestion[] = [];
  const seenQ = new Set<string>();

  for (const line of rawLines) {
    const cleaned = line.replace(/\s*\*+\s*$/, "").trim();
    if (cleaned.length < 4 || cleaned.length > 220) continue;
    const key = cleaned.toLowerCase();
    if (seenQ.has(key)) continue;

    // Cek apakah field fakta langsung (Email, WA, LinkedIn, GitHub, Nama, Domisili, Pendidikan)
    const factRule =
      cleaned.length <= 85
        ? FACT_FIELD_PATTERNS.find((f) => f.re.test(cleaned))
        : undefined;

    const looksLikeQuestion =
      cleaned.endsWith("?") || QUESTION_PREFIX_RE.test(cleaned);

    if (factRule && (looksLikeQuestion || cleaned.length <= 55)) {
      const val = factRule.extract(profile);
      if (val) {
        seenQ.add(key);
        questions.push({
          id: createId("fq"),
          question: cleaned,
          kind: "fact",
          sourceLabel: factRule.label,
          answer: val,
        });
        continue;
      }
    }

    if (looksLikeQuestion) {
      seenQ.add(key);
      const matched = matchBestTemplate(cleaned, answerTemplates);
      questions.push({
        id: createId("fq"),
        question: cleaned,
        kind: "essay",
        sourceLabel: matched
          ? `Bank Jawaban · ${matched.category}`
          : "Belum ada template cocok (isi manual)",
        answer: matched
          ? renderAnswerTemplate(matched.body, {
              company,
              role,
              topSkills,
              name: profile.name,
            })
          : "",
      });
    }
  }

  return {
    company,
    role,
    location,
    jdText: rawLines.join("\n"),
    questions,
  };
}
