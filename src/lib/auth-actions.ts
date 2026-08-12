"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerClientSupabase } from "@/lib/supabase/server";

export async function signUpAction(formData: FormData) {
  const supabase = await createServerClientSupabase();
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback` } });
  if (error) return { error: error.message };
  return { ok: true, message: "Confirme seu e-mail para ativar a conta." };
}

export async function signInAction(formData: FormData) {
  const supabase = await createServerClientSupabase();
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createServerClientSupabase();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function forgotPasswordAction(formData: FormData) {
  const supabase = await createServerClientSupabase();
  const email = String(formData.get("email"));
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/confirm` });
  if (error) return { error: error.message };
  return { ok: true, message: "Enviamos um link de recuperação para seu e-mail." };
}

export async function updatePasswordAction(formData: FormData) {
  const supabase = await createServerClientSupabase();
  const password = String(formData.get("password"));
  // Form de /auth/update-password envia "confirm" (validação no client); o server o ignora.
  // Não checa sessão: updateUser exige sessão; recovery via verifyOtp já logou o usuário.
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/dashboard");
}
