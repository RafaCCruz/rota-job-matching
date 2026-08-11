import Link from "next/link";
import { createServerClientSupabase } from "@/lib/supabase/server";
import ProfileForm, { type AiProfile } from "@/components/profile-form";
import type { ProfileInitial } from "@/lib/profile-actions";

const EMPTY: ProfileInitial = { full_name: "", location: "", desired_role: "", area: "", level: "", salary_expectation: "", work_type: "" };

function pickProfile(initial: ProfileInitial, ai: AiProfile | null): ProfileInitial {
  if (!ai) return initial;
  return {
    full_name: initial.full_name || (ai.formation?.[0] ?? ""),
    location: initial.location || (ai.formation?.[1] ?? ""),
    desired_role: initial.desired_role || (ai.experiences?.[0] ?? ""),
    area: initial.area || (ai.areas?.[0] ?? ""),
    level: initial.level || ai.level,
    salary_expectation: initial.salary_expectation,
    work_type: initial.work_type,
  };
}

export default async function ProfilePage() {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  const [profileRes, analysisRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user?.id ?? "").maybeSingle(),
    supabase.from("resume_analyses").select("structured_profile").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const p = profileRes.data ?? null;
  const aiProfile = (analysisRes.data?.structured_profile as AiProfile | undefined) ?? null;

  if (!aiProfile) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="font-playfair text-3xl font-semibold text-[#0b1220]">Meu Perfil</h1>
        <p className="mt-4 text-gray-600">Envie seu currículo para gerar seu perfil. Nossa IA preenche seus dados, competências e idiomas automaticamente.</p>
        <Link href="/dashboard" className="mt-8 inline-block rounded-full bg-[#c9932e] px-8 py-2.5 text-white transition-colors hover:bg-[#b07d22]">
          Enviar currículo
        </Link>
      </div>
    );
  }

  const initial: ProfileInitial = pickProfile(
    {
      full_name: p?.full_name ?? "",
      location: p?.location ?? "",
      desired_role: p?.desired_role ?? "",
      area: p?.area ?? "",
      level: p?.level ?? "",
      salary_expectation: p?.salary_expectation == null ? "" : String(p.salary_expectation),
      work_type: p?.work_type ?? "",
    },
    aiProfile
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-playfair text-3xl font-semibold text-[#0b1220]">Meu Perfil</h1>
        <p className="mt-1 text-sm text-gray-600">Perfil extraído pela IA do seu currículo. Revise e salve para melhorar o matching de vagas.</p>
      </div>
      <ProfileForm initial={initial} aiProfile={aiProfile} />
    </div>
  );
}
