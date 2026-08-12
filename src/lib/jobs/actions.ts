"use server";
import { revalidatePath } from "next/cache";
import { createServerClientSupabase } from "@/lib/supabase/server";
import { searchAdzuna, normalizeAdzunaJob } from "./adzuna";

export async function fetchAndStoreJobsAction(formData: FormData) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado." };
  const what = String(formData.get("what") ?? "");
  const where = String(formData.get("where") ?? "");
  const jobs = await searchAdzuna({ what, where, maxDays: 14 });
  // Upsert com dedup por (source, external_id).
  // Regra 3: count = total armazenado após o upsert (incluindo vagas já persistidas antes),
  // para a mensagem "N vagas encontradas" refletir a lista exibida — por isso o count
  // vem de um select pós-gravação, e não do upsert.
  // ignoreDuplicates:true (DO NOTHING): sem policy UPDATE em `jobs`, o DO UPDATE do
  // ON CONFLICT é barrado pelo RLS ("new row violates row-level security policy").
  const normalized = jobs.map(normalizeAdzunaJob);
  const { error } = await supabase.from("jobs").upsert(normalized, { onConflict: "source,external_id", ignoreDuplicates: true });
  if (error) return { error: error.message };
  // Count pós-gravação = total de vagas da busca (pós upsert), não da tabela inteira:
  // count sem filtro mostraria "N vagas encontradas" de toda a tabela de jobs.
  const { count, error: countError } = await supabase.from("jobs").select("id", { count: "exact", head: true }).in("source,external_id", normalized.map((j) => `${j.source},${j.external_id}`));
  if (countError) return { error: countError.message };
  revalidatePath("/jobs");
  return { ok: true, count: count ?? 0 };
}

export interface JobWithMatch {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  work_type: string | null;
  salary_min: number | null;
  salary_max: number | null;
  currency: string | null;
  url: string;
  published_at: string | null;
  description: string | null;
  job_matches: Array<{ score: number; breakdown: Record<string, number>; has_skills: string[]; missing_skills: string[]; suggestions: Array<{ text: string; impact: string }> }>;
  saved_jobs: Array<{ status: string }> | null;
}

export async function getUserJobs() {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  // Sem !inner: vagas sem match da Task 9 ainda aparecem (job_matches vazio ou null).
  const { data } = await supabase
    .from("jobs")
    .select(
      "id, title, company, location, work_type, salary_min, salary_max, currency, url, published_at, description, job_matches(score, breakdown, has_skills, missing_skills, suggestions), saved_jobs(status)"
    )
    .eq("job_matches.user_id", user.id)
    .eq("saved_jobs.user_id", user.id)
    .order("published_at", { ascending: false })
    .limit(50);
  return (data ?? []) as JobWithMatch[];
}