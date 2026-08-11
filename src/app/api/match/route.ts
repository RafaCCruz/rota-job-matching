import { NextResponse } from "next/server";
import { createServerClientSupabase } from "@/lib/supabase/server";
import { matchJobWithGroq } from "@/lib/ai/match-job";

export async function POST(request: Request) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  let jobId: unknown;
  try {
    ({ jobId } = await request.json());
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const { data: job } = await supabase.from("jobs").select("*").eq("id", jobId).single();
  if (!job) return NextResponse.json({ error: "Vaga não encontrada." }, { status: 404 });

  const { data: analyses } = await supabase.from("resume_analyses").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1);
  if (!analyses || analyses.length === 0) return NextResponse.json({ error: "Nenhum currículo analisado ainda." }, { status: 400 });
  const profile = analyses[0].structured_profile;

  try {
    const match = await matchJobWithGroq(profile, {
      title: job.title,
      description: job.description ?? "",
      location: job.location ?? undefined,
      work_type: job.work_type ?? undefined,
    });
    const row = {
      user_id: user.id,
      job_id: job.id,
      score: match.score,
      breakdown: match.breakdown,
      has_skills: match.has_skills,
      missing_skills: match.missing_skills,
      suggestions: match.suggestions,
    };
    // Sem policy UPDATE em job_matches, o upsert ON CONFLICT (DO UPDATE) é bloqueado pelo RLS
    // (mesmo caso da Task 8 em `jobs`). Recalc = delete + insert (policies own existem).
    const { data: existing } = await supabase
      .from("job_matches")
      .select("id")
      .eq("user_id", user.id)
      .eq("job_id", job.id)
      .maybeSingle();
    if (existing) {
      await supabase.from("job_matches").delete().eq("id", existing.id);
    }
    const { error } = await supabase.from("job_matches").insert(row);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, match });
  } catch (e) {
    return NextResponse.json({ error: "Falha no matching: " + (e as Error).message }, { status: 500 });
  }
}
