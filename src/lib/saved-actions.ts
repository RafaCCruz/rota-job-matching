"use server";
import { revalidatePath } from "next/cache";
import { createServerClientSupabase } from "@/lib/supabase/server";

export const SAVED_STATUSES = ["nova", "visualizada", "salva", "interessado", "candidatura enviada", "entrevista", "avancou", "rejeitado", "contratado"] as const;

export async function saveJobAction(jobId: string) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado." };
  const { error } = await supabase.from("saved_jobs").upsert({ user_id: user.id, job_id: jobId, status: "salva" }, { onConflict: "user_id,job_id" });
  if (error) return { error: error.message };
  revalidatePath("/jobs"); revalidatePath("/favorites");
  return { ok: true };
}

export async function markAppliedAction(jobId: string) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado." };
  const { error } = await supabase.from("saved_jobs").upsert({ user_id: user.id, job_id: jobId, status: "candidatura enviada" }, { onConflict: "user_id,job_id" });
  if (error) return { error: error.message };
  revalidatePath("/jobs"); revalidatePath("/favorites");
  return { ok: true };
}

export async function updateSavedStatusAction(savedId: string, status: string) {
  if (!(SAVED_STATUSES as readonly string[]).includes(status)) return { error: "Status inválido." };
  const supabase = await createServerClientSupabase();
  const { error } = await supabase.from("saved_jobs").update({ status, updated_at: new Date().toISOString() }).eq("id", savedId);
  if (error) return { error: error.message };
  revalidatePath("/favorites");
  return { ok: true };
}

export async function updateNotesAction(savedId: string, notes: string) {
  const supabase = await createServerClientSupabase();
  const { error } = await supabase.from("saved_jobs").update({ notes, updated_at: new Date().toISOString() }).eq("id", savedId);
  if (error) return { error: error.message };
  revalidatePath("/favorites");
  return { ok: true };
}

export async function removeSavedAction(savedId: string) {
  const supabase = await createServerClientSupabase();
  const { error } = await supabase.from("saved_jobs").delete().eq("id", savedId);
  if (error) return { error: error.message };
  revalidatePath("/favorites");
  return { ok: true };
}

export interface SavedJob {
  id: string;
  status: string;
  notes: string | null;
  updated_at: string | null;
  job_id: string;
  jobs: {
    id: string;
    title: string;
    company: string | null;
    location: string | null;
    work_type: string | null;
    salary_min: number | null;
    salary_max: number | null;
    currency: string | null;
    url: string;
  } | null;
  job_matches: Array<{ score: number }> | null;
}

export async function getSavedJobs() {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  // Sem .eq em job_matches.user_id: RLS já escopa; join filtraria fora vagas salvas
  // sem score calculado ainda (mesmo bug corrigido no getUserJobs de /jobs).
  const { data } = await supabase
    .from("saved_jobs")
    .select("id, status, notes, updated_at, job_id, jobs(id, title, company, location, work_type, salary_min, salary_max, currency, url), job_matches(score)")
    .order("updated_at", { ascending: false });
  return (data ?? []) as unknown as SavedJob[];
}