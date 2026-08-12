"use server";
import { createServerClientSupabase } from "@/lib/supabase/server";
import type { Resume, ResumeAnalysis } from "@/lib/types";

const APPLIED_STATUSES = ["candidatura enviada", "entrevista", "avancou", "contratado", "rejeitado"];
const INTERVIEW_STATUSES = ["entrevista", "avancou", "contratado"];

export interface DashboardRecentJob {
  id: string;
  status: string;
  updated_at: string | null;
  // jobs pode ser null (saved_jobs órfão de vaga removida) — mesmo idiom do SavedJob em saved-actions.ts.
  jobs: { id: string; title: string; company: string | null; url: string } | null;
}

export interface DashboardData {
  profile: { full_name: string | null } | null;
  latestAnalysis: { ats_score: number; structured_profile: unknown } | null;
  resumes: Resume[];
  analyses: ResumeAnalysis[];
  counts: { saved: number; applied: number; interviews: number; hired: number };
  avgMatchScore: number | null;
  recentJobs: DashboardRecentJob[];
}

export async function getDashboardData(): Promise<DashboardData | null> {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [profile, analyses, resumes, saved, matches, analysisList, recent] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("resume_analyses").select("ats_score, structured_profile").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
    supabase.from("resumes").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("saved_jobs").select("status").eq("user_id", user.id),
    supabase.from("job_matches").select("score").eq("user_id", user.id).limit(50),
    supabase.from("resume_analyses").select("resume_id, ats_score").eq("user_id", user.id).limit(50),
    supabase.from("saved_jobs").select("id, status, updated_at, jobs(id, title, company, url)").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(5),
  ]);

  const savedList = saved.data ?? [];
  const scores = matches.data?.map((m) => m.score) ?? [];

  return {
    profile: profile.data ?? null,
    latestAnalysis: analyses.data?.[0] ?? null,
    resumes: resumes.data ?? [],
    analyses: (analysisList.data ?? []) as ResumeAnalysis[],
    counts: {
      saved: savedList.length,
      applied: savedList.filter((s) => APPLIED_STATUSES.includes(s.status)).length,
      interviews: savedList.filter((s) => INTERVIEW_STATUSES.includes(s.status)).length,
      hired: savedList.filter((s) => s.status === "contratado").length,
    },
    avgMatchScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    recentJobs: (recent.data ?? []) as unknown as DashboardRecentJob[],
  };
}