# 02 — Data Model & Skema SQLite

## 1. Entitas Domain

1. **MasterProfile** — Satu profil utama pengguna berisi nama, daftar kontak, dan kumpulan `Section` (`Ringkasan`, `Pengalaman`, `Proyek`, `Pendidikan`, `Skill`, `Sertifikasi`, `Organisasi`, `Prestasi`, `Bahasa`, atau kustom).
2. **ProfileEntry** — Satu entri dalam sebuah section (misalnya satu posisi pekerjaan atau satu proyek), memiliki `id`, `title`, dan daftar `BulletItem` (`id`, `text`).
3. **JobApplication** — Satu sesi/riwayat lamaran: perusahaan, posisi (`role`), teks JD mentah, konfigurasi tailoring (`maxBullets`, `maxProjects`, `templateId`), daftar ID bullet/entri yang dinonaktifkan manual (`excludedIds`), snapshot hasil CV & laporan kata kunci, serta catatan/jawaban yang digunakan.
4. **AnswerTemplate** — Satu entri di Bank Jawaban: judul pertanyaan, kategori/tag, dan isi jawaban dengan placeholder variabel (`{{company}}`, `{{role}}`, `{{top_skills}}`, `{{name}}`).

## 2. Skema SQLite (`racik.db`)

```sql
CREATE TABLE IF NOT EXISTS master_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  contacts_json TEXT NOT NULL DEFAULT '[]',
  sections_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS answer_templates (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Umum',
  tags_json TEXT NOT NULL DEFAULT '[]',
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS job_applications (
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
);
```

## 3. Tipe TypeScript Utama (`src/types/index.ts`)

- `SectionKey`: `'Ringkasan' | 'Pengalaman' | 'Proyek' | 'Pendidikan' | 'Skill' | 'Sertifikasi' | 'Organisasi' | 'Prestasi' | 'Bahasa' | string`
- `BulletItem`: `{ id: string; text: string }`
- `ProfileEntry`: `{ id: string; title: string; bullets: BulletItem[] }`
- `MasterProfile`: `{ id: string; name: string; contacts: string[]; sections: Record<string, ProfileEntry[]>; updatedAt: string }`
- `KeywordReport`: `{ matched: string[]; missing: string[]; matchScore: number; totalKeywords: number }`
- `TailoredResult`: `{ profile: MasterProfile; report: KeywordReport; bulletScores: Record<string, number> }`
- `TemplateId`: `'classic' | 'modern'`
