-- Task 13: fecha o Important da Task 3 (jobs_insert_all público com check true).
-- Cron insere via service role (bypassa RLS), então não precisa de policy.
-- fetchAndStoreJobsAction (autenticado) insere via RLS: policy scoped a authenticated.
-- Anônimo não pode mais despejar linhas em bulk. Select público permanece (core do site).
drop policy if exists "jobs_insert_all" on public.jobs;
create policy "jobs_insert_authed" on public.jobs for insert with check (auth.role() = 'authenticated');