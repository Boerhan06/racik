import type {
  ApplicationStatus,
  JobListing,
  JobSearchResponse,
  JobSortMode,
  StarredJob,
  StarredJobCategory,
  StarredSortMode,
} from "@/types";
import { isTauriRuntime } from "@/db/repository";

export const JOBS_PER_PAGE = 30;

export const JOB_FIELD_PRESETS = [
  { id: "it", label: "Software & IT", query: "Software Engineer Frontend Backend" },
  { id: "ai", label: "AI & ML", query: "AI Engineer Machine Learning" },
  { id: "mekatronika", label: "Mekatronika & IoT", query: "Mechatronics Robotics Embedded" },
  { id: "data", label: "Data & Cloud", query: "Data Engineer DevOps Cloud" },
  { id: "beasiswa", label: "Beasiswa & Magang", query: "Beasiswa" },
] as const;

export const JOB_PORTAL_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "indonesia", label: "Portal ID" },
  { id: "remote", label: "Remote Global" },
  { id: "beasiswa", label: "Beasiswa & Magang" },
] as const;

export const JOB_TYPE_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "fulltime", label: "Kerja" },
  { id: "intern", label: "Magang" },
  { id: "scholarship", label: "Beasiswa" },
] as const;

export const JOB_SORT_OPTIONS: Array<{ id: JobSortMode; label: string }> = [
  { id: "newest", label: "Terbaru (Semua Portal)" },
  { id: "linkedin_first", label: "Prioritas LinkedIn" },
  { id: "salary_desc", label: "Gaji Terbesar" },
  { id: "company_az", label: "Perusahaan A–Z" },
];

const SOURCE_PRIORITY: Record<string, number> = {
  LinkedIn: 1,
  JobStreet: 2,
  Kalibrr: 3,
  Glints: 4,
  Dealls: 5,
  "Beasiswa.id": 6,
  OpportunitiesForYouth: 7,
  YouthOp: 8,
  Arbeitnow: 9,
  Himalayas: 10,
  Remotive: 11,
  Jobicy: 12,
  "Working Nomads": 13,
  RemoteOK: 14,
};

export const STARRED_CATEGORIES: StarredJobCategory[] = [
  "Software & IT",
  "AI & ML",
  "Mekatronika & IoT",
  "Data & Cloud",
  "Beasiswa",
  "Lainnya",
];

export const APPLICATION_STATUS_OPTIONS: Array<{
  id: ApplicationStatus;
  label: string;
  shortLabel: string;
}> = [
  { id: "todo", label: "Belum Dilamar", shortLabel: "Belum" },
  { id: "applied", label: "Sudah Dilamar", shortLabel: "Dilamar" },
  { id: "interview", label: "Wawancara / Tes", shortLabel: "Wawancara" },
  { id: "offer", label: "Diterima / Offer", shortLabel: "Diterima" },
  { id: "rejected", label: "Ditolak", shortLabel: "Ditolak" },
];

const STATUS_ORDER_TODO_FIRST: Record<ApplicationStatus, number> = {
  todo: 0,
  applied: 1,
  interview: 2,
  offer: 3,
  rejected: 4,
};

const STATUS_ORDER_APPLIED_FIRST: Record<ApplicationStatus, number> = {
  applied: 0,
  interview: 1,
  offer: 2,
  rejected: 3,
  todo: 4,
};

export const STARRED_SORT_OPTIONS: Array<{
  id: StarredSortMode;
  label: string;
}> = [
  { id: "status_todo_first", label: "Belum Dilamar Dulu" },
  { id: "status_applied_first", label: "Sudah Dilamar Dulu" },
  { id: "starred_newest", label: "Baru Ditambahkan" },
  { id: "posted_newest", label: "Tanggal Lowongan Terbaru" },
  { id: "category_az", label: "Kategori A–Z" },
  { id: "company_az", label: "Perusahaan A–Z" },
  { id: "salary_desc", label: "Gaji Terbesar" },
];

export function inferJobCategory(job: JobListing): StarredJobCategory {
  if (job.jobType === "Beasiswa") return "Beasiswa";
  const text = `${job.title} ${job.snippet} ${job.source}`.toLowerCase();
  if (/\b(beasiswa|scholarship|fellowship|grant|stipend)\b/.test(text)) {
    return "Beasiswa";
  }
  if (
    /\b(ai|ml|machine learning|deep learning|nlp|llm|computer vision|opencv|pytorch|tensorflow|tinyml|data scientist)\b/.test(
      text
    )
  ) {
    return "AI & ML";
  }
  if (
    /\b(mechatronic|mekatronika|robotic|embedded|iot|firmware|plc|esp32|automation|hardware|electrical|operational technology)\b/.test(
      text
    )
  ) {
    return "Mekatronika & IoT";
  }
  if (
    /\b(data engineer|data analyst|data management|data migration|devops|cloud|sql|etl|bi\b|analytics|bigquery)\b/.test(
      text
    )
  ) {
    return "Data & Cloud";
  }
  if (
    /\b(software|developer|frontend|front-end|backend|back-end|full.?stack|web|react|next\.?js|typescript|java|rust|python|mobile|flutter|security|qa\b|it\b|hris|engineer)\b/.test(
      text
    )
  ) {
    return "Software & IT";
  }
  return "Lainnya";
}

export function sortStarredJobs(
  jobs: StarredJob[],
  mode: StarredSortMode
): StarredJob[] {
  const copy = [...jobs];
  if (mode === "status_todo_first") {
    return copy.sort((a, b) => {
      const sa = STATUS_ORDER_TODO_FIRST[a.applyStatus ?? "todo"] ?? 0;
      const sb = STATUS_ORDER_TODO_FIRST[b.applyStatus ?? "todo"] ?? 0;
      if (sa !== sb) return sa - sb;
      return Date.parse(b.starredAt) - Date.parse(a.starredAt);
    });
  }
  if (mode === "status_applied_first") {
    return copy.sort((a, b) => {
      const sa = STATUS_ORDER_APPLIED_FIRST[a.applyStatus ?? "todo"] ?? 4;
      const sb = STATUS_ORDER_APPLIED_FIRST[b.applyStatus ?? "todo"] ?? 4;
      if (sa !== sb) return sa - sb;
      const ta = Date.parse(a.appliedAt || a.starredAt) || 0;
      const tb = Date.parse(b.appliedAt || b.starredAt) || 0;
      return tb - ta;
    });
  }
  if (mode === "posted_newest") {
    return copy.sort((a, b) => (b.postedTs ?? 0) - (a.postedTs ?? 0));
  }
  if (mode === "category_az") {
    return copy.sort((a, b) => {
      const c = a.category.localeCompare(b.category);
      if (c !== 0) return c;
      return Date.parse(b.starredAt) - Date.parse(a.starredAt);
    });
  }
  if (mode === "company_az") {
    return copy.sort((a, b) => a.company.localeCompare(b.company));
  }
  if (mode === "salary_desc") {
    return copy.sort((a, b) => {
      const diff = (b.salaryMax ?? 0) - (a.salaryMax ?? 0);
      if (diff !== 0) return diff;
      return Date.parse(b.starredAt) - Date.parse(a.starredAt);
    });
  }
  return copy.sort((a, b) => Date.parse(b.starredAt) - Date.parse(a.starredAt));
}

export function formatRelativePosted(
  postedTs?: number,
  fallback = "Terbaru"
): string {
  if (!postedTs || postedTs <= 0) return fallback;
  const nowSec = Math.floor(Date.now() / 1000);
  const diff = Math.max(0, nowSec - postedTs);
  if (diff < 60) return "Baru saja";
  if (diff < 3600) return `${Math.floor(diff / 60)} menit yang lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam yang lalu`;
  const days = Math.floor(diff / 86400);
  if (days <= 7) return `${days} hari yang lalu`;
  return fallback;
}

export function sortJobListings(
  jobs: JobListing[],
  mode: JobSortMode
): JobListing[] {
  const copy = [...jobs];
  if (mode === "newest") {
    return copy.sort((a, b) => (b.postedTs ?? 0) - (a.postedTs ?? 0));
  }
  if (mode === "salary_desc") {
    return copy.sort((a, b) => {
      const diff = (b.salaryMax ?? 0) - (a.salaryMax ?? 0);
      if (diff !== 0) return diff;
      return (b.postedTs ?? 0) - (a.postedTs ?? 0);
    });
  }
  if (mode === "company_az") {
    return copy.sort((a, b) => a.company.localeCompare(b.company));
  }
  // Default: Prioritas LinkedIn -> Portal ID -> Remote Global, lalu terbaru
  return copy.sort((a, b) => {
    const pa = SOURCE_PRIORITY[a.source] ?? 99;
    const pb = SOURCE_PRIORITY[b.source] ?? 99;
    if (pa !== pb) return pa - pb;
    return (b.postedTs ?? 0) - (a.postedTs ?? 0);
  });
}

function isRestrictedLocation(locRaw: string, targetLocation: string): boolean {
  const targetLoc = targetLocation.trim().toLowerCase();
  if (!targetLoc || targetLoc.includes("us") || targetLoc.includes("global")) {
    return false;
  }
  const locLower = locRaw.toLowerCase();
  const restricted = [
    "us only",
    "usa only",
    "united states",
    "uk only",
    "canada only",
    "europe only",
    "eu only",
    "north america",
    "latam",
    "emea",
  ];
  return restricted.some((r) => locLower.includes(r));
}

function cleanSnippet(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
}

function toTimestamp(dateStr?: string): number {
  if (!dateStr) return Math.floor(Date.now() / 1000) - 86400;
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed)
    ? Math.floor(Date.now() / 1000) - 86400
    : Math.floor(parsed / 1000);
}

function expandQueryTerms(query: string): string[] {
  const base = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
  const out = new Set<string>(base);
  for (const t of base) {
    if (t === "ai") {
      ["artificial", "intelligence", "machine", "learning", "llm", "nlp", "ml", "vision", "pytorch", "tensorflow"].forEach((s) => out.add(s));
    } else if (t === "meka" || t === "mekatronika" || t === "mechatronics") {
      ["mekatronika", "mechatronics", "robotics", "robotika", "embedded", "iot", "automation", "plc", "firmware", "hardware"].forEach((s) => out.add(s));
    } else if (t === "admin" || t === "administrasi") {
      ["admin", "administrator", "administrasi", "administration", "operations", "assistant", "coordinator", "office", "clerk"].forEach((s) => out.add(s));
    } else if (t === "data") {
      ["data", "analytics", "analyst", "scientist", "sql", "etl", "bigquery", "tableau"].forEach((s) => out.add(s));
    }
  }
  return Array.from(out);
}

function matchesQueryStrict(haystack: string, query: string): boolean {
  const terms = expandQueryTerms(query);
  if (terms.length === 0) return true;
  const words = haystack
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return terms.some((term) =>
    term.length <= 3
      ? words.some((w) => w === term)
      : words.some((w) => w.startsWith(term))
  );
}

function expandApiQuery(query: string): string {
  const q = query.trim().toLowerCase();
  if (q === "meka" || q === "mekatronika") return "mechatronics";
  if (q === "ai") return "AI Machine Learning";
  return query.trim();
}

export async function searchJobsRealtime(params: {
  query: string;
  location: string;
  jobType: string;
  portals: string[];
  page?: number;
}): Promise<JobSearchResponse> {
  const page = params.page ?? 1;

  if (isTauriRuntime()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<JobSearchResponse>("search_jobs", {
      query: params.query,
      location: params.location,
      jobType: params.jobType,
      portals: params.portals,
      page,
    });
  }

  // Fallback Browser Dev: agregasi paralel dari public JSON APIs (Remotive, Himalayas, Jobicy, RemoteOK)
  const warnings = [
    "Prioritas LinkedIn & Portal ID (Dealls, Kalibrr, JobStreet) aktif penuh di aplikasi desktop Tauri (.exe).",
  ];
  const apiQ = expandApiQuery(params.query);
  const firstTerm =
    apiQ
      .toLowerCase()
      .split(/\s+/)
      .find((t) => t.length >= 2) || "engineer";

  const results = await Promise.allSettled([
    // 1. Remotive
    fetch(
      `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(apiQ)}&limit=30`
    ).then((r) => (r.ok ? r.json() : null)),
    // 2. Himalayas
    fetch(
      `https://himalayas.app/jobs/api?limit=40&offset=${(page - 1) * 40}`
    ).then((r) => (r.ok ? r.json() : null)),
    // 3. Jobicy
    fetch(
      `https://jobicy.com/api/v2/remote-jobs?count=30&tag=${encodeURIComponent(firstTerm)}`
    ).then((r) => (r.ok ? r.json() : null)),
    // 4. RemoteOK
    page === 1
      ? fetch("https://remoteok.com/api").then((r) => (r.ok ? r.json() : null))
      : Promise.resolve(null),
  ]);

  const jobs: JobListing[] = [];
  const seenUrls = new Set<string>();

  const pushUnique = (job: JobListing) => {
    if (!job.url || seenUrls.has(job.url)) return;
    if (isRestrictedLocation(job.location, params.location)) return;
    if (params.jobType === "intern" && job.jobType !== "Magang") return;
    seenUrls.add(job.url);
    jobs.push(job);
  };

  // Parse Remotive
  if (results[0].status === "fulfilled" && results[0].value?.jobs) {
    for (const item of results[0].value.jobs as Array<Record<string, unknown>>) {
      const title = String(item.title ?? "").trim();
      if (!title) continue;
      const cat = String(item.category ?? "");
      const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
      if (!matchesQueryStrict(`${title} ${cat} ${tags}`, params.query)) continue;
      const isIntern = title.toLowerCase().includes("intern");
      const sal = String(item.salary ?? "").trim() || null;
      const dateStr = String(item.publication_date ?? "").slice(0, 10);
      pushUnique({
        id: `rem_${String(item.id ?? jobs.length)}`,
        title,
        company: String(item.company_name ?? "Remote"),
        location: String(item.candidate_required_location || "Worldwide"),
        source: "Remotive",
        jobType: isIntern ? "Magang" : "Remote",
        postedAt: dateStr || "Terbaru",
        postedTs: toTimestamp(dateStr),
        url: String(item.url ?? ""),
        snippet: cleanSnippet(String(item.description ?? "")),
        salary: sal,
        salaryMax: 0,
      });
    }
  }

  // Parse Himalayas
  if (results[1].status === "fulfilled" && results[1].value?.jobs) {
    for (const item of results[1].value.jobs as Array<Record<string, unknown>>) {
      const title = String(item.title ?? "").trim();
      if (!title) continue;
      const company = String(item.companyName ?? "Remote");
      const cats = Array.isArray(item.categories)
        ? item.categories.join(" ")
        : "";
      const desc = cleanSnippet(String(item.description ?? ""));
      if (!matchesQueryStrict(`${title} ${cats} ${company}`, params.query)) continue;
      const isIntern = title.toLowerCase().includes("intern");
      const minS = Number(item.minSalary ?? 0);
      const maxS = Number(item.maxSalary ?? 0);
      const locs = Array.isArray(item.locationRestrictions)
        ? item.locationRestrictions.join(", ")
        : "";
      pushUnique({
        id: `him_p${page}_${jobs.length}`,
        title,
        company,
        location: locs || "Worldwide",
        source: "Himalayas",
        jobType: isIntern ? "Magang" : "Remote",
        postedAt: "Terbaru",
        postedTs: Number(item.pubDate ?? Math.floor(Date.now() / 1000)),
        url: String(item.applicationLink ?? item.guid ?? ""),
        snippet: desc,
        salary: maxS > 0 ? `$${minS.toLocaleString()} - $${maxS.toLocaleString()}/yr` : null,
        salaryMax: maxS,
      });
    }
  }

  // Parse Jobicy
  if (results[2].status === "fulfilled" && results[2].value?.jobs) {
    for (const item of results[2].value.jobs as Array<Record<string, unknown>>) {
      const title = String(item.jobTitle ?? "").trim();
      if (!title) continue;
      const industry = Array.isArray(item.jobIndustry)
        ? item.jobIndustry.join(" ")
        : "";
      const excerpt = cleanSnippet(String(item.jobExcerpt ?? ""));
      if (!matchesQueryStrict(`${title} ${industry} ${excerpt}`, params.query)) continue;
      const isIntern = title.toLowerCase().includes("intern");
      const minS = Number(item.annualSalaryMin ?? 0);
      const maxS = Number(item.annualSalaryMax ?? 0);
      const dateStr = String(item.pubDate ?? "").slice(0, 10);
      pushUnique({
        id: `jby_${String(item.id ?? jobs.length)}`,
        title,
        company: String(item.companyName ?? "Remote"),
        location: String(item.jobGeo || "Worldwide"),
        source: "Jobicy",
        jobType: isIntern ? "Magang" : "Remote",
        postedAt: dateStr || "Terbaru",
        postedTs: toTimestamp(dateStr),
        url: String(item.url ?? ""),
        snippet: cleanSnippet(String(item.jobExcerpt ?? "")),
        salary: maxS > 0 ? `$${minS.toLocaleString()} - $${maxS.toLocaleString()}/yr` : null,
        salaryMax: maxS,
      });
    }
  }

  // Parse RemoteOK
  if (results[3].status === "fulfilled" && Array.isArray(results[3].value)) {
    for (const item of (results[3].value as Array<Record<string, unknown>>).slice(1)) {
      const title = String(item.position ?? "").trim();
      if (!title) continue;
      const company = String(item.company ?? "Remote");
      const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
      if (!matchesQueryStrict(`${title} ${tags} ${company}`, params.query)) continue;
      const isIntern = title.toLowerCase().includes("intern");
      const minS = Number(item.salary_min ?? 0);
      const maxS = Number(item.salary_max ?? 0);
      const url = String(item.url ?? "");
      const dateStr = String(item.date ?? "").slice(0, 10);
      pushUnique({
        id: `rok_${String(item.id ?? jobs.length)}`,
        title,
        company,
        location: String(item.location || "Worldwide"),
        source: "RemoteOK",
        jobType: isIntern ? "Magang" : "Remote",
        postedAt: dateStr || "Terbaru",
        postedTs: Number(item.epoch ?? toTimestamp(dateStr)),
        url: url.startsWith("http") ? url : `https://remoteok.com${url}`,
        snippet: cleanSnippet(String(item.description ?? "")),
        salary: maxS > 0 ? `$${minS.toLocaleString()} - $${maxS.toLocaleString()}/yr` : null,
        salaryMax: maxS,
      });
    }
  }

  return { jobs, warnings, hasMore: jobs.length >= 10 };
}

export async function fetchJobDetailText(
  url: string,
  source: string
): Promise<string> {
  if (isTauriRuntime()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<string>("fetch_job_detail", { url, source });
  }
  throw new Error("Detail penuh tersedia di aplikasi desktop Tauri.");
}

export async function openExternalJobUrl(url: string): Promise<void> {
  if (isTauriRuntime()) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("open_external_url", { url });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}
