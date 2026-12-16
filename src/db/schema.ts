export const SQLITE_MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS master_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    contacts_json TEXT NOT NULL DEFAULT '[]',
    sections_json TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS answer_templates (
    id TEXT PRIMARY KEY,
    question TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Umum',
    tags_json TEXT NOT NULL DEFAULT '[]',
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS job_applications (
    id TEXT PRIMARY KEY,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    jd_text TEXT NOT NULL,
    max_bullets INTEGER NOT NULL DEFAULT 0,
    max_projects INTEGER NOT NULL DEFAULT 0,
    template_id TEXT NOT NULL DEFAULT 'classic',
    excluded_ids_json TEXT NOT NULL DEFAULT '[]',
    tailored_snapshot_json TEXT NOT NULL,
    match_report_json TEXT NOT NULL,
    saved_answers_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS vault_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'catatan',
    period TEXT NOT NULL DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]',
    github_url TEXT NOT NULL DEFAULT '',
    live_url TEXT NOT NULL DEFAULT '',
    file_name TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    target_section TEXT NOT NULL DEFAULT 'Proyek',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
];
