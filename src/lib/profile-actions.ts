"use server";
import { revalidatePath } from "next/cache";
import { createServerClientSupabase } from "@/lib/supabase/server";

const FIELDS = ["full_name", "location", "desired_role", "area", "level", "salary_expectation", "work_type"] as const;

export type ProfileInitial = Record<(typeof FIELDS)[number], string>;

export async function updateProfileAction(formData: FormData) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado." };
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const f of FIELDS) {
    const v = formData.get(f);
    if (v === null) continue;
    // ponytail: se a coluna de pretensão virar texto, remover a coerção
    updates[f] = f === "salary_expectation" ? (v === "" || Number.isNaN(Number(v)) ? null : Number(v)) : v === "" ? null : v;
  }
  const { error } = await supabase.from("profiles").upsert({ id: user.id, ...updates });
  if (error) return { error: error.message };
  revalidatePath("/profile");
  return { ok: true };
}
