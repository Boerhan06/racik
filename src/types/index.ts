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

export interface CvStyleConfig {
  templateId: TemplateId;
  accentHex: string;
  fontId: CvFontId;
}

export interface BulletItem {
  id: string;
  text: string;
}

export interface ProfileEntry {
  id: string;
  title: string;
  bullets: BulletItem[];
}

export interface MasterProfile {
  id: string;
  name: string;
  contacts: string[];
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
