-- Racik — Skema Database Supabase (PostgreSQL + Row Level Security)
-- Jalankan seluruh script ini sekali di Supabase Dashboard -> SQL Editor.

create table if not exists public.master_profiles (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null default 'master_default',
  name text not null default '',
  contacts_json jsonb not null default '[]'::jsonb,
  sections_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.answer_templates (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  question text not null,
  category text not null default 'Umum',
  tags_json jsonb not null default '[]'::jsonb,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.job_applications (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  company text not null,
  role text not null,
  jd_text text not null default '',
  max_bullets integer not null default 0,
  max_projects integer not null default 0,
  template_id text not null default 'classic',
  excluded_ids_json jsonb not null default '[]'::jsonb,
  tailored_snapshot_json jsonb not null default '{}'::jsonb,
  match_report_json jsonb not null default '{}'::jsonb,
  saved_answers_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.vault_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null,
  category text not null default 'catatan',
  period text not null default '',
  tags_json jsonb not null default '[]'::jsonb,
  github_url text not null default '',
  live_url text not null default '',
  file_name text not null default '',
  content text not null default '',
  target_section text not null default 'Proyek',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Aktifkan Row Level Security (isolasi data ketat per akun Google)
alter table public.master_profiles enable row level security;
alter table public.answer_templates enable row level security;
alter table public.job_applications enable row level security;
alter table public.vault_items enable row level security;

drop policy if exists "master_profiles_owner" on public.master_profiles;
create policy "master_profiles_owner" on public.master_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "answer_templates_owner" on public.answer_templates;
create policy "answer_templates_owner" on public.answer_templates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "job_applications_owner" on public.job_applications;
create policy "job_applications_owner" on public.job_applications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "vault_items_owner" on public.vault_items;
create policy "vault_items_owner" on public.vault_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.starred_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  id text not null,
  title text not null,
  company text not null,
  location text not null default '',
  source text not null default '',
  job_type text not null default '',
  category text not null default 'Lainnya',
  posted_at text not null default '',
  posted_ts bigint not null default 0,
  snippet text not null default '',
  salary text,
  salary_max bigint not null default 0,
  starred_at timestamptz not null default now(),
  primary key (user_id, url)
);

alter table public.starred_jobs enable row level security;

drop policy if exists "starred_jobs_owner" on public.starred_jobs;
create policy "starred_jobs_owner" on public.starred_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
