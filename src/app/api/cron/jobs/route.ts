import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { searchAdzuna, normalizeAdzunaJob } from "@/lib/jobs/adzuna";

export const dynamic = "force-dynamic";

// Cron diário (Vercel, 08:00 UTC via vercel.json). Roda sem sessão de usuário:
// service role bypassa RLS. Bearer CRON_SECRET impede execução arbitrária.
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
  const { data: profiles } = await supabase.from("profiles").select("desired_role").not("desired_role", "is", null).limit(20);
  const queries = [...new Set((profiles ?? []).map(p => p.desired_role).filter(Boolean))].slice(0, 5);
  let inserted = 0;
  for (const q of queries) {
    try {
      const jobs = (await searchAdzuna({ what: q, maxDays: 7 })).map(normalizeAdzunaJob);
      // ignoreDuplicates:true (DO NOTHING) — sem policy UPDATE em jobs (ver Task 8),
      // DO UPDATE do ON CONFLICT é barrado pelo RLS mesmo com service role off-path.
      const { data } = await supabase.from("jobs").upsert(jobs, { onConflict: "source,external_id", ignoreDuplicates: true }).select("id");
      inserted += data?.length ?? 0;
    } catch { /* segue para próxima query */ }
  }
  return NextResponse.json({ ok: true, inserted, queries });
}