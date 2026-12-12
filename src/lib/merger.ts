import type { BulletItem, MasterProfile, ProfileEntry } from "@/types";
import { createEmptyProfile, createEntry, norm } from "./parser";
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
  const n = norm(item);
  if (!n) return;
  if (!list.some((x) => norm(x) === n)) {
    list.push(item);
  }
}

function mergeSkillBullet(list: BulletItem[], item: BulletItem): void {
  const lower = item.text.toLowerCase();
  if (!list.some((x) => x.text.toLowerCase() === lower)) {
    list.push({ id: item.id || createId("bul"), text: item.text });
  }
}

function mergeBullet(list: BulletItem[], item: BulletItem): void {
  const ni = norm(item.text);
  for (let i = 0; i < list.length; i++) {
    const nx = norm(list[i].text);
    const contains =
      ni.length >= 20 && nx.length >= 20 && (ni.includes(nx) || nx.includes(ni));
    if (isSimilar(item.text, list[i].text, 0.85) || contains) {
      if (item.text.length > list[i].text.length) {
        list[i] = { ...list[i], text: item.text };
      }
      return;
    }
  }
  list.push({ id: item.id || createId("bul"), text: item.text });
}

function findMatchingEntry(
  entries: ProfileEntry[],
  title: string
): ProfileEntry | null {
  const nt = norm(title);
  for (const e of entries) {
    const ne = norm(e.title);
    if (
      isSimilar(title, e.title, 0.8) ||
      (nt.length >= 8 && ne.length >= 8 && (nt.includes(ne) || ne.includes(nt)))
    ) {
      return e;
    }
  }
  return null;
}

export function mergeProfiles(profiles: MasterProfile[]): MasterProfile {
  const out = createEmptyProfile();

  for (const p of profiles) {
    if (!out.name && p.name) {
      out.name = p.name;
    }
    for (const c of p.contacts) {
      addUniqueContact(out.contacts, c);
    }
    for (const [sec, entries] of Object.entries(p.sections)) {
      const target = (out.sections[sec] ??= []);
      for (const e of entries) {
        let matched: ProfileEntry;
        if (e.title) {
          const existing = findMatchingEntry(target, e.title);
          if (!existing) {
            matched = createEntry(e.title);
            target.push(matched);
          } else {
            matched = existing;
            if (e.title.length > matched.title.length) {
              matched.title = e.title;
            }
          }
        } else {
          if (target.length === 0) {
            target.push(createEntry());
          }
          matched = target[0];
        }

        for (const b of e.bullets) {
          if (sec === "Skill") {
            mergeSkillBullet(matched.bullets, b);
          } else {
            mergeBullet(matched.bullets, b);
          }
        }
      }
    }
  }

  return out;
}
