import { NextResponse } from "next/server";
import { createServerClientSupabase } from "@/lib/supabase/server";
import { analyzeResumeWithGroq } from "@/lib/ai/analyze-resume";

export async function POST(request: Request) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { resumeId } = await request.json();
  const { data: resume } = await supabase.from("resumes").select("*").eq("id", resumeId).eq("user_id", user.id).single();
  if (!resume || !resume.extracted_text) return NextResponse.json({ error: "Currículo não encontrado." }, { status: 404 });

  await supabase.from("resumes").update({ status: "processing" }).eq("id", resumeId);
  try {
    const analysis = await analyzeResumeWithGroq(resume.extracted_text);
    await supabase.from("resume_analyses").insert({ resume_id: resumeId, user_id: user.id, ...analysis });
    await supabase.from("resumes").update({ status: "done" }).eq("id", resumeId);
    return NextResponse.json({ ok: true, analysis });
  } catch (e) {
    await supabase.from("resumes").update({ status: "error" }).eq("id", resumeId);
    return NextResponse.json({ error: "Falha na análise: " + (e as Error).message }, { status: 500 });
  }
}
