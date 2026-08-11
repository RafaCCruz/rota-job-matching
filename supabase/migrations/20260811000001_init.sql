-- profiles (espelha auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  location text,
  desired_role text,
  area text,
  level text,
  salary_expectation numeric,
  work_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- resumes
create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  extracted_text text,
  status text not null default 'pending' check (status in ('pending','processing','done','error')),
  created_at timestamptz not null default now()
);
alter table public.resumes enable row level security;
create policy "resumes_select_own" on public.resumes for select using (auth.uid() = user_id);
create policy "resumes_insert_own" on public.resumes for insert with check (auth.uid() = user_id);
create policy "resumes_update_own" on public.resumes for update using (auth.uid() = user_id);
create policy "resumes_delete_own" on public.resumes for delete using (auth.uid() = user_id);
create index on public.resumes (user_id, created_at desc);

-- resume_analyses
create table public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  structured_profile jsonb not null,
  ats_score int not null check (ats_score between 0 and 100),
  ats_breakdown jsonb not null,
  strengths jsonb not null default '[]'::jsonb,
  weaknesses jsonb not null default '[]'::jsonb,
  missing_info jsonb not null default '[]'::jsonb,
  ats_problems jsonb not null default '[]'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.resume_analyses enable row level security;
create policy "analyses_select_own" on public.resume_analyses for select using (auth.uid() = user_id);
create policy "analyses_insert_own" on public.resume_analyses for insert with check (auth.uid() = user_id);
create index on public.resume_analyses (user_id, created_at desc);

-- jobs (dedup por fonte)
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  external_id text not null,
  title text not null,
  company text,
  location text,
  work_type text,
  salary_min numeric,
  salary_max numeric,
  currency text,
  description text,
  url text not null,
  published_at timestamptz,
  fetched_at timestamptz not null default now(),
  unique (source, external_id)
);
alter table public.jobs enable row level security;
create policy "jobs_select_all" on public.jobs for select using (true);
create policy "jobs_insert_all" on public.jobs for insert with check (true);

-- job_matches
create table public.job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  score int not null check (score between 0 and 100),
  breakdown jsonb not null,
  has_skills jsonb not null default '[]'::jsonb,
  missing_skills jsonb not null default '[]'::jsonb,
  suggestions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, job_id)
);
alter table public.job_matches enable row level security;
create policy "matches_select_own" on public.job_matches for select using (auth.uid() = user_id);
create policy "matches_insert_own" on public.job_matches for insert with check (auth.uid() = user_id);
create policy "matches_delete_own" on public.job_matches for delete using (auth.uid() = user_id);

-- saved_jobs (favoritos + status)
create table public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  status text not null default 'nova' check (status in ('nova','visualizada','salva','interessado','candidatura enviada','entrevista','avancou','rejeitado','contratado')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);
alter table public.saved_jobs enable row level security;
create policy "saved_select_own" on public.saved_jobs for select using (auth.uid() = user_id);
create policy "saved_insert_own" on public.saved_jobs for insert with check (auth.uid() = user_id);
create policy "saved_update_own" on public.saved_jobs for update using (auth.uid() = user_id);
create policy "saved_delete_own" on public.saved_jobs for delete using (auth.uid() = user_id);

-- storage bucket privado para currículos
insert into storage.buckets (id, name, public) values ('resumes', 'resumes', false)
on conflict (id) do nothing;
create policy "resumes_storage_select_own" on storage.objects for select using (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "resumes_storage_insert_own" on storage.objects for insert with check (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "resumes_storage_delete_own" on storage.objects for delete using (bucket_id = 'resumes' and auth.uid()::text = (storage.foldername(name))[1]);
