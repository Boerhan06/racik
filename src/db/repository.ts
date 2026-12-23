import type {
  AnswerTemplate,
  JobApplication,
  MasterProfile,
  StarredJob,
  VaultItem,
} from "@/types";
import { getStarterAnswerTemplates } from "@/lib/answers";
import { createEmptyProfile } from "@/lib/parser";
import { getActiveUserId, getSupabaseClient } from "@/lib/supabase";
import { nowIso } from "@/lib/utils";
import { SQLITE_COLUMN_MIGRATIONS, SQLITE_MIGRATIONS } from "./schema";

const LS_KEYS = {
  profile: "racik_master_profile_v1",
  answers: "racik_answer_templates_v1",
  applications: "racik_job_applications_v1",
  vault: "racik_personal_vault_v1",
  starredJobs: "racik_starred_jobs_v1",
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
        for (const alter of SQLITE_COLUMN_MIGRATIONS) {
          try {
            await db.execute(alter);
          } catch {
            // kolom sudah ada pada database versi sebelumnya
          }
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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      const { data, error } = await sb
        .from("master_profiles")
        .select("*")
        .eq("user_id", userId)
        .eq("id", "master_default")
        .maybeSingle();
      if (!error && data) {
        return {
          id: data.id,
          name: data.name ?? "",
          contacts: Array.isArray(data.contacts_json) ? data.contacts_json : [],
          sections:
            data.sections_json && typeof data.sections_json === "object"
              ? data.sections_json
              : {},
          updatedAt: data.updated_at ?? nowIso(),
        };
      }
    } catch {
      // fallback ke SQLite / localStorage lokal
    }
  }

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

  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb.from("master_profiles").upsert(
        {
          user_id: userId,
          id: updated.id,
          name: updated.name,
          contacts_json: updated.contacts,
          sections_json: updated.sections,
          updated_at: updated.updatedAt,
        },
        { onConflict: "user_id,id" }
      );
    } catch {
      // tetap simpan ke lokal agar tidak hilang saat offline
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      const { data, error } = await sb
        .from("answer_templates")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        if (data.length === 0) {
          const starters = getStarterAnswerTemplates();
          for (const item of starters) {
            await saveAnswerTemplate(item);
          }
          return starters;
        }
        return data.map((r) => ({
          id: r.id,
          question: r.question,
          category: r.category ?? "Umum",
          tags: Array.isArray(r.tags_json) ? r.tags_json : [],
          body: r.body ?? "",
          createdAt: r.created_at ?? nowIso(),
          updatedAt: r.updated_at ?? nowIso(),
        }));
      }
    } catch {
      // fallback ke lokal
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb.from("answer_templates").upsert(
        {
          user_id: userId,
          id: template.id,
          question: template.question,
          category: template.category,
          tags_json: template.tags,
          body: template.body,
          created_at: template.createdAt,
          updated_at: template.updatedAt,
        },
        { onConflict: "user_id,id" }
      );
    } catch {
      // tetap simpan lokal
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb
        .from("answer_templates")
        .delete()
        .eq("user_id", userId)
        .eq("id", id);
    } catch {
      // abaikan jika offline
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      const { data, error } = await sb
        .from("job_applications")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data.map((r) => ({
          id: r.id,
          company: r.company,
          role: r.role,
          jdText: r.jd_text ?? "",
          maxBullets: Number(r.max_bullets ?? 0),
          maxProjects: Number(r.max_projects ?? 0),
          templateId: (r.template_id as JobApplication["templateId"]) || "classic",
          excludedIds: Array.isArray(r.excluded_ids_json) ? r.excluded_ids_json : [],
          tailoredSnapshot: r.tailored_snapshot_json,
          matchReport: r.match_report_json,
          savedAnswers: Array.isArray(r.saved_answers_json) ? r.saved_answers_json : [],
          createdAt: r.created_at ?? nowIso(),
          updatedAt: r.updated_at ?? nowIso(),
        }));
      }
    } catch {
      // fallback ke lokal
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb.from("job_applications").upsert(
        {
          user_id: userId,
          id: app.id,
          company: app.company,
          role: app.role,
          jd_text: app.jdText,
          max_bullets: app.maxBullets,
          max_projects: app.maxProjects,
          template_id: app.templateId,
          excluded_ids_json: app.excludedIds,
          tailored_snapshot_json: app.tailoredSnapshot,
          match_report_json: app.matchReport,
          saved_answers_json: app.savedAnswers,
          created_at: app.createdAt,
          updated_at: app.updatedAt,
        },
        { onConflict: "user_id,id" }
      );
    } catch {
      // tetap simpan lokal
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb
        .from("job_applications")
        .delete()
        .eq("user_id", userId)
        .eq("id", id);
    } catch {
      // abaikan jika offline
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      const { data, error } = await sb
        .from("vault_items")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data.map((r) => ({
          id: r.id,
          title: r.title,
          category: (r.category as VaultItem["category"]) || "catatan",
          period: r.period || undefined,
          tags: Array.isArray(r.tags_json) ? r.tags_json : [],
          githubUrl: r.github_url || undefined,
          liveUrl: r.live_url || undefined,
          fileName: r.file_name || undefined,
          content: r.content ?? "",
          targetSection:
            (r.target_section as VaultItem["targetSection"]) || "Proyek",
          createdAt: r.created_at ?? nowIso(),
          updatedAt: r.updated_at ?? nowIso(),
        }));
      }
    } catch {
      // fallback ke lokal
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb.from("vault_items").upsert(
        {
          user_id: userId,
          id: item.id,
          title: item.title,
          category: item.category,
          period: item.period ?? "",
          tags_json: item.tags,
          github_url: item.githubUrl ?? "",
          live_url: item.liveUrl ?? "",
          file_name: item.fileName ?? "",
          content: item.content,
          target_section: item.targetSection ?? "Proyek",
          created_at: item.createdAt,
          updated_at: item.updatedAt,
        },
        { onConflict: "user_id,id" }
      );
    } catch {
      // tetap simpan lokal
    }
  }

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
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb
        .from("vault_items")
        .delete()
        .eq("user_id", userId)
        .eq("id", id);
    } catch {
      // abaikan jika offline
    }
  }

  const db = await getDb();
  if (db) {
    await db.execute("DELETE FROM vault_items WHERE id = $1", [id]);
    return;
  }
  const list = await loadVaultItems();
  const next = list.filter((x) => x.id !== id);
  localStorage.setItem(LS_KEYS.vault, JSON.stringify(next));
}

export async function loadStarredJobs(): Promise<StarredJob[]> {
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      const { data, error } = await sb
        .from("starred_jobs")
        .select("*")
        .eq("user_id", userId)
        .order("starred_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data.map((r) => ({
          id: r.id,
          title: r.title,
          company: r.company,
          location: r.location ?? "",
          source: r.source ?? "",
          jobType: r.job_type ?? "",
          category: (r.category as StarredJob["category"]) || "Lainnya",
          postedAt: r.posted_at ?? "",
          postedTs: Number(r.posted_ts ?? 0),
          url: r.url,
          snippet: r.snippet ?? "",
          salary: r.salary ?? null,
          salaryMax: Number(r.salary_max ?? 0),
          starredAt: r.starred_at ?? nowIso(),
          applyStatus:
            (r.apply_status as StarredJob["applyStatus"]) || "todo",
          appliedAt: r.applied_at ?? null,
          notes: r.notes ?? "",
        }));
      }
    } catch {
      // fallback lokal
    }
  }

  const db = await getDb();
  if (db) {
    const rows = await db.select<
      Array<{
        url: string;
        id: string;
        title: string;
        company: string;
        location: string;
        source: string;
        job_type: string;
        category: string;
        posted_at: string;
        posted_ts: number;
        snippet: string;
        salary: string | null;
        salary_max: number;
        starred_at: string;
        apply_status?: string;
        applied_at?: string | null;
        notes?: string;
      }>
    >("SELECT * FROM starred_jobs ORDER BY starred_at DESC");

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      company: r.company,
      location: r.location,
      source: r.source,
      jobType: r.job_type,
      category: (r.category as StarredJob["category"]) || "Lainnya",
      postedAt: r.posted_at,
      postedTs: r.posted_ts,
      url: r.url,
      snippet: r.snippet,
      salary: r.salary,
      salaryMax: r.salary_max,
      starredAt: r.starred_at,
      applyStatus: (r.apply_status as StarredJob["applyStatus"]) || "todo",
      appliedAt: r.applied_at ?? null,
      notes: r.notes ?? "",
    }));
  }

  try {
    const raw = localStorage.getItem(LS_KEYS.starredJobs);
    if (raw) {
      const parsed = JSON.parse(raw) as StarredJob[];
      return parsed.map((item) => ({
        ...item,
        applyStatus: item.applyStatus || "todo",
        appliedAt: item.appliedAt ?? null,
        notes: item.notes ?? "",
      }));
    }
  } catch {
    // ignore
  }
  return [];
}

export async function saveStarredJob(job: StarredJob): Promise<void> {
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb.from("starred_jobs").upsert(
        {
          user_id: userId,
          url: job.url,
          id: job.id,
          title: job.title,
          company: job.company,
          location: job.location,
          source: job.source,
          job_type: job.jobType,
          category: job.category,
          posted_at: job.postedAt,
          posted_ts: job.postedTs ?? 0,
          snippet: job.snippet,
          salary: job.salary ?? null,
          salary_max: job.salaryMax ?? 0,
          starred_at: job.starredAt,
          apply_status: job.applyStatus || "todo",
          applied_at: job.appliedAt ?? null,
          notes: job.notes ?? "",
        },
        { onConflict: "user_id,url" }
      );
    } catch {
      // tetap simpan lokal
    }
  }

  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO starred_jobs (
        url, id, title, company, location, source, job_type, category,
        posted_at, posted_ts, snippet, salary, salary_max, starred_at,
        apply_status, applied_at, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
      ON CONFLICT(url) DO UPDATE SET
        title = excluded.title,
        company = excluded.company,
        location = excluded.location,
        source = excluded.source,
        job_type = excluded.job_type,
        category = excluded.category,
        posted_at = excluded.posted_at,
        posted_ts = excluded.posted_ts,
        snippet = excluded.snippet,
        salary = excluded.salary,
        salary_max = excluded.salary_max,
        starred_at = excluded.starred_at,
        apply_status = excluded.apply_status,
        applied_at = excluded.applied_at,
        notes = excluded.notes`,
      [
        job.url,
        job.id,
        job.title,
        job.company,
        job.location,
        job.source,
        job.jobType,
        job.category,
        job.postedAt,
        job.postedTs ?? 0,
        job.snippet,
        job.salary ?? null,
        job.salaryMax ?? 0,
        job.starredAt,
        job.applyStatus || "todo",
        job.appliedAt ?? null,
        job.notes ?? "",
      ]
    );
    return;
  }

  const list = await loadStarredJobs();
  const idx = list.findIndex((x) => x.url === job.url);
  if (idx >= 0) {
    list[idx] = job;
  } else {
    list.unshift(job);
  }
  localStorage.setItem(LS_KEYS.starredJobs, JSON.stringify(list));
}

export async function deleteStarredJob(url: string): Promise<void> {
  const sb = getSupabaseClient();
  const userId = getActiveUserId();
  if (sb && userId) {
    try {
      await sb
        .from("starred_jobs")
        .delete()
        .eq("user_id", userId)
        .eq("url", url);
    } catch {
      // abaikan jika offline
    }
  }

  const db = await getDb();
  if (db) {
    await db.execute("DELETE FROM starred_jobs WHERE url = $1", [url]);
    return;
  }
  const list = await loadStarredJobs();
  const next = list.filter((x) => x.url !== url);
  localStorage.setItem(LS_KEYS.starredJobs, JSON.stringify(next));
}
