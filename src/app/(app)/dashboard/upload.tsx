"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadResumeAction } from "@/lib/resume-actions";
import type { Resume, ResumeAnalysis } from "@/lib/types";

export default function DashboardUpload({ resumes, analyses }: { resumes: Resume[]; analyses: ResumeAnalysis[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [uploading, setUploading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploading(true);
    setMessage({});
    const result = await uploadResumeAction(new FormData(e.currentTarget));
    if (result && "error" in result) {
      setMessage({ error: result.error });
      setUploading(false);
      return;
    }
    // Análise IA disparada pela Task 6 via POST /api/analyze
    if (result?.ok && result.resumeId) {
      fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resumeId: result.resumeId }) }).catch(() => {});
    }
    setMessage({ ok: "Currículo enviado com sucesso." });
    setUploading(false);
    // Fonte única de verdade: a página server (getDashboardData). O refresh re-renderiza
    // o overview + esta lista; nada de refetch client paralelo.
    router.refresh();
  }

  return (
    <section className="space-y-6 border-t border-gray-200 pt-8">
      <h2 className="text-lg font-semibold text-[#0b1220]">Enviar currículo</h2>
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <input
          type="file"
          name="file"
          accept=".pdf,.docx"
          required
          className="w-full text-sm text-gray-600 file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#0b1220] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
        />
        {message.error && <p className="text-sm text-red-600">{message.error}</p>}
        {message.ok && <p className="text-sm text-green-600">{message.ok}</p>}
        <button type="submit" disabled={uploading} className="rounded-full bg-[#c9932e] px-6 py-2.5 text-white transition-colors hover:bg-[#b07d22] disabled:opacity-50">
          {uploading ? "Enviando..." : "Enviar currículo"}
        </button>
      </form>

      <section>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Histórico</h3>
        {resumes.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum currículo enviado ainda.</p>
        ) : (
          <ul className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200">
            {resumes.map((r) => {
              const score = analyses.find((a) => a.resume_id === r.id)?.ats_score;
              return (
                <li key={r.id} className="flex items-center justify-between bg-white px-6 py-4">
                  <div>
                    <p className="font-medium text-[#0b1220]">{r.file_name}</p>
                    <p className="text-xs text-gray-500">{new Date(r.created_at).toLocaleString("pt-BR")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {score !== undefined && (
                      <span className="rounded-full bg-[#f5ead0] px-3 py-1 text-xs font-semibold text-[#b07d22]">ATS {score}</span>
                    )}
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${r.status === "error" ? "bg-red-50 text-red-600" : "bg-gray-100 text-gray-600"}`}>
                      {r.status}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}