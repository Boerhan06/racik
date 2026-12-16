import type { BulletItem, MasterProfile, ProfileEntry } from "@/types";
import { normalizeContactItem, normalizeExtractedText } from "./sanitizer";
import { createId, nowIso } from "./utils";

export const SECTION_KEYS: Record<string, string[]> = {
  Ringkasan: [
    "ringkasan",
    "ringkasan profil",
    "profil",
    "profil singkat",
    "tentang saya",
    "tentang",
    "summary",
    "professional summary",
    "profile",
    "about me",
    "objective",
    "objektif",
    "career objective",
  ],
  Pengalaman: [
    "pengalaman",
    "pengalaman kerja",
    "pengalaman profesional",
    "riwayat pekerjaan",
    "riwayat kerja",
    "experience",
    "work experience",
    "professional experience",
    "employment history",
    "work history",
    "magang",
    "internship",
  ],
  Proyek: [
    "proyek",
    "project",
    "projects",
    "proyek pribadi",
    "personal projects",
    "portofolio",
    "portfolio",
    "academic projects",
    "proyek akademik",
  ],
  Pendidikan: [
    "pendidikan",
    "riwayat pendidikan",
    "education",
    "educational background",
    "latar belakang pendidikan",
  ],
  Skill: [
    "skill",
    "skills",
    "keahlian",
    "keterampilan",
    "kemampuan",
    "kompetensi",
    "technical skills",
    "hard skills",
    "soft skills",
    "tools",
    "teknologi",
    "tech stack",
  ],
  Sertifikasi: [
    "sertifikasi",
    "sertifikat",
    "certification",
    "certifications",
    "licenses",
    "pelatihan",
    "training",
    "kursus",
    "courses",
    "pelatihan dan sertifikasi",
  ],
  Organisasi: [
    "organisasi",
    "pengalaman organisasi",
    "organisasi dan kepanitiaan",
    "kepanitiaan",
    "volunteer",
    "volunteering",
    "kegiatan",
    "leadership",
    "extracurricular",
  ],
  Prestasi: [
    "prestasi",
    "penghargaan",
    "achievements",
    "awards",
    "honors",
    "prestasi dan penghargaan",
  ],
  Bahasa: ["bahasa", "languages", "kemampuan bahasa"],
  Kontak: ["kontak", "contact", "informasi kontak", "contact information"],
};

export const SECTION_ORDER = [
  "Ringkasan",
  "Pengalaman",
  "Proyek",
  "Pendidikan",
  "Skill",
  "Sertifikasi",
  "Organisasi",
  "Prestasi",
  "Bahasa",
  "Lainnya",
] as const;

export const ENTRY_SECTIONS = new Set([
  "Pengalaman",
  "Proyek",
  "Pendidikan",
  "Organisasi",
]);

export const LIST_SECTIONS = new Set([
  "Sertifikasi",
  "Prestasi",
  "Bahasa",
  "Lainnya",
]);

const KEYS_FLAT: Array<[string, string]> = Object.entries(SECTION_KEYS)
  .flatMap(([sec, keys]) => keys.map((k): [string, string] => [k, sec]))
  .sort((a, b) => b[0].length - a[0].length);

// Mencakup karakter private-use (\uf0b7 dll) dan \x7f yang sering muncul dari bullet PDF
export const BULLET_RE =
  /^\s*(?:[•▪●◦·■□○➢✓►\uf000-\uf8ff\x7f]\s*|[-*–—]\s+|\d{1,2}[.)]\s+)/;

const DATE_RE = /\b(?:19|20)\d{2}\b|sekarang|present|saat ini|current/i;
const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE_RE = /(?:\+?62|0)\s?8[\d\s-]{8,13}\d/g;
const URL_RE =
  /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|behance\.net)\/[^\s|,;]+/gi;

export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function stripBullet(line: string): string {
  return line.replace(BULLET_RE, "").trim();
}

function isTitleCase(text: string): boolean {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  return words.every((w) => {
    const first = w[0];
    return !/[a-zA-Z]/.test(first) || first === first.toUpperCase();
  });
}

export function detectSection(line: string): string | null {
  const clean = line.replace(/^[#*_\s]+|[*_:\s]+$/g, "");
  const c = norm(clean);
  const words = c.split(/\s+/).filter(Boolean);
  if (!c || words.length > 5 || BULLET_RE.test(line)) {
    return null;
  }
  for (const [key, sec] of KEYS_FLAT) {
    if (c === key) return sec;
  }
  const isUpper = clean === clean.toUpperCase() && /[A-Z]/.test(clean);
  if (
    words.length <= 4 &&
    (isUpper || isTitleCase(clean) || line.trimEnd().endsWith(":"))
  ) {
    for (const [key, sec] of KEYS_FLAT) {
      if (` ${c} `.includes(` ${key} `)) return sec;
    }
  }
  return null;
}

export function splitSkillItems(text: string): string[] {
  if (text.includes(":")) {
    return [text.trim()];
  }
  return text
    .split(/\s*[,;|•·]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function createEmptyProfile(): MasterProfile {
  return {
    id: "master_default",
    name: "",
    contacts: [],
    sections: {},
    updatedAt: nowIso(),
  };
}

export function createEntry(title = "", bullets: string[] = []): ProfileEntry {
  return {
    id: createId("ent"),
    title,
    bullets: bullets.map(
      (text): BulletItem => ({
        id: createId("bul"),
        text,
      })
    ),
  };
}

function addUniqueText(list: string[], item: string): void {
  const cleaned = normalizeContactItem(item);
  if (!cleaned) return;
  const n = norm(cleaned);
  if (!n) return;
  if (!list.some((x) => norm(x) === n)) {
    list.push(cleaned);
  }
}

function addUniqueSkillBullet(list: BulletItem[], item: string): void {
  const lower = item.toLowerCase();
  if (!list.some((b) => b.text.toLowerCase() === lower)) {
    list.push({ id: createId("bul"), text: item });
  }
}

function addUniqueBullet(list: BulletItem[], item: string): void {
  const n = norm(item);
  if (!n) return;
  const idx = list.findIndex((b) => norm(b.text) === n);
  if (idx >= 0) {
    if (item.length > list[idx].text.length) {
      list[idx] = { ...list[idx], text: item };
    }
    return;
  }
  list.push({ id: createId("bul"), text: item });
}

function collectHeader(p: MasterProfile, line: string): void {
  let rest = line;
  for (const rx of [EMAIL_RE, PHONE_RE, URL_RE]) {
    const matches = rest.match(rx);
    if (matches) {
      for (const m of matches) {
        addUniqueText(p.contacts, m.trim());
      }
      rest = rest.replace(rx, " ");
    }
  }
  rest = rest
    .replace(/\s*[|•·;]\s*/g, " | ")
    .replace(/^[ |,\-–—]+|[ |,\-–—]+$/g, "")
    .replace(/(?:\s*\|\s*)+/g, " | ")
    .replace(/^[ |]+|[ |]+$/g, "");

  if (!rest) return;

  const words = rest.split(/\s+/).filter(Boolean);
  if (!p.name && rest.length <= 45 && words.length <= 5 && !/\d/.test(rest)) {
    p.name = rest;
  } else if (rest.length <= 85) {
    addUniqueText(p.contacts, rest);
  } else {
    if (!p.sections["Ringkasan"] || p.sections["Ringkasan"].length === 0) {
      p.sections["Ringkasan"] = [createEntry()];
    }
    addUniqueBullet(p.sections["Ringkasan"][0].bullets, rest);
  }
}

export function parseLines(lines: string[]): MasterProfile {
  const p = createEmptyProfile();
  let sec: string | null = null;
  let cur: ProfileEntry | null = null;

  for (const rawLine of lines) {
    const line = normalizeExtractedText(rawLine);
    if (!line) continue;

    const detected = detectSection(line);
    if (detected) {
      sec = detected;
      cur = null;
      if (detected !== "Kontak" && !p.sections[detected]) {
        p.sections[detected] = [];
      }
      continue;
    }

    if (sec === null || sec === "Kontak") {
      collectHeader(p, stripBullet(line));
      continue;
    }

    const isBullet = BULLET_RE.test(line);
    const text = stripBullet(line);
    if (!text) continue;

    const entries = (p.sections[sec] ??= []);

    if (sec === "Ringkasan") {
      if (entries.length === 0) entries.push(createEntry());
      entries[0].bullets.push({ id: createId("bul"), text });
    } else if (sec === "Skill") {
      if (entries.length === 0) entries.push(createEntry());
      for (const item of splitSkillItems(text)) {
        addUniqueSkillBullet(entries[0].bullets, item);
      }
    } else if (LIST_SECTIONS.has(sec)) {
      if (entries.length === 0) entries.push(createEntry());
      addUniqueBullet(entries[0].bullets, text);
    } else {
      // ENTRY_SECTIONS: Pengalaman, Proyek, Pendidikan, Organisasi
      if (isBullet) {
        if (!cur) {
          cur = createEntry();
          entries.push(cur);
        }
        cur.bullets.push({ id: createId("bul"), text });
      } else if (text.length <= 110 && !text.endsWith(".")) {
        if (cur && cur.bullets.length === 0 && !DATE_RE.test(cur.title)) {
          cur.title = `${cur.title} | ${text}`;
        } else {
          cur = createEntry(text);
          entries.push(cur);
        }
      } else {
        if (!cur) {
          cur = createEntry();
          entries.push(cur);
        }
        cur.bullets.push({ id: createId("bul"), text });
      }
    }
  }

  return p;
}

export function orderedSectionNames(p: MasterProfile): string[] {
  const known = SECTION_ORDER.filter(
    (s) => p.sections[s] && p.sections[s].length > 0
  );
  const knownSet = new Set<string>(SECTION_ORDER);
  const custom = Object.keys(p.sections).filter(
    (s) => !knownSet.has(s) && p.sections[s] && p.sections[s].length > 0
  );
  return [...known, ...custom];
}

export function canonicalSection(name: string): string {
  const target = norm(name);
  for (const s of SECTION_ORDER) {
    if (norm(s) === target) return s;
  }
  return name.trim();
}
