import type { MasterProfile, VaultCategory, VaultItem } from "@/types";
import { mergeProfiles } from "./merger";
import { createEntry, parseLines } from "./parser";
import { createId, nowIso } from "./utils";

export const VAULT_CATEGORIES: Array<{
  id: "all" | VaultCategory;
  label: string;
}> = [
  { id: "all", label: "Semua" },
  { id: "cv_lama", label: "CV Lama" },
  { id: "proyek", label: "Proyek" },
  { id: "github", label: "GitHub" },
  { id: "portofolio", label: "Portofolio" },
  { id: "catatan", label: "Catatan Diri" },
];

export const VAULT_CATEGORY_LABEL: Record<VaultCategory, string> = {
  cv_lama: "CV Lama",
  proyek: "Proyek",
  github: "GitHub",
  portofolio: "Portofolio",
  catatan: "Catatan Diri",
};

/**
 * Ekstrak username GitHub dari input bebas seperti:
 * "Boerhan06", "@Boerhan06", "github.com/Boerhan06", "https://github.com/Boerhan06/racik"
 */
export function extractGithubUsername(rawInput: string): string {
  const clean = rawInput.trim().replace(/^@/, "");
  if (!clean) return "";

  const urlMatch = clean.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]+)(?:\/.*)?$/i
  );
  if (urlMatch) return urlMatch[1];

  if (/^[A-Za-z0-9-]+$/.test(clean)) return clean;
  return "";
}

/**
 * Normalisasi link eksternal agar selalu punya https:// saat dibuka,
 * tetapi tetap tampil ringkas saat dimasukkan ke teks CV.
 */
export function normalizeExternalUrl(raw?: string): string {
  const v = (raw ?? "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v}`;
}

export function compactDisplayUrl(raw?: string): string {
  return (raw ?? "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

interface GithubApiRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  homepage?: string | null;
  stargazers_count?: number;
  updated_at?: string;
  fork?: boolean;
}

/**
 * Ambil daftar repository publik dari GitHub Public REST API (tanpa API key).
 */
export async function fetchGithubReposAsVaultItems(
  usernameOrUrl: string
): Promise<{ username: string; items: VaultItem[] }> {
  const username = extractGithubUsername(usernameOrUrl);
  if (!username) {
    throw new Error("Masukkan username atau link profil GitHub yang valid.");
  }

  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=30`,
    {
      headers: {
        Accept: "application/vnd.github+json",
      },
    }
  );

  if (res.status === 404) {
    throw new Error(`Akun GitHub "${username}" tidak ditemukan.`);
  }
  if (!res.ok) {
    throw new Error(`Gagal memuat repo GitHub (HTTP ${res.status}).`);
  }

  const repos = (await res.json()) as GithubApiRepo[];
  const now = nowIso();

  const items: VaultItem[] = repos
    .filter((r) => !r.fork)
    .map((repo) => {
      const year = repo.updated_at
        ? String(new Date(repo.updated_at).getFullYear())
        : String(new Date().getFullYear());
      const tags = [
        ...(repo.language ? [repo.language] : []),
        ...(repo.topics ?? []).slice(0, 5),
      ];
      const uniqueTags = Array.from(new Set(tags));
      const desc = (repo.description ?? "").trim();
      const starsNote =
        (repo.stargazers_count ?? 0) > 0
          ? ` (${repo.stargazers_count} stars di GitHub)`
          : "";

      return {
        id: createId("vault"),
        title: repo.name,
        category: "github",
        period: year,
        tags: uniqueTags,
        githubUrl: repo.html_url,
        liveUrl: repo.homepage?.trim() || undefined,
        content:
          desc.length > 0
            ? `${desc}${starsNote}`
            : `Repository GitHub ${repo.full_name}. Lengkapi deskripsi proyek dan metrik hasilnya sebelum dimasukkan ke CV.`,
        targetSection: "Proyek",
        createdAt: now,
        updatedAt: now,
      };
    });

  return { username, items };
}

/**
 * Mengubah satu item Brankas menjadi pembaruan Master Profile (zero fabrication:
 * hanya memakai fakta, poin, tech stack, dan link yang ditulis user di item).
 */
export function applyVaultItemToProfile(
  profile: MasterProfile,
  item: VaultItem
): MasterProfile {
  const next: MasterProfile = {
    ...profile,
    contacts: [...profile.contacts],
    sections: Object.fromEntries(
      Object.entries(profile.sections).map(([k, v]) => [k, [...v]])
    ),
    updatedAt: nowIso(),
  };

  // Jika item adalah CV Lama dengan isi dokumen lengkap, gabungkan via parser + merger
  if (item.category === "cv_lama" && item.content.trim().length > 40) {
    const lines = item.content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = parseLines(lines);
    return mergeProfiles([next, parsed]);
  }

  // Tambahkan link GitHub profil/repo ke kontak bila belum ada
  const ghDisplay = compactDisplayUrl(item.githubUrl);
  if (ghDisplay) {
    const ghProfileMatch = ghDisplay.match(/^(github\.com\/[A-Za-z0-9-]+)/i);
    const ghProfileLink = ghProfileMatch ? ghProfileMatch[1] : "";
    if (
      ghProfileLink &&
      !next.contacts.some((c) =>
        c.toLowerCase().includes(ghProfileLink.toLowerCase())
      )
    ) {
      next.contacts.push(ghProfileLink);
    }
  }

  const sectionName = item.targetSection || "Proyek";
  const stackPart = item.tags.length > 0 ? ` (${item.tags.join(", ")})` : "";
  const periodPart = item.period?.trim() ? ` | ${item.period.trim()}` : "";
  const entryTitle = `${item.title.trim()}${stackPart}${periodPart}`;

  // Pecah isi menjadi bullet bersih
  const rawLines = item.content
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);

  const bullets = rawLines.length > 0 ? [...rawLines] : [item.title.trim()];

  // Lampirkan referensi GitHub & Live Demo bila ada
  const refs: string[] = [];
  if (ghDisplay) refs.push(`GitHub: ${ghDisplay}`);
  const liveDisplay = compactDisplayUrl(item.liveUrl);
  if (liveDisplay) refs.push(`Demo: ${liveDisplay}`);
  if (refs.length > 0) {
    const refLine = refs.join(" · ");
    if (!bullets.some((b) => b.toLowerCase().includes(ghDisplay.toLowerCase()))) {
      bullets.push(refLine);
    }
  }

  const existingList = next.sections[sectionName] ?? [];
  const dupIdx = existingList.findIndex(
    (e) => e.title.toLowerCase() === entryTitle.toLowerCase()
  );
  const newEntry = {
    ...createEntry(entryTitle, bullets),
    liveUrl: item.liveUrl || item.githubUrl,
    sourceDoc: item.fileName || `Brankas: ${item.title}`,
  };

  if (dupIdx >= 0) {
    existingList[dupIdx] = newEntry;
  } else {
    existingList.unshift(newEntry);
  }
  next.sections[sectionName] = existingList;
  return next;
}
