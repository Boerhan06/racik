import type {
  AnswerTemplate,
  JobApplication,
  MasterProfile,
  VaultItem,
} from "@/types";
import { getStarterAnswerTemplates } from "@/lib/answers";
import { createEmptyProfile } from "@/lib/parser";
import { nowIso } from "@/lib/utils";
import { SQLITE_MIGRATIONS } from "./schema";

const LS_KEYS = {
  profile: "racik_master_profile_v1",
  answers: "racik_answer_templates_v1",
  applications: "racik_job_applications_v1",
  vault: "racik_personal_vault_v1",
};

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in (window as unknown as Record<string, unknown>)
  );
}

type SqlDatabase = {
  execute: (query: string, bindValues?: unknown[]) => Promise<unknown>;
  select: <T>(query: string, bindValues?: unknown[]) => Promise<T>;
};

let dbPromise: Promise<SqlDatabase | null> | null = null;

async function getDb(): Promise<SqlDatabase | null> {
  if (!isTauriRuntime()) return null;
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        const mod = await import("@tauri-apps/plugin-sql");
        const db = await mod.default.load("sqlite:racik.db");
        for (const ddl of SQLITE_MIGRATIONS) {
          await db.execute(ddl);
        }
        return db as unknown as SqlDatabase;
      } catch (err) {
        console.warn("Gagal membuka SQLite, fallback ke localStorage:", err);
        return null;
      }
    })();
  }
  return dbPromise;
}

export async function loadMasterProfile(): Promise<MasterProfile> {
  const db = await getDb();
  if (db) {
    const rows = await db.select<
      Array<{
        id: string;
        name: string;
        contacts_json: string;
        sections_json: string;
        updated_at: string;
      }>
    >("SELECT * FROM master_profiles WHERE id = $1 LIMIT 1", ["master_default"]);

    if (rows.length > 0) {
      const r = rows[0];
      return {
        id: r.id,
        name: r.name,
        contacts: JSON.parse(r.contacts_json || "[]"),
        sections: JSON.parse(r.sections_json || "{}"),
        updatedAt: r.updated_at,
      };
    }
    return createEmptyProfile();
  }

  try {
    const raw = localStorage.getItem(LS_KEYS.profile);
    if (raw) return JSON.parse(raw) as MasterProfile;
  } catch {
    // ignore corrupt localStorage
  }
  return createEmptyProfile();
}

export async function saveMasterProfile(profile: MasterProfile): Promise<void> {
  const updated: MasterProfile = {
    ...profile,
    id: "master_default",
    updatedAt: nowIso(),
  };

  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO master_profiles (id, name, contacts_json, sections_json, updated_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         contacts_json = excluded.contacts_json,
         sections_json = excluded.sections_json,
         updated_at = excluded.updated_at`,
      [
        updated.id,
        updated.name,
        JSON.stringify(updated.contacts),
        JSON.stringify(updated.sections),
        updated.updatedAt,
      ]
    );
    return;
  }

  localStorage.setItem(LS_KEYS.profile, JSON.stringify(updated));
}

export async function loadAnswerTemplates(): Promise<AnswerTemplate[]> {
  const db = await getDb();
  if (db) {
    const rows = await db.select<
      Array<{
        id: string;
        question: string;
        category: string;
        tags_json: string;
        body: string;
        created_at: string;
        updated_at: string;
      }>
    >("SELECT * FROM answer_templates ORDER BY updated_at DESC");

    if (rows.length === 0) {
      const starters = getStarterAnswerTemplates();
      for (const item of starters) {
        await saveAnswerTemplate(item);
      }
      return starters;
    }

    return rows.map((r) => ({
      id: r.id,
      question: r.question,
      category: r.category,
      tags: JSON.parse(r.tags_json || "[]"),
      body: r.body,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  try {
    const raw = localStorage.getItem(LS_KEYS.answers);
    if (raw) {
      const parsed = JSON.parse(raw) as AnswerTemplate[];
      if (parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const starters = getStarterAnswerTemplates();
  localStorage.setItem(LS_KEYS.answers, JSON.stringify(starters));
  return starters;
}

export async function saveAnswerTemplate(
  template: AnswerTemplate
): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO answer_templates (id, question, category, tags_json, body, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT(id) DO UPDATE SET
         question = excluded.question,
         category = excluded.category,
         tags_json = excluded.tags_json,
         body = excluded.body,
         updated_at = excluded.updated_at`,
      [
        template.id,
        template.question,
        template.category,
        JSON.stringify(template.tags),
        template.body,
        template.createdAt,
        template.updatedAt,
      ]
    );
    return;
  }

  const list = await loadAnswerTemplates();
  const idx = list.findIndex((x) => x.id === template.id);
  if (idx >= 0) {
    list[idx] = template;
  } else {
    list.unshift(template);
  }
  localStorage.setItem(LS_KEYS.answers, JSON.stringify(list));
}

export async function deleteAnswerTemplate(id: string): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute("DELETE FROM answer_templates WHERE id = $1", [id]);
    return;
  }
  const list = await loadAnswerTemplates();
  const next = list.filter((x) => x.id !== id);
  localStorage.setItem(LS_KEYS.answers, JSON.stringify(next));
}

export async function loadJobApplications(): Promise<JobApplication[]> {
  const db = await getDb();
  if (db) {
    const rows = await db.select<
      Array<{
        id: string;
        company: string;
        role: string;
        jd_text: string;
        max_bullets: number;
        max_projects: number;
        template_id: string;
        excluded_ids_json: string;
        tailored_snapshot_json: string;
        match_report_json: string;
        saved_answers_json: string;
        created_at: string;
        updated_at: string;
      }>
    >("SELECT * FROM job_applications ORDER BY updated_at DESC");

    return rows.map((r) => ({
      id: r.id,
      company: r.company,
      role: r.role,
      jdText: r.jd_text,
      maxBullets: r.max_bullets,
      maxProjects: r.max_projects,
      templateId: (r.template_id as JobApplication["templateId"]) || "classic",
      excludedIds: JSON.parse(r.excluded_ids_json || "[]"),
      tailoredSnapshot: JSON.parse(r.tailored_snapshot_json),
      matchReport: JSON.parse(r.match_report_json),
      savedAnswers: JSON.parse(r.saved_answers_json || "[]"),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  try {
    const raw = localStorage.getItem(LS_KEYS.applications);
    if (raw) return JSON.parse(raw) as JobApplication[];
  } catch {
    // ignore
  }
  return [];
}

export async function saveJobApplication(app: JobApplication): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO job_applications (
         id, company, role, jd_text, max_bullets, max_projects, template_id,
         excluded_ids_json, tailored_snapshot_json, match_report_json, saved_answers_json,
         created_at, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       ON CONFLICT(id) DO UPDATE SET
         company = excluded.company,
         role = excluded.role,
         jd_text = excluded.jd_text,
         max_bullets = excluded.max_bullets,
         max_projects = excluded.max_projects,
         template_id = excluded.template_id,
         excluded_ids_json = excluded.excluded_ids_json,
         tailored_snapshot_json = excluded.tailored_snapshot_json,
         match_report_json = excluded.match_report_json,
         saved_answers_json = excluded.saved_answers_json,
         updated_at = excluded.updated_at`,
      [
        app.id,
        app.company,
        app.role,
        app.jdText,
        app.maxBullets,
        app.maxProjects,
        app.templateId,
        JSON.stringify(app.excludedIds),
        JSON.stringify(app.tailoredSnapshot),
        JSON.stringify(app.matchReport),
        JSON.stringify(app.savedAnswers),
        app.createdAt,
        app.updatedAt,
      ]
    );
    return;
  }

  const list = await loadJobApplications();
  const idx = list.findIndex((x) => x.id === app.id);
  if (idx >= 0) {
    list[idx] = app;
  } else {
    list.unshift(app);
  }
  localStorage.setItem(LS_KEYS.applications, JSON.stringify(list));
}

export async function deleteJobApplication(id: string): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute("DELETE FROM job_applications WHERE id = $1", [id]);
    return;
  }
  const list = await loadJobApplications();
  const next = list.filter((x) => x.id !== id);
  localStorage.setItem(LS_KEYS.applications, JSON.stringify(next));
}

export async function loadVaultItems(): Promise<VaultItem[]> {
  const db = await getDb();
  if (db) {
    const rows = await db.select<
      Array<{
        id: string;
        title: string;
        category: string;
        period: string;
        tags_json: string;
        github_url: string;
        live_url: string;
        file_name: string;
        content: string;
        target_section: string;
        created_at: string;
        updated_at: string;
      }>
    >("SELECT * FROM vault_items ORDER BY updated_at DESC");

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: (r.category as VaultItem["category"]) || "catatan",
      period: r.period || undefined,
      tags: JSON.parse(r.tags_json || "[]"),
      githubUrl: r.github_url || undefined,
      liveUrl: r.live_url || undefined,
      fileName: r.file_name || undefined,
      content: r.content,
      targetSection:
        (r.target_section as VaultItem["targetSection"]) || "Proyek",
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  try {
    const raw = localStorage.getItem(LS_KEYS.vault);
    if (raw) return JSON.parse(raw) as VaultItem[];
  } catch {
    // ignore corrupt localStorage
  }
  return [];
}

export async function saveVaultItem(item: VaultItem): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO vault_items (
        id, title, category, period, tags_json, github_url, live_url,
        file_name, content, target_section, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        category = excluded.category,
        period = excluded.period,
        tags_json = excluded.tags_json,
        github_url = excluded.github_url,
        live_url = excluded.live_url,
        file_name = excluded.file_name,
        content = excluded.content,
        target_section = excluded.target_section,
        updated_at = excluded.updated_at`,
      [
        item.id,
        item.title,
        item.category,
        item.period ?? "",
        JSON.stringify(item.tags),
        item.githubUrl ?? "",
        item.liveUrl ?? "",
        item.fileName ?? "",
        item.content,
        item.targetSection ?? "Proyek",
        item.createdAt,
        item.updatedAt,
      ]
    );
    return;
  }

  const list = await loadVaultItems();
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    list[idx] = item;
  } else {
    list.unshift(item);
  }
  localStorage.setItem(LS_KEYS.vault, JSON.stringify(list));
}

export async function deleteVaultItem(id: string): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute("DELETE FROM vault_items WHERE id = $1", [id]);
    return;
  }
  const list = await loadVaultItems();
  const next = list.filter((x) => x.id !== id);
  localStorage.setItem(LS_KEYS.vault, JSON.stringify(next));
}
