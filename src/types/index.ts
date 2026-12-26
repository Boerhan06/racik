export type StandardSection =
  | "Ringkasan"
  | "Pengalaman"
  | "Proyek"
  | "Pendidikan"
  | "Skill"
  | "Sertifikasi"
  | "Organisasi"
  | "Prestasi"
  | "Bahasa"
  | "Lainnya";

export type TemplateId =
  | "classic"
  | "modern"
  | "minimal"
  | "structured"
  | "compact"
  | "academic";

export type CvFontId = "jakarta" | "inter" | "serif" | "calibri";

export type CvLanguage = "en" | "id";

export interface CvStyleConfig {
  templateId: TemplateId;
  accentHex: string;
  fontId: CvFontId;
  language?: CvLanguage;
}

export interface BulletItem {
  id: string;
  text: string;
}

export interface ProfileEntry {
  id: string;
  title: string;
  bullets: BulletItem[];
  roleInTeam?: string;
  teamSize?: number;
  liveUrl?: string;
}

export interface MasterProfile {
  id: string;
  name: string;
  headline?: string;
  targetStatus?: string;
  contacts: string[];
  languages?: string[];
  sections: Record<string, ProfileEntry[]>;
  updatedAt: string;
}

export interface KeywordReport {
  matched: string[];
  missing: string[];
  matchScore: number;
  totalKeywords: number;
}

export interface TailoredResult {
  profile: MasterProfile;
  report: KeywordReport;
  bulletScores: Record<string, number>;
  entryScores: Record<string, number>;
}

export interface AnswerTemplate {
  id: string;
  question: string;
  category: string;
  tags: string[];
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedAnswer {
  templateId: string;
  question: string;
  renderedBody: string;
}

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  jdText: string;
  maxBullets: number;
  maxProjects: number;
  templateId: TemplateId;
  accentHex?: string;
  fontId?: CvFontId;
  excludedIds: string[];
  tailoredSnapshot: MasterProfile;
  matchReport: KeywordReport;
  savedAnswers: SavedAnswer[];
  createdAt: string;
  updatedAt: string;
}

export interface ExtractionResult {
  profile: MasterProfile;
  warnings: string[];
  filesProcessed: number;
}

export interface ActiveJobDraft {
  id: string | null;
  company: string;
  role: string;
  jdText: string;
  maxBullets: number;
  maxProjects: number;
  templateId: TemplateId;
  excludedIds: string[];
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  source: string;
  jobType: string;
  postedAt: string;
  postedTs?: number;
  url: string;
  snippet: string;
  salary?: string | null;
  salaryMax?: number;
  expMinMonths?: number | null;
  expMaxMonths?: number | null;
  expLabel?: string | null;
}

export type JobSortMode =
  | "newest_top3"
  | "linkedin_first"
  | "newest"
  | "salary_desc"
  | "company_az";

export type ExperienceFilterId =
  | "all"
  | "intern_0_6"
  | "fresh_lt1"
  | "exp_1_2"
  | "exp_3_5"
  | "exp_5_plus";

export type IslandFilterId =
  | "all"
  | "jawa"
  | "sumatera"
  | "kalimantan"
  | "sulawesi"
  | "bali_nusra"
  | "maluku_papua"
  | "remote_id";

export type JobSearchMode = "teknik" | "umum";

export type StarredJobCategory =
  | "Software & IT"
  | "AI & ML"
  | "Mekatronika & IoT"
  | "Data & Cloud"
  | "Admin & HR"
  | "Keuangan & Bisnis"
  | "Marketing & Sales"
  | "Desain & Kreatif"
  | "Operasional"
  | "Pendidikan & Umum"
  | "Beasiswa"
  | "Lainnya";

export type ApplicationStatus =
  | "todo"
  | "applied"
  | "interview"
  | "offer"
  | "rejected";

export type StarredSortMode =
  | "status_todo_first"
  | "status_applied_first"
  | "starred_newest"
  | "posted_newest"
  | "category_az"
  | "company_az"
  | "salary_desc";

export interface StarredJob extends JobListing {
  category: StarredJobCategory;
  starredAt: string;
  applyStatus: ApplicationStatus;
  appliedAt?: string | null;
  notes?: string;
}

export interface JobSearchResponse {
  jobs: JobListing[];
  warnings: string[];
  hasMore?: boolean;
}

export type VaultCategory =
  | "cv_lama"
  | "proyek"
  | "portofolio"
  | "github"
  | "catatan";

export interface VaultItem {
  id: string;
  title: string;
  category: VaultCategory;
  period?: string;
  tags: string[];
  githubUrl?: string;
  liveUrl?: string;
  fileName?: string;
  content: string;
  targetSection?: "Proyek" | "Pengalaman" | "Organisasi" | "Sertifikasi" | "Prestasi" | "Ringkasan";
  createdAt: string;
  updatedAt: string;
}
