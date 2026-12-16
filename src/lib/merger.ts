import type { BulletItem, MasterProfile, ProfileEntry } from "@/types";
import { createEmptyProfile, createEntry, norm } from "./parser";
import { normalizeContactItem, normalizeExtractedText } from "./sanitizer";
import { createId } from "./utils";

/**
 * Ratcliff/Obershelp sequence similarity (setara difflib.SequenceMatcher.ratio)
 */
export function sequenceSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  if (a === b) return 1;

  function longestMatch(
    aStart: number,
    aEnd: number,
    bStart: number,
    bEnd: number
  ): [number, number, number] {
    let bestI = aStart;
    let bestJ = bStart;
    let bestSize = 0;

    const prev = new Int32Array(bEnd - bStart + 1);
    const curr = new Int32Array(bEnd - bStart + 1);

    for (let i = aStart; i < aEnd; i++) {
      curr.fill(0);
      for (let j = bStart; j < bEnd; j++) {
        if (a[i] === b[j]) {
          const k = prev[j - bStart] + 1;
          curr[j - bStart + 1] = k;
          if (k > bestSize) {
            bestSize = k;
            bestI = i - k + 1;
            bestJ = j - k + 1;
          }
        }
      }
      prev.set(curr);
    }
    return [bestI, bestJ, bestSize];
  }

  let matches = 0;
  const stack: Array<[number, number, number, number]> = [
    [0, a.length, 0, b.length],
  ];

  while (stack.length > 0) {
    const [aStart, aEnd, bStart, bEnd] = stack.pop()!;
    const [i, j, size] = longestMatch(aStart, aEnd, bStart, bEnd);
    if (size > 0) {
      matches += size;
      if (aStart < i && bStart < j) {
        stack.push([aStart, i, bStart, j]);
      }
      if (i + size < aEnd && j + size < bEnd) {
        stack.push([i + size, aEnd, j + size, bEnd]);
      }
    }
  }

  return (2 * matches) / (a.length + b.length);
}

export function isSimilar(a: string, b: string, threshold = 0.85): boolean {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  return sequenceSimilarity(na, nb) >= threshold;
}

function addUniqueContact(list: string[], item: string): void {
  const cleaned = normalizeContactItem(item);
  if (!cleaned) return;
  const n = norm(cleaned);
  if (!n) return;
  if (!list.some((x) => norm(x) === n)) {
    list.push(cleaned);
  }
}

function mergeBullet(list: BulletItem[], item: BulletItem): void {
  const text = normalizeExtractedText(item.text);
  if (!text) return;
  const ni = norm(text);
  for (let i = 0; i < list.length; i++) {
    const nx = norm(list[i].text);
    const contains =
      ni.length >= 20 && nx.length >= 20 && (ni.includes(nx) || nx.includes(ni));
    if (isSimilar(text, list[i].text, 0.8) || contains) {
      if (text.length > list[i].text.length) {
        list[i] = { ...list[i], text };
      }
      return;
    }
  }
  list.push({ id: item.id || createId("bul"), text });
}

function stripDatesForMatch(title: string): string {
  return title
    .replace(/\b(?:19|20)\d{2}\b/g, " ")
    .replace(/\b(jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|sept|oct|okt|nov|dec|des|present|sekarang|current)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findMatchingEntry(
  entries: ProfileEntry[],
  title: string
): ProfileEntry | null {
  const nt = norm(title);
  const ntCore = norm(stripDatesForMatch(title));
  for (const e of entries) {
    const ne = norm(e.title);
    const neCore = norm(stripDatesForMatch(e.title));
    if (
      isSimilar(title, e.title, 0.78) ||
      (ntCore.length >= 6 &&
        neCore.length >= 6 &&
        (isSimilar(ntCore, neCore, 0.82) ||
          ntCore.includes(neCore) ||
          neCore.includes(ntCore))) ||
      (nt.length >= 8 && ne.length >= 8 && (nt.includes(ne) || ne.includes(nt)))
    ) {
      return e;
    }
  }
  return null;
}

/**
 * Gabungkan seluruh blok Skill lintas dokumen menjadi satu set unik tanpa duplikasi token.
 */
function deduplicateSkills(entries: ProfileEntry[]): ProfileEntry[] {
  const seenSkills = new Set<string>();
  const categoryMap = new Map<string, string[]>();
  const flatSkills: string[] = [];

  for (const e of entries) {
    for (const b of e.bullets) {
      const cleaned = normalizeExtractedText(b.text);
      if (!cleaned) continue;

      if (cleaned.includes(":")) {
        const [rawCat, ...rest] = cleaned.split(":");
        const cat = rawCat.trim();
        const items = rest
          .join(":")
          .split(/\s*[,;|•·]\s*/)
          .map((s) => normalizeExtractedText(s))
          .filter(Boolean);

        const bucket = categoryMap.get(cat) ?? [];
        for (const it of items) {
          const key = it.toLowerCase();
          if (!seenSkills.has(key)) {
            seenSkills.add(key);
            bucket.push(it);
          }
        }
        if (bucket.length > 0) {
          categoryMap.set(cat, bucket);
        }
      } else {
        const items = cleaned
          .split(/\s*[,;|•·]\s*/)
          .map((s) => normalizeExtractedText(s))
          .filter(Boolean);
        for (const it of items) {
          const key = it.toLowerCase();
          if (!seenSkills.has(key)) {
            seenSkills.add(key);
            flatSkills.push(it);
          }
        }
      }
    }
  }

  const finalBullets: BulletItem[] = [];
  for (const [cat, items] of categoryMap.entries()) {
    finalBullets.push({
      id: createId("bul"),
      text: `${cat}: ${items.join(", ")}`,
    });
  }
  for (const item of flatSkills) {
    finalBullets.push({ id: createId("bul"), text: item });
  }

  return finalBullets.length > 0
    ? [{ id: createId("ent"), title: "", bullets: finalBullets }]
    : [];
}

/**
 * Aturan ATS 1 Summary: pilih SATU ringkasan terbaik/paling lengkap agar tidak menumpuk 5 ringkasan.
 */
function deduplicateSummary(entries: ProfileEntry[]): ProfileEntry[] {
  const candidates: string[] = [];
  for (const e of entries) {
    for (const b of e.bullets) {
      const cleaned = normalizeExtractedText(b.text);
      if (cleaned.length >= 25) {
        candidates.push(cleaned);
      }
    }
  }
  if (candidates.length === 0) return [];
  // Pilih kandidat yang paling lengkap tapi tetap ringkas (prioritas 120–420 karakter)
  candidates.sort((a, b) => {
    const scoreA = a.length <= 450 ? a.length : 450 - (a.length - 450) * 0.2;
    const scoreB = b.length <= 450 ? b.length : 450 - (b.length - 450) * 0.2;
    return scoreB - scoreA;
  });
  return [
    {
      id: createId("ent"),
      title: "",
      bullets: [{ id: createId("bul"), text: candidates[0] }],
    },
  ];
}

export function mergeProfiles(profiles: MasterProfile[]): MasterProfile {
  const out = createEmptyProfile();

  for (const p of profiles) {
    const cleanName = normalizeExtractedText(p.name);
    if (!out.name && cleanName) {
      out.name = cleanName;
    }
    for (const c of p.contacts) {
      addUniqueContact(out.contacts, c);
    }
    for (const [sec, entries] of Object.entries(p.sections)) {
      const target = (out.sections[sec] ??= []);
      for (const e of entries) {
        const cleanTitle = normalizeExtractedText(e.title);
        let matched: ProfileEntry;
        if (cleanTitle) {
          const existing = findMatchingEntry(target, cleanTitle);
          if (!existing) {
            matched = createEntry(cleanTitle);
            target.push(matched);
          } else {
            matched = existing;
            if (cleanTitle.length > matched.title.length) {
              matched.title = cleanTitle;
            }
          }
        } else {
          if (target.length === 0) {
            target.push(createEntry());
          }
          matched = target[0];
        }

        for (const b of e.bullets) {
          mergeBullet(matched.bullets, b);
        }
      }
    }
  }

  // Terapkan aturan ATS ketat pasca-merge
  if (out.sections["Ringkasan"]) {
    out.sections["Ringkasan"] = deduplicateSummary(out.sections["Ringkasan"]);
  }
  if (out.sections["Skill"]) {
    out.sections["Skill"] = deduplicateSkills(out.sections["Skill"]);
  }

  return out;
}
