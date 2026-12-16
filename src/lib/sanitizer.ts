/**
 * Normalisasi teks hasil ekstraksi PDF/DOCX (anti-kerning rusak, kamus typo teknis,
 * validasi kontak, dan ekstraksi rentang tanggal).
 */

const TECH_TYPO_MAP: Array<[RegExp, string]> = [
  [/\bpostragesql\b/gi, "PostgreSQL"],
  [/\bpostgresql\b/gi, "PostgreSQL"],
  [/\bmysql\b/gi, "MySQL"],
  [/\bjavascript\b/gi, "JavaScript"],
  [/\btypescript\b/gi, "TypeScript"],
  [/\bjavafx\b/gi, "JavaFX"],
  [/\bmatlab\b/gi, "MATLAB"],
  [/\bphp\b/gi, "PHP"],
  [/\bhtml\b/gi, "HTML"],
  [/\bcss\b/gi, "CSS"],
  [/\bsql\b/gi, "SQL"],
  [/\brest\s+api\b/gi, "REST API"],
  [/\bgithub\b(?!\.com)/gi, "GitHub"],
  [/\blinkedin\b(?!\.com)/gi, "LinkedIn"],
  [/\bui\s*\/\s*ux\b/gi, "UI/UX"],
  [/\bintellij\s+idea\b/gi, "IntelliJ IDEA"],
  [/\bdavinci\s+resolve\b/gi, "DaVinci Resolve"],
  [/\bcapcut\b/gi, "CapCut"],
];

// Konteks kata teknologi untuk mendeteksi typo "Jawa" -> "Java" secara aman
const TECH_CONTEXT_RE =
  /\b(python|php|laravel|react|javascript|typescript|c\+\+|sql|mysql|postgresql|javafx|git|docker|linux|figma|programming|coding|developer|software|backend|frontend|android|advanced)\b/i;

/**
 * Perbaiki spasi rusak dari ekstraksi PDF/small-caps (mis. "E DUCATION", "202 5", "burhanadu @gmail.com")
 */
export function normalizeExtractedText(raw: string): string {
  let s = raw
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // 1. Small-caps / heading terpisah: "E DUCATION" -> "EDUCATION", "P ENGALAMAN" -> "PENGALAMAN"
  s = s.replace(/\b([A-Z])\s+([A-Z]{3,})\b/g, "$1$2");

  // 2. Tahun terpisah: "202 5" -> "2025", "20 24" -> "2024"
  s = s.replace(/\b((?:19|20)\d)\s+(\d)\b/g, "$1$2");
  s = s.replace(/\b(19|20)\s+(\d{2})\b/g, "$1$2");

  // 3. Email & URL terpisah spasi: "burhanadu @gmail.com" -> "burhanadu@gmail.com"
  s = s.replace(/([\w.+-]+)\s*@\s*([\w-]+(?:\.[\w-]+)+)/g, "$1@$2");
  s = s.replace(
    /((?:linkedin|github|gitlab|behance)\.(?:com|net)\/[^\s|,;]*?)\s*-\s*([a-z0-9]+)/gi,
    "$1-$2"
  );

  // 4. Fragmen huruf tunggal di akhir/awal kata yang terputus ("use cas e" -> "use case", "a ssignments" -> "assignments")
  s = s.replace(/\b([a-z]{3,})\s+([a-z])\b(?=\s|$|[.,;:])/g, (match, left: string, right: string) => {
    // Jangan gabung kata Inggris/Indonesia yang sah seperti "a" atau "i"
    if (right === "a" || right === "i") return match;
    return `${left}${right}`;
  });
  s = s.replace(/\b([a-z])\s+([a-z]{4,})\b/g, (match, left: string, right: string) => {
    // Hanya gabung jika huruf kiri bukan kata tunggal valid ("a", "i") ATAU kata kanan bukan kata umum
    if (left === "i") return match;
    if (left === "a" && /^(ssign|pplic|ssist|rchiv|naly|lgor|utom)/i.test(right)) {
      return `${left}${right}`;
    }
    return match;
  });

  // 5. Kamus istilah teknis baku
  for (const [rx, replacement] of TECH_TYPO_MAP) {
    s = s.replace(rx, replacement);
  }

  // 6. Typo "Jawa" -> "Java" khusus dalam konteks teknis (bukan alamat "Jawa Barat")
  if (/\bjawa\b/i.test(s) && !/\bjawa\s+(barat|tengah|timur)\b/i.test(s)) {
    if (TECH_CONTEXT_RE.test(s) || /^jawa(\s+advanced)?$/i.test(s.trim())) {
      s = s.replace(/\bjawa\b/gi, "Java");
    }
  }

  return s.replace(/\s+/g, " ").trim();
}

export function normalizeContactItem(raw: string): string | null {
  const cleaned = normalizeExtractedText(raw)
    .replace(/^[|•·,\-–—\s]+|[|•·,\-–—\s]+$/g, "")
    .trim();

  // Buang fragmen rusak seperti "- ar" atau terlalu pendek (< 4 karakter)
  if (!cleaned || cleaned.length < 4 || /^[-–—\s]*[a-z]{1,3}$/i.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function isValidEmail(s: string): boolean {
  return /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(s.trim());
}

export function isValidPhone(s: string): boolean {
  return /(?:\+?62|0)\s?8[\d\s-]{8,14}\d/.test(s);
}

export function isValidUrl(s: string): boolean {
  return /^(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s]*)?$/i.test(
    s.trim()
  );
}

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  january: 1,
  januari: 1,
  feb: 2,
  february: 2,
  februari: 2,
  mar: 3,
  march: 3,
  maret: 3,
  apr: 4,
  april: 4,
  may: 5,
  mei: 5,
  jun: 6,
  june: 6,
  juni: 6,
  jul: 7,
  july: 7,
  juli: 7,
  aug: 8,
  august: 8,
  agu: 8,
  agustus: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  okt: 10,
  oktober: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
  des: 12,
  desember: 12,
};

export interface ParsedDateRange {
  raw: string;
  startYm: number; // YYYY * 12 + month
  endYm: number | null; // null = Present/Sekarang
  isReversed: boolean;
}

const MONTH_PAT =
  "(?:jan(?:uary|uari)?|feb(?:ruary|ruari)?|mar(?:ch|et)?|apr(?:il)?|may|mei|jun(?:e|i)?|jul(?:y|i)?|aug(?:ust)?|agu(?:stus)?|sept?(?:ember)?|oct(?:ober)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?|des(?:ember)?)";

const DATE_RANGE_RE = new RegExp(
  `(${MONTH_PAT}\\s+)?((?:19|20)\\d{2})\\s*(?:[-–—]|to|s\\.?d\\.?|sampai)\\s*(?:(present|sekarang|saat ini|current)|(${MONTH_PAT}\\s+)?((?:19|20)\\d{2}))`,
  "i"
);

export function parseDateRange(text: string): ParsedDateRange | null {
  const m = text.match(DATE_RANGE_RE);
  if (!m) return null;

  const startMonthStr = (m[1] ?? "").trim().toLowerCase();
  const startYear = Number(m[2]);
  const startMonth = startMonthStr ? (MONTH_INDEX[startMonthStr] ?? 1) : 1;
  const startYm = startYear * 12 + startMonth;

  if (m[3]) {
    return { raw: m[0], startYm, endYm: null, isReversed: false };
  }

  const endMonthStr = (m[4] ?? "").trim().toLowerCase();
  const endYear = Number(m[5]);
  const endMonth = endMonthStr ? (MONTH_INDEX[endMonthStr] ?? 12) : 12;
  const endYm = endYear * 12 + endMonth;

  return {
    raw: m[0],
    startYm,
    endYm,
    isReversed: endYm < startYm,
  };
}
