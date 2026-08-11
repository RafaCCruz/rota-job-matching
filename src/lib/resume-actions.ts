"use server";
import { revalidatePath } from "next/cache";
import { createServerClientSupabase } from "@/lib/supabase/server";
import { parseResumeFile } from "@/lib/resume-parse";

const MAX_SIZE = 5 * 1024 * 1024;

export async function uploadResumeAction(formData: FormData) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado." };
  const file = formData.get("file") as File | null;
  if (!file) return { error: "Nenhum arquivo enviado." };
  if (file.size > MAX_SIZE) return { error: "Arquivo deve ter no máximo 5MB." };
  if (!["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(file.type)) {
    return { error: "Formato não suportado. Envie PDF ou DOCX." };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  let text: string;
  try {
    text = await parseResumeFile(buffer, file.type);
  } catch {
    return { error: "Arquivo inválido ou corrompido. Envie um PDF ou DOCX válido." };
  }
  const safeName = file.name.replace(/[/\\]/g, "-").replace(/\.\./g, "").replace(/[\x00-\x1f]/g, "").trim();
  const storagePath = `${user.id}/${Date.now()}-${safeName}`;
  const { error: uploadError } = await supabase.storage.from("resumes").upload(storagePath, buffer, { contentType: file.type });
  if (uploadError) return { error: "Falha ao salvar arquivo: " + uploadError.message };
  const { data: inserted, error: dbError } = await supabase.from("resumes").insert({
    user_id: user.id, file_name: file.name, storage_path: storagePath, extracted_text: text, status: "pending",
  }).select("id").single();
  if (dbError) return { error: "Falha ao registrar currículo." };
  // Análise IA disparada na Task 6 via POST /api/analyze
  revalidatePath("/dashboard");
  return { ok: true, resumeId: inserted?.id };
}
