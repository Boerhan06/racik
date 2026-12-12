import type {
  BulletItem,
  KeywordReport,
  MasterProfile,
  ProfileEntry,
  TailoredResult,
} from "@/types";
import { ENTRY_SECTIONS } from "./parser";

const STOP_WORDS = new Set(
  `
yang dan di ke dari untuk dengan atau pada dalam serta oleh akan dapat adalah ini itu sebagai
juga lebih kami anda kamu kita saya memiliki minimal maksimal tahun pengalaman
posisi kandidat lowongan tanggung jawab kualifikasi persyaratan mampu baik sangat bisa
mencari menguasai menjadi nilai tambah bekerja sama membutuhkan dibutuhkan diutamakan
berpengalaman melakukan membuat tim kerja perusahaan bidang terkait secara sesuai
the and for with you our are will have has from that this your their who all not can able
etc must should work working experience years year role job team strong skills skill
including such other more new within across ability about into per using use used
looking seeking join build building develop developing ensure help support
`.split(/\s+/)
);

const SHORT_OK = new Set([
  "c",
  "r",
  "go",
  "ai",
  "ml",
  "ui",
  "ux",
  "qa",
  "hr",
  "bi",
  "c#",
  "c++",
  "js",
  "ts",
  "db",
  "os",
]);

// Kata teknis berakhiran 's' yang tidak boleh di-stem
const NO_STEM = new Set([
  "kubernetes",
  "postgres",
  "postgresql",
  "nextjs",
  "reactjs",
  "nodejs",
  "nestjs",
  "express",
  "cypress",
  "jenkins",
  "devops",
  "windows",
  "pandas",
  "keras",
  "redis",
  "axios",
  "macos",
  "linux",
  "https",
  "graphql",
  "tailwindcss",
  "serverless",
]);

export function tokenPairs(text: string): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const matches = text.toLowerCase().match(/[a-z0-9][a-z0-9+#.]*/g) ?? [];

  for (const m of matches) {
    const raw = m.replace(/\.+$/, "");
    if (!raw) continue;
    let stem = raw;
    if (
      stem.length > 4 &&
      stem.endsWith("s") &&
      !stem.endsWith("ss") &&
      !stem.endsWith("js") &&
      !stem.endsWith("ts") &&
      !NO_STEM.has(stem)
    ) {
      stem = stem.slice(0, -1);
    }
    if (
      STOP_WORDS.has(stem) ||
      STOP_WORDS.has(raw) ||
      (stem.length < 3 && !SHORT_OK.has(stem)) ||
      /^\d+$/.test(stem)
    ) {
      continue;
    }
    out.push([stem, raw]);
  }
  return out;
}

export function extractTokens(text: string): string[] {
  return tokenPairs(text).map(([stem]) => stem);
}

export function buildJdWeights(jd: string): Map<string, number> {
  const weights = new Map<string, number>();
  for (const token of extractTokens(jd)) {
    weights.set(token, (weights.get(token) ?? 0) + 1);
  }
  return weights;
}

export function scoreText(text: string, weights: Map<string, number>): number {
  const uniqueTokens = new Set(extractTokens(text));
  let total = 0;
  for (const t of uniqueTokens) {
    total += weights.get(t) ?? 0;
  }
  return total;
}

export interface TailorOptions {
  maxBullets?: number;
  maxProjects?: number;
  excludedIds?: Set<string> | string[];
}

export function tailorProfile(
  master: MasterProfile,
  jd: string,
  options: TailorOptions = {}
): TailoredResult {
  const maxBullets = options.maxBullets ?? 0;
  const maxProjects = options.maxProjects ?? 0;
  const excluded =
    options.excludedIds instanceof Set
      ? options.excludedIds
      : new Set(options.excludedIds ?? []);

  const weights = buildJdWeights(jd);
  const bulletScores: Record<string, number> = {};
  const entryScores: Record<string, number> = {};

  // Deep clone sambil filter excludedIds
  const sections: Record<string, ProfileEntry[]> = {};
  for (const [sec, entries] of Object.entries(master.sections)) {
    const clonedEntries: ProfileEntry[] = [];
    for (const entry of entries) {
      if (excluded.has(entry.id)) continue;
      const visibleBullets: BulletItem[] = entry.bullets
        .filter((b) => !excluded.has(b.id))
        .map((b) => ({ ...b }));

      for (const b of visibleBullets) {
        bulletScores[b.id] = weights.size > 0 ? scoreText(b.text, weights) : 0;
      }

      let rankedBullets = visibleBullets;
      if (weights.size > 0 && ENTRY_SECTIONS.has(sec)) {
        // Stable sort berdasarkan skor tertinggi
        rankedBullets = [...visibleBullets].sort(
          (a, b) => (bulletScores[b.id] ?? 0) - (bulletScores[a.id] ?? 0)
        );
        if (maxBullets > 0) {
          rankedBullets = rankedBullets.slice(0, maxBullets);
        }
      } else if (weights.size > 0 && sec === "Skill") {
        rankedBullets = [...visibleBullets].sort(
          (a, b) => (bulletScores[b.id] ?? 0) - (bulletScores[a.id] ?? 0)
        );
      } else if (maxBullets > 0 && ENTRY_SECTIONS.has(sec)) {
        rankedBullets = rankedBullets.slice(0, maxBullets);
      }

      const eScore =
        weights.size > 0
          ? scoreText(entry.title, weights) +
            rankedBullets.reduce((acc, b) => acc + (bulletScores[b.id] ?? 0), 0)
          : 0;
      entryScores[entry.id] = eScore;

      if (entry.title || rankedBullets.length > 0) {
        clonedEntries.push({
          id: entry.id,
          title: entry.title,
          bullets: rankedBullets,
        });
      }
    }

    if (sec === "Proyek") {
      if (weights.size > 0) {
        clonedEntries.sort(
          (a, b) => (entryScores[b.id] ?? 0) - (entryScores[a.id] ?? 0)
        );
      }
      if (maxProjects > 0) {
        sections[sec] = clonedEntries.slice(0, maxProjects);
      } else {
        sections[sec] = clonedEntries;
      }
    } else {
      sections[sec] = clonedEntries;
    }
  }

  const tailored: MasterProfile = {
    ...master,
    contacts: [...master.contacts],
    sections,
  };

  // Hitung laporan kata kunci JD vs CV hasil tailoring
  const report = computeKeywordReport(tailored, jd, weights);

  return {
    profile: tailored,
    report,
    bulletScores,
    entryScores,
  };
}

function computeKeywordReport(
  profile: MasterProfile,
  jd: string,
  weights: Map<string, number>
): KeywordReport {
  if (weights.size === 0) {
    return { matched: [], missing: [], matchScore: 0, totalKeywords: 0 };
  }

  const allTextParts: string[] = [profile.name, ...profile.contacts];
  for (const entries of Object.values(profile.sections)) {
    for (const e of entries) {
      if (e.title) allTextParts.push(e.title);
      for (const b of e.bullets) {
        allTextParts.push(b.text);
      }
    }
  }

  const cvTokens = new Set(extractTokens(allTextParts.join(" ")));

  const displayMap = new Map<string, string>();
  for (const [stem, raw] of tokenPairs(jd)) {
    if (!displayMap.has(stem)) {
      displayMap.set(stem, raw);
    }
  }

  const topKeywords = [...weights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([k]) => k);

  const matched: string[] = [];
  const missing: string[] = [];

  for (const k of topKeywords) {
    const label = displayMap.get(k) ?? k;
    if (cvTokens.has(k)) {
      matched.push(label);
    } else {
      missing.push(label);
    }
  }

  const totalKeywords = topKeywords.length;
  const matchScore =
    totalKeywords > 0 ? Math.round((matched.length / totalKeywords) * 100) : 0;

  return {
    matched,
    missing,
    matchScore,
    totalKeywords,
  };
}
