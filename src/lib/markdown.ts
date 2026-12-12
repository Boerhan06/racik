import type { MasterProfile, ProfileEntry } from "@/types";
import {
  canonicalSection,
  createEmptyProfile,
  createEntry,
  orderedSectionNames,
  stripBullet,
} from "./parser";
import { createId } from "./utils";

const HEADER_NOTE =
  "<!-- Master Profile Racik. Baris di bawah '# Nama' = kontak. '## ' = bagian, '### ' = judul entri, '- ' = poin. -->";

export function profileToMarkdown(p: MasterProfile): string {
  const out: string[] = [HEADER_NOTE, `# ${p.name || "NAMA LENGKAP"}`, ""];
  if (p.contacts.length > 0) {
    out.push(...p.contacts, "");
  }

  for (const sec of orderedSectionNames(p)) {
    out.push(`## ${sec}`);
    for (const e of p.sections[sec] ?? []) {
      if (e.title) {
        out.push(`### ${e.title}`);
      }
      for (const b of e.bullets) {
        out.push(sec === "Ringkasan" ? b.text : `- ${b.text}`);
      }
      if (e.title) {
        out.push("");
      }
    }
    out.push("");
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function profileFromMarkdown(text: string): MasterProfile {
  const p = createEmptyProfile();
  let sec: string | null = null;
  let cur: ProfileEntry | null = null;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const st = line.trim();
    if (!st || st.startsWith("<!--")) continue;

    if (line.startsWith("### ") && sec) {
      cur = createEntry(line.slice(4).trim());
      p.sections[sec].push(cur);
    } else if (line.startsWith("## ")) {
      sec = canonicalSection(line.slice(3));
      p.sections[sec] ??= [];
      cur = null;
    } else if (line.startsWith("# ")) {
      p.name = line.slice(2).trim();
    } else if (sec === null) {
      p.contacts.push(stripBullet(st));
    } else {
      if (!cur) {
        cur = createEntry();
        p.sections[sec].push(cur);
      }
      cur.bullets.push({ id: createId("bul"), text: stripBullet(st) });
    }
  }

  return p;
}
