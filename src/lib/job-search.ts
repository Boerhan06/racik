import type {
  ApplicationStatus,
  ExperienceFilterId,
  IslandFilterId,
  JobListing,
  JobSearchResponse,
  JobSortMode,
  StarredJob,
  StarredJobCategory,
  StarredSortMode,
} from "@/types";
import { isTauriRuntime } from "@/db/repository";

export const JOBS_PER_PAGE = 30;

export const JOB_FIELD_PRESETS_TEKNIK = [
  { id: "it", label: "Software & IT", query: "Software Engineer Frontend Backend" },
  { id: "ai", label: "AI & ML", query: "AI Engineer Machine Learning" },
  { id: "mekatronika", label: "Mekatronika & IoT", query: "Mechatronics Robotics Embedded" },
  { id: "data", label: "Data & Cloud", query: "Data Engineer DevOps Cloud" },
  { id: "beasiswa", label: "Beasiswa & Magang", query: "Beasiswa" },
] as const;

export const JOB_FIELD_PRESETS = JOB_FIELD_PRESETS_TEKNIK;

export const JOB_FIELD_PRESETS_UMUM = [
  { id: "admin_hr", label: "Admin & HR", query: "Administrasi HRD Staff" },
  { id: "finance", label: "Keuangan & Akuntansi", query: "Finance Accounting Staff" },
  { id: "marketing", label: "Marketing & Sales", query: "Digital Marketing Sales" },
  { id: "design", label: "Desain & Kreatif", query: "Graphic Designer Social Media" },
  { id: "ops", label: "Operasional & Logistik", query: "Operations Supply Chain Logistics" },
  { id: "cs", label: "Customer Service", query: "Customer Service Support" },
  { id: "edu", label: "Pendidikan & Guru", query: "Guru Pengajar Trainer" },
  { id: "beasiswa_umum", label: "Beasiswa & Magang", query: "Beasiswa" },
] as const;

export const JOB_PORTAL_FILTERS = [
  { id: "linkedin", label: "LinkedIn (Top 1)" },
  { id: "top3", label: "Portal ID Utama (LinkedIn, KitaLulus, Kalibrr, Dealls, BUMN)" },
  { id: "all", label: "Semua Portal" },
  { id: "kitalulus", label: "KitaLulus" },
  { id: "kalibrr", label: "Kalibrr" },
  { id: "dealls", label: "Dealls" },
  { id: "disnakerja", label: "Disnakerja" },
  { id: "lokerbumn", label: "LokerBUMN" },
  { id: "jobstreet", label: "JobStreet (uji akses)" },
  { id: "glints", label: "Glints (uji akses)" },
  { id: "indonesia", label: "Semua Portal ID" },
  { id: "remote", label: "Remote Global" },
  { id: "beasiswa", label: "Beasiswa & Magang" },
] as const;

export function matchesPortalFilter(job: JobListing, portal: string): boolean {
  const p = portal.trim().toLowerCase();
  if (!p || p === "all") return true;
  const src = job.source.trim().toLowerCase();
  if (p === "linkedin") return src === "linkedin";
  if (p === "kitalulus") return src === "kitalulus";
  if (p === "kalibrr") return src === "kalibrr";
  if (p === "dealls") return src === "dealls";
  if (p === "disnakerja") return src === "disnakerja";
  if (p === "lokerbumn") return src === "lokerbumn";
  if (p === "jobstreet") return src === "jobstreet";
  if (p === "glints") return src === "glints";
  if (p === "top3" || p === "indonesia") return TOP3_ID_SOURCES.has(job.source);
  if (p === "beasiswa") {
    return (
      src === "beasiswa.id" ||
      src === "opportunitiesforyouth" ||
      src === "youthop" ||
      job.jobType.toLowerCase() === "beasiswa"
    );
  }
  if (p === "remote") {
    return (
      !TOP3_ID_SOURCES.has(job.source) &&
      src !== "beasiswa.id" &&
      src !== "opportunitiesforyouth" &&
      src !== "youthop"
    );
  }
  return true;
}

export const JOB_TYPE_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "fulltime", label: "Kerja" },
  { id: "intern", label: "Magang" },
  { id: "scholarship", label: "Beasiswa" },
] as const;

export const JOB_SORT_OPTIONS: Array<{ id: JobSortMode; label: string }> = [
  { id: "linkedin_first", label: "Prioritas LinkedIn (Top 1)" },
  { id: "newest_top3", label: "Terbaru (Portal ID)" },
  { id: "newest", label: "Terbaru (Semua Portal)" },
  { id: "salary_desc", label: "Gaji Terbesar" },
  { id: "company_az", label: "Perusahaan A–Z" },
];

export const TOP3_ID_SOURCES = new Set([
  "LinkedIn",
  "KitaLulus",
  "JobStreet",
  "Glints",
  "Kalibrr",
  "Dealls",
  "Disnakerja",
  "LokerBUMN",
]);

const SOURCE_PRIORITY: Record<string, number> = {
  LinkedIn: 1,
  KitaLulus: 2,
  JobStreet: 3,
  Glints: 4,
  Kalibrr: 5,
  Dealls: 6,
  Disnakerja: 7,
  LokerBUMN: 8,
  "Beasiswa.id": 9,
  OpportunitiesForYouth: 10,
  YouthOp: 11,
  Arbeitnow: 12,
  Himalayas: 13,
  Remotive: 14,
  Jobicy: 15,
  "Working Nomads": 16,
  RemoteOK: 17,
};

export interface IslandSubRegion {
  id: string;
  label: string;
  searchLocation: string;
  keywords: string[];
}

export interface IslandConfig {
  id: IslandFilterId;
  label: string;
  searchLocation: string;
  keywords: string[];
  subRegions: IslandSubRegion[];
}

export const INDONESIA_ISLANDS: IslandConfig[] = [
  {
    id: "all",
    label: "Semua Indonesia",
    searchLocation: "Indonesia",
    keywords: [],
    subRegions: [],
  },
  {
    id: "jawa",
    label: "Jawa",
    searchLocation: "Jakarta, Indonesia",
    keywords: [
      "jawa",
      "java",
      "jakarta",
      "dki jakarta",
      "jaksel",
      "jakpus",
      "jakbar",
      "jakut",
      "jaktim",
      "south jakarta",
      "central jakarta",
      "west jakarta",
      "north jakarta",
      "east jakarta",
      "jabodetabek",
      "bodetabek",
      "bogor",
      "depok",
      "tangerang",
      "tangsel",
      "serpong",
      "bsd",
      "karawaci",
      "alam sutera",
      "banten",
      "serang",
      "cilegon",
      "pandeglang",
      "lebak",
      "bekasi",
      "cikarang",
      "cibitung",
      "tambun",
      "karawang",
      "bandung",
      "cimahi",
      "sumedang",
      "jatinangor",
      "purwakarta",
      "subang",
      "cirebon",
      "indramayu",
      "majalengka",
      "kuningan",
      "garut",
      "tasikmalaya",
      "sukabumi",
      "cianjur",
      "jawa barat",
      "west java",
      "jabar",
      "semarang",
      "salatiga",
      "kendal",
      "demak",
      "kudus",
      "jepara",
      "pati",
      "solo",
      "surakarta",
      "sukoharjo",
      "karanganyar",
      "boyolali",
      "klaten",
      "magelang",
      "purwokerto",
      "banyumas",
      "tegal",
      "pekalongan",
      "cilacap",
      "jawa tengah",
      "central java",
      "jateng",
      "yogyakarta",
      "jogja",
      "diy",
      "sleman",
      "bantul",
      "surabaya",
      "sidoarjo",
      "gresik",
      "mojokerto",
      "pasuruan",
      "malang",
      "batu",
      "kediri",
      "jombang",
      "madiun",
      "banyuwangi",
      "jember",
      "probolinggo",
      "jawa timur",
      "east java",
      "jatim",
    ],
    subRegions: [
      {
        id: "jabodetabek",
        label: "Jabodetabek",
        searchLocation: "Jakarta, Indonesia",
        keywords: [
          "jabodetabek",
          "bodetabek",
          "jakarta",
          "dki jakarta",
          "jaksel",
          "jakpus",
          "jakbar",
          "jakut",
          "jaktim",
          "south jakarta",
          "central jakarta",
          "west jakarta",
          "north jakarta",
          "east jakarta",
          "bogor",
          "depok",
          "tangerang",
          "tangsel",
          "bsd",
          "serpong",
          "karawaci",
          "bekasi",
          "cikarang",
          "cibitung",
        ],
      },
      {
        id: "bandung_purwakarta_subang",
        label: "Bandung / Purwakarta / Subang",
        searchLocation: "Bandung, Indonesia",
        keywords: [
          "bandung",
          "cimahi",
          "sumedang",
          "jatinangor",
          "purwakarta",
          "subang",
          "soreang",
          "lembang",
          "padalarang",
          "cipatat",
          "rancaekek",
        ],
      },
      {
        id: "bekasi_cikarang_karawang",
        label: "Bekasi / Cikarang / Karawang",
        searchLocation: "Bekasi, Indonesia",
        keywords: [
          "bekasi",
          "cikarang",
          "cibitung",
          "tambun",
          "karawang",
          "cibarusah",
          "deltamas",
          "jababeka",
          "mm2100",
          "kiic",
          "surya cipta",
        ],
      },
      {
        id: "bogor_depok",
        label: "Bogor / Depok",
        searchLocation: "Bogor, Indonesia",
        keywords: ["bogor", "depok", "cibinong", "sentul", "gunung putri", "cileungsi", "parung"],
      },
      {
        id: "tangerang_banten",
        label: "Tangerang / Banten",
        searchLocation: "Tangerang, Indonesia",
        keywords: [
          "tangerang",
          "tangsel",
          "banten",
          "bsd",
          "serpong",
          "karawaci",
          "alam sutera",
          "bintaro",
          "serang",
          "cilegon",
          "cikupa",
          "balaraja",
          "pandeglang",
          "lebak",
        ],
      },
      {
        id: "surabaya_malang",
        label: "Surabaya / Malang",
        searchLocation: "Surabaya, Indonesia",
        keywords: [
          "surabaya",
          "sidoarjo",
          "gresik",
          "mojokerto",
          "pasuruan",
          "malang",
          "batu",
          "kediri",
          "jombang",
          "madiun",
          "jawa timur",
          "east java",
          "jatim",
        ],
      },
      {
        id: "yogyakarta_semarang",
        label: "Yogyakarta / Semarang",
        searchLocation: "Yogyakarta, Indonesia",
        keywords: [
          "yogyakarta",
          "jogja",
          "diy",
          "sleman",
          "bantul",
          "semarang",
          "salatiga",
          "solo",
          "surakarta",
          "kendal",
          "kudus",
          "magelang",
          "jawa tengah",
          "central java",
          "jateng",
        ],
      },
    ],
  },
  {
    id: "sumatera",
    label: "Sumatera",
    searchLocation: "Medan, Indonesia",
    keywords: [
      "sumatera",
      "sumatra",
      "medan",
      "deli serdang",
      "binjai",
      "sumatera utara",
      "north sumatra",
      "sumut",
      "aceh",
      "banda aceh",
      "lhokseumawe",
      "padang",
      "bukittinggi",
      "sumatera barat",
      "west sumatra",
      "sumbar",
      "pekanbaru",
      "dumai",
      "riau",
      "batam",
      "tanjung pinang",
      "bintan",
      "kepulauan riau",
      "kepri",
      "jambi",
      "palembang",
      "sumatera selatan",
      "south sumatra",
      "sumsel",
      "bengkulu",
      "lampung",
      "bandar lampung",
      "pangkal pinang",
      "bangka",
      "belitung",
    ],
    subRegions: [
      { id: "medan", label: "Medan", searchLocation: "Medan, Indonesia", keywords: ["medan", "deli serdang", "binjai", "sumut", "sumatera utara", "north sumatra"] },
      { id: "palembang", label: "Palembang", searchLocation: "Palembang, Indonesia", keywords: ["palembang", "sumsel", "sumatera selatan", "south sumatra"] },
      { id: "batam", label: "Batam", searchLocation: "Batam, Indonesia", keywords: ["batam", "kepri", "kepulauan riau", "bintan", "tanjung pinang"] },
      { id: "pekanbaru", label: "Pekanbaru", searchLocation: "Pekanbaru, Indonesia", keywords: ["pekanbaru", "dumai", "riau"] },
      { id: "lampung", label: "Lampung", searchLocation: "Lampung, Indonesia", keywords: ["lampung", "bandar lampung"] },
      { id: "padang", label: "Padang", searchLocation: "Padang, Indonesia", keywords: ["padang", "bukittinggi", "sumbar", "sumatera barat", "west sumatra"] },
    ],
  },
  {
    id: "kalimantan",
    label: "Kalimantan",
    searchLocation: "Balikpapan, Indonesia",
    keywords: [
      "kalimantan",
      "borneo",
      "balikpapan",
      "samarinda",
      "bontang",
      "kutai",
      "berau",
      "kalimantan timur",
      "east kalimantan",
      "kaltim",
      "ikn",
      "nusantara",
      "pontianak",
      "singkawang",
      "kalimantan barat",
      "west kalimantan",
      "kalbar",
      "banjarmasin",
      "banjarbaru",
      "kalimantan selatan",
      "south kalimantan",
      "kalsel",
      "palangkaraya",
      "palangka raya",
      "kalimantan tengah",
      "central kalimantan",
      "kalteng",
      "tarakan",
      "kalimantan utara",
      "north kalimantan",
      "kaltara",
    ],
    subRegions: [
      { id: "balikpapan", label: "Balikpapan", searchLocation: "Balikpapan, Indonesia", keywords: ["balikpapan", "ikn", "nusantara", "kaltim", "kalimantan timur"] },
      { id: "samarinda", label: "Samarinda", searchLocation: "Samarinda, Indonesia", keywords: ["samarinda", "bontang", "kutai", "berau"] },
      { id: "pontianak", label: "Pontianak", searchLocation: "Pontianak, Indonesia", keywords: ["pontianak", "singkawang", "kalbar", "kalimantan barat"] },
      { id: "banjarmasin", label: "Banjarmasin", searchLocation: "Banjarmasin, Indonesia", keywords: ["banjarmasin", "banjarbaru", "kalsel", "kalimantan selatan"] },
    ],
  },
  {
    id: "sulawesi",
    label: "Sulawesi",
    searchLocation: "Makassar, Indonesia",
    keywords: [
      "sulawesi",
      "makassar",
      "gowa",
      "maros",
      "parepare",
      "sulawesi selatan",
      "south sulawesi",
      "sulsel",
      "manado",
      "bitung",
      "tomohon",
      "sulawesi utara",
      "north sulawesi",
      "sulut",
      "palu",
      "morowali",
      "sulawesi tengah",
      "central sulawesi",
      "sulteng",
      "kendari",
      "kolaka",
      "sulawesi tenggara",
      "southeast sulawesi",
      "sultra",
      "gorontalo",
      "mamuju",
      "sulawesi barat",
      "west sulawesi",
      "sulbar",
    ],
    subRegions: [
      { id: "makassar", label: "Makassar", searchLocation: "Makassar, Indonesia", keywords: ["makassar", "gowa", "maros", "sulsel", "sulawesi selatan"] },
      { id: "manado", label: "Manado", searchLocation: "Manado, Indonesia", keywords: ["manado", "bitung", "tomohon", "sulut", "sulawesi utara"] },
      { id: "palu", label: "Palu", searchLocation: "Palu, Indonesia", keywords: ["palu", "morowali", "sulteng", "sulawesi tengah"] },
      { id: "kendari", label: "Kendari", searchLocation: "Kendari, Indonesia", keywords: ["kendari", "kolaka", "sultra", "sulawesi tenggara"] },
    ],
  },
  {
    id: "bali_nusra",
    label: "Bali & Nusra",
    searchLocation: "Bali, Indonesia",
    keywords: [
      "bali",
      "denpasar",
      "badung",
      "gianyar",
      "ubud",
      "canggu",
      "seminyak",
      "kuta",
      "tabanan",
      "singaraja",
      "buleleng",
      "nusa tenggara",
      "nusra",
      "ntb",
      "lombok",
      "mataram",
      "sumbawa",
      "ntt",
      "kupang",
      "flores",
      "labuan bajo",
      "manggarai",
      "sumba",
      "timor",
    ],
    subRegions: [
      { id: "bali_denpasar", label: "Bali / Denpasar", searchLocation: "Bali, Indonesia", keywords: ["bali", "denpasar", "badung", "gianyar", "ubud", "canggu", "seminyak", "kuta", "tabanan"] },
      { id: "lombok_mataram", label: "Lombok / Mataram", searchLocation: "Mataram, Indonesia", keywords: ["lombok", "mataram", "ntb", "sumbawa", "nusa tenggara barat"] },
      { id: "kupang", label: "Kupang", searchLocation: "Kupang, Indonesia", keywords: ["kupang", "ntt", "flores", "labuan bajo", "sumba", "nusa tenggara timur"] },
    ],
  },
  {
    id: "maluku_papua",
    label: "Maluku & Papua",
    searchLocation: "Jayapura, Indonesia",
    keywords: [
      "maluku",
      "ambon",
      "maluku utara",
      "ternate",
      "tidore",
      "halmahera",
      "papua",
      "jayapura",
      "timika",
      "mimika",
      "merauke",
      "nabire",
      "biak",
      "papua barat",
      "sorong",
      "manokwari",
      "raja ampat",
      "fakfak",
    ],
    subRegions: [
      { id: "ambon", label: "Ambon", searchLocation: "Ambon, Indonesia", keywords: ["ambon", "maluku"] },
      { id: "jayapura", label: "Jayapura", searchLocation: "Jayapura, Indonesia", keywords: ["jayapura", "timika", "mimika", "merauke", "papua"] },
      { id: "sorong", label: "Sorong", searchLocation: "Sorong, Indonesia", keywords: ["sorong", "manokwari", "raja ampat", "papua barat"] },
      { id: "ternate", label: "Ternate", searchLocation: "Ternate, Indonesia", keywords: ["ternate", "tidore", "halmahera", "maluku utara"] },
    ],
  },
  {
    id: "remote_id",
    label: "Remote Indonesia",
    searchLocation: "Indonesia",
    keywords: ["remote", "wfh", "work from home", "anywhere", "worldwide", "jarak jauh"],
    subRegions: [],
  },
];

export const EXPERIENCE_FILTERS: Array<{
  id: ExperienceFilterId;
  label: string;
}> = [
  { id: "all", label: "Semua Pengalaman" },
  { id: "intern_0_6", label: "Magang / 0–6 bln" },
  { id: "fresh_lt1", label: "< 1 thn / Fresh Grad" },
  { id: "exp_1_2", label: "1–2 thn" },
  { id: "exp_3_5", label: "3–5 thn" },
  { id: "exp_5_plus", label: "5+ thn" },
];

export const STARRED_CATEGORIES: StarredJobCategory[] = [
  "Software & IT",
  "AI & ML",
  "Mekatronika & IoT",
  "Data & Cloud",
  "Admin & HR",
  "Keuangan & Bisnis",
  "Marketing & Sales",
  "Desain & Kreatif",
  "Operasional",
  "Pendidikan & Umum",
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
  if (
    /\b(admin|administrasi|administrator|hr|hrd|human resources?|recruiter|sekretaris|office)\b/.test(
      text
    )
  ) {
    return "Admin & HR";
  }
  if (
    /\b(finance|accounting|akuntansi|pajak|tax|audit|bisnis|business development|analyst)\b/.test(
      text
    )
  ) {
    return "Keuangan & Bisnis";
  }
  if (
    /\b(marketing|sales|seo|social media|copywriter|brand|account executive|bd)\b/.test(
      text
    )
  ) {
    return "Marketing & Sales";
  }
  if (
    /\b(design|desain|ui\/ux|graphic|video editor|content creator|illustrator)\b/.test(
      text
    )
  ) {
    return "Desain & Kreatif";
  }
  if (
    /\b(operations|operasional|logistics|logistik|supply chain|warehouse|procurement|customer service)\b/.test(
      text
    )
  ) {
    return "Operasional";
  }
  if (
    /\b(guru|teacher|lecturer|dosen|tutor|trainer|pendidikan|kesehatan|perawat|farmasi)\b/.test(
      text
    )
  ) {
    return "Pendidikan & Umum";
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
  if (mode === "newest_top3") {
    return copy.sort((a, b) => {
      const ga = TOP3_ID_SOURCES.has(a.source) ? 0 : 1;
      const gb = TOP3_ID_SOURCES.has(b.source) ? 0 : 1;
      if (ga !== gb) return ga - gb;
      return (b.postedTs ?? 0) - (a.postedTs ?? 0);
    });
  }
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
  // Prioritas LinkedIn -> JobStreet -> Glints -> Portal ID -> Remote Global, lalu terbaru
  return copy.sort((a, b) => {
    const pa = SOURCE_PRIORITY[a.source] ?? 99;
    const pb = SOURCE_PRIORITY[b.source] ?? 99;
    if (pa !== pb) return pa - pb;
    return (b.postedTs ?? 0) - (a.postedTs ?? 0);
  });
}

export function extractExperienceFromText(text: string): {
  expMinMonths: number | null;
  expMaxMonths: number | null;
  expLabel: string | null;
} {
  if (!text || !text.trim()) {
    return { expMinMonths: null, expMaxMonths: null, expLabel: null };
  }
  const normalized = text
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

  // 1. Range in years: "1-2 tahun", "2 - 4 years", "1 s/d 3 thn"
  const yearRange = normalized.match(
    /\b(\d{1,2})\s*(?:-|to|s\/d|sd|sampai|hingga)\s*(\d{1,2})\s*(?:tahun|thn|years?|yrs?|yr)\b/
  );
  if (yearRange) {
    const a = Number(yearRange[1]);
    const b = Number(yearRange[2]);
    if (a >= 0 && b >= a && b <= 30) {
      return {
        expMinMonths: a * 12,
        expMaxMonths: b * 12,
        expLabel: `${a}–${b} thn`,
      };
    }
  }

  // 2. Range in months: "3-6 bulan", "3 to 6 months"
  const monthRange = normalized.match(
    /\b(\d{1,2})\s*(?:-|to|s\/d|sd|sampai|hingga)\s*(\d{1,2})\s*(?:bulan|bln|months?|mos?|mo)\b/
  );
  if (monthRange) {
    const a = Number(monthRange[1]);
    const b = Number(monthRange[2]);
    if (a >= 0 && b >= a && b <= 60) {
      return {
        expMinMonths: a,
        expMaxMonths: b,
        expLabel: `${a}–${b} bln`,
      };
    }
  }

  // 3. Less than / under / max years: "< 1 tahun", "less than 2 years", "max 1 tahun"
  const yearMax = normalized.match(
    /(?:kurang\s+dari|maksimal|max\.?|maks|under|less\s+than|up\s+to|<)\s*(\d{1,2})\s*(?:tahun|thn|years?|yrs?|yr)\b/
  );
  if (yearMax) {
    const n = Number(yearMax[1]);
    if (n >= 1 && n <= 20) {
      return {
        expMinMonths: 0,
        expMaxMonths: n === 1 ? 11 : n * 12,
        expLabel: `< ${n} thn`,
      };
    }
  }

  // 4. Plus or minimum years: "3+ years", "min 1 tahun", "minimal 2 thn", "at least 3 years"
  const yearPlus = normalized.match(
    /(?:min\.?|minimal|minimum|at\s+least|lebih\s+dari|>)\s*(\d{1,2})\s*\+?\s*(?:tahun|thn|years?|yrs?|yr)\b|\b(\d{1,2})\s*\+\s*(?:tahun|thn|years?|yrs?|yr)\b/
  );
  if (yearPlus) {
    const n = Number(yearPlus[1] ?? yearPlus[2]);
    if (n >= 1 && n <= 25) {
      return {
        expMinMonths: n * 12,
        expMaxMonths: null,
        expLabel: `${n}+ thn`,
      };
    }
  }

  // 5. Plus or minimum months: "min 6 bulan", "6+ months"
  const monthPlus = normalized.match(
    /(?:min\.?|minimal|minimum|at\s+least)\s*(\d{1,2})\s*\+?\s*(?:bulan|bln|months?|mos?|mo)\b|\b(\d{1,2})\s*\+\s*(?:bulan|bln|months?|mos?|mo)\b/
  );
  if (monthPlus) {
    const n = Number(monthPlus[1] ?? monthPlus[2]);
    if (n >= 1 && n <= 48) {
      return {
        expMinMonths: n,
        expMaxMonths: null,
        expLabel: `${n}+ bln`,
      };
    }
  }

  // 6. Single duration in months: "6 bulan", "3 months"
  const singleMonth = normalized.match(
    /\b(\d{1,2})\s*(?:bulan|bln|months?|mos?|mo)\b/
  );
  if (singleMonth) {
    const n = Number(singleMonth[1]);
    if (n >= 1 && n <= 24) {
      return {
        expMinMonths: 0,
        expMaxMonths: n,
        expLabel: `${n} bln`,
      };
    }
  }

  // 7. Single year mention with experience context: "pengalaman 2 tahun", "2 years experience"
  const singleYearCtx = normalized.match(
    /(?:pengalaman|berpengalaman|experience|exp\.?)\D{0,15}(\d{1,2})\s*(?:tahun|thn|years?|yrs?|yr)\b|\b(\d{1,2})\s*(?:tahun|thn|years?|yrs?|yr)\s*(?:pengalaman|experience|of\s+experience|exp\b)/
  );
  if (singleYearCtx) {
    const n = Number(singleYearCtx[1] ?? singleYearCtx[2]);
    if (n === 0) {
      return { expMinMonths: 0, expMaxMonths: 11, expLabel: "Fresh Grad" };
    }
    if (n >= 1 && n <= 25) {
      return {
        expMinMonths: n * 12,
        expMaxMonths: null,
        expLabel: `${n}+ thn`,
      };
    }
  }

  // 8. Fresh graduate / entry level / no experience
  if (
    /\b(fresh\s*grad(?:uate)?|lulusan\s*baru|entry[\s-]*level|tanpa\s*pengalaman|no\s*experience|0\s*(?:tahun|thn|years?|yr))\b/.test(
      normalized
    )
  ) {
    return {
      expMinMonths: 0,
      expMaxMonths: 11,
      expLabel: "Fresh Grad",
    };
  }

  // 9. Internship / magang
  if (
    /\b(magang|intern|internship|kampus\s*merdeka|msib|pkl|praktik\s*kerja)\b/.test(
      normalized
    )
  ) {
    return {
      expMinMonths: 0,
      expMaxMonths: 6,
      expLabel: "Magang",
    };
  }

  return { expMinMonths: null, expMaxMonths: null, expLabel: null };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesLocationKeywords(haystack: string, keywords: string[]): boolean {
  const lower = haystack.toLowerCase();
  return keywords.some((kw) => {
    const k = kw.toLowerCase();
    if (k.includes(" ")) {
      return lower.includes(k);
    }
    return new RegExp(`\\b${escapeRegex(k)}\\b`, "i").test(lower);
  });
}

function isRemoteIndonesiaJob(job: JobListing): boolean {
  const text = `${job.location} ${job.title} ${job.jobType}`.toLowerCase();
  if (
    /\b(us only|usa only|united states|uk only|canada only|europe only|eu only|north america|latam|emea)\b/.test(
      text
    )
  ) {
    return false;
  }
  return /\b(remote|wfh|work from home|jarak jauh|anywhere|worldwide)\b/.test(text);
}

export function matchesIslandFilter(
  job: JobListing,
  islandId: IslandFilterId,
  subRegionId?: string,
  includeRemoteId = true
): boolean {
  if (islandId === "all") return true;

  if (islandId === "remote_id") {
    return isRemoteIndonesiaJob(job);
  }

  const island = INDONESIA_ISLANDS.find((item) => item.id === islandId);
  if (!island) return true;

  const locText = `${job.location} ${job.title}`;
  if (subRegionId) {
    const sub = island.subRegions.find((s) => s.id === subRegionId);
    if (sub) {
      if (matchesLocationKeywords(locText, sub.keywords)) return true;
      return includeRemoteId && isRemoteIndonesiaJob(job);
    }
  }

  if (matchesLocationKeywords(locText, island.keywords)) return true;
  return includeRemoteId && isRemoteIndonesiaJob(job);
}

export function getExperienceMatchRank(
  job: JobListing,
  expFilter: ExperienceFilterId
): number {
  if (expFilter === "all") return 0;

  const hasExplicit =
    job.expMinMonths !== undefined ||
    job.expMaxMonths !== undefined ||
    (job.expLabel !== undefined && job.expLabel !== null);

  const parsed = hasExplicit
    ? {
        expMinMonths: job.expMinMonths ?? null,
        expMaxMonths: job.expMaxMonths ?? null,
        expLabel: job.expLabel ?? null,
      }
    : extractExperienceFromText(`${job.title} ${job.jobType} ${job.snippet}`);

  const isIntern =
    job.jobType === "Magang" ||
    /\b(magang|intern|internship)\b/i.test(`${job.title} ${parsed.expLabel ?? ""}`);

  if (parsed.expMinMonths == null && parsed.expMaxMonths == null) {
    if (expFilter === "intern_0_6" && isIntern) return 0;
    return 1;
  }

  const effMin = parsed.expMinMonths ?? 0;
  const max = parsed.expMaxMonths;

  switch (expFilter) {
    case "intern_0_6":
      if (isIntern) return 0;
      if (effMin <= 6 && (max == null ? effMin === 0 : max <= 12)) return 0;
      return -1;
    case "fresh_lt1":
      return effMin < 12 ? 0 : -1;
    case "exp_1_2":
      if (max == null) {
        return effMin >= 12 && effMin <= 24 ? 0 : -1;
      }
      return effMin <= 24 && max >= 12 ? 0 : -1;
    case "exp_3_5":
      if (max == null) {
        return effMin >= 36 && effMin <= 60 ? 0 : -1;
      }
      return effMin <= 60 && max >= 36 ? 0 : -1;
    case "exp_5_plus":
      if (max == null) {
        return effMin >= 60 ? 0 : -1;
      }
      return max >= 60 ? 0 : -1;
    default:
      return 0;
  }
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
  enrichDetails?: boolean;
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
      enrichDetails: params.enrichDetails ?? false,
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
    const exp = extractExperienceFromText(`${job.title} ${job.jobType} ${job.snippet}`);
    jobs.push({
      ...job,
      expMinMonths: job.expMinMonths ?? exp.expMinMonths,
      expMaxMonths: job.expMaxMonths ?? exp.expMaxMonths,
      expLabel: job.expLabel ?? exp.expLabel,
    });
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
